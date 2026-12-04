# Save API foundation

GET /api/health giữ response {"status":"ok"}, không truy cập database. GET /api/ready truy vấn SELECT 1 và trả success/data hoặc HTTP 503 với DATABASE_UNAVAILABLE. Mỗi response có X-Request-ID.

| Contract tương lai | Dữ liệu |
| --- | --- |
| GET /api/v1/saves | Metadata các slot thuộc principal |
| GET /api/v1/saves/:slot | Snapshot và serverVersion |
| PUT /api/v1/saves/:slot | Body gồm expectedServerVersion và snapshot. Version 0 tạo mới |
| GET /api/v1/saves/:slot/backups | ID và metadata backup |
| POST /api/v1/saves/:slot/restore | Body gồm expectedServerVersion và backupId |

Toàn bộ /api/v1/saves hiện trả 401 AUTHENTICATION_REQUIRED. Controller save sẽ được gắn sau khi authentication cung cấp principal đáng tin cậy. Service hiện nhận userId từ lớp gọi, tuyệt đối không lấy từ body/query/header làm danh tính.

Response thành công dùng {"success":true,"data":{}}. Lỗi dùng {"success":false,"error":{"code":"SAVE_CONFLICT","message":"Save version conflict"}}. Error code gồm VALIDATION_ERROR, UNSUPPORTED_SCHEMA_VERSION, SAVE_NOT_FOUND, SAVE_CONFLICT, DATABASE_UNAVAILABLE, PAYLOAD_TOO_LARGE và INTERNAL_SERVER_ERROR.

HTTP body giới hạn BODY_LIMIT_KB, mặc định 1 MB. POST/PUT/PATCH yêu cầu application/json. Malformed JSON trả 400, body quá lớn trả 413, media type sai trả 415. CORS lấy từ môi trường. Chi tiết database, stack trace và snapshot không trả trong lỗi HTTP.

Local revision theo dõi dữ liệu gameplay. Server version do database tăng sau mỗi write hoặc restore. Expected version sai gây conflict. Các kiểu Snapshot và readSnapshot được dùng chung ở shared/ giữa frontend và backend.

Frontend có apiStatus('health' | 'ready') tại services/api.ts, VITE_API_URL mặc định http://localhost:3001, timeout 4 giây, không tự retry. Local autosave tiếp tục chỉ dùng IndexedDB.
