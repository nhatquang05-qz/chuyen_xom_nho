# Quy chuẩn asset đề xuất

- Dùng tile nền 16 × 16 px. Nhân vật khởi điểm 16 × 32 px. Công trình và tán cây có thể chiếm nhiều ô. Kiểm tra ở độ phân giải logic 640 × 360.
- Xuất PNG trong suốt, lọc nearest-neighbor, tọa độ nguyên. Đặt tên chữ thường ASCII theo mẫu nhóm_đối-tượng_trạng-thái, dùng gạch dưới giữa các từ, ví dụ character_be_na_walk.png và tree_dua.png.
- Sprite sheet của cùng nhân vật dùng frame bằng nhau, căn chân tại giữa cạnh dưới. Mỗi hàng một hướng theo thứ tự xuống, trái, phải, lên. Mỗi cột là bước tiếp theo. Ghi kích thước frame, thứ tự và tốc độ trong dữ liệu animation.
- Mỗi tilemap có ID ổn định. Tách lớp đất, chi tiết nền, vật cản, lớp phủ và lớp object chứa điểm xuất hiện hoặc cửa chuyển map. Lưu tọa độ gốc theo pixel.
- Chỉ đặt collision ở phần tiếp đất của thân cây, chân tường và bờ nước. Kiểm tra đi vòng sau cây và qua cửa. Sắp xếp vật thể và nhân vật theo tọa độ Y tại chân. Nền luôn thấp hơn, phần mái che có thể ở lớp phủ.
- Đặt file đúng nhóm trong frontend/public/assets. Khi nhập tài nguyên ngoài, ghi giấy phép và liên kết gốc cạnh asset. Phase 0.1 dùng placeholder tự vẽ bằng code.
