import { NextRequest, NextResponse } from 'next/server';
import { buildPronunciationAssessment } from '@/lib/pronunciation';
import { PronunciationAudioMetrics } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const targetText = String(body?.targetText || '').trim();
    const recognizedText = String(body?.recognizedText || '').trim();
    const confidence =
      typeof body?.confidence === 'number' && Number.isFinite(body.confidence)
        ? body.confidence
        : undefined;
    const audioMetrics = body?.audioMetrics as PronunciationAudioMetrics | undefined;

    if (!targetText) {
      return NextResponse.json({ error: 'Target text is required' }, { status: 400 });
    }

    const assessment = buildPronunciationAssessment({
      targetText,
      recognizedText,
      confidence,
      audioMetrics,
    });

    return NextResponse.json({ assessment });
  } catch (error) {
    console.error('Pronunciation API Error:', error);
    return NextResponse.json({ error: 'Failed to evaluate pronunciation' }, { status: 500 });
  }
}
