# Game 03 · Lucky Draw — Đường đua hợp đồng

**Một hợp đồng, một cái tên, một người về đích.** Từ doanh nghiệp có sảnh xanh bên trái, nhân viên cầm hợp đồng chạy đến doanh nghiệp có sảnh vàng bên phải. Khoảnh khắc người đầu tiên chạm vạch, hình ảnh dừng lại. Hợp đồng trên tay mở rộng giữa sân khấu, hiện tên người nhận giải.

Tài liệu thiết kế cho PictureQuiz · Next.js App Router, Supabase Auth và Postgres · Không kèm mã nguồn. Các đường dẫn và cách tổ chức dữ liệu dưới đây là đề xuất triển khai.

![Sân khấu đường đua](assets/track.png)

## 1. Trải nghiệm của MC

1. Đăng nhập bằng tài khoản hiện có. Trên màn chọn trò chơi, thêm thẻ **03 · Đường đua hợp đồng** cạnh Say the Word và Nhìn hình đoán chữ. Mô tả ngắn “Ai sẽ mang hợp đồng về đích đầu tiên?”.
2. Mở **Tạo phiên** hoặc **Tiếp tục phiên**. Một phiên tương ứng với một buổi tiệc, có thể gồm nhiều hạng giải. Chọn danh sách Admin, nhập tay, dán từ Excel hoặc nhập CSV. Có thể kết hợp cả bốn nguồn.
3. Xem trước danh sách, bổ sung người đến muộn, xử lý trùng và chọn hạng giải. Ví dụ màn điều khiển hiển thị “60 đủ điều kiện · 0 đã trúng · 0 cần kiểm tra”. Nút **Bắt đầu** chỉ sáng khi có người hợp lệ, không còn dòng chờ xử lý và phiên đang rảnh.
4. Bấm **Bắt đầu** một lần. Khóa danh sách của lượt, chuyển sang toàn màn hình, đếm ngược 3–2–1. Ẩn toàn bộ ô nhập, mã nhân sự, nút chỉnh sửa và cảnh báo nội bộ khỏi máy chiếu.
5. MC có thể đọc “Hợp đồng đã ký, giờ chỉ còn chờ ai giao nhanh nhất. Ba, hai, một… xuất phát!”.
6. Khi chạm đích, hiện **CHÚC MỪNG**, họ tên đầy đủ, bộ phận nếu có và tên giải. Giữ đến khi MC chủ động chuyển tiếp. Nút **Chiếu lại** chỉ phát lại kết quả cũ.
7. Chọn **Lượt tiếp theo**. Người thắng đã chuyển sang lịch sử. Ví dụ còn 59 người. Thêm hai khách mới thì lượt sau có 61 người. Đổi giải vẫn giữ danh sách đã trúng. **Kết thúc phiên** cần xác nhận và lưu lịch sử.

## 2. Danh sách và phân quyền

| Khu vực đề xuất | Ai dùng | Chức năng |
| --- | --- | --- |
| /admin/lucky-draw | Admin | Tạo, đổi tên, sao chép danh sách nguồn, nhập file, thêm, sửa, ẩn người tham gia, xem lịch sử phiên |
| /game/lucky-draw | Admin và tài khoản user được giao điều khiển phiên | Chọn nguồn, nhập tay, thêm sau import, kiểm tra trùng, bắt đầu, chuyển giải, xem kết quả |
| /game/lucky-draw/screen | Tài khoản được phép xem phiên | Chỉ trình chiếu, không tạo lượt hoặc sửa người tham gia |

Dùng tài khoản và phân quyền hiện tại. Admin mặc định được vận hành. Nếu chỉ có một laptop, MC dùng trang điều khiển ở chế độ trình chiếu sau khi chốt danh sách. Nếu có hai màn hình, mở trang screen ở máy chiếu và giữ danh sách trên màn hình riêng. Việc giao quyền điều khiển theo phiên là tính năng cần bổ sung.

### Nhập và bổ sung

- **Nhập nhanh** có ô “Họ và tên” và nút **+ Thêm người**. Enter để thêm liên tiếp. Cho phép nhập duy nhất họ tên. Khi dán nhiều tên, mỗi dòng tạo một người.
- **Nhập danh sách** nhận CSV UTF-8 hoặc vùng Excel dán bằng tab. Ánh xạ cột trước khi lưu. Đọc mã nhân sự dưới dạng chữ để giữ số 0 đầu. Bỏ dòng trắng, cắt khoảng trắng thừa và giữ nguyên dấu tiếng Việt.
- **Danh sách Admin** cho phép tìm theo tên sự kiện và xem số người trước khi chọn. Khi nhập, sao chép từng thành viên vào phiên. Chỉnh sửa nguồn sau đó chỉ có hiệu lực khi MC chủ động nhập bổ sung.
- **Sau khi nhập**, giữ nguyên ô thêm người ở đầu bảng. Mặc định chỉ nối thêm vào phiên. Admin có thể chọn lưu người mới về danh sách nguồn. Xem trước số dòng mới, trùng, thiếu tên và đã trúng trước khi xác nhận. Lỗi từng dòng không làm mất các dòng hợp lệ.
- **Trong khi chạy**, không đổi danh sách đã chốt. Có thể nhập người đến muộn vào hàng chờ, áp dụng sau khi công bố kết quả và kiểm tra trùng lần nữa. Hiển thị “Sẽ tham gia từ lượt sau”.
- **Trùng người** ưu tiên mã nhân sự. Cùng mã chỉ có một suất trong phiên, kể cả khi tên bị sửa. Nếu thiếu mã, so tên đã chuẩn hóa Unicode, không phân biệt hoa thường và khoảng trắng. Dòng trùng tên hoặc nghi trùng với người đã thắng phải được MC xác minh. Hai người cùng tên có mã khác nhau vẫn được chơi. Dùng bộ phận hoặc bí danh để phân biệt trên màn hình. Không suy đoán giới tính theo tên.

Ví dụ dữ liệu minh họa

| Họ và tên (bắt buộc) | Mã nhân sự | Bộ phận | Tên hiển thị ngắn |
| --- | --- | --- | --- |
| Nguyễn Minh Anh | 0017 | Vận hành | Minh Anh |
| Nguyễn Minh Anh | 0086 | Kinh doanh | Minh Anh · KD |
| Trần Quốc Huy | | | Quốc Huy |

Chỉ người điều khiển được xem mã nhân sự. Tên và danh sách thật nằm trong cơ sở dữ liệu có phân quyền. Không đặt file nhân sự vào thư mục ảnh công khai hay kho Git.

## 3. Kịch bản một lượt

Mặc định đề xuất cho 60 khách là một giải mỗi lượt, một suất mỗi người. Khi đông người, hiển thị toàn đoàn lúc xuất phát rồi cận cảnh tối đa 5 người. MC thông báo trước “Tất cả tên hợp lệ đều tham gia bốc thăm. Màn hình sẽ theo sát năm người ở pha nước rút”.

| Thời gian | Hình ảnh và âm thanh đề xuất |
| --- | --- |
| Trước khi chạy | Nạp xong 5 ảnh, phông chữ và thông tin phiên. Cảnh thành phố tĩnh, hai biển XUẤT PHÁT và ĐÍCH ngay trên sảnh. |
| 0–3 giây | Hiện 3, 2, 1 giữa nền trời. Đoàn người đứng sau vạch xanh. Ba tiếng bíp ngắn. |
| 3–5 giây | Đoàn xuất phát. Với 60 người, xếp 10 hàng ngang, mỗi hàng 6 nhân vật nhỏ. Mỗi người có một hợp đồng. Hiện tổng số dự thưởng thay vì cố đọc 60 tên cùng lúc. |
| 5–10 giây | Cắt sang tối đa 5 làn lớn. Hợp đồng và tên chạy cùng từng nhân vật. Nhịp chạy lệch pha. Cho đổi vị trí dẫn đầu 2–3 lần, không vượt vạch sớm. |
| 10–12 giây | Hai người dẫn đầu bám sát nhau. Giảm tốc hình ảnh trong 0,4 giây cuối. Người trúng chạm vạch đầu tiên, người kế tiếp còn cách ít nhất 40 px trên khung 1920. |
| Khi chạm đích | Dừng nhân vật. Viền vàng lóe một lần quanh làn thắng, phóng tờ hợp đồng từ tay lên giữa màn hình trong 0,45 giây. Chuyển nền trao giải, giữ tên sáng rõ. |
| Sau trao giải | MC chủ động bấm Lượt tiếp theo. Hiện tổng mới và hàng chờ trước khi cho phép bấm Bắt đầu. |

Với 2–5 người, giữ nguyên từng làn từ đầu đến cuối. Với 1 người, thông báo chỉ còn một người và yêu cầu xác nhận trao giải, sau đó chạy một làn giữa. Với 0 người, khóa Bắt đầu và đề nghị thêm người. Có chế độ giảm chuyển động với đếm ngược ngắn và hiện hợp đồng trực tiếp. Âm thanh là gợi ý dàn dựng, chưa kèm tệp âm thanh.

## 4. Tài nguyên hình ảnh và cách ghép

Các đường dẫn ảnh trong tài liệu là tương đối. Giải nén cả thư mục để xem hình ngay trong Markdown. Khi triển khai, có thể đặt 5 tệp PNG trong thư mục public/games/lucky-draw của PictureQuiz.

| Tệp | Kích thước gốc | Cách sử dụng |
| --- | --- | --- |
| [track.png](assets/track.png) | 1672 × 941 | Nền cố định, hai doanh nghiệp, mặt đường trống để vẽ số làn và hai vạch theo số người |
| [runner.png](assets/runner.png) | 1774 × 887 | Nhân viên cà vạt vàng, 8 tư thế, nền trong suốt |
| [female.png](assets/female.png) | 1774 × 887 | Nhân viên khăn đỏ, 8 tư thế, nền trong suốt |
| [contract.png](assets/contract.png) | 1983 × 793 | Hợp đồng phóng lớn có dấu đỏ, dùng cho bảng tên và khoảnh khắc trao giải |
| [win.png](assets/win.png) | 1672 × 941 | Sân khấu cúp vàng, giữa ảnh dành cho hợp đồng mang tên người trúng |

### Đường đua

Dùng hệ tọa độ 1920 × 1080, gốc trên trái, co đồng nhất và thêm viền nếu màn LED khác tỷ lệ. Giữ đủ hai đầu ảnh. Từ sau ra trước lần lượt là nền, vạch kẻ, bóng chân, nhân vật, chữ động trên giấy, bảng tên, đếm ngược và lớp công bố kết quả.

- Vạch xanh tại x = 200, vạch đích caro trắng xanh tại x = 1720, kéo dọc từ y = 520 đến 1050. Đặt nhãn XUẤT PHÁT và ĐÍCH ngay trên vạch, dưới mái sảnh. Vạch, chữ, hiệu ứng và nút là lớp giao diện cần dựng khi triển khai.
- Vùng 5 làn cao 106 px mỗi làn. Đặt đường chân tại y = 618, 724, 830, 936 và 1042. Với ít người hơn, căn giữa cả cụm. Nhân vật cao khoảng 96 px. Ở cảnh toàn đoàn có thể thu xuống 30 px và bố trí 6 cột cách nhau 32 px trước vạch.
- Đặt tên giải giữa phần trời trên một nền navy mờ. Màu đề xuất gồm navy #060B1F, cyan #22D3EE, vàng #FFC83D, chữ trắng ngà #FFF9E9. Dùng Be Vietnam Pro đậm, hỗ trợ đủ dấu tiếng Việt.

### Chuyển động và hợp đồng

![Chu kỳ chạy với cà vạt vàng](assets/runner.png)

![Chu kỳ chạy với khăn đỏ](assets/female.png)

- Mỗi tấm gồm 4 cột × 2 hàng. Đọc trái sang phải, hàng trên rồi hàng dưới. Biên cột theo pixel gốc là 0, 444, 887, 1331, 1774. Biên hàng là 0, 444, 887. Không cắt liên tiếp theo bước cố định 444 vì kích thước không chia hết.
- Phát thử 12–16 khung/giây. Đặt tâm hông làm mốc ngang, dùng đường chân chung cho các pha chạm đất và nâng nhẹ ở pha bay. Giữ nguyên tỷ lệ nhân vật. Đổi khung theo thời gian đã trôi qua, tách khỏi quãng đường chạy. Hai tấm là hình nguồn, cần căn thử độ nảy và điểm đặt tay trên màn hình thực tế trước buổi diễn.
- Viết tên bằng lớp chữ động trên tờ giấy dọc trong tay. Mốc giữa vùng chữ ước lượng theo phần trăm từng ô, lần lượt cho khung 1–8 là (73,41), (73,44), (73,47), (73,47), (73,46), (73,46), (73,46), (73,46). Giới hạn rộng khoảng 11% ô và cao 13%, tránh dấu đỏ. Chia họ tên theo cụm từ, căn lại từng tư thế khi ghép. Tên và người chạy luôn dùng chung mã tham gia.
- Vì giấy trong tay rất nhỏ khi chiếu toàn cảnh, ở pha nước rút lặp tên trên bản hợp đồng ngang khoảng 230 × 92 px bám theo nhân vật. Đặt phía trước lúc mới chạy, chuyển ra sau khi qua giữa đường. Không đè lên mặt hay che vạch đích. Ưu tiên tên ngắn do MC chọn, kèm bộ phận khi trùng. Tên đầy đủ luôn có trên hợp đồng công bố.
- Lấy mép trước của hợp đồng cầm tay làm điểm chạm vạch. Bảng tên phóng lớn và chi tiết tóc, giày không tính là chạm đích. Căn điểm chạm theo từng khung để kết quả khớp đúng hình ảnh.

![Hợp đồng để ghép chữ](assets/contract.png)

### Khoảnh khắc trao giải

![Nền công bố người trúng](assets/win.png)

Đặt hợp đồng ngang rộng 960 px, cao khoảng 384 px, tâm tại (960, 600). Phía trên hợp đồng, ngay dưới cúp, đặt tên giải. Vùng chữ trên hợp đồng nằm trong khoảng 10–85% chiều rộng và 20–79% chiều cao. Tránh con dấu bên phải. Dòng đầu “CHÚC MỪNG”, tiếp theo là họ tên cỡ 60–76 px, tối đa hai dòng, cuối cùng là bộ phận. Nếu tên quá dài, ưu tiên thu cỡ chữ và bỏ dòng phụ. Không cắt họ tên bằng dấu ba chấm. Ví dụ “Nguyễn Minh Anh · Vận hành”. Giữ bục và cúp nhìn thấy được.

## 5. Bốc thăm, chống trùng và khôi phục

**Kết quả do máy chủ bốc thăm từ toàn bộ danh sách hợp lệ.** Hoạt ảnh diễn lại kết quả. Mỗi người có xác suất 1/N với N là số người hợp lệ tại lúc chốt. Ví dụ có 60 người thì mỗi người có 1/60 cơ hội thắng, dù chỉ 5 người xuất hiện ở cảnh cận.

1. Khi MC bấm Bắt đầu, máy chủ kiểm tra quyền, khóa phiên và đối chiếu phiên bản danh sách. Nếu danh sách vừa đổi, trả về số lượng mới cho MC xác nhận. Chỉ một lượt có thể chạy trong một phiên.
2. Lưu danh sách dự thưởng tại thời điểm chốt. Chọn đều ngẫu nhiên một người bằng bộ sinh số ngẫu nhiên an toàn có sẵn trên máy chủ. Lưu kết quả riêng cùng mã lượt và thời gian bắt đầu. Chọn thêm tối đa 4 người khác không lặp rồi trộn vị trí các làn. Không lấy 5 người đầu danh sách làm nhóm bốc thăm.
3. Màn hình nhận danh sách nhân vật và mốc thời gian. Trước pha về đích, giữ kín kết quả trong dữ liệu máy chủ. Gửi tín hiệu cho pha cuối đủ sớm để đồng bộ hình ảnh. Nếu chưa nhận được, giữ đoàn chạy ngay trước vạch, không tự chọn người khác.
4. Đến thời điểm chạm đích, máy chủ xác nhận duy nhất một lượt thắng, ghi lịch sử và chuyển người thắng từ **Đủ điều kiện** sang **Đã trúng** trong cùng giao dịch. Màn hình chỉ công bố khi có xác nhận. Nếu bản ghi đã hoàn tất, trả lại cùng kết quả. Người thắng biến mất khỏi danh sách quay kế tiếp, hồ sơ nguồn và lịch sử vẫn còn.
5. Dùng mã yêu cầu duy nhất khi bấm Bắt đầu. Bấm đúp, hai máy điều khiển hoặc gửi lại do chậm mạng đều phải dùng lượt đang tồn tại. Khi tải lại, lấy mã lượt và thời gian máy chủ. Nếu đã quá hạn, hoàn tất lượt đã lưu rồi hiển thị kết quả. Mất mạng khi công bố thì giữ hình chạm đích, báo MC kết nối lại.
6. Mỗi người chỉ nhận một giải trong toàn phiên, kể cả khi nhập lại file hoặc đổi hạng giải. Phiên mới có danh sách trúng riêng. Không cung cấp nút sửa người thắng. Chiếu lại, đóng hộp thoại hoặc trở về trang chủ không tạo lượt mới.

### Dữ liệu cần lưu

| Nhóm | Thông tin tối thiểu |
| --- | --- |
| Danh sách nguồn | Tên danh sách, chủ sở hữu, mã thành viên, mã nhân sự nếu có, họ tên, bộ phận, tên ngắn |
| Phiên | Mã sự kiện, người điều khiển, trạng thái, phiên bản danh sách, giải đang trao |
| Người dự thưởng | Mã người trong phiên, tham chiếu nguồn nếu có, tên dùng khi trình chiếu, trạng thái chờ / hợp lệ / đã trúng / bị loại |
| Lượt đua | Mã lượt, mã yêu cầu, phiên, giải, danh sách đã chốt, các làn cận cảnh, thời điểm chạy và về đích, kết quả riêng |
| Lịch sử | Mã lượt duy nhất, người trúng duy nhất theo phiên, họ tên và bộ phận lúc trao, hạng giải, thời điểm công bố |

Bảo vệ dữ liệu bằng quyền máy chủ và chính sách truy cập Supabase. Màn chiếu chỉ nhận dữ liệu cần hiển thị. Tránh gửi danh sách nguồn, mã nhân sự hay kết quả chưa công bố trong phản hồi tải trang. Không ảnh hưởng bảng câu hỏi, ảnh và kết quả của hai game trước.

## 6. Kiểm thử trước YEP

- [ ] Thử danh sách 0, 1, 2, 5, 6 và 60 người. Kiểm tra bố cục và số người hợp lệ ở mỗi lượt.
- [ ] Thử cả nhập tay, dán Excel, CSV có dấu, danh sách Admin và thêm người sau import. Kiểm tra mã 0017 giữ nguyên số 0.
- [ ] Hai người cùng tên khác mã có hai suất riêng. Nhập lại cùng mã hoặc nhập lại người đã trúng không tạo suất mới.
- [ ] Bắt đầu với 60 người, trao 1 giải, thêm 2 người và xác nhận còn 61. Đổi giải, tải lại và xác nhận kết quả không đổi.
- [ ] Thử bấm đúp, hai tab điều khiển, mất mạng sát đích, tải lại giữa đường và chiếu lại. Mỗi lượt chỉ ghi một kết quả.
- [ ] Kiểm tra trên máy chiếu 1280 × 720 và 1920 × 1080. Tên dài đủ dấu, không lẹm con dấu. Người chạm đích đúng với tên trên hợp đồng và lịch sử.
- [ ] Xác nhận trang chiếu không lộ mã nhân sự, không cho sửa danh sách. Hai game cũ vẫn mở được bằng tài khoản hiện có.
