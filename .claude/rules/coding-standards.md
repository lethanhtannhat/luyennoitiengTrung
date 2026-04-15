# Coding Standards

## 1. Naming Conventions
- Components: PascalCase (`UserCard.tsx`)
- Hooks: camelCase với tiền tố `use` (`useAuth.ts`)
- Utilities: camelCase (`formatDate.ts`)
- Types/Interfaces: PascalCase

## 2. File Size
- Giữ file dưới 200 dòng nếu có thể.
- Tách logic (hooks) ra khỏi UI (components) khi component phức tạp.

## 3. TypeScript
- KHÔNG dùng `any`.
- Luôn định nghĩa Interface/Type cho Props và API Response.

## 4. Error Handling
- Try/Catch ở layer service.
- Hiển thị lỗi thân thiện ở layer UI.

## 5. Commits (Conventional Commits)
- `feat`: Tính năng mới
- `fix`: Sửa lỗi
- `refactor`: Cấu trúc lại, không đổi behavior
- `style`: Định dạng, không đổi logic
- `docs`: Tài liệu
