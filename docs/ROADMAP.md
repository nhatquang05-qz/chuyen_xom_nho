# Lộ trình

| Giai đoạn | Phạm vi | Điều kiện nghiệm thu |
| --- | --- | --- |
| 0.1 · Nền dự án | Đã dựng React, Phaser, API health và hai workspace | Bootstrap, build và health độc lập MySQL |
| 0.2 · Phaser Engine Foundation | Đã dựng Test World hai map, input, player, camera, collision, depth, portal và debug | Chơi thử bằng bàn phím, chuyển map hai chiều, kiểm tra camera và lifecycle |
| 0.3 · Game State Management | Đã dựng store, vòng đời trò chơi mới/tiếp tục, HUD và snapshot v1 trong bộ nhớ | Bắt đầu phiên, về menu, tiếp tục và khôi phục snapshot trong bộ nhớ, xác nhận UI chỉ nhận thay đổi cần thiết |
| 0.4 · Local Auto-save | Đề xuất adapter IndexedDB và gom thay đổi theo revision | Tải lại đúng phiên, xử lý lỗi ghi và tránh bản ghi cũ ghi đè revision mới |

Phase 0.4 đã bổ sung IndexedDB và autosave. Xem [Save System](./SAVE_SYSTEM.md) trong docs để biết lifecycle, recovery và giới hạn hiện tại.

| 0.5 | Backend/save API foundation, shared validator, migration và service | Đã build/test fixture, chờ integration MySQL thật |
| 0.6 | Asset Pipeline & Map Renderer (AssetRegistry, AssetManager, AnimationRegistry, MapValidator, 4 Map Renderers ưu tiên Hybrid, F2 debug & demo fixtures) | Đã build, typecheck, 13 unit tests và kiểm thử trình duyệt cả 4 renderer |
| 1.1 | Tích hợp nhân vật chính Bé (`player_idle`, `player_walk`, `player_run` 32 × 48 px, foot anchor (16, 46), đồng bộ animation 4 hướng, giữ nguyên physics/save) | Đã build, typecheck, 14 unit tests và kiểm thử trình duyệt idle/walk/run, chuyển map hai chiều và lưu/tiếp tục |
| 1.2 | Animation Polish (kiểm toán 12 animation, state machine sau va chạm trên `WORLD_STEP`, hysteresis 8→4 hướng, chống chạy tại chỗ & trượt chéo theo `timeScale`, F2 Animation Inspector & preview F3/F4) | Đã build, typecheck, 17 unit tests và kiểm thử trình duyệt đầy đủ va chạm, trượt chéo, preview, pause/resume, chuyển map và khôi phục IndexedDB |
