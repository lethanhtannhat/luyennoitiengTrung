import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    const voiceId = process.env.ELEVENLABS_VOICE_ID;
    const modelId = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';

    if (!apiKey) {
      return NextResponse.json({ error: 'TTS API key not configured' }, { status: 500 });
    }

    if (!voiceId) {
      return NextResponse.json(
        { error: 'TTS voice not configured. Set ELEVENLABS_VOICE_ID.' },
        { status: 500 }
      );
    }

    const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
    const headers = {
      'Content-Type': 'application/json',
      'xi-api-key': apiKey,
    };
    const basePayload = {
      text,
      model_id: modelId,
      output_format: 'mp3_44100_128',
    };

    let response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...basePayload,
        voice_settings: {
          stability: 0.35,
          similarity_boost: 0.85,
          style: 0.3,
          use_speaker_boost: true,
        },
      }),
    });

    // Some voices/models reject style/speaker_boost. Retry with safe settings.
    if (!response.ok && response.status === 400) {
      response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...basePayload,
          voice_settings: {
            stability: 0.45,
            similarity_boost: 0.8,
          },
        }),
      });
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`ElevenLabs API error: ${response.status} - ${errorText}`);
    }

    const audioBuffer = await response.arrayBuffer();

    return new NextResponse(audioBuffer, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.byteLength.toString(),
      },
    });
  } catch (error) {
    console.error('TTS API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate audio' },
      { status: 500 }
    );
  }
}
