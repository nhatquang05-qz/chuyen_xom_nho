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
