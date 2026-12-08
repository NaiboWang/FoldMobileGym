"use strict";
(() => {
  const chinese = {
    skip:"跳至正文",navOverview:"概览",navResearch:"科研",navStart:"开始使用",eyebrow:"开源科研平台",heroTitleA:"屏幕可折叠，",heroTitleB:"流程可复现。",heroDescription:"基于浏览器的折叠屏手机仿真平台，支持布局探索和基于截图的 GUI Agent 任务评测，无需连接真实手机。",viewCode:"查看源码 ↗",watchDemo:"▶ 观看演示",builtOn:"基于",codeLicense:"源代码采用 Apache-2.0",previewLabel:"同一环境，两种屏幕形态",actualScreens:"模拟器真实截图",sceneLauncher:"桌面",sceneNotes:"笔记",sceneSplit:"分屏",folded:"折叠",unfolded:"展开",previewNote:"此处仅为截图预览，完整交互式模拟器需按下方指南在本地运行。",statPostures:"屏幕形态",statApps:"模拟应用",statTemplates:"公开任务模板",statInstances:"公开任务实例",
    overviewEyebrow:"为变化中的屏幕而设计",overviewTitle:"更大的屏幕，不同的操作方式。",overviewIntro:"观察同一环境在折叠、展开和多窗口布局下的界面与交互变化。",featureOneTitle:"双形态，自适应布局",featureOneBody:"在折叠与展开之间切换，体验各应用的单栏、多栏界面，不提供半折叠状态。",featureTwoTitle:"多窗口协作",featureTwoBody:"支持分屏、展开态三分屏和悬浮窗，双应用分屏可在折叠后从左右排列切换为上下排列。",featureThreeTitle:"从截图到操作的闭环",featureThreeBody:"接入视觉模型，执行点击、输入和滑动，并保留截图、动作轨迹与任务判定。",
    demoEyebrow:"看看实际操作",demoTitle:"从桌面出发，进入日常应用。",downloadVideo:"下载高清演示视频 ↗",videoFallback:"当前浏览器不支持内嵌视频，请使用上方下载链接。",demoNote:"视频录制于模拟器，应用内容和交易均为模拟示例，不连接真实业务。",workflowsEyebrow:"更多应用界面",workflowsTitle:"日常应用，折叠屏视角。",workflowsIntro:"以下为当前模拟器的部分界面，点击截图可查看完整画面。",galleryNotes:"笔记：展开书写空间",galleryNotesBody:"在展开态同时查看笔记列表和编辑区域。",galleryWeather:"天气：预报一目了然",galleryWeatherBody:"在更宽的布局中浏览预报和天气详情。",galleryMeituan:"美团：浏览模拟商家",galleryMeituanBody:"体验模拟商家界面，不产生真实购买。",galleryMusic:"音乐：更宽的播放界面",galleryMusicBody:"在音乐应用中浏览曲库和播放器界面。",
    researchEyebrow:"面向 GUI AGENT 研究",researchTitle:"观察、操作、评测。",researchIntro:"通过预设初始数据和明确的任务规则，检查 Agent 的操作过程，而不只看最终回答。",loopTask:"任务与初始数据",loopScreen:"屏幕截图",loopModel:"视觉模型",loopAction:"浏览器操作",loopJudge:"轨迹与判定",singleApp:"单应用任务实例",singleAppBody:"在一个应用中，基于指定初始状态完成操作。",crossApp:"跨应用顺序任务实例",crossAppBody:"在来源应用中读取信息，再到目标应用中使用。",multiWindow:"多窗口任务实例",multiWindowBody:"在预先配置的多个应用窗格中完成任务。",statusTitle:"明确区分任务文件与验证结果。",statusBody:"当前公开任务集为固定展开态，保留每项任务的验证状态。初始化检查通过，不代表所有任务均已通过 GUI 端到端验证，也不代表模型已经成功完成。仓库不包含模型权重。",browseTasks:"查看任务数据 ↗",agentGuide:"截图 Agent 使用指南 ↗",
    startEyebrow:"在本地运行",startTitle:"获取源码、安装媒体、启动模拟器。",startIntro:"此网站是项目展示页，完整交互式模拟器需安装后在本地运行。",requirements:"需要 Git、Node.js 24.14.0 及以上版本，推荐 Python 3.11 及以上版本，以及 Chrome 或 Edge。",stepOneTitle:"拉取项目源码",stepOneBody:"获取模拟器、Agent 运行模块和公开任务定义。",stepTwoTitle:"下载并安装媒体包",stepTwoBody:"完整媒体包单独发布，完整安装请至少预留 15 GB 可用磁盘空间。",stepThreeTitle:"安装依赖并启动",stepThreeBody:"保持本地服务运行，然后在同一台电脑的浏览器中打开 http://127.0.0.1:3100/。",mediaDownload:"下载媒体包 ↗",fullGuide:"完整安装指南 ↗",copy:"复制",archiveNote:"请先下载媒体包，并将示例命令中的路径替换为实际下载位置。",closingTitle:"使用它，检查它，一起完善它。",closingBody:"浏览源码和任务定义，也欢迎通过可复现的示例提交 Issue。",openIssue:"前往 GitHub 讨论 ↗",footerSafety:"科研模拟环境，不产生真实通话、付款、订单或消息。",footerCredit:"基于",footerLicense:"源代码采用 Apache-2.0，随附数据采用 CC BY-NC 4.0，第三方媒体与品牌权利归相应权利人所有。",disclosures:"许可与免责声明 ↗"
  };
  const english = Object.fromEntries(Array.from(document.querySelectorAll('[data-i18n]'), element => [element.dataset.i18n, element.textContent]));
  const scenes = {launcher:{folded:'launcher-folded.png',unfolded:'launcher-unfolded.png',key:'sceneLauncher'},notes:{folded:'notes-editor-folded.png',unfolded:'notes-editor-unfolded.png',key:'sceneNotes'},split:{folded:'split-folded.png',unfolded:'split-unfolded.png',key:'sceneSplit'}};
  const commands = {powershell:document.getElementById('install-commands').textContent,bash:[
    'git clone https://github.com/NaiboWang/FoldMobileGym.git',
    'cd FoldMobileGym',
    'python3 tools/media/install_media_package.py --archive "$HOME/Downloads/foldagent-gui-media-full-v0.3.0.tar.gz"',
    'cd foldmobilegym',
    'PUPPETEER_SKIP_DOWNLOAD=true npm ci --no-audit --no-fund',
    'npm run dev -- --host 127.0.0.1 --port 3100 --strictPort'
  ].join('\n')};
  let language='en', scene='launcher', dialogOpener=null;
  const text=key => (language==='zh' ? chinese[key] : english[key]) ?? key;
  function setScene(next) {
    if (!Object.hasOwn(scenes,next)) return;
    scene=next;
    document.querySelectorAll('[data-scene]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.scene===scene)));
    for (const posture of ['folded','unfolded']) {
      const image=document.getElementById('preview-'+posture);
      image.src='assets/screenshots/'+scenes[scene][posture];
      image.alt=language==='zh' ? text(scenes[scene].key)+'，'+text(posture)+'形态截图' : text(posture)+' '+text(scenes[scene].key).toLowerCase()+' screenshot';
    }
  }
  function setLanguage(next) {
    language=next==='zh'?'zh':'en';
    document.documentElement.lang=language==='zh'?'zh-CN':'en';
    document.title=language==='zh'?'FoldMobileGym — 面向 GUI Agent 研究的折叠屏仿真平台':'FoldMobileGym — A foldable-screen playground for GUI agents';
    document.querySelectorAll('[data-i18n]').forEach(element => {element.textContent=text(element.dataset.i18n);});
    const button=document.getElementById('language-toggle');
    button.textContent=language==='zh'?'English':'中文';
    button.setAttribute('aria-label',language==='zh'?'切换为英文':'Switch to Chinese');
    document.querySelector('nav').setAttribute('aria-label',language==='zh'?'主导航':'Main navigation');
    document.querySelector('video').setAttribute('aria-label',language==='zh'?'FoldMobileGym 模拟器演示视频':'FoldMobileGym demonstration video');
    document.querySelectorAll('[data-lightbox]').forEach(button => button.setAttribute('aria-label',(language==='zh'?'查看完整截图：':'Open full screenshot: ')+text(button.dataset.caption)));
    document.getElementById('close-screenshot').setAttribute('aria-label',language==='zh'?'关闭截图':'Close screenshot');
    setScene(scene);
    try {localStorage.setItem('foldmobilegym-site-language',language);} catch {}
  }
  document.getElementById('language-toggle').addEventListener('click',()=>setLanguage(language==='en'?'zh':'en'));
  document.querySelectorAll('[data-scene]').forEach(button=>button.addEventListener('click',()=>setScene(button.dataset.scene)));
  document.querySelectorAll('[data-platform]').forEach(button=>button.addEventListener('click',()=>{
    const platform=button.dataset.platform;
    document.getElementById('install-commands').textContent=commands[platform];
    document.querySelectorAll('[data-platform]').forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.platform===platform)));
    document.getElementById('copy-commands').textContent=text('copy');
  }));
  document.getElementById('copy-commands').addEventListener('click',async()=>{
    const status=document.getElementById('copy-status');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(document.getElementById('install-commands').textContent);
      status.textContent=language==='zh'?'命令已复制':'Commands copied';
      document.getElementById('copy-commands').textContent=language==='zh'?'已复制':'Copied';
    } catch {status.textContent=language==='zh'?'无法自动复制，请选中代码后手动复制':'Automatic copy unavailable. Select the code and copy it manually.';}
  });
  const dialog=document.getElementById('screenshot-dialog');
  document.querySelectorAll('[data-lightbox]').forEach(button=>button.addEventListener('click',()=>{
    dialogOpener=button;
    const image=document.getElementById('screenshot-full');
    image.src='assets/screenshots/'+button.dataset.lightbox;
    image.alt=text(button.dataset.caption);
    document.getElementById('screenshot-caption').textContent=text(button.dataset.caption);
    dialog.showModal();
  }));
  document.getElementById('close-screenshot').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return;
    const rect=dialog.getBoundingClientRect();
    if (event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom) dialog.close();
  });
  dialog.addEventListener('close',()=>dialogOpener?.focus());
  let preferred=new URLSearchParams(location.search).get('lang');
  if (preferred!=='zh'&&preferred!=='en') {try {preferred=localStorage.getItem('foldmobilegym-site-language');} catch {}}
  setLanguage(preferred);
})();
