# Asset Manifest — Chuyện Xóm Nhỏ

Tài liệu này mô tả các asset đang có ở Phase 0.6 và danh sách quy ước asset chính thức cần chuẩn bị từ Phase 1.1 trở đi.

## 1. Assets hiện có (Phase 1.1)

| Asset Key | Loại | Nhóm | Đường dẫn (`frontend/public/assets/`) | Kích thước / Frame | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| `player_idle` | `spritesheet` | `shared` | `characters/player/player_idle.png` | 32 × 48 (2 cột × 4 hàng, 2 FPS) | Hàng: down/left/right/up; foot anchor (16, 46) |
| `player_walk` | `spritesheet` | `shared` | `characters/player/player_walk.png` | 32 × 48 (6 cột × 4 hàng, 8 FPS) | Hàng: down/left/right/up; foot anchor (16, 46) |
| `player_run` | `spritesheet` | `shared` | `characters/player/player_run.png` | 32 × 48 (6 cột × 4 hàng, 12 FPS) | Hàng: down/left/right/up; foot anchor (16, 46) |
| `player-pattern` | `json` | `shared` | `characters/test_player.json` | 16 × 24 (sinh texture) | Fallback placeholder khi spritesheet không tải được |
| `test_bg_background` | `image` | `test` | `test/test_bg_background.png` | 640 × 360 | Fixture Background Renderer |
| `test_bg_foreground` | `image` | `test` | `test/test_bg_foreground.png` | 640 × 360 | Fixture foreground overhang |
| `test_tileset` | `image` | `test` | `test/test_tileset.png` | 64 × 16 (tile 16 × 16) | Fixture Tiled tileset (4 tile) |
| `test_tiled_map` | `tilemapTiledJSON` | `test` | `test/test_tiled_map.json` | 40 × 23 tiles (640 × 368) | Fixture Tiled JSON 1.10 |
| `test_hybrid_bg` | `image` | `test` | `test/test_hybrid_bg.png` | 768 × 512 | Fixture Hybrid background |
| `test_hybrid_fg` | `image` | `test` | `test/test_hybrid_fg.png` | 768 × 512 | Fixture Hybrid foreground |
| `test_tree_chuoi` | `image` | `test` | `test/test_tree_chuoi.png` | 48 × 64 | Fixture cây chuối test depth |
| `test_post_sign` | `image` | `test` | `test/test_post_sign.png` | 16 × 24 | Fixture biển báo tương tác |

## 2. Danh sách Assets chính thức dự kiến cho Phase 1.1 (Sân nhà ngoại & Bờ kênh)

| Asset Key | Loại | Nhóm | Đường dẫn dự kiến | Kích thước / Frame | Quy ước |
| --- | --- | --- | --- | --- | --- |
| `player_idle` | `spritesheet` | `shared` | `characters/player/player_idle.png` | 32 × 48 (4 hàng × 2-4 cột) | Hàng: down, left, right, up; origin (0.5, 1) |
| `player_walk` | `spritesheet` | `shared` | `characters/player/player_walk.png` | 32 × 48 (4 hàng × 4-6 cột) | Chân căn giữa cạnh dưới |
| `player_run` | `spritesheet` | `shared` | `characters/player/player_run.png` | 32 × 48 (4 hàng × 6 cột) | Cùng tỷ lệ với walk |
| `yard_background` | `image` | `map` | `maps/yard/yard_background.png` | 1024 × 768 | Khớp kích thước logic `yard` để giữ save |
| `yard_foreground` | `image` | `map` | `maps/yard/yard_foreground.png` | 1024 × 768 | Mái hiên nhà ngoại, PNG trong suốt |
| `canal_background` | `image` | `map` | `maps/canal/canal_background.png` | 768 × 512 | Khớp kích thước logic `canal` để giữ save |
| `canal_foreground` | `image` | `map` | `maps/canal/canal_foreground.png` | 768 × 512 | Tán cây / cầu che phía trên |
| `building_nha_ngoai` | `image` | `map` | `buildings/building_nha_ngoai.png` | Bội số 16 px (vd. 192 × 144) | Collision chỉ ở chân tường |
| `tree_chuoi` | `image` | `map` | `trees/tree_chuoi.png` | 48 × 64 | Collision thân cây, origin (0.5, 1) |
| `tree_dua` | `image` | `map` | `trees/tree_dua.png` | 64 × 112 | Tán cao, collision ở gốc |
| `tree_xoai_ripe` | `image` | `map` | `trees/tree_xoai_ripe.png` | 80 × 96 | Trạng thái có trái |
| `tree_xoai_harvested` | `image` | `map` | `trees/tree_xoai_harvested.png` | 80 × 96 | Trạng thái sau thu hoạch |
| `prop_lu_nuoc` | `image` | `map` | `decorations/prop_lu_nuoc.png` | 32 × 32 | Lu nước sân nhà ngoại |
| `prop_bien_bao` | `image` | `map` | `decorations/prop_bien_bao.png` | 16 × 32 | Biển chỉ đường tương tác |
| `animal_ga_mai` | `spritesheet` | `map` | `animals/animal_ga_mai.png` | 24 × 24 (4 hàng × 4 cột) | Dùng cho phase NPC/Animal sau này |
| `sfx_footstep_dirt` | `audio` | `optional` | `audio/sfx/sfx_footstep_dirt.ogg` | Audio | Tải tùy chọn khi mở audio |
| `ambient_village_day` | `audio` | `optional` | `audio/ambient/ambient_village_day.ogg` | Audio | Tiếng chim, gió miền Tây |

## 3. Ghi chú tương thích

- Khi nâng cấp `yard` và `canal` từ `placeholder` sang `hybrid` ở Phase 1.1, cần giữ nguyên `width`, `height` (`1024 × 768` và `768 × 512`) cùng vùng lối đi/spawn chính để các bản lưu cũ tiếp tục hoạt động an toàn qua `safeRestore`.
- Mọi asset mới đưa vào kho cần bổ sung dòng tương ứng trong bảng trên và đăng ký tại `frontend/src/game/assets/AssetRegistry.ts`.
