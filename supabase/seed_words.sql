insert into public.word_questions (sort_order,prompt,answer)
select * from (values
(1,'Yếu tố quan trọng nhất khi vận hành là gì?','Thông thạo nghiệp vụ'),
(2,'Khi sếp giao việc khó, nhân viên phải làm gì?','Tiếp tục cố gắng'),
(3,'Điều gì khiến nhân viên có động lực đi làm mỗi ngày?','Lòng yêu nghề'),
(4,'Đúng 17h29, sếp giao thêm việc. Bạn sẽ làm gì?','Vui vẻ tiếp nhận'),
(5,'Khi công việc chất cao như núi, nhân viên nên làm gì?','Nỗ lực hết mình'),
(6,'Sau một năm cống hiến, điều bạn mong muốn nhất là gì?','Trưởng thành hơn trong công việc'),
(7,'Sếp hỏi ai có thể nhận thêm việc. Bạn sẽ trả lời thế nào bằng tiếng Anh?','I volunteer!'),
(8,'Lần thứ năm nhận lại bộ hồ sơ vẫn thiếu chứng từ, bạn sẽ làm gì?','Chủ động hướng dẫn bổ sung'),
(9,'Sales vừa nhắn “Gấp lắm em ơi!” thì việc đầu tiên bạn cần làm là gì?','Bình tĩnh kiểm tra hồ sơ'),
(10,'Còn 5 phút đến giờ cut-off, Sales gửi thêm 10 bộ hồ sơ. Bạn sẽ làm gì?','Khẩn trương phối hợp xử lý'),
(11,'Hệ thống gặp sự cố đúng ngày cuối tháng. Bạn cần giữ vững điều gì?','Tinh thần trách nhiệm'),
(12,'Trong 5 phút, Sales hỏi “Hồ sơ của anh đến đâu rồi?” đến lần thứ 10. Bạn cần thể hiện điều gì?','Sự tận tâm'),
(13,'Khi phát hiện giao dịch có sai sót, việc đầu tiên bạn cần làm là gì?','Đánh giá mức độ ảnh hưởng'),
(14,'Chiều thứ Sáu, bạn vừa định gập laptop thì nhận email “URGENT – NHỜ HỖ TRỢ GẤP”. Bạn sẽ làm gì?','Tiếp nhận và xử lý kịp thời'),
(15,'Sếp bảo “Anh chỉ góp ý một chút” rồi gửi lại 3 trang nhận xét. Bạn cần có thái độ thế nào?','Cầu thị và tiếp thu'),
(16,'Sếp hỏi “Cuối tuần này em có bận gì không?”. Bạn sẽ trả lời thế nào?','Dạ, em luôn sẵn sàng!'),
(17,'Sếp nhắn “Em lên gặp anh một chút”. Điều đầu tiên bạn cần chuẩn bị là gì?','Đầy đủ thông tin báo cáo'),
(18,'Khi biết KPI năm sau tăng gấp đôi, bạn sẽ đón nhận tin này thế nào?','Hào hứng đón nhận thử thách'),
(19,'Sếp thông báo ngân sách năm nay có phần hạn chế. Bạn cần thể hiện điều gì?','Sự sẻ chia với tổ chức'),
(20,'Nếu được gửi một lời đến Ban Lãnh đạo trong đêm Year End Party, bạn muốn nói gì nhất?','Tri ân Ban Lãnh đạo!')
) as samples(n,q,a) where not exists (select 1 from public.word_questions);
