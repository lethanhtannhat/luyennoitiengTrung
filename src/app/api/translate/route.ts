import { NextRequest, NextResponse } from 'next/server';

function cleanTranslation(text: string): string {
  let t = text;
  // Strip reasoning blocks (<think>...</think>) from reasoning models
  t = t.replace(/<think[^>]*>[\s\S]*?<\/think>/gi, '').trim();
  // Strip "analysis...assistantfinal" channel markers
  t = t.replace(/^[\s\S]*?\bassistantfinal\b\s*/i, '').trim();
  // If result starts with non-Vietnamese/non-Latin characters followed by Vietnamese,
  // trim the leading English reasoning (heuristic: take text after last newline group)
  const lines = t.split(/\n+/).map(l => l.trim()).filter(Boolean);
  if (lines.length > 1) {
    // Keep only the last line (final answer) if multiple lines exist
    t = lines[lines.length - 1];
  }
  return t
    .replace(/^\s*\[?VI\s*:\s*/i, '')
    .replace(/\]\s*$/, '')
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim();
}

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();
    const input = String(text || '').trim();

    if (!input) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    const apiKey = process.env.OPENROUTER_API_KEY || '';
    const model = process.env.OPENROUTER_MODEL || 'minimax/minimax-m2.5:free';
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENROUTER_API_KEY not configured' }, { status: 500 });
    }

    const messages = [
      {
        role: 'system',
        content: 'Dịch câu sau sang tiếng Việt tự nhiên. Chỉ trả về đúng bản dịch tiếng Việt, không giải thích, không thêm nhãn.'
      },
      { role: 'user', content: input }
    ];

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
        body: JSON.stringify({
          model,
          messages,
          max_tokens: 300,
          reasoning: { exclude: true },
        }),
      }
    );

    const responseText = await apiResponse.text();
    if (!apiResponse.ok) {
      return NextResponse.json({ error: `Translation failed: ${responseText}` }, { status: 500 });
    }

    let data: unknown;
    try {
      data = JSON.parse(responseText);
    } catch {
      return NextResponse.json({ error: 'Invalid translation response' }, { status: 500 });
    }

    const rawTranslation = (data as { choices?: Array<{ message?: { content?: string } }> })
      .choices?.[0]?.message?.content;
    const translation = cleanTranslation(String(rawTranslation || ''));

    if (!translation) {
      return NextResponse.json({ error: 'Empty translation' }, { status: 500 });
    }

    return NextResponse.json({ translation });
  } catch (error) {
    console.error('Translate API Error:', error);
    return NextResponse.json({ error: 'Failed to translate' }, { status: 500 });
  }
}