export interface SentenceExample {
  text: string;
  pinyin: string;
  translation: string;
  audioFile?: string;
}

export interface LessonItem {
  id: string;
  level: number;
  hsk: number;
  title: string;
  description: string;
  category: string;
  topics: string[];
  focusPhonetics: {
    initials: string[];
    finals: string[];
    tones: number[];
  };
  sentences: SentenceExample[];
  difficulty: number;
  estimatedMinutes: number;
}

export interface LevelInfo {
  level: number;
  hsk: number;
  name: string;
  nameChinese: string;
  description: string;
  wordCount: number;
  sentenceLength: { min: number; max: number };
  characteristics: string[];
}

export interface CategoryInfo {
  id: string;
  name: string;
  nameChinese: string;
  icon: string;
}

export interface DatasetMetadata {
  version: string;
  createdAt: string;
  totalLessons: number;
  totalSentences: number;
  levels: LevelInfo[];
  categories: CategoryInfo[];
}

export interface DatasetStructure {
  metadata: DatasetMetadata;
  levels: LevelInfo[];
  categories: CategoryInfo[];
  lessons: LessonItem[];
}

export const HSK_LEVELS: LevelInfo[] = [
  {
    level: 1,
    hsk: 1,
    name: 'Sơ cấp 1',
    nameChinese: '初级一',
    description: '150 từ vựng cơ bản, câu đơn giản',
    wordCount: 150,
    sentenceLength: { min: 1, max: 5 },
    characteristics: [
      'Câu chào hỏi cơ bản',
      'Số đếm cơ bản',
      'Từ chỉ thời gian đơn giản',
      'Động từ thường dùng',
      'Tính từ cơ bản'
    ]
  },
  {
    level: 2,
    hsk: 2,
    name: 'Sơ cấp 2',
    nameChinese: '初级二',
    description: '300 từ vựng, câu giao tiếp thường ngày',
    wordCount: 300,
    sentenceLength: { min: 4, max: 8 },
    characteristics: [
      'Câu hỏi đơn giản',
      'Câu có chủ ngữ-động từ-khách ngữ',
      'Từ nối đơn giản (和, 也, 很)',
      'Đại từ nhân xưng',
      'Câu so sánh cơ bản'
    ]
  },
  {
    level: 3,
    hsk: 3,
    name: 'Trung cấp 1',
    nameChinese: '中级一',
    description: '600 từ vựng, giao tiếp công việc cơ bản',
    wordCount: 600,
    sentenceLength: { min: 6, max: 12 },
    characteristics: [
      'Câu phức đơn giản',
      'Câu điều kiện (如果, 因为...所以...)',
      'Câu trạng ngữ vị trí',
      'Câu với động từ kép',
      'Thì quá khứ và tương lai'
    ]
  },
  {
    level: 4,
    hsk: 4,
    name: 'Trung cấp 2',
    nameChinese: '中级二',
    description: '1200 từ vựng, thảo luận các chủ đề trừu tượng',
    wordCount: 1200,
    sentenceLength: { min: 10, max: 16 },
    characteristics: [
      'Câu phức phức tạp',
      'Câu đối lập (虽然...但是...)',
      'Câu kết quả (因此, 所以)',
      'Câu mục đích',
      'Từ vựng trừu tượng'
    ]
  },
  {
    level: 5,
    hsk: 5,
    name: 'Cao cấp 1',
    nameChinese: '高级一',
    description: '2500 từ vựng, giao tiếp lưu loát',
    wordCount: 2500,
    sentenceLength: { min: 14, max: 20 },
    characteristics: [
      'Câu dài với nhiều mệnh đề',
      'Thành ngữ và tục ngữ',
      'Câu ẩn dụ',
      'Câu lý luận phức tạp',
      'Từ vựng học thuật'
    ]
  },
  {
    level: 6,
    hsk: 6,
    name: 'Cao cấp 2',
    nameChinese: '高级二',
    description: '5000+ từ vựng, giao tiếp như người bản ngữ',
    wordCount: 5000,
    sentenceLength: { min: 18, max: 30 },
    characteristics: [
      'Câu văn phong phức tạp',
      'Thành ngữ bậc cao',
      'Câu hàm ý',
      'Câu văn chương',
      'Từ vựng chuyên sâu'
    ]
  }
];

export const DATASET_CATEGORIES: CategoryInfo[] = [
  { id: 'greeting', name: 'Chào hỏi', nameChinese: '问候', icon: 'hand-wave' },
  { id: 'daily', name: 'Giao tiếp hàng ngày', nameChinese: '日常', icon: 'home' },
  { id: 'family', name: 'Gia đình', nameChinese: '家庭', icon: 'users' },
  { id: 'food', name: 'Ẩm thực', nameChinese: '饮食', icon: 'utensils' },
  { id: 'shopping', name: 'Mua sắm', nameChinese: '购物', icon: 'shopping-bag' },
  { id: 'travel', name: 'Du lịch', nameChinese: '旅行', icon: 'plane' },
  { id: 'work', name: 'Công việc', nameChinese: '工作', icon: 'briefcase' },
  { id: 'health', name: 'Sức khỏe', nameChinese: '健康', icon: 'heart' },
  { id: 'education', name: 'Học tập', nameChinese: '学习', icon: 'graduation-cap' },
  { id: 'culture', name: 'Văn hóa', nameChinese: '文化', icon: 'landmark' },
  { id: 'emotion', name: 'Cảm xúc', nameChinese: '情感', icon: 'heart-handshake' },
  { id: 'news', name: 'Tin tức', nameChinese: '新闻', icon: 'newspaper' }
];

export function classifyHSKLevel(text: string, pinyin: string): number {
  const charCount = text.length;
  
  const polyphones = ['行', '和', '了', '的', '着', '都', '会', '能', '为', '着'];
  const polyphoneCount = polyphones.filter(p => text.includes(p)).length;
  
  const toneMarks = pinyin.match(/[1-4]/g) || [];
  const uniqueTones = new Set(toneMarks).size;
  
  const complexInitials = ['zh', 'ch', 'sh', 'r', 'x', 'q', 'j'];
  const hasComplexInitials = complexInitials.some(i => pinyin.includes(i));
  
  const score = 
    charCount * 1.0 +
    polyphoneCount * 2 +
    uniqueTones * 0.5 +
    (hasComplexInitials ? 3 : 0);
  
  if (score <= 5) return 1;
  if (score <= 10) return 2;
  if (score <= 18) return 3;
  if (score <= 28) return 4;
  if (score <= 40) return 5;
  return 6;
}