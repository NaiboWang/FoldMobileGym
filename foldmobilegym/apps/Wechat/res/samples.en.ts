import defaults from '../data/defaults.json';

const originalMoments = new Map(defaults.moments.map(moment => [moment.id, moment]));

export function sampleMoment(moment: { id: string; wxid: string; content: string }, display: (text: string) => string) {
  const original = originalMoments.get(moment.id);
  return original?.wxid === moment.wxid && original.content === moment.content ? display(moment.content) : moment.content;
}

const originalMessages = new Map(defaults.chats.flatMap(chat =>
  chat.messages.map(message => [message.id, message.content] as const)));

export function sampleMessage(message: { id: string; content: string }, display: (text: string) => string) {
  return originalMessages.get(message.id) === message.content ? display(message.content) : message.content;
}

export const samplesEn: ReadonlyMap<string, string> = new Map([
  ["陈静", "Chen Jing"],
  ["黄勇", "Huang Yong"],
  ["李娜", "Li Na"],
  ["刘浪", "Liu Lang"],
  ["小红", "Xiaohong"],
  ["小明", "Xiaoming"],
  ["杨杰", "Yang Jie"],
  ["赵敏", "Zhao Min"],
  ["昨天", "Yesterday"],
  ["张伟", "Zhang Wei"],
  ["王芳", "Wang Fang"],
  ["你好", "Hello"],
  ["不错", "Nice!"],
  ["周末爬山，风景不错！", "Great views on my weekend hike!"],
  ["去年的回忆", "Memories from last year"],
  ["你已添加了blank.，现在可以开始聊天了。", "You added blank. You can now chat."],
  ["明天一起去吃火锅吗？", "Want to get hot pot tomorrow?"],
  ["好的，没问题。", "Sure, no problem."],
  ["新入职请熟悉一下公司规章制度。", "Please review the company policies as part of onboarding."],
  ["好的老板。", "Sure, boss."],
  ["上次那个Urgent的任务完成得不错。", "Nice work on the last Urgent task."],
  ["谢谢夸奖。", "Thank you!"],
  ["注意一下排版格式。", "Please check the formatting."],
  ["好的。", "OK."],
  ["小明，最近的项目进度怎么样了？", "Xiaoming, how is the project going?"],
  ["正在按计划进行，老板。", "We’re on schedule, boss."],
  ["Urgent: 客户那边需要提前演示，周三前准备好PPT。", "Urgent: The client needs an earlier demo. Prepare the slides before Wednesday."],
  ["收到，我马上处理。", "Got it. I’ll take care of it now."],
  ["下周的会议改到周二了。", "Next week’s meeting has moved to Tuesday."],
  ["辛苦了。", "Thanks for your hard work."],
  ["记得提交周报。", "Remember to submit the weekly report."],
  ["已提交。", "Submitted."],
]);
