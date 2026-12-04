import { onEvent, signal } from '../events/EventBus'
import { GameStateStore } from './GameStateStore'
import { newSnapshot } from './schema'

class GameSessionManager {
  private session: GameStateStore | null = null
  getCurrentSession = () => this.session
  hasActiveSession = () => this.session !== null
  subscribe = (listener: () => void) => onEvent('SESSION_CHANGED', listener)

  private install(store: GameStateStore | null) {
    this.session = store
    signal('SESSION_CHANGED')
  }
  createNewGame(confirmedReplacement = false) {
    if (this.session && !confirmedReplacement) return null
    const store = new GameStateStore(newSnapshot())
    this.install(store)
    return store
  }
  continueGame() { return this.session?.getPlayer() ?? null }
  resetSession(confirmed: boolean) {
    if (!confirmed || !this.session) return false
    this.install(null)
    return true
  }
  exportSnapshot() {
    signal('SYNC_PLAYER')
    return this.session?.snapshot() ?? null
  }
  serialize() {
    const snapshot = this.exportSnapshot()
    if (!snapshot) throw Error('No active session')
    return JSON.stringify(snapshot)
  }
  restoreSnapshot(input: unknown) {
    const store = new GameStateStore(input)
    if (this.session && JSON.stringify(this.exportSnapshot()) === JSON.stringify(store.snapshot())) return this.session
    this.install(store)
    return store
  }
}
export const sessions = new GameSessionManager()
