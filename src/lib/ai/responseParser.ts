import { SuggestedReply } from '@/types';

export interface ParsedAssistantResponse {
  chineseText: string;
  vietnameseTranslation?: string;
}

const VIETNAMESE_TAG_REGEX = /\[VI:\s*([\s\S]*?)\]/gi;
const VIETNAMESE_LINE_REGEX = /(?:^|\n)\s*(?:VI|Vietnamese|Tiếng\s*Việt)\s*[:：]\s*(.+)$/gim;
const SUGGEST_TAG_REGEX = /\[SUGGEST:\s*([^\]]+)\|([^\]]+)\]/gi;

function normalizeWhitespace(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
}

export function parseSuggestedReplies(raw: string): SuggestedReply[] {
  const results: SuggestedReply[] = [];
  
  // Try [SUGGEST: 中文 | pinyin | Vietnamese] format (with pinyin)
  const suggestRegexWithPinyin = /\[SUGGEST:\s*([^\|]+)\|([^\|]+)\|([^\]]+)\]/gi;
  let match;
  while ((match = suggestRegexWithPinyin.exec(raw)) !== null && results.length < 3) {
    const chinese = match[1].trim();
    const pinyin = match[2].trim();
    const vietnamese = match[3].trim();
    if (chinese && vietnamese) {
      results.push({ chinese, pinyin, vietnamese });
    }
  }
  
  // Fallback: Try [SUGGEST: 中文 | Vietnamese] format (without pinyin)
  if (results.length === 0) {
    const suggestRegex = /\[SUGGEST:\s*([^\]]+)\|([^\]]+)\]/gi;
    while ((match = suggestRegex.exec(raw)) !== null && results.length < 3) {
      const chinese = match[1].trim();
      const vietnamese = match[2].trim();
      if (chinese && vietnamese) {
        results.push({ chinese, vietnamese });
      }
    }
  }
  
  // Fallback: Try extracting from lines with "→" or "👉" or numbered suggestions
  if (results.length === 0) {
    const lines = raw.split('\n').filter(l => l.trim());
    for (const line of lines) {
      const fallbackMatch = line.match(/(?:^|\s)[\u4e00-\u9fff]+[‑\-–—:]\s*([^(\n]+)/);
      if (fallbackMatch && results.length < 3) {
        const chinese = fallbackMatch[0].split(/[‑\-–—:]/)[0].trim();
        const vietnamese = fallbackMatch[1].trim();
        if (chinese && vietnamese && chinese.length < 30) {
          results.push({ chinese, vietnamese });
        }
      }
    }
  }
  
  return results;
}

export function parseAssistantResponse(raw: string): ParsedAssistantResponse {
  const translations: string[] = [];

  // Strip SUGGEST tags first so they don't appear in Chinese text
  const withoutSuggest = raw.replace(SUGGEST_TAG_REGEX, ' ');

  let withoutTranslation = withoutSuggest.replace(VIETNAMESE_TAG_REGEX, (_, translation: string) => {
    const cleaned = normalizeWhitespace(translation);
    if (cleaned) {
      translations.push(cleaned);
    }
    return ' ';
  });

  if (translations.length === 0) {
    withoutTranslation = withoutTranslation.replace(VIETNAMESE_LINE_REGEX, (_, translation: string) => {
      const cleaned = normalizeWhitespace(translation);
      if (cleaned) {
        translations.push(cleaned);
      }
      return ' ';
    });
  }

  const chineseText = normalizeWhitespace(withoutTranslation);

  return {
    chineseText,
    vietnameseTranslation: translations.length > 0 ? translations.join(' ') : undefined,
  };
}

export function toSpeakableChinese(raw: string): string {
  const { chineseText } = parseAssistantResponse(raw);

  return normalizeWhitespace(
    chineseText
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[_*`#<>~]/g, ' ')
      .replace(/[^\u3000-\u303F\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF0-9\s，。！？、；：,.!?'"“”‘’（）()\-]/g, ' ')
  );
}
