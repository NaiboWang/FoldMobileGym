// Short labels fit calendar cells. The agenda shows the full name.
export const lunarNamesEn: Record<string, [name: string, short?: string]> = {
    元旦: ["New Year's Day", 'New Year'], 情人节: ["Valentine's Day", 'Valentine'],
    妇女节: ["Women's Day", 'Women'], 植树节: ['Arbor Day', 'Arbor'],
    愚人节: ["April Fools’ Day", 'Apr Fools'], 劳动节: ['Labor Day', 'Labor'],
    青年节: ['Youth Day', 'Youth'], 儿童节: ["Children's Day", 'Children'],
    建党节: ['CPC Founding Day', 'CPC Day'], 建军节: ['Army Day', 'Army'],
    教师节: ["Teachers' Day", 'Teachers'], 国庆节: ['National Day', 'Nat. Day'],
    圣诞节: ['Christmas', 'Xmas'],
    除夕: ["Lunar New Year’s Eve", 'NY Eve'], 春节: ['Lunar New Year', 'Lunar NY'],
    元宵节: ['Lantern Festival', 'Lantern'], 龙抬头: ['Dragon Heads-raising Day', 'Longtaitou'],
    端午节: ['Dragon Boat Festival', 'Duanwu'], 七夕: ['Qixi Festival', 'Qixi'],
    中元节: ['Ghost Festival', 'Ghost'], 中秋节: ['Mid-Autumn Festival', 'Mid-Aut.'],
    重阳节: ['Double Ninth Festival', '9th Fest.'], 腊八: ['Laba Festival', 'Laba'],
    北方小年: ['Little New Year (North)', 'Little NY'], 南方小年: ['Little New Year (South)', 'Little NY'],
    小寒: ['Minor Cold', 'Minor C.'], 大寒: ['Major Cold', 'Major C.'],
    立春: ['Start of Spring', 'Spring'], 雨水: ['Rain Water', 'Rain'],
    惊蛰: ['Awakening of Insects', 'Insects'], 春分: ['Spring Equinox', 'Equinox'],
    清明: ['Qingming'], 谷雨: ['Grain Rain', 'Grain'],
    立夏: ['Start of Summer', 'Summer'], 小满: ['Grain Buds', 'Buds'],
    芒种: ['Grain in Ear', 'Mangzhong'], 夏至: ['Summer Solstice', 'Solstice'],
    小暑: ['Minor Heat', 'Minor H.'], 大暑: ['Major Heat', 'Major H.'],
    立秋: ['Start of Autumn', 'Autumn'], 处暑: ['End of Heat', 'Heat end'],
    白露: ['White Dew', 'Dew'], 秋分: ['Autumn Equinox', 'Equinox'],
    寒露: ['Cold Dew'], 霜降: ["Frost's Descent", 'Frost'],
    立冬: ['Start of Winter', 'Winter'], 小雪: ['Minor Snow', 'Light snow'],
    大雪: ['Major Snow', 'Snow'], 冬至: ['Winter Solstice', 'Solstice'],
    三九: ['Third Winter Nine', 'Nine 3'], 四九: ['Fourth Winter Nine', 'Nine 4'],
    五九: ['Fifth Winter Nine', 'Nine 5'], 六九: ['Sixth Winter Nine', 'Nine 6'],
    冬七九: ['Seventh Winter Nine', 'Nine 7'], 冬八九: ['Eighth Winter Nine', 'Nine 8'],
    冬九九: ['Ninth Winter Nine', 'Nine 9'],
};

const elements = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
const animals = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

export function lunarYearEn(year: number): string {
    const cycle = year - 4;
    return `Year of the ${elements[Math.floor(cycle % 10 / 2)]} ${animals[cycle % 12]}`;
}
