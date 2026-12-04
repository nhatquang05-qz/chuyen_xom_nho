# Nhật ký phát triển

## 05/12/2026 · Phase 0.1

Đã dựng hai npm workspace, menu React, bốn scene Phaser, EventBus và vòng đời game. Màn hình chính dùng một minh họa placeholder. Cảnh sân nhà đọc cấu hình map, hiển thị lưới và tween kiểm tra game loop.

Đã cấu hình Express, CORS, xử lý lỗi, biến môi trường và MySQL pool khởi tạo theo nhu cầu. Đã kiểm tra type-check, build và health với cổng MySQL không phục vụ kết nối.

Trên Edge, đã chuyển từ menu vào sân nhà rồi quay lại tám lượt ở hai viewport rộng 1280 px và 390 px. Mỗi lần đo chỉ có một canvas logic 640 × 360, tỷ lệ hiển thị được giữ và trình duyệt không báo lỗi JavaScript. Health trả HTTP 200 ở cả chế độ dev và bản build backend.

Vite cảnh báo bundle frontend vượt 500 kB sau minify do đóng gói engine. 60 FPS là mục tiêu, chưa có benchmark thiết bị. Nội dung gameplay, lưu tiến độ và tải lại ngoại tuyến thuộc giai đoạn sau. Phase 0.2 đề xuất một sân nhà có thể đi bộ và kiểm tra va chạm.
