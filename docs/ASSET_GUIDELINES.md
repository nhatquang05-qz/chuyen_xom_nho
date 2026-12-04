# Quy chuẩn Asset — Chuyện Xóm Nhỏ

## 1. Cấu trúc thư mục

Tất cả tài nguyên tĩnh đặt trong `frontend/public/assets/`:

```text
frontend/public/assets/
├── characters/
│   ├── player/
│   └── npcs/
├── animals/
├── trees/
├── plants/
├── buildings/
├── decorations/
├── tilesets/
├── maps/
│   ├── yard/
│   ├── house/
│   ├── canal/
│   ├── orchard/
│   └── village/
├── items/
├── tools/
├── portraits/
├── effects/
├── audio/
│   ├── music/
│   ├── ambient/
│   └── sfx/
├── ui/
└── test/
```

## 2. Quy tắc đặt tên

- Chữ thường, ASCII không dấu tiếng Việt, dùng `snake_case`, không khoảng trắng.
- Key trong `AssetRegistry` phải ổn định và duy nhất (ví dụ: `tree_chuoi`, `yard_background`, `player_walk`).
- Mẫu tên file khuyến nghị: `<nhom>_<doi_tuong>_<trang_thai>.<ext>`:
  - `player_idle.png`, `player_walk.png`, `player_run.png`
  - `tree_chuoi.png`, `tree_xoai_ripe.png`, `tree_xoai_harvested.png`
  - `animal_ga_mai.png`, `building_nha_ngoai.png`
  - `yard_background.png`, `yard_foreground.png`, `yard_map.json`

## 3. Thông số Pixel Art

- Logical viewport: `640 × 360`.
- Base tile: `16 × 16`.
- Player placeholder hiện tại: `16 × 24` (physics body ở chân `10 × 6`, giữ nguyên để tương thích save).
- Player chính thức dự kiến (Phase 1.1+): `32 × 48`, origin `(0.5, 1)`, physics body ở chân tách riêng khỏi kích thước sprite (`playerConfig.sprite.officialTarget`).
- Xuất PNG có alpha transparency khi cần, lọc nearest-neighbor (`pixelArt: true`, `antialias: false`, `roundPixels: true`), không tự ý kéo giãn sai tỷ lệ.

## 4. Quy chuẩn Sprite Sheet & Animation

- Tất cả frame trong cùng một sprite sheet phải có kích thước đồng nhất (`frameWidth × frameHeight`).
- Thứ tự hàng theo hướng cố định:
  - Hàng 0: `down`
  - Hàng 1: `left`
  - Hàng 2: `right`
  - Hàng 3: `up`
- Mỗi cột là một frame nối tiếp trong chu kỳ animation.
- Căn chân nhân vật tại cùng một điểm giữa cạnh dưới `(0.5, 1)`.
- Khai báo `frameWidth`, `frameHeight`, `frameCount` và `animations` trong `AssetRegistry` (hoặc tạo qua `buildDirectionalAnimations`), không hardcode frame count rải rác trong scene.
- Các trạng thái chuẩn đã định nghĩa sẵn: `idle`, `walk`, `run`, `interact`, `sit`, `fishing`.

## 5. Collision, Depth & Nguồn gốc Asset

- Dữ liệu va chạm tách biệt hoàn toàn khỏi hình ảnh PNG; không suy luận collision theo màu pixel.
- Chỉ đặt collision ở phần tiếp đất (thân cây, chân tường, bờ kênh). Tán cây và mái hiên cho phép nhân vật đi phía sau.
- Sắp xếp depth theo Y tại điểm chân (`depth = Math.round(y + depthAnchor)`). Mái hiên hoặc tán che cố định tách thành `foreground`.
- Khi sử dụng tài nguyên ngoài, bắt buộc ghi rõ nguồn, tác giả, giấy phép và yêu cầu ghi công cạnh asset trước khi đưa vào kho.
