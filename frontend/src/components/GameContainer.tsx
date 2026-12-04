import { useEffect, useRef, useState } from 'react'
import { mountGame } from '../game/core/mountGame'
import { onEvent, signal, type SceneName } from '../game/events/EventBus'
import { engine } from '../game/config/engine'

export function GameContainer() {
  const host = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<SceneName>('Boot')
  const [map, setMap] = useState('')
  const [settings, setSettings] = useState(false)
  useEffect(() => {
    const sceneChanged = onEvent('SCENE_CHANGED', setScene)
    const mapChanged = onEvent('MAP_CHANGED', data => setMap(data.name))
    const dispose = mountGame(host.current!)
    return () => { sceneChanged(); mapChanged(); dispose() }
  }, [])
  const world = scene === 'World'
  const loading = scene === 'Boot' || scene === 'Preload'
  return <main>
    <header><span className="brand"><i aria-hidden="true">✿</i> Chuyện Xóm Nhỏ</span><span>Phiên bản 0.2</span></header>
    <section className="postcard">
      <div className="landscape" role="img" aria-label={world ? map : 'Nếp nhà bên ruộng lúa và dòng kênh'} ref={host} />
      <div className="caption">
        <div><p className="location">{world ? 'BẢN ĐỒ THỬ NGHIỆM' : 'MIỀN TÂY NAM BỘ'}</p>
          <h1>{world ? map : 'Chuyện Xóm Nhỏ'}</h1>
          <p>{world ? 'WASD / phím mũi tên để đi · Giữ Shift để chạy · Bước vào ô LỐI để sang bản đồ bên kia.' : 'Theo con đường đất, về thăm nhà ngoại.'}</p>
          {world && engine.debug && <small>F2 · Bật/tắt thông tin kỹ thuật</small>}</div>
        <div className="actions"><button disabled={loading} onClick={() => {
          setSettings(false)
          signal(world ? 'OPEN_MENU' : 'OPEN_WORLD')
        }}>{world ? 'Về màn hình chính' : loading ? 'Đang mở…' : 'Bắt đầu'} <span aria-hidden="true">→</span></button>
        {scene === 'MainMenu' && <button className="secondary" aria-expanded={settings} onClick={() => setSettings(!settings)}>Cài đặt</button>}</div>
      </div>
      {settings && <p className="settings" role="status">Cài đặt sẽ có trong phiên bản sau.</p>}
    </section>
  </main>
}
