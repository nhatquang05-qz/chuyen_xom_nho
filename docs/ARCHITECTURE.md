# Kiến trúc engine và phiên chơi · Phase 0.3

## Từ React đến Test World

`GameContainer` đăng ký EventBus, sau đó gọi `mountGame`. Khi React unmount, component gỡ subscription và yêu cầu Phaser hủy game. Lần mount kế tiếp chờ DESTROY. Menu, cài đặt placeholder và nhãn tên map thuộc React. Phaser giữ input, vị trí, camera, physics và render.

| Scene | Trách nhiệm |
| --- | --- |
| BootScene | Tạo một texture cỏ lặp lại dùng chung cho các map |
| PreloadScene | Nạp mẫu pixel JSON của player, hiển thị tiến độ loader, ghi cảnh báo khi tải lỗi và sinh texture thay thế nếu thiếu dữ liệu |
| MainMenuScene | Vẽ minh họa mở đầu, nhận OPEN_WORLD từ Trò chơi mới hoặc Tiếp tục |
| WorldScene | Nhận mapId và spawn, tạo các hệ thống của map, xử lý tương tác và điều phối chuyển cảnh |

Cấu hình logic 640 × 360, FIT, auto-center, pixelArt, roundPixels và Phaser.AUTO nằm trong game/config. Arcade chạy bước vật lý cố định 60 Hz với gravity bằng 0. Camera bám trực tiếp, làm tròn pixel và kẹp theo kích thước map. Có thể đổi zoom, thời lượng fade, tốc độ và kích thước player trong engine.ts.

## Map và entity

Khai báo map trong game/data/maps.ts theo kiểu WorldMap. Tọa độ spawn và decoration là điểm chân. Collision, đường đi, vùng tương tác và portal dùng góc trên trái cùng chiều rộng/cao theo pixel. Mỗi map có spawn mặc định entry. ID map lạ chọn yard, spawn lạ chọn entry của map đã chọn. Surface dành chỗ cho Tiled JSON, ảnh nền và hybrid. MapManager hiện vẽ surface placeholder.

MapManager đặt world bounds, tạo static bodies, nối player với collider và ghi nhận entity đang hoạt động. Tập entity gồm player, decoration và đối tượng đánh dấu tương tác. NPC và animal mới là loại dữ liệu dự phòng. Hàng rào, mặt đất và portal là hình học của map. Thân cây chặn ở chân, tán cây dùng depth theo Y. Lớp foreground dùng depth lớn hơn chiều cao map. Player chỉ đổi depth khi tọa độ chân làm tròn thay đổi.

Player dùng vận tốc theo px/giây. Hướng chéo được chuẩn hóa, khi đứng lại giữ hướng nhìn cuối. Body nhỏ ở chân giúp đi phía sau cây. Giới hạn body được thu vào ở mép map để toàn bộ hình player vẫn ở trong khung.

## Input và lifecycle

InputManager sở hữu bộ phím theo scene, cung cấp held, pressed và released. Cạnh nhấn/nhả được giữ đến cuối frame để bắt cả cú nhấn nhanh. Đặt enabled = false để chặn đọc input hoặc movementEnabled = false để khóa riêng di chuyển. E bắt đầu tương tác trong vùng biển báo. Nhả E hoặc rời vùng sẽ kết thúc. Space và dãy phím số được dành cho các hệ thống sau.

WorldScene đi qua entering → ready → leaving. Bước vào portal khi ready sẽ dừng vận tốc ngay, khóa di chuyển và fade out. Khi fade xong, scene.restart dọn world cũ rồi dựng map đích. Camera đặt ngay tại spawn, fade in xong mới cho đi. Portal chỉ được kích hoạt sau ít nhất một lần đứng ngoài vùng cổng trên map mới.

Scene sở hữu display list, physics world, collider, key và camera. Phaser dọn các đối tượng này khi shutdown. onSceneExit dọn subscription bên ngoài cả khi shutdown lẫn destroy, xóa tập entity và bỏ reference runtime. Texture cỏ và player thuộc game, dùng lại giữa các map.

## Sự kiện và debug

SCENE_CHANGED mang tên scene. MAP_CHANGED mang ID và tên map. PLAYER_SPAWNED mang tọa độ một lần tại spawn. INTERACTION_STARTED và INTERACTION_ENDED mang ID vùng. GAME_READY phát khi xong preload. GAME_PAUSED và GAME_RESUMED đã có hợp đồng kiểu cho lớp trạng thái tương lai.

F2 bật overlay và physics debug ở dev. Bản build có thể bật công cụ bằng VITE_GAME_DEBUG=true lúc build. Overlay Phaser đọc runtime tối đa 8 lần/giây khi đang hiển thị. Trạng thái hiển thị được giữ qua chuyển map trong cùng phiên.

## API và lưu trữ về sau

Frontend chạy độc lập với API. Endpoint health chỉ báo tiến trình HTTP sẵn sàng. Cấu hình MySQL được đọc khi getPool được gọi lần đầu. CORS lấy origin từ môi trường. Middleware lỗi giữ chi tiết lỗi phía server.

GameStateStore quản lý dữ liệu phiên dạng JSON, tách khỏi vòng lặp Phaser. GameSessionManager giữ store qua chuyển map và quay về menu. WorldScene đồng bộ theo mốc và ghép map với vị trí chân trong một commit. React chỉ nhận thay đổi của phiên và các trường HUD. Xem hợp đồng actions, snapshot và hướng tích hợp IndexedDB trong [Game State](GAME_STATE.md).

Phase 0.4 đã bổ sung IndexedDB và autosave. Xem [Save System](./SAVE_SYSTEM.md) trong docs để biết lifecycle, recovery và giới hạn hiện tại.

Phase 0.5 tách Express app khỏi lifecycle server. Repository MySQL quản lý transaction, service kiểm tra dữ liệu và chủ sở hữu do lớp gọi cung cấp. Snapshot schema/validator thuần TypeScript chuyển sang shared và frontend re-export để giữ entry point cũ. Backend build nằm ở backend/dist/backend/src, shared build nằm ở backend/dist/shared. Xem DATABASE.md và API_CONTRACT.md.

## Asset Pipeline & Map Renderer · Phase 0.6

- **AssetRegistry** (`game/assets/AssetRegistry.ts`) quản lý tập trung toàn bộ asset theo loại (`image`, `spritesheet`, `atlas`, `tilemapTiledJSON`, `json`, `audio`) và nhóm (`shared`, `map`, `optional`, `test`), kiểm tra trùng key/metadata và phân giải URL theo `import.meta.env.BASE_URL`.
- **AnimationRegistry** (`game/assets/AnimationRegistry.ts`) chuẩn hóa animation 4 hướng (`down`, `left`, `right`, `up`) cho các hành động `idle`, `walk`, `run`, `interact`, `sit`, `fishing` và chống đăng ký trùng key qua scene restart.
- **AssetManager** (`game/assets/AssetManager.ts`) nạp shared assets một lần trong `PreloadScene`, nạp lười tài nguyên theo từng map khi chuyển cảnh, tự tạo fallback texture an toàn khi thiếu file và giải phóng tài nguyên map cũ không còn dùng mà vẫn giữ nguyên texture dùng chung (`grass`, `player`, shared).
- **Map Renderers** (`game/renderers/`): tách trách nhiệm render khỏi `MapManager` với 4 renderer dùng chung `WorldScene`, `Player`, `CameraController`, `InputManager`, `GameStateStore` và `AutoSaveManager`:
  - `PlaceholderMapRenderer`: giữ nguyên `yard` và `canal` (tương thích save cũ) và làm fallback.
  - `BackgroundMapRenderer`: ảnh nền PNG 1:1 tại `(0,0)`, hỗ trợ ảnh foreground và chia mảnh (`tiles`), collision độc lập với ảnh.
  - `TiledMapRenderer`: hỗ trợ Tiled JSON orthogonal, finite, tile `16 × 16`, layer `ground`, `ground_details`, `objects`, `foreground`, `collision`, `spawns`, `portals`, `interactions`. Cảnh báo/chặn external tileset, infinite map và tile flipping.
  - `HybridMapRenderer` (ưu tiên cho bản đồ chính thức): kết hợp ảnh nền PNG, Tiled layer tùy chọn, `map.objects` đặt theo tọa độ pixel tự do với `depthAnchor`, collision/interaction tương đối và ảnh foreground.
- **MapValidator** (`game/managers/MapValidator.ts`) kiểm tra ID, kích thước, asset key, spawn trong biên/ngoài vật cản, portal đích, object ID duy nhất và kích thước texture sau khi tải.
- **WorldScene transition**: khóa input → fade out → kiểm tra & nạp tài nguyên map đích → dựng map → chỉ commit state vào `GameStateStore` sau khi map đích khởi tạo thành công → giải phóng asset map cũ → fade in và mở khóa input. Nếu map đích lỗi hoặc thiếu tài nguyên cốt lõi, giữ nguyên map ổn định trước đó.
- **F2 DebugOverlay**: vẽ thêm collision bounds, spawn crosshairs, portal zones, interaction zones, depth anchors và hiển thị loại renderer, số texture, số entity cùng cảnh báo asset. Xem thêm `docs/MAP_CREATION_GUIDE.md` và `docs/ASSET_MANIFEST.md`.
