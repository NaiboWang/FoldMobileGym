const english = new Map<string, string>([
  ["便携显示器 X1 双规格高清扩展屏", "X1 Portable HD Monitor, Two Sizes"],
  ["受控比价", "Price comparison"],
  ["数码实验室旗舰店", "Digital Lab Flagship Store"],
  ["旗舰智能手机 影像升级 12GB+256GB", "Flagship Camera Phone 12GB + 256GB"],
  ["官方立减", "Instant discount"],
  ["品牌官方旗舰店", "Official Flagship Store"],
  ["轻奢通勤托特包 大容量柔软真皮质感", "Soft Leather-Style Commuter Tote"],
  ["新品", "New"],
  ["都市箱包店", "Urban Bags"],
  ["男女同款轻便缓震运动鞋 日常百搭", "Unisex Lightweight Cushioned Sneakers"],
  ["百亿补贴", "Subsidized"],
  ["运动旗舰店", "Sports Flagship Store"],
  ["简约智能手表 健康监测 长续航", "Long-Life Smartwatch with Health Tracking"],
  ["限时优惠", "Limited offer"],
  ["智能生活馆", "Smart Living"],
  ["轻薄笔记本电脑 高性能办公学习本", "Slim Laptop for Work and Study"],
  ["数码旗舰店", "Electronics Flagship Store"],
  ["便携微单相机 高清旅行摄影套装", "Compact Mirrorless Travel Camera Kit"],
  ["分期免息", "0% installments"],
  ["影像专营店", "Camera Store"],
  ["无线降噪头戴式耳机 沉浸空间音频", "Wireless Noise-Canceling Headphones"],
  ["热卖", "Bestseller"],
  ["潮流影音店", "Trendy Audio & Video"],
  ["奶油风客厅沙发 小户型舒适组合", "Cream Sofa for Small Living Rooms"],
  ["送装一体", "Delivery & setup"],
  ["品质家居", "Quality Home"],
  ["曜石黑；12GB+256GB", "Obsidian Black · 12GB + 256GB"],
  ["焦糖棕；大号", "Caramel Brown · Large"],
  ["星空灰；标准版", "Space Gray · Standard"],
  ["默认规格", "Default option"],
  ["淘气值 728", "Taobao score 728"],
  ["淘", "T"],
]);

export function englishCatalogText(value: string): string {
  if (/^[\d.]+英寸(?:；|$)/.test(value)) return value.replace('英寸', ' in').replaceAll('；', ' · ');
  return english.get(value) ?? value;
}
