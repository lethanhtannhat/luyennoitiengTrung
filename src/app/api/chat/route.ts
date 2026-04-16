import { NextRequest, NextResponse } from 'next/server';
import { getSystemPrompt } from '@/lib/ai/prompts';
import { HSKLevel, Topic } from '@/types';

/**
 * Loại bỏ reasoning trace của model (vd: minimax-m2.5 trả về cả phần
 * "Okay, the user just said..." trong content). Giữ lại nội dung bắt đầu
 * từ ký tự Hán đầu tiên, đồng thời bỏ các block <think>...</think>.
 */
function sanitizeReply(raw: string): string {
  if (!raw) return '';
  let text = raw.replace(/<think[^>]*>[\s\S]*?<\/think>/gi, '').trim();
  // Bỏ các channel marker kiểu "analysis...assistantfinal" nếu có
  text = text.replace(/^[\s\S]*?\bassistantfinal\b\s*/i, '').trim();
  // Nếu trong text có ký tự Hán, cắt từ ký tự Hán đầu tiên để loại bỏ
  // phần reasoning tiếng Anh đứng trước.
  const firstHan = text.search(/[\u3400-\u9FFF]/);
  if (firstHan > 0) {
    text = text.slice(firstHan).trim();
  }
  return text;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages, hskLevel = 1, topic = 'daily' } = body;
    const systemPrompt = getSystemPrompt(hskLevel as HSKLevel, topic as Topic);

    const apiKey = process.env.OPENROUTER_API_KEY || '';
    const model = process.env.OPENROUTER_MODEL || 'minimax/minimax-m2.5:free';
    
    if (!apiKey) {
      return NextResponse.json({ reply: 'Lỗi cấu hình API' }, { status: 500 });
    }

    const contents = [
      { role: 'system', content: systemPrompt + '\n\n[NOW START CONVERSATION]' },
      ...messages
        .filter((m: { content: unknown }) => m && m.content)
        .map((m: { role: string; content: unknown }) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: String(m.content)
            .replace(/image\.png/g, '')
            .replace(/data:image\/[^,]+,[^>]*/g, '')
            .replace(/\[image[^\]]*\]/gi, '')
            .replace(/\(image[^)]*\)/gi, '')
            .replace(/\!\[image\]\([^)]*\)/gi, '')
            .replace(/<img[^>]*>/gi, '')
            .trim()
        }))
    ].filter((m: { content: string }) => m.content.length > 0);

    const payload = {
      model,
      messages: contents,
      max_tokens: 800,
      reasoning: { exclude: true },
    };

    const apiResponse = await fetch(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://chinese-chat.vercel.app',
          'X-Title': 'Chinese Chat'
        },
        body: JSON.stringify(payload),
      }
    );

    const responseText = await apiResponse.text();
    
    if (apiResponse.status === 429) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      const retryResponse = await fetch(
        'https://openrouter.ai/api/v1/chat/completions',
        { 
          method: 'POST', 
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            'HTTP-Referer': 'https://chinese-chat.vercel.app',
            'X-Title': 'Chinese Chat'
          }, 
          body: JSON.stringify(payload) 
        }
      );
      if (!retryResponse.ok) {
        return NextResponse.json({ reply: 'Hệ thống đang bận, vui lòng thử lại sau vài giây.' }, { status: 429 });
      }
      const retryText = await retryResponse.text();
      try {
        const retryData = JSON.parse(retryText);
        const retryReply = sanitizeReply(retryData.choices?.[0]?.message?.content || '');
        if (retryReply) return NextResponse.json({ reply: retryReply });
      } catch { /* fall through */ }
      return NextResponse.json({ reply: 'Hệ thống đang bận, vui lòng thử lại sau vài giây.' }, { status: 429 });
    }

    if (!apiResponse.ok) {
      console.error('OpenRouter API error:', apiResponse.status, responseText);
      return NextResponse.json({ reply: 'Xin lỗi, có lỗi xảy ra. Vui lòng thử lại.' }, { status: 500 });
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      console.error('Invalid JSON:', responseText);
      return NextResponse.json({ reply: 'Xin lỗi, phản hồi không hợp lệ.' }, { status: 500 });
    }

    const rawReply = data.choices?.[0]?.message?.content || '';
    const reply = sanitizeReply(rawReply);

    if (!reply) {
      console.error('Empty reply from OpenRouter. Full response:', JSON.stringify(data, null, 2));
      return NextResponse.json({ reply: 'Xin lỗi, không nhận được phản hồi.' }, { status: 500 });
    }
    
    return NextResponse.json({ reply });
  } catch (error) {
    console.error('Chat API Error:', error);
    return NextResponse.json({ reply: 'Xin lỗi, có lỗi server. Vui lòng thử lại.' }, { status: 500 });
  }
}