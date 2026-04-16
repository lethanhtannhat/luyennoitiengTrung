import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userMessage, contextMessages, hskLevel } = body;

    const apiKey = process.env.OPENROUTER_API_KEY || '';
    const model = process.env.OPENROUTER_MODEL || 'minimax/minimax-m2.5:free';
    
    if (!apiKey) {
      return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
    }

    const systemPrompt = `Bạn là một giáo viên tiếng Trung chuyên nghiệp. Nhiệm vụ của bạn là phân tích và chấm điểm câu tiếng Trung của người học.

YÊU CẦU PHÂN TÍCH:
1. Grammar Score (1-10): Đánh giá ngữ pháp - câu có đúng ngữ pháp không?
2. Vocabulary Score (1-10): Đánh giá từ vựng - có phù hợp với cấp độ HSK không?
3. Naturalness Score (1-10): Đánh giá mức độ tự nhiên - có giống người bản xứ không?

PHÂN TÍCH CHI TIẾT:
- Grammar Errors: Liệt kê các lỗi ngữ pháp (nếu có)
- Suggestions: Gợi ý cách nói tốt hơn
- Better Words: Gợi ý từ/ngữ hay hơn

CẤP ĐỘ HSK: ${hskLevel || 1}

TRẢ LỜI THEO JSON:
{
  "grammarScore": số,
  "vocabularyScore": số,
  "naturalnessScore": số,
  "grammarErrors": ["lỗi 1", "lỗi 2"],
  "suggestions": ["gợi ý 1", "gợi ý 2"],
  "betterWords": ["từ hay 1", "từ hay 2"],
  "summary": "tóm tắt ngắn gọn bằng tiếng Việt"
}

CHỈ TRẢ LỜI JSON, KHÔNG THÊM GÌ KHÁC!`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Hãy phân tích câu sau:\n\n"${userMessage}"` }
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
          max_tokens: 1000
        }),
      }
    );

    const responseText = await apiResponse.text();
    
    if (!apiResponse.ok) {
      console.error('Analyze API error:', responseText);
      return NextResponse.json({ error: 'Analysis failed' }, { status: 500 });
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      const rawText = data?.choices?.[0]?.message?.content || '';
      const cleaned = rawText.replace(/```json|```/g, '').trim();
      try {
        data = JSON.parse(cleaned);
      } catch {
        const match = rawText.match(/\{[\s\S]*\}/);
        if (match) {
          data = JSON.parse(match[0]);
        } else {
          data = {
            grammarScore: 7,
            vocabularyScore: 7,
            naturalnessScore: 7,
            grammarErrors: [],
            suggestions: [],
            betterWords: [],
            summary: 'Câu trả lời tạm được.'
          };
        }
      }
    }

    const analysis = {
      grammarScore: data.grammarScore || 7,
      vocabularyScore: data.vocabularyScore || 7,
      naturalnessScore: data.naturalnessScore || 7,
      grammarErrors: data.grammarErrors || [],
      suggestions: data.suggestions || [],
      betterWords: data.betterWords || [],
      summary: data.summary || ''
    };

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error('Analyze API Error:', error);
    return NextResponse.json(
      { error: 'Analysis failed' },
      { status: 500 }
    );
  }
}