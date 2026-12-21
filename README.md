# TF Game Show · Say the Word và Nhìn hình đoán chữ

## Cập nhật dự án PictureQuiz đang chạy

Bản này dựa trên commit `c47814b` của nhánh main. Giữ nguyên project Supabase, tài khoản, cấu hình Vercel, kho ảnh và đường dẫn Game 2.

1. Trong SQL Editor của Supabase hiện tại, chạy riêng `supabase/migrations/0004_word_questions.sql`. Script cần hàm `public.is_admin()` của dự án cũ. Không chạy lại các migration cũ trên hệ thống đang dùng.
2. Nếu muốn có 20 câu mẫu, chạy `supabase/seed_words.sql` trước khi thêm câu đầu tiên. Script chỉ nạp khi bảng trống.
3. Giữ nguyên `.env.local` và kiểm tra trên Vercel có đủ ba biến trong `.env.example`. Chỉ đặt `SUPABASE_SECRET_KEY` phía máy chủ. Không commit khóa thật.
4. Áp dụng bản vá trên nhánh mới trong repo local còn sạch, hoặc sao chép mã nguồn đã giải nén vào repo. Chỉ chọn một cách. Ví dụ với bản vá để ở thư mục cha của repo, chạy từ thư mục gốc repo.

```bash
git switch -c feature/say-the-word
git apply --check ../PictureQuiz.patch
git apply ../PictureQuiz.patch
npm ci
npm run typecheck
npm run build
npm start
```

5. Thử đăng nhập bằng tài khoản người chơi và quản trị. Kiểm tra cả hai trò chơi, tạo một câu thử, sửa đáp án, ẩn, hiện và xóa. Sau mỗi lần sửa, tải lại tab đang trình chiếu để lấy bộ câu hỏi mới. Kiểm tra thay đổi với `git status` trước khi commit và đẩy nhánh lên GitHub để triển khai theo quy trình Vercel hiện có.

## Điều khiển

| Đường dẫn | Chức năng |
| --- | --- |
| `/` | Chọn game sau khi đăng nhập bằng tài khoản user hoặc admin |
| `/game/words` | Game 1 · Say the Word |
| `/game` | Game 2 · Nhìn hình đoán chữ |
| `/admin/words` | Quản lý câu hỏi và đáp án Game 1 |
| `/admin/questions` | Quản lý câu hỏi hình ảnh Game 2 |

Chọn ô số để bắt đầu. Phím ← và → chuyển câu, Space hiện hoặc ẩn đáp án, F bật hoặc tắt toàn màn hình. Bấm **Chọn game** để quay lại. Tiến trình của lượt chơi đặt lại khi rời màn chơi.

Game 1 sắp xếp theo số thứ tự tăng dần. Khi trùng số, câu tạo trước sẽ đứng trước. Chữ gợi ý lấy từ ký tự đầu của đáp án. Danh sách trình chiếu chỉ có câu đang hiện và không kèm đáp án. Tài khoản được chơi vẫn có thể yêu cầu đáp án từng câu qua API. BTC nên dùng tài khoản trình chiếu riêng nếu muốn giữ bí mật đáp án với khán giả.

### Ảnh

Ảnh được trình duyệt upload thẳng lên Supabase Storage bằng phiên đăng nhập của admin (tránh giới hạn ~4.5 MB request body của Vercel). Tên file là UUID do hệ thống sinh. Ảnh cũ chỉ bị xóa sau khi bản ghi cập nhật thành công; nếu lưu lỗi, ảnh vừa upload được dọn đi.

### Chưa làm trong MVP

Kéo-thả đổi thứ tự (hiện dùng nút ↑ ↓), nhiều bộ đề, điểm số, đội chơi, đồng hồ đếm ngược.
