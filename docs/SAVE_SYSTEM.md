# Local Auto-save · Phase 0.4

Database chuyen-xom-nho dùng version 1 và object store saves. Khóa main chứa bản chính, backup chứa bản hợp lệ trước đó. SaveRecord gồm saveId, schemaVersion, revision, savedAt và snapshot v1. Menu lấy metadata từ snapshot.

SaveRepository mở native IndexedDB, validate snapshot qua readSnapshot của Phase 0.3 và cập nhật main/backup trong cùng transaction. Main lỗi được giữ đến lần ghi thành công, backup tốt được giữ nguyên khi main không qua validation. Schema mới hơn chặn ghi. Điểm mở rộng migration nằm ở readSnapshot.

AutoSaveManager là singleton cấp ứng dụng. React effect quản lý một timer 10 giây, subscription scene/map/session và visibilitychange/pagehide. Cleanup tháo timer và subscription. Một lần ghi đang chạy sẽ gộp yêu cầu mới, sau khi hoàn tất lấy snapshot mới nhất. Chỉ ghi khi cặp saveId/revision thay đổi, chỉ đánh dấu saved sau transaction complete. Export yêu cầu scene đồng bộ qua EventBus sẵn có. Snapshot trong transition vẫn dùng cặp map/vị trí nhất quán.

Mỗi transaction đọc main và so với bản ghi đã thấy lần gần nhất. Nếu tab khác đã sửa hoặc xóa bản chính, transaction abort và UI báo lỗi. Người chơi tải lại để nhận bản mới. Khi thay phiên, hàng đợi hoàn tất bản đang chạy rồi ghi phiên mới nhất.

Ghi lỗi được thử lại ở chu kỳ 10 giây, tối đa ba lỗi liên tiếp. Lỗi mở database hoặc dữ liệu không thể phục hồi khóa ghi trong phiên tải trang đó. Game vẫn dùng bộ nhớ. UI luôn hiển thị lỗi. Hiện lựa chọn trò chơi mới trong tình huống này chạy trong bộ nhớ, cần xử lý dữ liệu hỏng trước khi lưu lại được.

Chơi và lưu tiếp khi tài nguyên đã tải và mạng bị ngắt dùng hoàn toàn local. Tải lại website ngoại tuyến phụ thuộc cache trình duyệt. IndexedDB bất đồng bộ ở pagehide là best-effort. Bản ghi thành công gần nhất là điểm khôi phục sau khi đóng đột ngột.

Các giới hạn hiện tại gồm chưa có nút sửa/xóa dữ liệu lỗi, chưa có export file trong UI, chưa có kiểm thử quota/upgrade blocked và chưa benchmark dài hạn. Cloud Save về sau có thể dùng SaveRepository làm đầu vào, cần thêm định danh thiết bị và chính sách giải quyết xung đột revision.

Đã kiểm tra Edge với IndexedDB thật cho tạo mới, autosave sau di chuyển, reload/tiếp tục, về menu, đóng/mở tab, main lỗi dùng backup, cả hai lỗi và schema mới hơn. Chưa kiểm chứng đầy đủ multi-tab, thay phiên khi transaction treo, mất mạng, portal persistence và lỗi quota.Khi cả hai bản không hợp lệ, xác nhận Trò chơi mới mở lại quyền ghi cho repository. Schema tương lai vẫn khóa ghi.

Phase 0.5 sửa cleanup khi open IndexedDB bị blocked, xử lý abort read và synchronous write exception. Bảo vệ schema tương lai ở cả record và snapshot của main/backup. Đã thử repository độc lập phát hiện stale writer, lỗi quota giả lập, map B qua reload và autosave khi ngắt mạng trong Edge. Pause dừng physics và movement, timer autosave vẫn hoạt động. Kiểm thử quota là fault injection, chưa tạo đầy ổ đĩa thật.
