import { autosave } from '../game/managers/AutoSaveManager'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { mountGame } from '../game/core/mountGame'
import { onEvent, signal, type SceneName } from '../game/events/EventBus'
import { engine } from '../game/config/engine'
import { sessions } from '../game/state/GameSessionManager'
import type { GameStateStore } from '../game/state/GameStateStore'
import { maps } from '../game/data/maps'

const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
function WorldCaption({ store }: { store: GameStateStore }) {
  const hud = useSyncExternalStore(store.subscribeHud, store.getHud)
  const clock = [hud.hour, hud.minute].map(n => String(n).padStart(2, '0')).join(':')
  return <>
    <p className="location">BẢN ĐỒ THỬ NGHIỆM</p>
    <h1>{maps[hud.mapId]?.name ?? hud.mapId}</h1>
    <dl className="hud">
      <div><dt>Nhân vật</dt><dd>{hud.name}</dd></div>
      <div><dt>Năng lượng</dt><dd>{hud.energy} / {hud.maxEnergy}</dd></div>
      <div><dt>Ngày {hud.day}</dt><dd>{clock}</dd></div>
      <div><dt>Tiền</dt><dd>{currency.format(hud.money)}</dd></div>
    </dl>
    <p>WASD / phím mũi tên để đi · Giữ Shift để chạy · Bước vào ô LỐI để chuyển bản đồ.</p>
    {engine.debug && <>
      <small>F2 · Bật/tắt thông tin kỹ thuật &amp; khung va chạm</small>
      <div className="debug-maps" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
        {Object.values(maps).map(m => (
          <button
            key={m.id}
            type="button"
            className={m.id === hud.mapId ? '' : 'secondary'}
            style={{ fontSize: '11px', padding: '2px 6px' }}
            onClick={() => signal('DEBUG_SWITCH_MAP', { mapId: m.id, spawn: 'entry' })}
          >
            {m.name}
          </button>
        ))}
      </div>
    </>}
  </>
}

export function GameContainer() {
  const save = useSyncExternalStore(autosave.subscribe, autosave.getStatus)
  useEffect(() => autosave.start(), [])
  const host = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<SceneName>('Boot')
  const [settings, setSettings] = useState(false)
  const [paused, setPaused] = useState(false)
  const store = useSyncExternalStore(sessions.subscribe, sessions.getCurrentSession)
  useEffect(() => {
    const sceneChanged = onEvent('SCENE_CHANGED', value => { setScene(value); setPaused(false) })
    const dispose = mountGame(host.current!)
    return () => { sceneChanged(); dispose() }
  }, [])
  function start() {
    const replace = sessions.hasActiveSession() || save.status === 'error'
    if (replace && !window.confirm('Thay phiên hiện tại bằng trò chơi mới? Tiến trình trong phiên này sẽ mất.')) return
    autosave.confirmNewGame()
    if (sessions.createNewGame(replace)) {
      setSettings(false)
      signal('OPEN_WORLD', 'new')
    }
  }
  const world = scene === 'World'
  return <main>
    <header><span className="brand"><i aria-hidden="true">✿</i> Chuyện Xóm Nhỏ</span><span>Phiên bản 0.6</span></header>
    <p role="status">{save.loading ? "Đang kiểm tra bản lưu..." : save.message}</p>
    {scene === "MainMenu" && save.record && <p>{save.record.snapshot.player.name} · Ngày {save.record.snapshot.time.day} · {maps[save.record.snapshot.player.mapId]?.name} · {new Date(save.record.savedAt).toLocaleString("vi-VN")}</p>}
    <section className="postcard">
      <div className="landscape" role="img" aria-label={world ? 'Bản đồ đang chơi' : 'Nếp nhà bên ruộng lúa và dòng kênh'} ref={host} />
      <div className="caption">
        <div>{world && store ? <WorldCaption store={store} /> : <>
          <p className="location">MIỀN TÂY NAM BỘ</p><h1>Chuyện Xóm Nhỏ</h1>
          <p>Theo con đường đất, về thăm nhà ngoại.</p></>}</div>
        <div className="actions">{world ? <>
          <button onClick={() => {
            signal(paused ? 'GAME_RESUMED' : 'GAME_PAUSED')
            setPaused(!paused)
          }}>{paused ? 'Tiếp tục chơi' : 'Tạm dừng'}</button>
          {paused && <p role="status">Đang tạm dừng</p>}
          <button onClick={() => signal('OPEN_MENU')}>Về màn hình chính</button></>
          : scene === 'MainMenu' ? <>
            <button disabled={save.loading} onClick={start}>Trò chơi mới</button>
            <button className="secondary" disabled={save.loading || !store} onClick={() => {
              setSettings(false)
              signal('OPEN_WORLD', 'continue')
            }}>Tiếp tục</button>
            <button className="secondary" aria-expanded={settings} onClick={() => setSettings(!settings)}>Cài đặt</button>
          </> : <p role="status">Đang mở…</p>}</div>
      </div>
      {settings && <p className="settings" role="status">Cài đặt sẽ có trong phiên bản sau.</p>}
    </section>
  </main>
}
