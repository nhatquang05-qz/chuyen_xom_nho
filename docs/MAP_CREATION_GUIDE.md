# Hướng dẫn Tạo Bản đồ Mới (Map Creation Guide)

Hướng dẫn từng bước tạo và chạy một bản đồ mới trong **Chuyện Xóm Nhỏ** bằng **Hybrid Map Renderer** (phương pháp ưu tiên cho bản đồ chính thức).

## Bước 1: Chuẩn bị ảnh nền PNG

1. Vẽ ảnh nền theo góc nhìn top-down 3/4, tỷ lệ pixel 1:1 khớp kích thước logic của map (ví dụ `768 × 512` hoặc `1024 × 768`, bội số của tile `16 × 16`).
2. Xuất file PNG không nén mờ, lọc nearest-neighbor. Nếu có phần mái hiên/tán che cố định phía trên nhân vật, tách thành một file PNG trong suốt riêng (`*_foreground.png`).
3. Lưu vào `frontend/public/assets/maps/<map_id>/`, ví dụ:
   - `frontend/public/assets/maps/orchard/orchard_background.png`
   - `frontend/public/assets/maps/orchard/orchard_foreground.png`
4. Lưu ý kích thước tối đa: tránh ảnh đơn vượt quá `MAX_TEXTURE_SIZE` của thiết bị (thường 4096 px); với map rất lớn, chia thành nhiều mảnh `backgroundImages` đặt theo tọa độ `(x, y)`.

## Bước 2: Thêm assets riêng (cây cối, nhà cửa, vật trang trí)

1. Xuất từng vật thể cần Y-sorting (cây chuối, cây xoài, biển báo, lu nước…) thành file PNG có nền trong suốt.
2. Căn chân vật thể ở chính giữa cạnh dưới `(origin: { x: 0.5, y: 1 })`.
3. Đặt đúng thư mục theo `docs/ASSET_GUIDELINES.md`, ví dụ `frontend/public/assets/trees/tree_chuoi.png`.

## Bước 3: Đăng ký asset trong AssetRegistry

Mở `frontend/src/game/assets/AssetRegistry.ts` và thêm mục mới vào `defaultAssets`:

```ts
{
  key: 'orchard_background',
  path: 'maps/orchard/orchard_background.png',
  type: 'image',
  group: 'map',
  category: 'maps',
  mapIds: ['orchard'],
  origin: { x: 0, y: 0 },
  expectedWidth: 768,
  expectedHeight: 512,
},
{
  key: 'tree_chuoi',
  path: 'trees/tree_chuoi.png',
  type: 'image',
  group: 'map',
  category: 'trees',
  mapIds: ['orchard'],
  origin: { x: 0.5, y: 1 },
  depthAnchor: -4,
  expectedWidth: 48,
  expectedHeight: 64,
},
```

- `AssetRegistry` tự động kiểm tra trùng key và đường dẫn không hợp lệ.
- Đường dẫn được phân giải qua `import.meta.env.BASE_URL` nên hoạt động đúng cả khi deploy dưới subpath.

## Bước 4: Khai báo map trong `maps.ts`

Mở `frontend/src/game/data/maps.ts` và khai báo một entry `WorldMap` với `surface.kind = 'hybrid'`:

```ts
orchard: {
  id: 'orchard',
  name: 'Vườn cây ăn trái',
  width: 768,
  height: 512,
  surface: {
    kind: 'hybrid',
    backgroundImages: [{ key: 'orchard_background', x: 0, y: 0 }],
    foregroundImages: [{ key: 'orchard_foreground', x: 0, y: 0 }],
    backgroundColor: 0xa6c478,
  },
  spawns: {
    entry: { x: 120, y: 260 },
  },
  collisions: [],
  decorations: [],
  objects: [],
  interactions: [],
  portals: [],
},
```

## Bước 5: Thêm collision

- **Va chạm tĩnh của map** (bờ kênh, hàng rào vẽ trên nền): thêm hình chữ nhật `{ x, y, width, height }` vào `map.collisions`.
- **Va chạm gắn theo vật thể** (chỉ ở thân cây, chân cột): khai báo `collision` tương đối theo `(x, y)` ngay trên từng phần tử trong `map.objects`:

```ts
{
  id: 'chuoi_01',
  assetKey: 'tree_chuoi',
  kind: 'static',
  x: 320,
  y: 240,
  origin: { x: 0.5, y: 1 },
  depthAnchor: -4,
  collision: { offsetX: -6, offsetY: -10, width: 12, height: 8 },
}
```

## Bước 6: Thêm spawn

- Luôn phải có spawn mặc định `entry`.
- Có thể thêm các spawn khác cho từng cửa vào (ví dụ `from_yard`, `from_canal`).
- Tọa độ spawn là **điểm chân nhân vật** theo pixel và phải nằm trong biên map, không đè lên bất kỳ vùng collision nào (`MapValidator` sẽ báo lỗi nếu vi phạm).

## Bước 7: Thêm portal

Thêm vùng chuyển map vào `map.portals`:

```ts
portals: [
  { id: 'to_yard', x: 16, y: 224, width: 40, height: 64, mapId: 'yard', spawn: 'entry', label: 'VỀ SÂN' },
],
```

`MapValidator` sẽ kiểm tra `mapId` đích và `spawn` đích có tồn tại hay không.

## Bước 8: Thêm interaction zone

Có hai cách khai báo vùng tương tác:
1. Vùng độc lập trong `map.interactions`: `{ id: 'orchard-sign', x: 200, y: 240, width: 32, height: 32 }`.
2. Gắn trực tiếp vào object trong `map.objects` bằng trường `interaction: { id: 'orchard-sign', offsetX: -16, offsetY: -16, width: 32, height: 28 }`.

ID tương tác không được trùng trong cùng một map.

## Bước 9: Kiểm tra depth

Các nhóm depth chuẩn trong `DEPTH_LAYERS`:
- `BACKGROUND` (`-1000`): ảnh nền PNG, layer `ground`.
- `GROUND_DETAILS` (`-500`): chi tiết mặt đất.
- `PORTALS` (`-100`): vùng đánh dấu cổng.
- `WORLD_OBJECTS` (`Math.round(y + depthAnchor)`): cây cối, nhà cửa, nhân vật — tự động che khuất nhau theo tọa độ Y.
- `FOREGROUND` (`map.height + 1000`): mái hiên, tán che phía trên.
- `EFFECTS` (`map.height + 2000`): hiệu ứng thời tiết/hạt sau này.

Chỉnh `depthAnchor` (số pixel lệch theo trục Y từ `y` của object) để khi nhân vật đi phía trên đường anchor thì cây che nhân vật, đi phía dưới thì nhân vật che cây.

## Bước 10: Chạy và kiểm tra map trong game

1. Chạy kiểm tra tự động:
   ```powershell
   npm.cmd run test
   npm.cmd run typecheck
   ```
2. Chạy bản dev:
   ```powershell
   npm.cmd run dev:frontend
   ```
3. Vào game, nhấn **F2** để bật debug overlay:
   - Khung đỏ cam: Collision bounds.
   - Chữ thập xanh lá (`S:`): Spawn points.
   - Khung xanh ngọc (`P->`): Portals.
   - Khung vàng (`I:`): Interaction zones.
   - Chấm hồng: Depth anchors.
4. Đi thử vòng trước/sau từng cây, kiểm tra chạm hàng rào, kích hoạt phím `E` tại vùng tương tác và bước qua portal hai chiều.
