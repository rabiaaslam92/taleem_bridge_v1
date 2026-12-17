/* Free learning resources + helplines. Video lessons: NCHD "Adult Literacy Video Lessons" page
 * (nchd.org.pk, checked 2026-12-17). Titles are ours (the source only lists thumbnails). */
export interface VideoLesson { id: string; youtube: string; title_ur: string; subject: 'urdu' | 'math' }

export const NCHD_VIDEOS: VideoLesson[] = [
  { id: 'u1', youtube: 'Mai9ykqufiM', title_ur: 'اردو — سبق 1', subject: 'urdu' },
  { id: 'u2', youtube: 'lz0kB40zNJQ', title_ur: 'اردو — سبق 2', subject: 'urdu' },
  { id: 'u3', youtube: 'Ijt3CeUdMco', title_ur: 'اردو — سبق 3', subject: 'urdu' },
  { id: 'u4', youtube: '7rhHpNsx4ss', title_ur: 'اردو — سبق 4', subject: 'urdu' },
  { id: 'u5', youtube: 'yN4iO2z3spE', title_ur: 'اردو — سبق 5', subject: 'urdu' },
  { id: 'u6', youtube: 'L_4mzPjnWLM', title_ur: 'اردو — سبق 6', subject: 'urdu' },
  { id: 'u7', youtube: 'K7J_bvQ5LWc', title_ur: 'اردو — سبق 7', subject: 'urdu' },
  { id: 'u8', youtube: '6Shke0x1gA4', title_ur: 'اردو — سبق 8', subject: 'urdu' },
  { id: 'u9', youtube: 'HYVdlgT8_zM', title_ur: 'اردو — اضافی سبق', subject: 'urdu' },
  { id: 'm1', youtube: 'cz6JRxZys4Y', title_ur: 'حساب — سبق 1', subject: 'math' },
  { id: 'm2', youtube: 'HvOiZ68LqyI', title_ur: 'حساب — سبق 2', subject: 'math' },
];

export interface Helpline { id: string; ur: string; number: string; note_ur: string }

/** Public emergency / support numbers. Admin: re-confirm before the pilot. */
export const HELPLINES: Helpline[] = [
  { id: 'police', ur: 'پولیس ایمرجنسی', number: '15', note_ur: 'فوری خطرے کی صورت میں' },
  { id: 'rescue', ur: 'ریسکیو', number: '1122', note_ur: 'ایمبولینس اور ہنگامی مدد' },
  { id: 'women-punjab', ur: 'خواتین ہیلپ لائن (پنجاب)', number: '1043', note_ur: 'پنجاب کمیشن برائے حقوقِ نسواں' },
  { id: 'human-rights', ur: 'انسانی حقوق ہیلپ لائن', number: '1099', note_ur: 'قانونی مشورہ (وزارت انسانی حقوق)' },
];
