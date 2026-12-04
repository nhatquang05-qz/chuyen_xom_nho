import { readSnapshot } from '../game/state/snapshot'
import type { Snapshot } from '../game/state/schema'

export interface SaveRecord {
  saveId: string
  schemaVersion: number
  revision: number
  savedAt: string
  snapshot: Snapshot
}
export function validRecord(value: SaveRecord): Snapshot {
  const snapshot = readSnapshot(value.snapshot)
  if (value.saveId !== snapshot.metadata.saveId || value.revision !== snapshot.metadata.revision ||
      value.schemaVersion !== snapshot.metadata.schemaVersion) throw Error('Invalid save record')
  return snapshot
}
export class SaveRepository {
  private connection?: Promise<IDBDatabase>
  private expected: string | undefined
  allowReplacement = false
  private token(value: unknown) { return JSON.stringify(value) }
  private open() {
    return this.connection ??= new Promise((resolve, reject) => {
      const request = indexedDB.open('chuyen-xom-nho', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('saves')
      request.onerror = () => { this.connection = undefined; reject(request.error) }
      request.onblocked = () => reject(Error('Database upgrade blocked'))
      request.onsuccess = () => {
        request.result.onversionchange = () => { request.result.close(); this.connection = undefined }
        resolve(request.result)
      }
    })
  }
  async load() {
    const db = await this.open()
    return new Promise<{ record?: SaveRecord; recovered: boolean }>((resolve, reject) => {
      const tx = db.transaction('saves')
      const store = tx.objectStore('saves')
      const main = store.get('main'), backup = store.get('backup')
      tx.onerror = () => reject(tx.error)
      tx.oncomplete = () => {
        this.expected = this.token(main.result)
        if (main.result?.schemaVersion > 1) { reject(Error('Save requires newer application')); return }
        for (const [record, recovered] of [[main.result, false], [backup.result, true]] as const) {
          if (!record) continue
          try { validRecord(record); resolve({ record, recovered }); return } catch { /* Try backup. */ }
        }
        if (main.result || backup.result) {
          this.allowReplacement = true
          reject(Error('Both saves are invalid'))
        }
        else resolve({ recovered: false })
      }
    })
  }
  async write(snapshot: Snapshot) {
    readSnapshot(snapshot)
    const db = await this.open()
    const record: SaveRecord = { ...snapshot.metadata, savedAt: new Date().toISOString(), snapshot }
    return new Promise<SaveRecord>((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite')
      const store = tx.objectStore('saves')
      let conflict = false
      const current = store.get('main')
      current.onsuccess = () => {
        if (this.token(current.result) !== this.expected || current.result?.schemaVersion > 1) {
          conflict = true; tx.abort(); return
        }
        if (current.result) {
          try { validRecord(current.result); store.put(current.result, 'backup') } catch { /* Preserve good backup. */ }
        }
        store.put(record, 'main')
      }
      tx.onabort = () => reject(Error(conflict ? 'Save changed in another tab. Reload to continue.' : String(tx.error)))
      tx.onerror = () => { /* onabort reports failure */ }
      tx.oncomplete = () => { this.expected = this.token(record); resolve(record) }
    })
  }
}
