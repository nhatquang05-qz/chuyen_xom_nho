# Nhật ký phát triển

## 05/12/2026 · Phase 0.1

Đã dựng hai npm workspace, menu React, bốn scene Phaser, EventBus và vòng đời game. Màn hình chính dùng một minh họa placeholder. Cảnh sân nhà đọc cấu hình map, hiển thị lưới và tween kiểm tra game loop.

Đã cấu hình Express, CORS, xử lý lỗi, biến môi trường và MySQL pool khởi tạo theo nhu cầu. Đã kiểm tra type-check, build và health với cổng MySQL không phục vụ kết nối.

Trên Edge, đã chuyển từ menu vào sân nhà rồi quay lại tám lượt ở hai viewport rộng 1280 px và 390 px. Mỗi lần đo chỉ có một canvas logic 640 × 360, tỷ lệ hiển thị được giữ và trình duyệt không báo lỗi JavaScript. Health trả HTTP 200 ở cả chế độ dev và bản build backend.

Vite cảnh báo bundle frontend vượt 500 kB sau minify do đóng gói engine. 60 FPS là mục tiêu, chưa có benchmark thiết bị. Nội dung gameplay, lưu tiến độ và tải lại ngoại tuyến thuộc giai đoạn sau. Phase 0.2 đề xuất một sân nhà có thể đi bộ và kiểm tra va chạm.

## 05/12/2026 · Phase 0.2

Hai map thử độc lập dùng chung WorldScene. Đã bổ sung input tập trung, player tám hướng với body ở chân, camera bám có giới hạn, depth theo Y, interaction zones, portal hai chiều, typed EventBus và công cụ F2. Cài đặt ở menu hiện thông báo placeholder. Các cấu hình tốc độ, kích thước và zoom nằm trong game/config/engine.ts.

Đã chạy Edge trên bản dev. Đã kiểm tra tám hướng, độ lớn vận tốc 90/145 px/s, trạng thái idle, va chạm hàng rào, thứ tự vẽ trước/sau cây, bốn cạnh và bốn góc của cả hai map. Nhấn/nhả E phát đúng hai sự kiện. F2 bật/tắt overlay và physics debug. Đã sửa trường hợp nhấn và nhả phím trong cùng frame làm mất cạnh nhấn.

Bốn vòng A → B → A qua cổng giữ một game, một body động, bốn body tĩnh và một collider trên mỗi map. Số entity là sáu ở A và năm ở B. Số listener shutdown và số key capture giữ ổn định. Ba lần unmount/mount React liên tiếp đều vào lại world được, mỗi lần chỉ có một canvas. Lần unmount cuối giải phóng canvas. Đã kiểm tra viewport rộng 390 và 1400 px, đường lui khi asset trả 404, map/spawn sai, spawn nằm trong portal và Canvas fallback khi tắt WebGL.

Renderer hiện dùng placeholder, Tiled/ảnh nền/hybrid mới có kiểu dữ liệu. Test World dùng bàn phím. Kích thước bundle vẫn vượt ngưỡng cảnh báo của Vite. Chưa đo heap dài hạn hoặc benchmark 60 FPS trên thiết bị thật. Phase 0.3 đề xuất quản lý trạng thái phiên trong bộ nhớ.

Type-check và build cả hai workspace thành công. Đã mở bản build production bằng WebGL trên Edge, vào world và quay về menu bằng Escape. API health trả {"status":"ok"}. Bundle JavaScript sau gzip khoảng 408 kB.

## 05/12/2026 · Phase 0.3

GameStateStore giữ snapshot v1 trong bộ nhớ. Mỗi lần tạo mới có ID riêng. Menu yêu cầu xác nhận khi thay phiên, cho tiếp tục tại vị trí chân và hướng nhìn đã lưu. HUD hiển thị tên, năng lượng, ngày giờ, tiền và map. F2 hiển thị thêm ID phiên, revision và schema version. Vùng tương tác hiện có ghi nhận biển báo theo ID của map.

Đã chạy bốn nhóm test bằng Node test runner và tsx cho mặc định, validation, revision, subscription, snapshot độc lập và restore. Trên Edge đã kiểm tra hai vòng Sân nhà ngoại → Bờ kênh → Sân nhà ngoại, chụp cả lúc fade out và sau khi đến. Bốn lượt chuyển giữ một Phaser instance và số subscription ổn định. Kiểm tra thêm khi React unmount/mount cho thấy chỉ còn một canvas và một subscriber HUD sau khi vào lại world.

Đã kiểm tra export trong lúc đi, vị trí khi dừng, giữ hướng khi tiếp tục, hủy và chấp nhận xác nhận trò chơi mới, ghi nhận tương tác biển báo và dữ liệu mặc định sau reset. HUD không render thêm trong phép đo lúc đi liên tục và dừng trên cùng map. Đã thử tọa độ trong hàng rào, trong thân cây, ngoài biên, map ID lạ và điểm nằm trong portal. Điểm không an toàn dùng entry. Khôi phục trong portal giữ nguyên map. Reload tab vô hiệu hóa nút Tiếp tục.

Build và type-check thành công cho frontend/backend. Health trả HTTP 200. Vite cảnh báo chunk JavaScript khoảng 1,46 MB sau minify, 411 kB sau gzip. Chưa benchmark bộ nhớ dài hạn. Phase 0.4 đề xuất Local Auto-save qua IndexedDB. Mô tả hợp đồng trạng thái và snapshot mẫu nằm trong GAME_STATE.md.

## 05/12/2026 · Phase 0.4

Đã bổ sung SaveRepository, AutoSaveManager, tích hợp loading/menu/status và debug metadata. Edge xác nhận tạo mới, autosave sau di chuyển, reload/tiếp tục, đóng/mở tab và recovery main hỏng. Cả hai bản hỏng và phiên bản mới hơn báo lỗi. Type-check, build và bốn test state đạt. Health trả status ok.

Chưa kiểm chứng toàn bộ ma trận concurrency, portal persistence, quota, upgrade blocked và hiệu năng dài hạn. Khi dữ liệu không thể phục hồi, trò chơi mới hiện chỉ chạy trong bộ nhớ do khóa ghi bảo vệ dữ liệu. Phase 0.4 cần bổ sung luồng xác nhận thay bản hỏng và hoàn tất ma trận kiểm thử trước khi nghiệm thu đầy đủ. Phase 0.5 đề xuất củng cố lưu trữ và quản lý trạng thái tạm dừng.
Đã bổ sung xác nhận Trò chơi mới để thay bản lỗi khi cả main và backup không hợp lệ. Luồng này chưa được kiểm chứng runtime.

## 05/12/2026 · Phase 0.5

Đã dựng app HTTP, readiness, request ID, body limit và lỗi chuẩn hóa. Migration gồm users, game_saves, game_save_backups và runner checksum/advisory lock. Repository dùng transaction, owner lock, optimistic server version và ba backup. Service validate bằng schema dùng chung với frontend. Save routes bị chặn 401 chờ authentication.

Tám test Node đạt gồm state, validator, HTTP parser/body limit, readiness lỗi, auth guard, service fixture stale/concurrent version và repository fixture rollback khi backup lỗi. Bản build backend chạy được, health 200, readiness 503 với cổng MySQL không khả dụng, save 401. Edge đạt map B qua reload, pause/resume tại chỗ, autosave sau ngắt mạng. Repository độc lập bắt stale writer, quota injection trả lỗi. Type-check/build đạt, bundle frontend vẫn có cảnh báo kích thước.

Chưa có MySQL test nên migration rerun, SQL retention, restore và transaction concurrency thật chưa được xác minh. Chưa chạy toàn bộ ma trận IndexedDB gồm upgrade blocked thật, quota thật, thay phiên khi write treo và nhiều tab UI đồng thời. Không có integration PASS cho các trường hợp này. Phase 0.6 đề xuất Asset Pipeline & Map Renderer.

## 05/12/2026 · Phase 0.6

Đã chuẩn hóa thư mục `frontend/public/assets/` (thêm `characters/player`, `characters/npcs`, `maps/*`, `audio/*`, `test`), xây dựng `AssetRegistry`, `AnimationRegistry`, `AssetManager`, `MapValidator` và tách kiến trúc render thành 4 renderer (`PlaceholderMapRenderer`, `BackgroundMapRenderer`, `TiledMapRenderer`, `HybridMapRenderer`) dùng chung `MapManager` và `WorldScene`. Đã tách metadata sprite/body trong `playerConfig` (giữ nguyên placeholder 16 × 24 để không ảnh hưởng save cũ, chuẩn bị target 32 × 48 cho Phase 1.1).

Đã tạo bộ fixture tự sinh tối giản trong `frontend/public/assets/test/` (PNG nền/foreground/cây chuối/biển báo/tileset + Tiled JSON) và 3 map thử nghiệm (`demo_background`, `demo_tiled`, `demo_hybrid`) giữ nguyên hoàn toàn `yard` và `canal`. F2 `DebugOverlay` hiển thị loại renderer, số texture, số entity, cảnh báo, khung collision, spawn, portal, interaction và depth anchor. Đã hoàn thiện tài liệu `MAP_CREATION_GUIDE.md`, `ASSET_MANIFEST.md` và cập nhật bộ docs.

Kết quả kiểm thử: `npm run typecheck` và `npm run build` đạt cho cả hai workspace; `npm run test` đạt 13/13 test (gồm 5 test mới cho `AssetRegistry`, `AnimationRegistry`, `MapValidator`, fixture PNG và Tiled JSON). Trên trình duyệt live tại `http://localhost:5175/`, đã kiểm tra cả 4 renderer (`yard [placeholder]`, `demo_background [background]`, `demo_tiled [tiled]`, `demo_hybrid [hybrid]`), F2 debug overlay, di chuyển trong `demo_hybrid`, giải phóng texture map cũ (số texture giảm từ 11 → 9 → 8 → 11), tạm dừng/tiếp tục và autosave + reload + Tiếp tục; 0 lỗi console và 0 request lỗi.

Hạn chế còn tồn tại: chưa kiểm thử runtime trường hợp 404 thiếu asset trực tiếp trên mạng thật trong trình duyệt (mới kiểm thử qua unit logic fallback), chưa kiểm thử benchmark 60 FPS dài hạn trên thiết bị cấu hình thấp, chưa kiểm thử lặp chuyển map >10 lượt để đo heap/listener dài hạn, và Tiled renderer hiện chưa hỗ trợ external tileset, infinite maps hoặc tile flipping. Bundle frontend vẫn vượt ngưỡng cảnh báo 500 kB của Vite do đóng gói Phaser. Phase 1.1 đề xuất thay đồ họa chính thức cho Sân nhà ngoại, Bờ kênh và sprite sheet nhân vật 32 × 48.
