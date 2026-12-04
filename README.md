# Chuyện Xóm Nhỏ

Nền tảng cho một Cozy RPG pixel art lấy bối cảnh quê ngoại miền Tây Nam Bộ. Ở phiên bản 0.2, chọn **Bắt đầu** để vào Sân nhà ngoại (map A). Đi về bên phải theo đường đất và bước vào ô **LỐI** để sang Bờ kênh (map B). Cổng về nằm bên trái điểm đến.

Dùng WASD hoặc phím mũi tên để đi, giữ Shift để chạy, giữ E ở biển báo để thử sự kiện tương tác. Escape trở về menu. Trong chế độ phát triển, F2 bật/tắt overlay chẩn đoán và khung va chạm.

## Chạy trên Windows PowerShell

Dùng Node.js 22.12+ hoặc Node.js 24 LTS cùng npm. Từ thư mục gốc chạy từng lệnh sau.

```powershell
npm.cmd ci
npm.cmd run dev
```

Mở http://localhost:5173 để xem game. API mặc định dùng cổng 3001. Có thể chạy riêng bằng `npm.cmd run dev:frontend` hoặc `npm.cmd run dev:backend`. Dừng máy chủ bằng Ctrl+C. Lệnh `npm.cmd install` dùng khi cập nhật dependency trong workspaces.

## Cấu hình backend

Để thay đổi cổng hoặc origin, sao chép `backend/.env.example` thành `backend/.env` rồi sửa giá trị. Origin phải khớp địa chỉ mở frontend. Các biến MYSQL_* dành cho lớp truy cập dữ liệu sau này. Endpoint health hoạt động ngay với cấu hình mặc định.

## Kiểm tra

```powershell
npm.cmd run typecheck
npm.cmd run build
# Khi API đang chạy
Invoke-RestMethod http://localhost:3001/api/health
```

Health trả về JSON `{"status":"ok"}`. Kết quả build nằm trong `frontend/dist` và `backend/dist`. Để kiểm tra các bản build, chạy `npm.cmd run preview -w frontend` và `npm.cmd start -w backend` trong hai terminal sau khi dừng máy chủ phát triển.

## Cấu trúc

```text
frontend/
  public/assets/
    characters/ npcs/ animals/ trees/ plants/ buildings/ decorations/
    tilesets/ maps/ items/ tools/ portraits/ effects/ audio/ ui/
  src/
    game/
      config/ core/ scenes/ entities/ systems/ managers/
      interactions/ data/ events/ types/ utils/
    components/ pages/ hooks/ stores/ services/ styles/ types/
    main.tsx
  index.html  vite.config.ts  tsconfig.json  package.json
backend/
  src/
    config/ controllers/ services/ routes/ models/ middlewares/ utils/ types/
    server.ts
  database/migrations/  database/seeds/
  .env.example  tsconfig.json  package.json
docs/  tests/
AGENTS.md  README.md  .gitignore  package.json  package-lock.json
```

Các thư mục dự phòng dùng .gitkeep để có mặt trong bản clone. Đọc [kiến trúc](docs/ARCHITECTURE.md), [thiết kế game](docs/GAME_DESIGN.md), [định hướng mỹ thuật](docs/ART_DIRECTION.md), [quy chuẩn asset](docs/ASSET_GUIDELINES.md), [lộ trình](docs/ROADMAP.md) và [nhật ký](docs/DEVELOPMENT_LOG.md).
