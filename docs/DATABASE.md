# Database foundation · Phase 0.5

Dùng MySQL 8.0.16+ để thực thi JSON, CHECK constraint và biểu thức mặc định UTC. Tạo database qua tài khoản quản trị được cấp quyền.

```sql
CREATE DATABASE chuyen_xom_nho CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Giữ biến MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE từ phiên bản trước. Cấu hình trong backend/.env, dựa trên .env.example. PORT mặc định 3001. NODE_ENV nhận development/test/production. BODY_LIMIT_KB mặc định 1024. Pool dùng utf8mb4, timezone Z, timeout kết nối 3 giây và đóng khi tiến trình nhận SIGINT/SIGTERM.

Chạy npm run db:status rồi npm run db:migrate từ root. Runner dùng advisory lock, checksum SHA-256 và bảng schema_migrations với name/checksum/completed/applied_at. Mỗi migration là một DDL statement. Ghi dấu incomplete trước khi chạy. Khi DDL lỗi, lần chạy tiếp theo yêu cầu kiểm tra thủ công cấu trúc bảng và hoàn tất hoặc sửa dấu migration bằng quy trình vận hành. DDL có thể đã commit một phần. Không chạy migration khi npm run dev. Runner chặn NODE_ENV=production.

| Bảng | Dữ liệu |
| --- | --- |
| users | ID, username/email unique, password_hash, created_at/updated_at UTC |
| game_saves | Owner FK, save ID, slot, schema/local revision, server version, JSON snapshot và timestamps. Unique owner/slot |
| game_save_backups | FK save, schema/revision/server version, JSON snapshot, created_at, index save/version |

Repository nhận user ID do lớp gọi tin cậy cấp. Lock owner và save trong transaction để serialize tạo slot. Update kiểm tra expected server version và stale revision trong cùng save ID, tạo backup, giữ tối đa ba bản rồi cập nhật main. Restore backup cũng tạo backup main và tăng server version. Khi lỗi, rollback cả backup lẫn update.

Máy thực thi hiện chưa có database test được cấu hình. Migration, foreign key, retention và locking chưa được xác minh trên MySQL thật. Test fixture mô phỏng lỗi backup để kiểm tra repository gọi rollback/release.
