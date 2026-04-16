import {
  HSKLevel,
  Message,
  MessageAnalysis,
  PronunciationAssessment,
  PronunciationAudioMetrics,
  Topic,
} from '@/types';
import { getSystemPrompt, INITIAL_MESSAGES } from './prompts';

export interface AIProvider {
  sendMessage(messages: Message[], hskLevel: HSKLevel, topic: Topic): Promise<string>;
  translateToVietnamese(text: string): Promise<string | undefined>;
  analyzeMessage(
    userMessage: string,
    contextMessages: Message[],
    hskLevel: HSKLevel
  ): Promise<MessageAnalysis | null>;
  evaluatePronunciation(
    targetText: string,
    recognizedText: string,
    confidence?: number,
    audioMetrics?: PronunciationAudioMetrics
  ): Promise<PronunciationAssessment>;
  getInitialMessage(topic: Topic): string;
}

class FreeAIProvider implements AIProvider {
  async sendMessage(messages: Message[], hskLevel: HSKLevel, topic: Topic): Promise<string> {
    const systemPrompt = getSystemPrompt(hskLevel, topic);

    const conversationHistory = messages.map((m) => {
      if (m.role === 'assistant' && m.translation) {
        return {
          role: 'assistant' as const,
          content: `${m.content} [VI: ${m.translation}]`,
        };
      }

      return {
        role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.content,
      };
    });

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemPrompt,
          messages: conversationHistory,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.reply) {
        console.error('API error:', data.error || 'Unknown error');
        return '抱歉，我现在有点忙，我们稍后再聊吧！😊';
      }

      return data.reply;
    } catch (error) {
      console.error('AI API Error:', error);
      return '抱歉，我现在有点忙，我们稍后再聊吧！😊';
    }
  }

  async translateToVietnamese(text: string): Promise<string | undefined> {
    const input = text.trim();
    if (!input) {
      return undefined;
    }

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: input }),
      });

      const data = await response.json();
      if (!response.ok || !data.translation) {
        return undefined;
      }

      const translation = String(data.translation).trim();
      return translation || undefined;
    } catch {
      return undefined;
    }
  }

  async analyzeMessage(
    userMessage: string,
    contextMessages: Message[],
    hskLevel: HSKLevel
  ): Promise<MessageAnalysis | null> {
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userMessage,
          contextMessages,
          hskLevel,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.analysis) {
        console.error('Analyze API error:', data.error);
        return null;
      }

      return data.analysis as MessageAnalysis;
    } catch (error) {
      console.error('Analyze Error:', error);
      return null;
    }
  }

  async evaluatePronunciation(
    targetText: string,
    recognizedText: string,
    confidence?: number,
    audioMetrics?: PronunciationAudioMetrics
  ): Promise<PronunciationAssessment> {
    const response = await fetch('/api/pronunciation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetText,
        recognizedText,
        confidence,
        audioMetrics,
      }),
    });

    const data = await response.json();
    if (!response.ok || !data.assessment) {
      throw new Error(data.error || 'Failed to evaluate pronunciation');
    }

    return data.assessment as PronunciationAssessment;
  }

  getInitialMessage(topic: Topic): string {
    return INITIAL_MESSAGES[topic];
  }
}

export const aiProvider: AIProvider = new FreeAIProvider();
