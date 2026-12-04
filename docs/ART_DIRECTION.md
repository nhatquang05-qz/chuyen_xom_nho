# Định hướng Mỹ thuật — Miền Quê Nam Bộ

## 1. Phong cách & Góc nhìn

- **Phong cách**: Detailed Cozy Pixel Art — ấm áp, mộc mạc, gần gũi với thiên nhiên miền Tây Nam Bộ. Không chuyển sang vector, isometric hoặc 3D.
- **Góc nhìn**: Top-down 3/4 cho toàn bộ thế giới chơi (`WorldScene`). Màn hình mở đầu (`MainMenuScene`) giữ bố cục ngang dạng bưu thiếp.
- **Nguồn sáng**: Cố định từ phía trên bên trái (top-left). Bóng cây, bóng mái hiên và mảng tối dưới chân tường đổ đồng nhất về phía dưới bên phải.

## 2. Bảng màu & Dấu mốc thị giác

- Màu chủ đạo:
  - Xanh lá lúa và xanh tàu chuối cho vườn cây.
  - Xanh xám nước kênh có vệt sáng nhẹ.
  - Vàng rơm và vàng đất nện cho sân nhà, lối đi.
  - Nâu gỗ, nâu ngói ấm cho hàng rào, nhà ngoại và cầu gỗ.
- Phân biệt rõ lối đi với nền cỏ bằng mép đất và độ sáng.
- Giữ viền và tương phản của nhân vật đủ rõ để dễ đọc trên cả nền cỏ, nền đất lẫn bóng râm dưới tán cây.
- Mái nhà thấp, hàng dừa, bụi chuối, sân đất và bến nước là các dấu mốc định hướng tự nhiên cho người chơi.

## 3. Hiện trạng Phase 0.6

- Hai map `yard` và `canal` giữ nguyên placeholder dựng bằng Phaser để bảo toàn tương thích save cũ.
- Thư mục `frontend/public/assets/test/` chứa bộ fixture pixel art tự tạo tối giản (PNG + Tiled JSON) phục vụ kiểm thử 3 renderer mới (`background`, `tiled`, `hybrid`) mà chưa phải đồ họa chính thức.
- Mọi asset chính thức ở các phase tiếp theo cần tuân thủ `docs/ASSET_GUIDELINES.md` và `docs/ASSET_MANIFEST.md`, đồng thời ghi rõ nguồn và giấy phép.
