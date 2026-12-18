// Exact built-in display text only; source data and user edits stay unchanged.
export const samplesEn: ReadonlyMap<string, string> = new Map([
  ["蹲了好久才轮到这顿东北大份菜，头一回跑去没赶上，第二次总算吃上了", "Finally tried these hearty northeastern dishes on my second visit"],
  ["M 开头单词大挑战，敢来接招吗？", "The M-word challenge: how many words can you name?"],
  ["给毛孩子安排新鞋啦，颜值绝了！", "New shoes for my furry friend. So cute!"],
  ["科研尽头是情绪崩溃", "When research ends in an emotional breakdown"],
  ["复刻千禧辣妹风！清透碎钻烟熏妆保姆级教程", "Y2K makeup: a step-by-step sheer glitter smoky-eye tutorial"],
  ["复古港风漫画感眼妆📸附详细教程", "Retro Hong Kong comic-style eye makeup: a detailed tutorial"],
  ["脑洞大开！一人种草一个以 P 开头的单词，看看谁的最特别", "Name a word starting with P. Who has the most unusual one?"],
  ["冬日暖阳下的毛孩子寻家计划｜爱心接力站", "Finding homes for pets in the winter sunshine"],
  ["流光金棕妆·保姆级教程来啦✨", "Shimmering golden-brown makeup: a step-by-step tutorial"],
  ["盲猜明星挑战：一句台词锁定身份，街头路人能答对几个？", "Guess the celebrity from one line: a street challenge"],
  ["街头提问：提到一个人，你脑海里第一个蹦出的是谁？", "Who is the first person who comes to mind?"],
  ["建议高年级研究生多和本科生接触，补补元气", "Grad students should spend time with undergrads for a little energy boost"],
  ["新年派对闪耀星钻妆·保姆级教程", "New Year party makeup with sparkling starry accents"],
  ["这话说得真扎心，但不得不信", "That hurts to hear, but I have to believe it"],
  ["再次强调，我家这只小老虎因为挑食才长得这么迷你", "My little tiger is this tiny because of picky eating"],
  ["安静岛", "Quiet Island"],
  ["一起学英语呀", "English Together"],
  ["桃桃猫屋", "Peach Cat House"],
  ["理工柚子博士", "Dr. Pomelo"],
  ["七七穿搭屋", "Qiqi Style"],
  ["喵汪守护站", "Paws Rescue"],
  ["码头薯条喵", "Harbor Fries Cat"],
  ["猫主子茶茶", "Chacha the Cat"],
]);

const originals: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "xpctqzmeh": {
    "title": "蹲了好久才轮到这顿东北大份菜，头一回跑去没赶上，第二次总算吃上了"
  },
  "sf2cuy8rd": {
    "title": "M 开头单词大挑战，敢来接招吗？"
  },
  "nwzj7061a": {
    "title": "给毛孩子安排新鞋啦，颜值绝了！"
  },
  "jenk3bhbc": {
    "title": "科研尽头是情绪崩溃"
  },
  "q5qpeylrt": {
    "title": "复刻千禧辣妹风！清透碎钻烟熏妆保姆级教程"
  },
  "bq432lsae": {
    "title": "复古港风漫画感眼妆📸附详细教程"
  },
  "bprtset92": {
    "title": "脑洞大开！一人种草一个以 P 开头的单词，看看谁的最特别"
  },
  "oj232wjza": {
    "title": "冬日暖阳下的毛孩子寻家计划｜爱心接力站"
  },
  "ab5fvy5x2": {
    "title": "流光金棕妆·保姆级教程来啦✨"
  },
  "15xxgmlce": {
    "title": "盲猜明星挑战：一句台词锁定身份，街头路人能答对几个？"
  },
  "csjm26aj7": {
    "title": "街头提问：提到一个人，你脑海里第一个蹦出的是谁？"
  },
  "f3krdh2nl": {
    "title": "建议高年级研究生多和本科生接触，补补元气"
  },
  "9aful62tg": {
    "title": "新年派对闪耀星钻妆·保姆级教程"
  },
  "f32gpifh9": {
    "title": "这话说得真扎心，但不得不信"
  },
  "r9jczedj4": {
    "title": "再次强调，我家这只小老虎因为挑食才长得这么迷你"
  }
};

export function samplePostText(id: string, field: string, value: string, display: (text: string) => string): string {
  return Object.hasOwn(originals, id) && originals[id][field] === value ? display(value) : value;
}
