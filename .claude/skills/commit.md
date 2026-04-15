---
name: commit
description: Stage và commit thay đổi theo Conventional Commits. Tự động tạo commit message phù hợp từ git diff.
---

# /commit

Quy trình commit chuẩn cho project chinese-chat.

## Các bước thực hiện

1. Chạy `git status` để xem các file thay đổi.
2. Chạy `git diff` để đọc nội dung thay đổi.
3. Phân tích thay đổi và chọn loại commit phù hợp:
   - `feat`: Tính năng mới
   - `fix`: Sửa lỗi
   - `refactor`: Cấu trúc lại code, không đổi behavior
   - `style`: Định dạng, CSS, UI (không đổi logic)
   - `docs`: Tài liệu
   - `chore`: Build, config, dependencies
4. Stage các file liên quan: `git add <files>` (KHÔNG dùng `git add .`)
5. Tạo commit message theo format: `<type>(<scope>): <mô tả ngắn>`
   - Scope là phần bị ảnh hưởng, ví dụ: `chat`, `pronunciation`, `api`, `ui`
   - Ví dụ: `feat(chat): thêm tính năng lưu lịch sử hội thoại`
6. Commit: `git commit -m "<message>"`

## Quy tắc

- Mỗi commit chỉ làm 1 việc.
- Message bằng tiếng Việt hoặc tiếng Anh, nhất quán trong project.
- KHÔNG commit file `.env.local` hoặc credentials.
