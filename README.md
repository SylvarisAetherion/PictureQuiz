# Picture Quiz — Nhìn hình đoán chữ

Next.js (App Router) + TypeScript + Tailwind + Supabase (Postgres, Auth, Storage), deploy trên Vercel.

## 1. Chạy local

```bash
npm install
cp .env.example .env.local   # điền URL và anon key của Supabase
npm run dev
```

Mở http://localhost:3000.

## 2. Thiết lập Supabase

1. Tạo project tại supabase.com.
2. Vào **SQL Editor**, dán toàn bộ `supabase/migrations/0001_init.sql` và chạy. File này tạo:
   - bảng `profiles`, `questions` và bật RLS,
   - view `game_questions` (công khai, **không có đáp án**) và hàm `get_question_answer(id)`,
   - hàm `reorder_questions(ids)` (đổi thứ tự trong một transaction),
   - bucket Storage `question-images` (public đọc, chỉ admin ghi, giới hạn 5 MB, JPG/PNG/WEBP).
3. **Authentication → Users → Add user**: tạo tài khoản admin (email + mật khẩu).
4. Cấp quyền admin trong SQL Editor:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'email-cua-ban@example.com');
   ```
5. (Khuyến nghị) **Authentication → Providers → Email**: tắt "Allow new users to sign up" để không ai tự đăng ký. Dù đăng ký được, tài khoản mới chỉ có role `user` và không vào được `/admin`.

## 3. Deploy Vercel

1. Đẩy code lên GitHub, import repo vào Vercel.
2. Thêm biến môi trường: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Deploy, sau đó chạy smoke test theo checklist trong kế hoạch.

Không cần `SUPABASE_SERVICE_ROLE_KEY`.

## 4. Cách hoạt động

| Đường dẫn | Mô tả |
| --- | --- |
| `/` | Trang giới thiệu |
| `/game` | Màn hình chơi: lưới câu hỏi + sân khấu ảnh lớn |
| `/admin/login` | Đăng nhập admin |
| `/admin` | Dashboard |
| `/admin/questions` | Danh sách, tìm kiếm, lọc, đổi thứ tự, ẩn/hiện, xóa |
| `/admin/questions/new`, `/admin/questions/[id]` | Tạo / sửa câu hỏi |

Phím tắt trong game: `←` `→` chuyển câu, `Space` hiện/ẩn đáp án, `F` toàn màn hình.

### Bảo mật

- `/admin/*` được chặn ở middleware, layout (kiểm tra role `admin`) và từng server action. RLS ở database là lớp cuối.
- Bảng `questions` (có đáp án) không đọc được với anonymous. Game đọc qua view `game_questions` (không có cột `answer`); đáp án lấy từng câu qua `/api/game/questions/[id]/answer` khi bấm **Hiện đáp án**.
- **Giới hạn đã biết:** `/game` công khai nên người xem biết id câu hỏi vẫn có thể gọi endpoint đáp án (ví dụ qua tab Network). Nếu cần chống điều này thật sự, hãy yêu cầu đăng nhập để vào `/game` hoặc làm chế độ trình chiếu riêng.
- View `game_questions` chạy với quyền owner có chủ ý; Supabase Advisor có thể cảnh báo "security definer view" cho nó.

### Ảnh

Ảnh được trình duyệt upload thẳng lên Supabase Storage bằng phiên đăng nhập của admin (tránh giới hạn ~4.5 MB request body của Vercel). Tên file là UUID do hệ thống sinh. Ảnh cũ chỉ bị xóa sau khi bản ghi cập nhật thành công; nếu lưu lỗi, ảnh vừa upload được dọn đi.

### Chưa làm trong MVP

Kéo-thả đổi thứ tự (hiện dùng nút ↑ ↓), nhiều bộ đề, điểm số, đội chơi, đồng hồ đếm ngược.
