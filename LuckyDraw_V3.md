# PictureQuiz • Game 03 • Đường đua hợp đồng cho 60 người

**Bản giao việc cho AI trong IDE** · Nhánh [feature/luckydraw](https://github.com/SylvarisAetherion/PictureQuiz/tree/54d05ecae76ea4081161b7e854750ea34a4fcdbe) · Mốc đối chiếu 54d05ec.

## 1. Lệnh giao việc

> Đọc hết tài liệu này, kiểm tra git status và đối chiếu các tệp dưới đây với workspace hiện tại. Giữ thay đổi local của chủ repo. Triển khai trực tiếp Game 3 theo từng chặng A–D, chạy kiểm thử sau mỗi chặng và báo kết quả thực tế. Dùng Canvas 2D, Next.js App Router, Supabase và tài khoản hiện có. Ưu tiên bản 60 người, vẫn chạy tốt với 1–6 người và lịch sử 5 người cũ. Không thay đổi Game 1, Game 2 hoặc thay toàn bộ cơ chế đăng nhập. Không đẩy Git, triển khai Vercel, chạy migration trên production hay dùng danh sách nhân sự thật. Nếu môi trường thiếu Supabase, vẫn hoàn thành phần chạy thử offline và ghi rõ các kiểm thử còn thiếu.

**Thứ tự ưu tiên.** Dùng tài liệu này thay các thông số khác biệt trong LuckyDraw.md cũ, nhất là giới hạn 5 người và tọa độ. Đặt thư mục giải nén LuckyDraw_IDE cạnh thư mục app trong repo khi làm việc. Chỉ đưa dữ liệu runtime cần thiết vào bản build. Tệp video, CSV mẫu và danh sách tên nằm ngoài public.

| Tài nguyên kèm theo | Cách dùng |
| --- | --- |
| [Race60.mp4](reference/Race60.mp4) | Phim mẫu 25 giây, 1280 × 720, 60 fps, không tiếng. Dùng so bố cục, không phát thay cho game. |
| [race-60.json](assets/race-60.json) | Dữ liệu mô tả khung sprite, tọa độ, bảng màu, thời gian và quỹ đạo mẫu. Đọc khi chuẩn bị lượt. Có thể đưa vào lib/lucky-draw cùng kiểu TypeScript tương ứng. |
| [60-names.txt](fixtures/60-names.txt) | 60 tên giả lập. Dán toàn bộ vào Thêm nhanh của phiên thử trống trên nhánh hiện tại. |
| [60-import.csv](fixtures/60-import.csv) | Cùng 60 người, có mã dạng chuỗi và tên ngắn. Dùng cho bộ nhập CSV ở chặng D, không dán cả CSV vào ô tên cũ. |
| [x-checkpoints.csv](reference/x-checkpoints.csv) | Tọa độ X của 60 người mỗi 250 ms kể từ giây 3. Đối chiếu cùng kịch bản minh họa. Các cột được sắp theo vai diễn, không theo thứ tự import. Không tải tệp này trong game thật. |
| 5 PNG trong assets/ | Bản dự phòng giống hệt từng byte với public/games/lucky-draw tại commit trên. Dùng ảnh đang có, tránh tạo bản sao thứ ba. |

## 2. Nguyên nhân đã xác định từ nhánh

| Tệp, điểm kiểm tra | Hiện trạng và tác động |
| --- | --- |
| components/game/LuckyDrawAnimation.tsx • draw | targetX của người không thắng được lấy lại từ 1600 đến dưới 1680 mỗi lần vẽ. Cuối đường có thể đổi gần 80 px giữa hai khung. Thành phần jitter còn làm điểm chạm người thắng lệch tới 20 px. |
| Cùng tệp • lanes, rh, fillText | 5 mốc chân cách 106 px, sprite cao 150 px, tên ở y + 30. Tên cuối có baseline 1072/1080. Nếu chỉ tăng số người ở API thì từ người thứ 6 sẽ không có tọa độ Y. |
| Cùng tệp • frame, assets, phase | Mọi người dùng chung thời điểm đổi chân, ô 444 cố định vượt ảnh 1774 × 887. Ảnh chưa được chờ giải mã. Timeout đợi 1 giây không được quản lý cùng vòng vẽ. onComplete chưa được gọi. |
| app/api/lucky-draw/draw/route.ts | Chọn người thắng từ toàn bộ eligible, sau đó chỉ lấy thêm 4 người. Màn hình thấy 5 không đồng nghĩa với chỉ bốc trong 5. API đổi trạng thái và ghi lịch sử bằng hai thao tác riêng. |
| app/game/lucky-draw/page.tsx | Khi có drawResult thì nút Lượt tiếp theo xuất hiện ngay. Callback trống. Danh sách đang map toàn bộ participants, gồm cả người đã thắng. |
| app/game/lucky-draw/screen/page.tsx | Chỉ nghe INSERT, không đọc lượt hiện hành khi mở muộn. Không gắn key theo lượt. Khi lượt sau thay props, phase cũ có thể vẫn là result. Hai máy tự chọn hình nhân vật khác nhau. |
| types/index.ts và supabase/migrations/0005_lucky_draw.sql | Cột runners là JSONB nhưng LuckyDrawHistory chưa khai báo. Xóa participant có thể xóa dây chuyền lịch sử. |
| 0006_lucky_draw_permissions.sql và middleware.ts | Migration cho anon đọc participants và history với điều kiện true. Middleware bảo vệ đường dẫn game, không bảo vệ riêng API draw hoặc thay thế RLS. Kiểm tra cấu hình thật trong môi trường thử trước khi dùng dữ liệu nhân sự. |

## A. Dựng chuyển động độc lập với mạng

Đầu tiên dựng một màn thử chỉ dành cho development, chạy bằng dữ liệu giả, không ghi lượt. Tách hàm tính trạng thái tại thời điểm t khỏi hàm vẽ. Đề xuất chia lib/lucky-draw thành các phần lập kế hoạch, nội suy, bố cục và đọc sprite. LuckyDrawAnimation chỉ giữ canvas, tài nguyên, đồng hồ, vòng vẽ và callback. Giữ một renderer chung cho Control và Screen.

### Sân khấu và chuyển cảnh

Dùng khung logic **1280 × 720**. Nếu giữ canvas 1920 × 1080, đặt phép biến đổi 1,5 một lần và dùng cùng hệ logic cho mọi lớp. Giữ tỷ lệ 16:9, căn giữa. Khi resize, tính lại kích thước bộ đệm, không khởi động lại lượt. Tránh nhân đôi cả 1,5 và devicePixelRatio. Bộ đệm khởi điểm tối đa 1920 × 1080 trên máy chiếu.

| Thời gian với 60 người | Dàn cảnh | Tiêu chí |
| --- | --- | --- |
| 0–3 s | 10 hàng × 6 cột, 3–2–1 trên trời | 60 mã khác nhau, mọi hợp đồng ở hoặc sau vạch xuất phát. |
| 3–7 s | Đoàn chạy, mở Top 5 góc phải | Tên, hạng và % cùng lấy từ X. Mọi người có tốc độ dương sau xuất phát. |
| 7–12 s | Còn 15 người trong vùng cận, bỏ dần đoàn sau | Giữ ID, loại sprite, pha chân và X. Đội hình 10 hàng, 5 hàng có thêm một người lệch phía sau. |
| 12–17 s | 6 làn lớn, mỗi người một nhãn | Nhãn ngang sau người, số cố định theo làn. Không đổi số khi đổi hạng. |
| 17–20 s | 3 người, nâng cỡ nhân vật từ 54 lên 91 | Giữ thứ tự dọc, tâm 412, 522, 632. Nhịp vượt cuối đủ thấy. |
| 20–20,4 s | Chạm vạch, sáng làn thắng | X người thắng bằng 1160, người thứ hai cách 34 px. Dừng bước chạy. |
| 20,4–21,2 s | Phóng hợp đồng từ tay người trúng, đổi nền | Cùng tên và hình từ đầu tới cuối. Không khựng 1 giây trước khi phóng. |
| Từ 21,2 s | Giữ kết quả tới khi MC thao tác | Video kết thúc ở 25 s. Game không tự sang lượt. |

- Cảnh đông có tâm hàng 362,7 + 35,4 × chỉ số hàng từ 0. Mỗi sprite 31 px. Mép hợp đồng cột đầu tại 224, các cột sau lùi 35 px một cột. Khi qua mốc 7, 12, 17, làm mờ nhóm khuất và nội suy kích thước, Y trong 0,7 giây kết thúc tại mốc. Không đổi X hay sắp xếp lại mảng chính. Trong bản chạy thật, chờ nhóm rời mờ đi trước khi nới người còn lại để tránh chồng.
- Top 5 lấy 5 giá trị X lớn nhất trong toàn bộ đoàn, kể cả lúc máy quay theo 3 người. Nếu bằng nhau giữ thứ tự trước. Dùng tiến độ từ vạch 224 tới 1160, giới hạn 0–100%. Cập nhật chữ 6–10 lần/giây và tween vị trí hàng, chốt đúng khi chạm đích. Giữ bảng trong x 951–1251, y 20–255. Tắt khi trao giải.
- **Các quy mô khác**. Với 0 người khóa bắt đầu. Với 1 người cần MC xác nhận trao, dùng làn giữa. Từ 2–6 giữ đủ N làn suốt lượt, căn giữa, 3 giây đếm + 7 giây chạy. Từ 7–15 chạy N → 6 → 3. Từ 16–30 chạy N → 10 → 6 → 3. Từ 31–60 dùng N → 15 → 6 → 3. Với 61–100 thêm cột, thu ô toàn cảnh để đủ chỗ rồi cận 15 → 6 → 3. Chặn hoặc cảnh báo trên 100, không âm thầm bỏ người. Luôn lấy tối đa N thật. Với nhóm nhỏ, chuẩn hóa thời gian chạy theo tỷ lệ 7/17 và bỏ cảnh không cần.
- Trình chiếu kèm lời MC “Tất cả 60 người cùng dự thưởng. Máy quay sẽ bám theo nhóm dẫn đầu”. Những người rời khung vẫn đủ điều kiện ở lượt tiếp theo nếu chưa thắng.

### Cách dùng quỹ đạo mẫu

Tất cả thời điểm tính từ lúc bắt đầu đếm ngược. X là mép trước tờ giấy, không phải tâm nhân vật. Trong offline, cột sau second ở x-checkpoints lần lượt là vai 0–59. Sáu vai đầu dùng sáu dòng frontX theo thứ tự. Vai 6–9 dùng middleX dòng đầu, 10–14 dòng sau, từ 15 dùng crowdX. Với vai i từ 6, trừ 35 × phần nguyên của i/10 tại mọi mốc. Từ mốc thứ hai trừ thêm 4 × phần dư i chia 5. Giữ thứ tự hàng theo hoán vị 4, 1, 3, 0, 5, 2, 6, 7, 8, 9 lặp lại theo cột. Mốc 3 s là xuất phát, 20 s là chạm đích.

Nội suy Hermite đơn điệu từng đoạn theo keysSeconds. Vận tốc ở hai đầu bằng 0, tại mốc giữa dùng trung bình điều hòa của hai độ dốc kề nếu cùng dương, ngược lại đặt 0. Cấm lấy ngẫu nhiên trong draw. Với bộ mẫu, đối chiếu X sai lệch dưới 1 px tại mỗi checkpoint từ 3 tới 20 giây. Chỉ vai 0 chạm đích. Các tên trong fixture chỉ để kiểm thử.

**Chế độ thật** gán người thắng do server chọn vào vai về nhất. Xáo trộn đều các vai còn lại, hoán vị làn để không lộ trước làn thắng. Có thể đảo các đoạn giữa theo phương án đã kiểm thử để mỗi lượt khác nhau. Giữ cùng phương án và mã người ở mọi màn. Không đưa thứ tự vai hay seed có thể suy ra người trúng vào dữ liệu trình chiếu trước thời điểm cần thiết. Không dùng tên ví dụ làm điều kiện thắng.

## B. Canvas, nhãn và hai màn hình

1. Dùng thư mục public/games/lucky-draw/ hiện có. Chờ giải mã track.png, runner.png, female.png, contract.png, win.png và document.fonts.ready trước khi cho phép bắt đầu. Lấy family thực tế từ biến --font-sans do app/layout.tsx khai báo. Canvas không tự kế thừa font của phần tử. Lỗi tải cho phép thử lại, không tạo lượt mới.
2. Đọc 8 tư thế theo hàng từ trái sang phải. Biên X nguồn là 0, 444, 887, 1331, 1774. Biên Y là 0, 444, 887. Lấy hiệu hai biên để ra kích thước từng ô. Dùng atlas.sheets làm mốc mép phải giấy cục bộ cho từng tư thế, kiểm tra trực quan và hiệu chỉnh nếu cần. Chữ trên giấy dùng tên gọi ngắn, lấy tâm ngang xấp xỉ 325 px trong ô. Với cảnh xa chỉ vẽ giấy và con dấu. Không trông chờ khán giả đọc được chữ siêu nhỏ.
3. Vẽ nền tĩnh, biển và vạch một lần trên canvas phụ. Nền track.png đã có hai tòa nhà nhưng chưa có vạch. Vẽ vạch xanh tại 224, caro bắt đầu 1160, từ y 345 đến 699. Thứ tự lớp là nền, vạch, bóng chân, người, tên, bảng hạng, hiệu ứng, kết quả. Tên ngắn ưu tiên short_name, sau đó lấy hai từ cuối của full_name. Trùng tên dùng bí danh phân biệt, không chiếu mã nhân sự.
4. Nhãn cao 36, rộng 155, mép trái X trừ 212, tâm cùng Y với sprite 54. Dành 30 px cho số làn, 109 px cho chữ. Bóng và nhãn không nảy theo tay. Ở cảnh 3 người, dời nhãn về sau theo kích thước người rồi tăng nhãn tối đa 1,32 lần. Tính lại biên trái cho người xuất phát ở các cột sau. Không hiện nhãn khi còn đông.
5. Duy nhất một requestAnimationFrame. Dùng thời gian tuyệt đối tương đối với startedAt của lượt, bù chênh lệch đồng hồ server một lần, tính tiếp từ performance.now. Không cộng pixel mỗi frame. Lấy tư thế theo thời gian với pha riêng từng người, 14 tư thế/giây trong phim mẫu. Khi tinh chỉnh có thể tích lũy quãng đường với một chu kỳ khoảng 1,33 lần chiều cao nhân vật. Tránh đặt lại pha lúc đổi kích cỡ. Không gọi setState, tải ảnh, đổi DOM hoặc tạo timer mỗi khung. Hủy vòng vẽ và callback cũ khi đổi lượt hoặc unmount. Khi đứng ở kết quả dừng vòng vẽ, vẽ lại khi resize.
6. Ở kết quả, dùng win.png và contract.png tâm (640,414), cỡ 648 × 259. Tâm ba dòng CHÚC MỪNG, họ tên, giải lần lượt y 352, 412, 468, cỡ 25, 50, 22. Dùng textBaseline middle, đo sau khi nạp font. Tên dài thu đến 34 rồi tách theo từ ở y 391 và 433, hạ tên giải tới 480. Tránh con dấu và không cắt tên. Hợp đồng và chữ phóng theo cùng phép biến đổi.
7. Control và Screen cùng nhận một mã lượt, mốc thời gian, danh sách hiển thị, phương án chuyển động và hình của mỗi ID. Dùng key theo mã lượt cho LuckyDrawAnimation trên cả hai trang. onComplete chỉ chạy một lần khi đã vẽ kết quả, chỉ mở khóa thao tác MC. Không dùng callback để quyết định người thắng hoặc tạo lịch sử. Nút Lượt tiếp theo chỉ render ở Control khi đã công bố. Screen không có nút.
8. Screen đăng ký kênh một lần theo sessionId, không phụ thuộc lastHistoryId. Sau subscribe, khi mở muộn, reconnect hoặc tab hiện lại, lấy trạng thái mới nhất qua endpoint có kiểm quyền. Khử trùng theo mã lượt và phiên bản. Không để dữ liệu cũ ghi đè mới. Realtime chỉ báo có thay đổi, tải lại snapshot đã lọc. Kiểm tra bảng tín hiệu đã vào publication nếu dùng Postgres Changes. Dự phòng polling 1–2 giây khi mất kênh. Screen không được gọi POST bốc thăm. Lịch sử cũ chỉ có 5 runners thì cho xem kết quả cũ, không tự tạo thêm người.

## C. Một kết quả duy nhất cho mỗi lượt

**Thực hiện trước khi chạy với danh sách thật.** Giữ ba bảng hiện có. Viết migration mới tiếp sau 0006. Kiểm tra schema, role, public.is_admin() và dữ liệu trùng trước khi áp dụng. Không chạy lại 0005, không xóa dữ liệu cũ. Nhánh chỉ có migration từ 0004, không giả định có thể dựng toàn bộ hệ thống trắng từ các file này.

- Kiểm quyền admin của POST draw và server action createSession ở phía server trước mọi thao tác đặc quyền. Tận dụng getAdminOrNull của lib/auth/require-admin.ts. Mặc định admin vận hành, user được cấp quyền xem phiên. Không mặc định mọi người đăng nhập đều xem được từng phiên. Kiểm tra session tồn tại, đang mở, tên giải đã trim, giới hạn độ dài và kiểu ID hợp lệ.
- Thu hồi quyền và policy đọc anon trên dữ liệu Game 3. Thay cả policy authenticated đọc mọi hàng bằng quyền theo vai trò và phiên. Trang screen chỉ nhận dữ liệu trình chiếu tối thiểu qua endpoint có kiểm quyền, không trả employee_code, hồ sơ thô, lịch sử chưa công bố hoặc khóa máy chủ. Đường dẫn screen hiện đã đi qua middleware /game. Không mở công khai bảng để sửa lỗi màn chiếu.
- Đề xuất thêm bảng lượt riêng có mã yêu cầu, session_id, thời điểm bắt đầu và kết thúc, snapshot đủ điều kiện, thứ tự trình chiếu, người trúng riêng, trạng thái và phiên bản. Ràng buộc tối đa một lượt đang chạy mỗi phiên, mã yêu cầu duy nhất trong phiên, một lịch sử mỗi lượt và một lần thắng mỗi người trong phiên. Bổ sung cột cho lịch sử cũ theo hướng tương thích. Bảo vệ bản ghi lịch sử khỏi xóa dây chuyền khi xóa người hoặc phiên.
- Khi bấm Bắt đầu, gửi cùng requestId nếu phải thử lại. Khóa phiên trong giao dịch DB, đối chiếu phiên bản danh sách Control đang thấy. Chụp toàn bộ eligible. Chọn đều một người trong N bằng nguồn ngẫu nhiên an toàn của hệ thống và xáo phần còn lại bằng Fisher–Yates. Không dùng sort với comparator ngẫu nhiên. Chốt kế hoạch một lần. Nếu hai tab bấm cùng lúc, trả lượt đang diễn ra hoặc báo xung đột. Không dùng nhiều lệnh Supabase rời để giả lập giao dịch.
- Tách dữ liệu nội bộ và dữ liệu sân khấu. Gửi ID trình chiếu, tên được phép hiện, kiểu sprite, hàng và mốc chuyển động cần thiết theo từng đoạn. Không gửi winner, danh sách theo thứ tự về đích hoặc toàn bộ đường chạy tương lai từ đầu. Tín hiệu công khai chỉ chứa mã lượt và phiên bản. Gửi đoạn nước rút trước khi cần vẽ, cho phép hình ảnh tiết lộ ai đang dẫn đầu ở giây cuối.
- Đến hạn, một thao tác server có thể gọi lại an toàn xác nhận lượt. Khóa bản ghi, cập nhật đúng một eligible thành won và thêm lịch sử trong cùng giao dịch. Nếu có lỗi thì rollback cả hai, giữ nguyên lựa chọn. Nếu đã xong trả cùng kết quả. Dùng thời gian máy chủ, không lệ thuộc timer trình duyệt hoặc tiến trình Vercel sống đủ lâu. Control gọi xác nhận khi đến hạn, đường đọc lại trạng thái có bước đối soát phía server cho lượt quá hạn khi mất kết nối. Mở lại không được bốc lại.
- Nếu phản hồi xác nhận chậm, sáng làn tại đích, giữ hình, chỉ hiện tên giải chính thức sau xác nhận. Khi mạng trở lại tiếp tục cùng lượt. Nút chiếu lại không thay đổi DB. Kiểu dữ liệu trong types/index.ts tách participant đầy đủ, người trình chiếu và lịch sử. Bỏ ép kiểu any ở screen.

## D. Danh sách, kiểm thử và bàn giao

Trong app/admin/(panel)/lucky-draw/[id]/ParticipantManager.tsx giữ Thêm nhanh từng dòng. Bổ sung import CSV UTF-8 có preview, nhận full_name, employee_code, department, short_name. Mã là chuỗi để giữ số 0 đầu. Chỉ full_name bắt buộc. Chỉ xóa nội dung nhập khi lưu thành công. Không cho xóa cứng người đã trúng, thay Xóa sạch bằng lưu trữ hoặc loại người chưa thắng. Cùng mã chỉ một suất trong phiên, kể cả nhập lại sau khi trúng. Tên trùng thiếu mã phải chờ MC xác minh. Không gộp hai người khác mã chỉ vì trùng họ tên.

Trong app/game/lucky-draw/page.tsx cho admin chọn phiên đang mở kể cả khi vào từ trang chủ không có query session. Thêm ô nhập nhanh trước Bắt đầu và sau import. Người mới trong lúc chạy vào hàng chờ cho lượt sau. Tách danh sách eligible, won và excluded. Hiện số đã trúng, lịch sử giải, nút mở /game/lucky-draw/screen?session=… và trạng thái màn chiếu. Sửa nhãn tiếng Anh cho đồng nhất tiếng Việt. Không đổi quyền của hai trò chơi cũ.

### Điều kiện nghiệm thu

| Kiểm thử | Kết quả bắt buộc |
| --- | --- |
| Phiên 0, 1, 2, 5, 6, 7, 15, 16, 30, 31, 59, 60, 61, 100 | Đúng số người lúc đếm ngược, không có tọa độ thiếu hoặc NaN. Thử 6 người phải thấy cả 6. |
| Dữ liệu phim 60 người | 7 s Minh Anh dẫn đầu, 12 s Hải Yến, 17 s Minh Anh, 20 s Bảo Ngọc thắng. Cùng kịch bản mới so checkpoint. Chạy thật phải đổi người thắng theo server. |
| Mọi quỹ đạo và tốc độ khung | X không giảm, không ai qua đích sớm. Cùng t ở 30/60/120 Hz phải cho cùng vị trí. Hạng theo X, không theo danh sách ID. |
| Vòng đời | Hai lượt liên tiếp không cần reload. Mở Screen ở giây 9, đổi tab, mất Realtime, tải lại sau đích, bấm đúp, hai Control. Một lượt chỉ có một kết quả, không lặp callback. |
| Nhập và trao | Thử TXT và CSV ở hai phiên riêng. 60 trừ 1 cộng 2 còn 61. Import lại không hồi sinh người trúng. Tên dài, tên trùng, tiếng Việt, bỏ trống bộ phận. |
| Phân quyền | Người chưa đăng nhập không đọc được danh sách và lịch sử. Người xem không bốc thăm. Phiên khác không xem được. Không để mã nhân sự trong payload screen. |
| Hiệu năng và bố cục | Thử production 1280 × 720, 1920 × 1080, cửa sổ khác 16:9. Đo ít nhất 3 lượt 60 người trên máy trình chiếu. Mục tiêu 60 Hz, p95 khoảng cách khung ≤ 20 ms, không có chuỗi khựng trên 50 ms. Nếu chậm, giảm độ phân giải lớp vẽ, cache nền và nhãn trước khi cân nhắc WebGL. |
| Hồi quy | npm run typecheck và npm run build. Chạy kiểm thử logic bằng bộ test của dự án hoặc node:test với tsx đã có. Đăng nhập và mở cả hai game cũ. |

**Báo cáo cuối từ AI trong IDE** gồm các tệp sửa, migration mới và cách hoàn tác an toàn, kết quả build/test thực tế, số đo trên thiết bị nếu có, ảnh ở giây 3/7/12/17/20/22 và những phần chưa kiểm chứng. Không dùng tốc độ video mẫu làm số đo hiệu năng của web.
