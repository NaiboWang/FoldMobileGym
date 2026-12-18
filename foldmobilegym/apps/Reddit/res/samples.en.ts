// Exact built-in display text only; source data and user edits stay unchanged.
export const samplesEn: ReadonlyMap<string, string> = new Map([
  ["有没有人也会半夜突然想整理房间?", "Does anyone else suddenly feel like cleaning their room at midnight?"],
  ["明明很困了,但一想到明天事情多,就忍不住开始收拾桌面、整理衣柜,结果越收拾越精神。你们会这样吗?", "I am already sleepy, but thinking about tomorrow's busy schedule makes me start clearing my desk and organizing my wardrobe. Then I feel even more awake. Does this happen to you too?"],
]);

const originals: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "my_post_1": {
    "title": "有没有人也会半夜突然想整理房间?",
    "content": "明明很困了,但一想到明天事情多,就忍不住开始收拾桌面、整理衣柜,结果越收拾越精神。你们会这样吗?"
  }
};

export function samplePostText(id: string, field: string, value: string, display: (text: string) => string): string {
  return Object.hasOwn(originals, id) && originals[id][field] === value ? display(value) : value;
}
