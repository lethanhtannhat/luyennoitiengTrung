import { pinyin } from 'pinyin-pro';

export function textToPinyin(text: string): string {
  if (!text || !/[\u4e00-\u9fff]/.test(text)) return text;

  const result = pinyin(text, {
    toneType: 'symbol',
    type: 'array',
    nonZh: 'consecutive',
  });

  return result.join(' ');
}

export function extractChinese(text: string): string {
  return text.match(/[\u4e00-\u9fff]+/g)?.join('') || '';
}

export function hasChinese(text: string): boolean {
  return /[\u4e00-\u9fff]/.test(text);
}
