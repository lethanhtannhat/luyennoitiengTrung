import { ChatSession, HSKLevel, Message, Topic, MessageAnalysis, PronunciationAssessment, PronunciationAudioMetrics } from '@/types';

class AiService {
  async sendMessage(messages: Message[], hskLevel: HSKLevel, topic: Topic): Promise<string> {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, hskLevel, topic }),
    });

    const data = await response.json();
    if (!response.ok) {
      // Return the server's fallback reply instead of throwing
      if (data.reply) return data.reply;
      throw new Error('Failed to send message');
    }
    return data.reply;
  }

  async translateToVietnamese(text: string): Promise<string> {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) return '';
    const data = await response.json();
    return data.translation;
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
        body: JSON.stringify({ userMessage, contextMessages, hskLevel }),
      });

      if (!response.ok) return null;
      const data = await response.json();
      return data.analysis;
    } catch (error) {
      console.error('Analysis error:', error);
      return null;
    }
  }

  async evaluatePronunciation(
    targetText: string,
    recognizedText: string,
    confidence?: number,
    audioMetrics?: PronunciationAudioMetrics
  ): Promise<PronunciationAssessment | null> {
    try {
      const response = await fetch('/api/pronunciation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetText, recognizedText, confidence, audioMetrics }),
      });

      if (!response.ok) return null;
      const data = await response.json();
      return data.assessment;
    } catch (error) {
      console.error('Pronunciation evaluation error:', error);
      return null;
    }
  }

  getInitialMessage(topic: Topic): string {
    const prompts: Record<Topic, string> = {
      travel: '你好！准备好去中国旅行了吗？我们可以练习在机场、酒店或餐厅的对话。[VI: Chào bạn! Bạn đã sẵn sàng du lịch Trung Quốc chưa? Chúng ta có thể luyện tập hội thoại tại sân bay, khách sạn hoặc nhà hàng.]',
      work: '你好！今天的办公室工作怎么样？我们可以练习职场用语。[VI: Chào bạn! Công việc văn phòng hôm nay thế nào? Chúng ta có thể luyện tập thuật ngữ công sở.]',
      shopping: '你好！想买点什么吗？我们可以练习在商场讨价还价。[VI: Chào bạn! Bạn muốn mua gì không? Chúng ta có thể luyện tập mặc cả ở trung tâm thương mại.]',
      food: '你好！饿了吗？我们可以聊聊中国美食和怎么点菜。[VI: Chào bạn! Đói chưa? Chúng ta có thể trò chuyện về món ăn Trung Hoa và cách gọi món.]',
      friends: '你好！想交新朋友吗？我们可以练习自我介绍和日常聊天。[VI: Chào bạn! Muốn kết bạn mới không? Chúng ta có thể luyện tập giới thiệu bản thân và tán gẫu hàng ngày.]',
      culture: '你好！对中国文化感兴趣吗？我们可以聊聊传统节日和习俗。[VI: Chào bạn! Bạn có hứng thú với văn hóa Trung Hoa không? Chúng ta có thể trò chuyện về lễ hội truyền thống và phong tục.]',
      daily: '你好！今天过得怎么样？让我们开始用中文聊天吧。[VI: Chào bạn! Hôm nay bạn thế nào? Hãy bắt đầu trò chuyện bằng tiếng Trung nhé.]',
      custom: '你好！今天你想聊什么话题？[VI: Chào bạn! Hôm nay bạn muốn nói về chủ đề gì?]',
    };

    return prompts[topic] || prompts.daily;
  }
}

export const aiService = new AiService();
