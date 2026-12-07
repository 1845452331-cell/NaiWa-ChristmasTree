import * as THREE from 'three';

const STORAGE_KEY = 'aurora_noel_naiwa_v8';
const WISH_STORAGE_KEY = 'aurora_noel_wishes_v1';
const ASSET_BASE = import.meta.env.BASE_URL || './';

export function getDefaultState() {
  const params = new URLSearchParams(window.location.search);
  const urlTo = params.get('to');
  const urlMsg = params.get('msg');

  let saved = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (_) {}

  // 6 Authentic 3D Christmas Naiwa Cards — featuring 4 Directly Playable Interactive Cards!
  const defaultCards = [
    {
      id: 'c1',
      title: '🎮 圣诞刮刮乐 · 欧气盲盒',
      date: '可涂抹刮奖 · #奶蛙',
      gameType: 'scratch',
      actionLabel: '🎲 一键刮开/换新签',
      note: '换上整套圣诞老人装的奶蛙藏在金箔后面给你派大奖啦！愿你新的一年拆开的每一份盲盒都是特等奖！',
      image: `${ASSET_BASE}naiwa_2.png`
    },
    {
      id: 'c2',
      title: '🐸 戳肚皮攒快乐 · 圣诞蛙',
      date: '连点攒功德 · #奶蛙',
      gameType: 'poke',
      actionLabel: '🐸 戳一戳攒快乐',
      note: '全网呼叫奶家人！不开心的时候就戳一戳圣诞帽奶蛙的圆肚皮，连戳 10 下还能召唤尊贵皇冠，专治一切烦恼！',
      image: `${ASSET_BASE}naiwa_1.png`
    },
    {
      id: 'c3',
      title: '🔔 十蛙圣诞树 · 音乐水晶球',
      date: '点铃铛奏乐 · #圣诞树',
      gameType: 'snowglobe',
      actionLabel: '🔔 敲响圣诞风铃',
      note: '十只正版抱臂奶蛙叠成的发光圣诞树！拨动里面的雪花、敲响上方的五音金铃铛，把冬夜好运全都摇出来～',
      image: `${ASSET_BASE}naiwa_6.png`
    },
    {
      id: 'c4',
      title: '🎰 #代码 · 圣诞运势摇奖机',
      date: '点击摇好运 · #代码',
      gameType: 'slot',
      actionLabel: '🎰 摇出新年词条',
      note: '程序员用代码写的平安夜好运编译器：愿你新的一年每一次运行都一次跑通，0 Bug、发量浓密、钱包鼓鼓！',
      image: `${ASSET_BASE}naiwa_3.png`
    },
    {
      id: 'c5',
      title: '#奶家人 · 圣诞狂笑双人组',
      date: '#奶家人 #平安夜',
      gameType: 'photo',
      actionLabel: '✨ 撒花祝福',
      note: '暗号确认成功：收到这棵圣诞树的都是尊贵的奶家人！愿永远有好朋友陪你一起疯、一起仰天大笑！',
      image: `${ASSET_BASE}naiwa_5.png`
    },
    {
      id: 'c6',
      title: '#代码 · 躺平大笑程序员蛙',
      date: '#代码 #奶蛙 #奶家人',
      gameType: 'photo',
      mode: 'code_overlay',
      actionLabel: '✨ 撒花祝福',
      note: '别人送苹果，我用 Three.js 代码为你种下整片极光星海与开心躺平的圣诞奶蛙：圣诞快乐，岁岁常欢愉！',
      image: `${ASSET_BASE}naiwa_4.png`
    },
    {
      id: 'c7',
      title: '吐舌比心 · 圣诞甜心蛙',
      date: '#奶蛙 #比心',
      gameType: 'poke',
      actionLabel: '💛 戳一戳比心',
      note: '圣诞快乐！双手比个大大的爱心送给你，愿你新的一年被温柔与偏爱紧紧包围～',
      image: `${ASSET_BASE}naiwa_7.png`
    },
    {
      id: 'c8',
      title: '单手比心 · 乖巧奶蛙',
      date: '#奶蛙 #奶家人',
      gameType: 'photo',
      actionLabel: '✨ 接收小心心',
      note: '轻轻比个小心心！不管今天忙不忙，都要记得照顾好自己、按时吃饭睡觉呀！',
      image: `${ASSET_BASE}naiwa_8.png`
    },
    {
      id: 'c9',
      title: '抱头震惊 · Bug怎么又来了',
      date: '#代码 #奶蛙表情包',
      gameType: 'poke',
      actionLabel: '🤯 戳我冷静一下',
      note: '什么？！圣诞节还要改需求？！快戳两下奶蛙冷静冷静——祝你永远 0 Bug 准时下班！',
      image: `${ASSET_BASE}naiwa_9.png`
    },
    {
      id: 'c10',
      title: '炫奶茶蛙 · 冬日快乐水',
      date: '#奶蛙 #干杯',
      gameType: 'photo',
      actionLabel: '🧋 一起喝奶茶',
      note: '天冷了就要喝热乎乎的珍珠奶茶！干了这杯冬日快乐水，烦恼全部随风吹散～',
      image: `${ASSET_BASE}naiwa_10.png`
    },
    {
      id: 'c11',
      title: '鼓腮不屑 · 奶蛙大佬凝视',
      date: '#奶蛙 #显眼包',
      gameType: 'poke',
      actionLabel: '😏 戳破鼓鼓腮帮',
      note: '哼，谁要是敢惹尊贵的奶家人不开心，本蛙就这样盯着他！快戳戳腮帮消消气～',
      image: `${ASSET_BASE}naiwa_11.png`
    },
    {
      id: 'c12',
      title: '圣光降临 · 天使奶蛙守护',
      date: '#奶家人 #平安夜守护',
      gameType: 'photo',
      actionLabel: '🕊️ 领取天使祝福',
      note: '平安夜圣光降临！天使奶蛙张开金色翅膀守护你一整年平安顺遂、万事胜意！',
      image: `${ASSET_BASE}naiwa_12.png`
    }
  ];

  return {
    recipient: urlTo || saved?.recipient || '奶蛙',
    greeting: urlMsg || saved?.greeting || '圣诞快乐！✨ #圣诞节 #圣诞树 #奶蛙 #代码 #奶家人',
    cards: saved?.cards?.length ? saved.cards : defaultCards
  };
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

export function resetSavedState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
}

export function loadWishes() {
  const defaults = [
    { text: '全网呼叫奶家人！愿新的一年 0 Bug、天天开心 ✨', author: '奶蛙本蛙', time: '平安夜前夕' },
    { text: '用代码种下的极光圣诞树，愿每个冬天都有温暖相伴 🎄', author: '星辰程序员', time: '极光夜空' },
    { text: '新的一年，平安喜乐，万事胜意！#奶家人', author: '冬日旅人', time: '刚刚点亮' }
  ];
  try {
    const raw = localStorage.getItem(WISH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (_) {}
  return defaults;
}

export function saveWishes(wishes) {
  try {
    localStorage.setItem(WISH_STORAGE_KEY, JSON.stringify(wishes.slice(-18)));
  } catch (_) {}
}

/**
 * Renders the Square Back Postcard texture with high-contrast matte parchment & crisp dark ink
 * (Zero glare, 100% legible when flipped!)
 */
export function buildPolaroidBackTexture(card, recipientName = '奶蛙', rendererMaxAnisotropy = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  // Rich warm vintage parchment (matte tone well below bloom threshold!)
  const grad = ctx.createLinearGradient(0, 0, 640, 640);
  grad.addColorStop(0, '#e5dac3');
  grad.addColorStop(1, '#d5c5a6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 640);

  // Double decorative vintage border
  ctx.strokeStyle = 'rgba(146, 108, 42, 0.68)';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, 588, 588);
  ctx.strokeStyle = 'rgba(146, 108, 42, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, 568, 568);

  // Holiday stamp top-right
  ctx.save();
  ctx.translate(490, 56);
  ctx.fillStyle = '#c8b696';
  ctx.fillRect(0, 0, 82, 94);
  ctx.fillStyle = '#172554';
  ctx.fillRect(6, 6, 70, 82);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 30px serif';
  ctx.textAlign = 'center';
  ctx.fillText('🎄', 41, 48);
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('NOËL 25', 41, 76);
  ctx.restore();

  // Red circular postmark
  ctx.save();
  ctx.strokeStyle = 'rgba(153, 27, 27, 0.58)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(446, 104, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(153, 27, 27, 0.68)';
  ctx.font = 'bold 12px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('#奶家人邮局', 446, 100);
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('DEC 25 ★', 446, 118);
  ctx.restore();

  // Salutation in crisp deep espresso ink
  ctx.textAlign = 'left';
  ctx.fillStyle = '#181008';
  ctx.font = 'bold 32px "Kaiti SC", "STKaiti", "KaiTi", "Microsoft YaHei", serif';
  ctx.fillText(`To ${recipientName}：`, 62, 138);

  // Ruled lines
  ctx.strokeStyle = 'rgba(115, 90, 52, 0.36)';
  ctx.lineWidth = 1.8;
  for (let y = 226; y <= 466; y += 60) {
    ctx.beginPath();
    ctx.moveTo(62, y);
    ctx.lineTo(578, y);
    ctx.stroke();
  }

  // Handwritten body text
  const noteText = card.note || '愿这个冬天的每一片雪花，都带着温柔与好运落向你。圣诞快乐！';
  ctx.fillStyle = '#1c130a';
  ctx.font = 'bold 28px "Kaiti SC", "STKaiti", "KaiTi", "Microsoft YaHei", serif';

  const maxWidth = 510;
  const chars = Array.from(noteText);
  let line = '';
  let y = 212;
  for (let i = 0; i < chars.length; i++) {
    const testLine = line + chars[i];
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, 64, y);
      line = chars[i];
      y += 60;
      if (y > 466) break;
    } else {
      line = testLine;
    }
  }
  if (line && y <= 476) {
    ctx.fillText(line, 64, y);
  }

  // Signature
  ctx.textAlign = 'right';
  ctx.fillStyle = '#4a3820';
  ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", serif';
  ctx.fillText(`— ${card.title || '圣诞纪念'}`, 574, 536);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#78531a';
  ctx.font = 'bold 17px "PingFang SC", sans-serif';
  ctx.fillText('↻ 再次点击「翻转」回到正面继续互动', 320, 588);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = rendererMaxAnisotropy;
  return tex;
}
