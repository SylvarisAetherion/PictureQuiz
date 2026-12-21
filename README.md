# Picture Quiz — Nhìn hình đoán chữ

Next.js (App Router) + TypeScript + Tailwind + Supabase (Postgres, Auth, Storage), deploy trên Vercel.

## 1. Chạy local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Mở `.env.local` và điền đủ 3 biến (lấy ở Supabase → Project Settings → API):

| Biến | Dùng ở | Ghi chú |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | trình duyệt + server | URL của project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | trình duyệt + server | anon key, đi qua RLS |
| `SUPABASE_SECRET_KEY` | **chỉ server** | secret / service role key. Dùng để đọc role trong `profiles` (middleware, server action, API). Bỏ qua RLS nên **tuyệt đối không** thêm tiền tố `NEXT_PUBLIC_` và không commit |

Mở http://localhost:3000.

## 2. Thiết lập Supabase

1. Tạo project tại supabase.com.
2. Vào **SQL Editor**, chạy lần lượt các file trong `supabase/migrations/` theo thứ tự tên file:
   - `0001_init.sql`: bảng `profiles`, `questions` và bật RLS; view `game_questions` (**không có đáp án**) và hàm `get_question_answer(id)`; hàm `reorder_questions(ids)` (đổi thứ tự trong một transaction); bucket Storage `question-images` (public đọc, chỉ admin ghi, giới hạn 5 MB, JPG/PNG/WEBP),
   - `0002_multiple_images.sql`: chuyển `image_path` thành `image_paths` (mỗi câu hỏi có nhiều ảnh) và tạo lại view `game_questions`,
   - `0003_fix_permissions.sql`: cấp quyền bảng cho role `authenticated`.
3. **Authentication → Users → Add user**: tạo tài khoản (email + mật khẩu).
4. Cấp quyền cho tài khoản trong SQL Editor. Mỗi tài khoản có một role trong `public.profiles`:
   - `user` (mặc định): vào được `/game`.
   - `admin`: vào được `/game` và `/admin`.

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'email-cua-ban@example.com');
   ```
5. (Khuyến nghị) **Authentication → Providers → Email**: tắt "Allow new users to sign up" để không ai tự đăng ký. Dù đăng ký được, tài khoản mới chỉ có role `user`: chơi được game nhưng không vào được `/admin`.

## 3. Deploy Vercel

1. Đẩy code lên GitHub, import repo vào Vercel.
2. Thêm 3 biến môi trường ở bảng trên: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`. Thiếu `SUPABASE_SECRET_KEY` thì đăng nhập và kiểm tra quyền sẽ lỗi.
3. Deploy, rồi kiểm tra nhanh: đăng nhập admin, tạo một câu hỏi có ảnh, mở `/game` và bấm **Hiện đáp án**.

## 4. Cách hoạt động

| Đường dẫn | Quyền | Mô tả |
| --- | --- | --- |
| `/` | công khai | Trang giới thiệu; hiện nút **Vào chơi** / **Quản trị** khi đã đăng nhập |
| `/admin/login` | công khai | Đăng nhập. `admin` được chuyển tới `/admin`, `user` được chuyển tới `/game` |
| `/game` | `user`, `admin` | Màn hình chơi: lưới câu hỏi + sân khấu ảnh lớn |
| `/admin` | `admin` | Dashboard |
| `/admin/questions` | `admin` | Danh sách, tìm kiếm, lọc, đổi thứ tự, ẩn/hiện, xóa |
| `/admin/questions/new`, `/admin/questions/[id]` | `admin` | Tạo / sửa câu hỏi (nhiều ảnh mỗi câu) |

Phím tắt trong game: `←` `→` chuyển câu, `Space` hiện/ẩn đáp án, `F` toàn màn hình.

### Bảo mật

- `/admin/*` được chặn ở middleware, layout (kiểm tra role `admin`) và từng server action. RLS ở database là lớp cuối.
- `/game` và `/api/game/*` yêu cầu đăng nhập với role `user` hoặc `admin`; middleware và từng API route đều kiểm tra. Chưa đăng nhập: trang `/game` chuyển về `/admin/login`, API trả 401.
- Role được đọc từ bảng `profiles` bằng `SUPABASE_SECRET_KEY` (server-only, bỏ qua RLS). Không để key này lộ ra phía trình duyệt.
- Bảng `questions` (có đáp án) không đọc được với anonymous. Game đọc qua view `game_questions` (không có cột `answer`); đáp án lấy từng câu qua `/api/game/questions/[id]/answer` khi bấm **Hiện đáp án**.
- **Giới hạn đã biết:** tài khoản đã đăng nhập (kể cả role `user`) biết id câu hỏi vẫn có thể gọi endpoint đáp án (ví dụ qua tab Network). Nếu cần chống điều này thật sự, hãy làm chế độ trình chiếu riêng cho quản trò hoặc chỉ trả đáp án cho `admin`.
- View `game_questions` chạy với quyền owner có chủ ý; Supabase Advisor có thể cảnh báo "security definer view" cho nó.

### Ảnh

Ảnh được trình duyệt upload thẳng lên Supabase Storage bằng phiên đăng nhập của admin (tránh giới hạn ~4.5 MB request body của Vercel). Tên file là UUID do hệ thống sinh. Ảnh cũ chỉ bị xóa sau khi bản ghi cập nhật thành công; nếu lưu lỗi, ảnh vừa upload được dọn đi.

### Chưa làm trong MVP

Kéo-thả đổi thứ tự (hiện dùng nút ↑ ↓), nhiều bộ đề, điểm số, đội chơi, đồng hồ đếm ngược.
