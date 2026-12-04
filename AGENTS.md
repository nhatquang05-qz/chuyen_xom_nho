# Làm việc trên Chuyện Xóm Nhỏ

- Đọc README và docs/ROADMAP.md trước khi mở rộng phạm vi. Chỉ triển khai phase người dùng yêu cầu.
- React quản lý UI. Mọi cập nhật theo frame, rendering, physics, camera và animation thuộc Phaser. Chia sẻ thay đổi trạng thái qua EventBus.
- Dùng ID ổn định và cấu hình dữ liệu cho map. Chỉ giữ map hiện tại hoạt động. Gỡ listener của scene ở SHUTDOWN và listener của component khi unmount. Dùng game loop hoặc hệ thống thời gian của scene cho mô phỏng.
- Giữ frontend chạy được độc lập với backend. GET /api/health phải trả được kết quả khi MySQL chưa cấu hình. Đặt secrets trong môi trường cục bộ.
- Kiểm tra nguồn và quyền sử dụng asset. Tôn trọng nhịp chơi thư giãn và bối cảnh Nam Bộ.
- Cài dependencies từ root qua npm workspaces, cập nhật lockfile cùng manifest. Chạy typecheck, build và kiểm tra health sau thay đổi nền tảng. Với thay đổi vòng đời, thử chuyển cảnh nhiều lần trong React StrictMode.
- Cập nhật docs/DEVELOPMENT_LOG.md khi có thay đổi phạm vi hoặc hạn chế đáng lưu ý.
