import { SaveRepository, type SaveRecord } from '../../services/SaveRepository'
import { sessions } from '../state/GameSessionManager'
import { onEvent } from '../events/EventBus'

class AutoSaveManager {
  private repository = new SaveRepository()
  private listeners = new Set<() => void>()
  private running = false
  private pending = false
  private blocked = false
  private failures = 0
  private savedKey = ''
  private state = { loading: true, status: 'idle', message: '', record: undefined as SaveRecord | undefined }
  getStatus = () => this.state
  confirmNewGame() {
    if (this.repository.allowReplacement) {
      this.blocked = false
      this.failures = 0
    }
  }
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }
  private notify(patch: Partial<typeof this.state>) {
    this.state = { ...this.state, ...patch }; this.listeners.forEach(fn => fn())
  }
  private initialization?: Promise<void>
  private initialize() {
    return this.initialization ??= this.repository.load().then(({ record, recovered }) => {
      if (record && !sessions.hasActiveSession()) sessions.restoreSnapshot(record.snapshot)
      this.savedKey = record && !recovered ? record.saveId + ':' + record.revision : ''
      this.notify({ loading: false, record, status: recovered ? 'recovering' : 'idle',
        message: recovered ? 'Đã khôi phục bản lưu dự phòng.' : '' })
    }).catch(error => {
      this.blocked = true
      this.notify({ loading: false, status: 'error', message: 'Chưa lưu được. ' + String(error) })
    })
  }
  start() {
    void this.initialize()
    let offStore = () => {}
    const attach = () => {
      offStore()
      offStore = sessions.getCurrentSession()?.subscribe(() => {
        if (this.state.status !== 'error') this.notify({ status: 'dirty' })
      }) ?? (() => {})
      void this.save()
    }
    const offSession = sessions.subscribe(attach)
    attach()
    const offMap = onEvent('MAP_CHANGED', () => { void this.save() })
    const offScene = onEvent('SCENE_CHANGED', scene => { if (scene === 'MainMenu') void this.save() })
    const hidden = () => { if (document.hidden) void this.save() }
    const pagehide = () => { void this.save() }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', pagehide)
    const timer = window.setInterval(() => { void this.save() }, 10000)
    return () => {
      clearInterval(timer); offSession(); offStore(); offMap(); offScene()
      document.removeEventListener('visibilitychange', hidden); window.removeEventListener('pagehide', pagehide)
    }
  }
  async save() {
    if (this.state.loading || this.blocked || this.failures >= 3) return
    if (this.running) { this.pending = true; return }
    this.running = true
    try {
      do {
        this.pending = false
        const snapshot = sessions.exportSnapshot()
        if (!snapshot) break
        const key = snapshot.metadata.saveId + ':' + snapshot.metadata.revision
        if (key === this.savedKey) break
        this.notify({ status: 'saving', message: 'Đang lưu...' })
        const record = await this.repository.write(snapshot)
        this.savedKey = key
        this.failures = 0
        this.notify({ record, status: 'saved', message: 'Đã lưu tiến trình.' })
        const meta = sessions.getCurrentSession()?.getMetadata()
        this.pending = !!meta && meta.saveId + ':' + meta.revision !== key
      } while (this.pending)
    } catch (error) {
      this.failures++
      this.notify({ status: 'error', message: (this.failures >= 3
        ? 'Chưa lưu được. Đã dừng thử lại, hãy tải lại trang. '
        : 'Chưa lưu được. Đang thử lại... ') + String(error) })
    } finally { this.running = false }
  }
}
export const autosave = new AutoSaveManager()
