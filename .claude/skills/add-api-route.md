---
name: add-api-route
description: Scaffold một API route mới cho Next.js App Router. Cung cấp tên route và method, skill sẽ tạo đúng cấu trúc file.
---

# /add-api-route

Tạo API route mới theo chuẩn Next.js App Router.

## Cách dùng

```
/add-api-route <route-name> [method]
```

Ví dụ: `/add-api-route vocabulary POST`

## Các bước thực hiện

1. Xác định route name và HTTP method từ prompt (mặc định: GET + POST).
2. Đọc một API route hiện có (ví dụ `src/app/api/chat/route.ts`) để hiểu pattern.
3. Tạo file `src/app/api/<route-name>/route.ts` với cấu trúc:

```typescript
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // TODO: implement logic
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

4. Hỏi user về input/output schema trước khi implement logic phức tạp.

## Quy tắc

- Luôn bọc trong try/catch.
- Dùng `NextResponse.json()`, không dùng `new Response()`.
- Validate input ở đầu function.
- KHÔNG hardcode API keys — đọc từ `process.env`.
