# Game State · Phase 0.3

## Phiên chơi trong bộ nhớ

`frontend/src/game/state` chứa ba phần. `schema.ts` tạo dữ liệu khởi đầu từ entry của map yard. `GameStateStore` giữ dữ liệu của một phiên, kiểm soát thay đổi và cung cấp subscription. `GameSessionManager` quản lý phiên hiện tại và dùng EventBus hiện có để yêu cầu scene đồng bộ trước khi export. Những module này chạy được trong test Node mà không cần Phaser hoặc React.

| API của sessions | Hành vi |
| --- | --- |
| createNewGame(confirmedReplacement?) | Tạo saveId mới và revision 0. Khi đã có phiên, cần xác nhận thay thế. Menu hỏi trước khi gọi |
| getCurrentSession(), hasActiveSession() | Lấy store hiện tại hoặc null, kiểm tra điều kiện cho nút Tiếp tục |
| continueGame() | Đọc bản sao trạng thái player để vào lại world |
| resetSession(confirmed) | Xóa phiên khi đã xác nhận. Về menu bằng Escape hoặc nút điều hướng giữ nguyên phiên |
| exportSnapshot(), serialize() | Đồng bộ với world đang chạy rồi trả về bản sao độc lập hoặc chuỗi JSON. Khi chưa có phiên, export trả null và serialize báo lỗi |
| restoreSnapshot(objectOrJson) | Kiểm tra toàn bộ dữ liệu rồi thay phiên. Nếu đang ở world, dựng lại scene từ phiên vừa nhận. Dữ liệu sai phát sinh exception và giữ phiên cũ |

Reload tab bắt đầu lại ở menu trống. Scene, input, vận tốc, timer đồng bộ, callback và camera thuộc runtime. Hướng nhìn và tọa độ chân cuối cùng thuộc snapshot.

## Snapshot v1

Ví dụ một snapshot đầy đủ ở đầu phiên. ID và thời điểm thực được tạo lúc chọn Trò chơi mới.

```json
{
  "metadata": {"schemaVersion":1,"saveId":"a892a9e4-c75e-45e4-8d0b-a0072449528f","createdAt":"2026-12-05T00:00:00.000Z","updatedAt":"2026-12-05T00:00:00.000Z","revision":0},
  "player": {"playerId":"player","name":"Bé","mapId":"yard","position":{"x":480,"y":386},"facingDirection":"down","money":0,"energy":100,"maxEnergy":100},
  "time": {"day":1,"hour":6,"minute":0},
  "inventory": {"slots":[],"capacity":24,"selectedSlot":0},
  "world": {"maps":{},"flags":{}},
  "progress": {"quests":{},"relationships":{},"collections":[],"achievements":[],"storyFlags":{}},
  "settings": {"master":1,"music":1,"sfx":1,"ambient":1}
}
```

slots là danh sách thưa theo **giá trị index**. Mỗi phần tử có index duy nhất, itemId và quantity nguyên dương. Với mỗi map đã có thay đổi, world.maps[mapId] chứa harvested, animals và interacted. Ba bảng dùng ID ổn định trong phạm vi map. Harvested/interacted lưu boolean, animals dành cho trạng thái dạng chuỗi. Ví dụ biển báo có đường dẫn world.maps.yard.interacted["yard-sign"]. World flags và story flags là boolean. Quests lưu trạng thái dạng chuỗi, relationships lưu điểm nguyên, collections và achievements là danh sách ID.

`snapshot.ts` xác thực phiên bản, đúng nhóm trường, kiểu, giá trị số hữu hạn và giới hạn giữa các trường. Mốc thời gian dùng ISO UTC. Khi cần hỗ trợ schema cũ, bổ sung migration trong readSnapshot, kiểm tra lại schema đích rồi mới cài phiên. Snapshot chỉ mang trạng thái thay đổi, ID map và object liên kết trở lại cấu hình sản phẩm.

## Actions

| Action | Quy tắc |
| --- | --- |
| updatePlayerLocation, setFacingDirection | Commit mapId, tọa độ chân hữu hạn và hướng nhìn cùng nhau. Hướng gồm up, down, left, right |
| setPlayerName | Bỏ khoảng trắng hai đầu, yêu cầu tên có nội dung |
| addMoney, spendMoney | Số tiền giao dịch là số nguyên dương an toàn. Kiểm tra số dư và tràn số |
| setEnergy, setGameTime | Năng lượng trong [0, maxEnergy]. Ngày nguyên từ 1, giờ 0–23 và phút 0–59 |
| setSelectedSlot | Index nguyên từ 0 đến capacity − 1 |
| updateSettings | Cập nhật từng volume trong [0, 1] |
| setWorldFlag, setMapObjectState | Cập nhật theo khóa. Một lần tương tác với biển báo hiện có đánh dấu interacted theo map |

Action trả true khi commit, false khi giá trị sai hoặc giữ nguyên. Một commit tăng revision đúng một và cập nhật updatedAt. subscribe trả hàm unsubscribe. snapshot() trên store sao chép dữ liệu đã commit. Khi cần dữ liệu mới nhất lúc nhân vật đang đi, dùng sessions.exportSnapshot() hoặc sessions.serialize().

## Đồng bộ Phaser và React

WorldScene commit sau khi dựng xong player, khi đang đi tối đa khoảng một lần mỗi giây, khi vừa dừng, khi rời scene và khi nhận SYNC_PLAYER. Hook POST_UPDATE đọc sau physics. Mỗi callback gắn với store và map đã tạo ra nó. Trong fade out vẫn có thể export map cũ. Sau khi dựng map đích, một action ghi đồng thời ID map mới, điểm chân mới và hướng nhìn.

Chuyển portal dùng spawn của map đích. Tiếp tục hoặc restore dùng tọa độ trong snapshot nếu đúng map, toàn bộ sprite trong biên và body chân không đè lên vật cản tĩnh. Nếu sai, dùng entry của map đã resolve. Khi xuất hiện ngay trong portal, người chơi phải ra ngoài trước khi cổng được kích hoạt lại.

React nghe SESSION_CHANGED để biết khi nào phiên được thay thế. WorldCaption dùng useSyncExternalStore với subscribeHud. Giá trị HUD giữ cùng reference cho đến khi tên, tiền, năng lượng, thời gian hoặc map thay đổi. Debug F2 đọc metadata ở tần suất sẵn có của overlay. Khi scene shutdown hoặc React unmount, các subscription tương ứng được gỡ.

## Hướng tích hợp Phase 0.4

Đặt adapter IndexedDB trong frontend/src/services. Dùng saveId làm khóa, lưu metadata cùng snapshot trong một transaction. Gom các revision thay đổi trước khi ghi, chụp qua exportSnapshot và chỉ đánh dấu revision là đã lưu sau khi transaction thành công. Khi tải lại, đọc snapshot qua restoreSnapshot. Cần kiểm tra phiên bản, xử lý lỗi quota và kiểm thử thứ tự hoàn tất của các lần ghi liên tiếp.

Phase 0.4 đã bổ sung IndexedDB và autosave. Xem [Save System](./SAVE_SYSTEM.md) trong docs để biết lifecycle, recovery và giới hạn hiện tại.
Schema và validator chung hiện nằm trong shared/. Phase 0.5 bổ sung pause vật lý và movement, còn dữ liệu persistent và autosave giữ lifecycle cấp ứng dụng.
