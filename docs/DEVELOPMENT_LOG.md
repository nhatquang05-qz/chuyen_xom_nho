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
