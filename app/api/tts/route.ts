import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);

// Dedicated v1beta client required for speechMetadata and speechConfig
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets.' },
        { status: 500 }
      );
    }

    const body = (await req.json()) as {
      text?: string;
      voiceName?: string;
      style?: string;
    };

    const text = (body.text ?? '').trim();
    if (!text || text.length > 600) {
      return NextResponse.json(
        { error: 'Text must be between 1 and 600 characters.' },
        { status: 400 }
      );
    }

    const voiceName = ALLOWED_VOICES.has(body.voiceName ?? '')
      ? (body.voiceName as string)
      : 'Kore';

    const style = (body.style ?? 'Clear, engaging short-form documentary narrator').trim();

    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: {
                style,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return NextResponse.json(
        { error: 'No audio was returned by the TTS model.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      voiceName,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'TTS generation failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
