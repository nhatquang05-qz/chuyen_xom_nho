import { useEffect, useRef, useState } from 'react'
import { mountGame } from '../game/core/mountGame'
import { onEvent, signal, type SceneName } from '../game/events/EventBus'

export function GameContainer() {
  const host = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<SceneName | 'loading'>('loading')
  useEffect(() => {
    const menu = onEvent('menu', () => setScene('menu'))
    const world = onEvent('world', () => setScene('world'))
    const dispose = mountGame(host.current!)
    return () => { menu(); world(); dispose() }
  }, [])
  const debug = scene === 'world'
  return <main>
    <header><span className="brand"><i aria-hidden="true">✿</i> Chuyện Xóm Nhỏ</span><span>Phiên bản 0.1</span></header>
    <section className="postcard">
      <div className="landscape" role="img" aria-label={debug ? 'Lưới thử nghiệm với ô đánh dấu chuyển động' : 'Nếp nhà bên ruộng lúa và dòng kênh'} ref={host} />
      <div className="caption">
        <div><p className="location">{debug ? 'PHASER · 640 × 360' : 'MIỀN TÂY NAM BỘ'}</p>
          <h1>{debug ? 'Sân nhà ngoại' : 'Chuyện Xóm Nhỏ'}</h1>
          <p>{debug ? 'Bản đồ thử nghiệm · Lưới 16 px' : 'Theo con đường đất, về thăm nhà ngoại.'}</p></div>
        <button disabled={scene === 'loading'} onClick={() => signal(debug ? 'open-menu' : 'open-world')}>
          {debug ? 'Về màn hình chính' : scene === 'loading' ? 'Đang mở…' : 'Mở cảnh thử'} <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  </main>
}
