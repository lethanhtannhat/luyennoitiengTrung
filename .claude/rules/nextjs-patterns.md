# Next.js Patterns

> **QUAN TRỌNG**: Phiên bản Next.js này có thể có breaking changes so với training data.
> Luôn kiểm tra `node_modules/next/dist/docs/` nếu gặp lỗi API.

## 1. App Router
- Dùng `page.tsx` cho routes, `layout.tsx` cho shared layouts.
- Components không phải route → đặt trong `src/components/`, không để trực tiếp trong `app/`.

## 2. Server vs Client Components
- Mặc định: Server Components.
- Chỉ thêm `'use client'` khi cần interactivity (useState, useEffect, event handlers).

## 3. API Routes
- Đặt trong `src/app/api/[route]/route.ts`.
- Export named functions: `GET`, `POST`, `PUT`, `DELETE`.
- Dùng `NextResponse.json()` để trả về response.

## 4. Environment Variables
- Server-side: `process.env.VAR_NAME`
- Client-side: phải có tiền tố `NEXT_PUBLIC_`
- Khai báo trong `.env.local`, không commit file này.
