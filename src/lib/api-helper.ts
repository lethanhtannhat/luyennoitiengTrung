import { NextResponse } from 'next/server';

export interface ApiError {
  message: string;
  status: number;
}

export async function handleApiRequest<T>(
  request: () => Promise<Response>,
  parser?: (data: unknown) => T
): Promise<NextResponse> {
  try {
    const response = await request();
    const rawData = await response.text();

    if (!response.ok) {
      console.error('API helper error:', rawData);
      return NextResponse.json(
        { error: 'API request failed', details: rawData },
        { status: response.status }
      );
    }

    const data = JSON.parse(rawData);
    const parsedData = parser ? parser(data) : data;

    return NextResponse.json(parsedData);
  } catch (error) {
    console.error('API helper exception:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export function parseGeminiText(data: unknown): string {
  const geminiData = data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  return geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

export function cleanJsonResponse(rawText: string): unknown {
  const cleaned = rawText.replace(/```json|```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = rawText.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Could not parse JSON from AI response');
  }
}
