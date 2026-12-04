# Kiến trúc Phase 0.1

React giữ menu, nút điều hướng và tên cảnh. GameContainer đăng ký EventBus trước khi mount Phaser và trả lại hàm dọn dẹp khi unmount. mountGame chờ tín hiệu DESTROY của instance cũ trước khi tạo instance kế tiếp. Cặp sự kiện open-world và open-menu là yêu cầu chuyển cảnh. Cặp world và menu xác nhận cảnh đích đã sẵn sàng.

BootScene chuyển sang PreloadScene, điểm nạp tài nguyên chung về sau. MainMenuScene vẽ minh họa bằng một đối tượng Graphics. WorldScene nhận mapId và đọc định nghĩa trong game/data/maps.ts. scene.start dừng cảnh nguồn. Mỗi cảnh gỡ listener bên ngoài Phaser ở SHUTDOWN. Đối tượng hiển thị và tween do cảnh sở hữu. Khi bổ sung tilemap, chuyển map bằng cách khởi động lại WorldScene với mapId mới, nạp tài nguyên theo map và giải phóng texture riêng sau khi hết người dùng.

Phaser điều khiển camera, render và animation trong một game loop, mục tiêu 60 FPS. Khung logic 640 × 360 dùng FIT và pixelArt. Khi thêm vật lý, dùng hệ vật lý trong Phaser. UI chỉ nhận sự kiện thay đổi trạng thái có ý nghĩa.

Frontend chạy độc lập với API. Bước lưu trữ sau này sẽ chụp snapshot có phiên bản gồm mapId, vị trí, tiến độ tại các mốc gameplay. Đặt adapter IndexedDB ở frontend/src/services, gom các thay đổi trước khi ghi. Bản lưu cục bộ là đầu vào cho đồng bộ cloud khi có mạng. Tải lại trang khi mất mạng còn cần chiến lược cache app shell và tài nguyên.

Backend dùng Express, router health chỉ báo tiến trình đang phục vụ HTTP. Cấu hình MySQL được đọc khi getPool được gọi lần đầu. CORS lấy một origin từ môi trường. Middleware cuối chuỗi xử lý lỗi và giữ chi tiết lỗi phía server.
