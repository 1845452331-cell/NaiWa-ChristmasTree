import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import {
  getDefaultState,
  saveState,
  resetSavedState,
  loadWishes,
  saveWishes
} from './data/defaults.js';
import { createEnvironment } from './scene/environment.js';
import { createTreeAndGallery } from './scene/treeAndGallery.js';
import { createWishingStarSystem } from './scene/wishingStars.js';
import { createMusicBox } from './audio/musicBox.js';
import { createGestureController } from './interaction/gestureController.js';

// =========================================================================
// 1. INITIALIZE APP STATE & THREE.JS RENDERER (SILKY BALANCED BLOOM)
// =========================================================================
let appState = getDefaultState();
let wishesList = loadWishes();

const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#061124', 0.011);

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 140);
camera.position.set(0, 0.75, 11.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
container.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.46,  // Silky, regal velvet glow — never harsh or blinding!
  0.58,
  0.85   // Cards & back parchment (<= 0.75) NEVER trigger bloom washout!
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Lighting
scene.add(new THREE.AmbientLight('#bfd8ff', 0.78));
const warmKeyLight = new THREE.PointLight('#fde68a', 2.2, 24);
warmKeyLight.position.set(2.5, 4.5, 5.5);
scene.add(warmKeyLight);

const auroraRimLight = new THREE.DirectionalLight('#5eead4', 0.65);
auroraRimLight.position.set(-6, 8, -6);
scene.add(auroraRimLight);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 6.2;
controls.maxDistance = 17.5;
controls.minPolarAngle = Math.PI * 0.28;
controls.maxPolarAngle = Math.PI * 0.56;
controls.target.set(0, 0.25, 0);

// Scene & Audio Modules
const musicBox = createMusicBox();
const environment = createEnvironment(scene);
const stage = createTreeAndGallery(scene, renderer, appState, {
  playTone: (f, v, d) => musicBox.playTone(f, v, d),
  playChime: () => musicBox.playWishChime()
});
const wishSystem = createWishingStarSystem(scene, wishesList);

// =========================================================================
// 2. UI HUD BINDINGS & LIVE COUNTDOWN
// =========================================================================
const greetingEl = document.getElementById('greeting-line');
const dimBadgeEl = document.getElementById('focus-dim-badge');
const gallerySubbarEl = document.getElementById('gallery-subbar');
const cardCounterEl = document.getElementById('card-counter');
const playCardBtnEl = document.getElementById('btn-play-card');
const flipBtnEl = document.getElementById('btn-flip-card');
const zoomToggleBtnEl = document.getElementById('btn-zoom-toggle');
const wishCountEl = document.getElementById('wish-count-readout');
const fpsEl = document.getElementById('fps-readout');
const toastEl = document.getElementById('toast');
const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
}

function refreshGreetingUI() {
  greetingEl.textContent = `${appState.recipient}，${appState.greeting}`;
  wishCountEl.textContent = `许愿星 ${wishSystem.getCount()}`;
}

function syncModeUI() {
  const curMode = stage.getMode();
  modeButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === curMode);
  });

  const inCardView = curMode === 'gallery' || curMode === 'closeup';
  gallerySubbarEl.classList.toggle('hidden', !inCardView);
  dimBadgeEl.classList.toggle('hidden', !inCardView);

  const total = stage.getCardCount();
  const idx = stage.getActiveIndex() + 1;
  cardCounterEl.textContent = `${idx} / ${total}`;

  playCardBtnEl.textContent = stage.getActiveActionLabel();

  flipBtnEl.textContent = stage.getIsFlipped()
    ? '↻ 翻回正面互动'
    : '↻ 翻转背面留言';

  zoomToggleBtnEl.textContent = curMode === 'closeup' ? '✨ 返回星云' : '🔍 放大玩卡';
  controls.enabled = curMode === 'tree';
}

function switchMode(newMode) {
  const prevMode = stage.getMode();
  if (prevMode !== newMode) {
    if (prevMode === 'tree' && newMode !== 'tree') {
      musicBox.playScatterShimmer(true);
    } else if (prevMode !== 'tree' && newMode === 'tree') {
      musicBox.playScatterShimmer(false);
    }
  }
  stage.setMode(newMode);
  syncModeUI();
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

document.getElementById('btn-prev-card').addEventListener('click', () => {
  stage.stepCard(-1);
  syncModeUI();
});

document.getElementById('btn-next-card').addEventListener('click', () => {
  stage.stepCard(1);
  syncModeUI();
});

playCardBtnEl.addEventListener('click', () => {
  stage.triggerActiveCardAction();
  syncModeUI();
});

flipBtnEl.addEventListener('click', () => {
  stage.toggleFlip();
  musicBox.playFlipTick();
  syncModeUI();
});

zoomToggleBtnEl.addEventListener('click', () => {
  const next = stage.getMode() === 'closeup' ? 'gallery' : 'closeup';
  switchMode(next);
});

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'ArrowLeft') {
    if (stage.getMode() === 'tree') switchMode('gallery');
    else { stage.stepCard(-1); syncModeUI(); }
  } else if (e.key === 'ArrowRight') {
    if (stage.getMode() === 'tree') switchMode('gallery');
    else { stage.stepCard(1); syncModeUI(); }
  } else if (e.key === ' ') {
    if (stage.getMode() !== 'tree') {
      e.preventDefault();
      stage.toggleFlip();
      musicBox.playFlipTick();
      syncModeUI();
    }
  } else if (e.key === 'Escape' && stage.getMode() !== 'tree') {
    switchMode(stage.getMode() === 'closeup' ? 'gallery' : 'tree');
  }
});

function updateCountdown() {
  const now = new Date();
  let year = now.getFullYear();
  let target = new Date(year, 11, 25, 0, 0, 0);
  if (now > target) {
    target = new Date(year + 1, 11, 25, 0, 0, 0);
  }
  const diff = Math.max(0, target - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);

  document.getElementById('cd-days').textContent = String(d).padStart(2, '0');
  document.getElementById('cd-hours').textContent = String(h).padStart(2, '0');
  document.getElementById('cd-mins').textContent = String(m).padStart(2, '0');
  document.getElementById('cd-secs').textContent = String(s).padStart(2, '0');
}
updateCountdown();
setInterval(updateCountdown, 1000);
refreshGreetingUI();
syncModeUI();

// =========================================================================
// 3. RAYCASTING: DIRECT 3D CARD MINI-GAME INTERACTION (SCRATCH / POKE / SLOT / BELLS)
// =========================================================================
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const wishTooltipEl = document.getElementById('wish-tooltip');
const wishTooltipTextEl = document.getElementById('wish-tooltip-text');
const wishTooltipTimeEl = document.getElementById('wish-tooltip-time');

let isPointerDown = false;
let pointerDownPos = { x: 0, y: 0 };
let scratchedDuringDrag = false;

function updateNDC(e) {
  pointerNDC.set(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1
  );
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  isPointerDown = true;
  scratchedDuringDrag = false;
  pointerDownPos = { x: e.clientX, y: e.clientY };

  // Start immediate scratch brush stroke if pressing on front of active card!
  if (stage.getMode() !== 'tree' && !stage.getIsFlipped()) {
    updateNDC(e);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(stage.getInteractiveCardMeshes(), false);
    const frontHit = hits.find((h) => h.object.userData.isFrontFace && h.object.userData.cardIndex === stage.getActiveIndex());
    if (frontHit && frontHit.uv) {
      if (stage.handleCardPointerMove(frontHit.object.userData.cardIndex, frontHit.uv, true)) {
        scratchedDuringDrag = true;
      }
    }
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  updateNDC(e);
  if (!gestureCtrl.isActive()) {
    stage.setPointerTilt(pointerNDC.x, pointerNDC.y);
  }

  raycaster.setFromCamera(pointerNDC, camera);

  // Live 3D card surface hover / drag interaction (scratch gold foil, swirl snowglobe!)
  if (stage.getMode() !== 'tree' && !stage.getIsFlipped()) {
    const cardHits = raycaster.intersectObjects(stage.getInteractiveCardMeshes(), false);
    const frontHit = cardHits.find((h) => h.object.userData.isFrontFace && h.object.userData.cardIndex === stage.getActiveIndex());
    if (frontHit && frontHit.uv) {
      if (stage.handleCardPointerMove(frontHit.object.userData.cardIndex, frontHit.uv, isPointerDown)) {
        scratchedDuringDrag = true;
      }
      renderer.domElement.style.cursor = 'pointer';
      wishTooltipEl.classList.add('hidden');
      return;
    }
  }

  // Hover on Wishing Stars in sky
  const wishHits = raycaster.intersectObjects(wishSystem.getHitMeshes(), false);
  if (wishHits.length > 0) {
    const idx = wishHits[0].object.userData.wishIndex;
    const starEntry = wishSystem.getStarByIndex(idx);
    if (starEntry) {
      const projected = starEntry.sprite.position.clone().project(camera);
      wishTooltipEl.style.left = `${(projected.x * 0.5 + 0.5) * window.innerWidth}px`;
      wishTooltipEl.style.top = `${(-projected.y * 0.5 + 0.5) * window.innerHeight}px`;
      wishTooltipTextEl.textContent = `“${starEntry.wish.text}”`;
      wishTooltipTimeEl.textContent = `— ${starEntry.wish.author || '匿名心愿'} · ${starEntry.wish.time || '极光夜空'}`;
      wishTooltipEl.classList.remove('hidden');
      renderer.domElement.style.cursor = 'pointer';
      return;
    }
  }
  wishTooltipEl.classList.add('hidden');

  const cardHits = raycaster.intersectObjects(stage.getInteractiveCardMeshes(), false);
  renderer.domElement.style.cursor = cardHits.length > 0 ? 'pointer' : 'grab';
});

window.addEventListener('pointerup', (e) => {
  if (!isPointerDown) return;
  isPointerDown = false;
  if (scratchedDuringDrag) return;

  const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moveDist > 8 || e.target !== renderer.domElement) return;

  updateNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(stage.getInteractiveCardMeshes(), false);
  if (hits.length === 0) return;

  const topHit = hits[0];
  const clickedIdx = topHit.object.userData.cardIndex;
  if (clickedIdx === undefined) return;

  const curMode = stage.getMode();
  if (curMode === 'tree') {
    stage.selectCard(clickedIdx);
    switchMode('closeup');
    showToast('🎮 已放大互动贺卡！可直接在卡面涂抹/点击游玩，或点下方「翻转背面留言」');
  } else if (curMode === 'gallery') {
    if (clickedIdx === stage.getActiveIndex()) {
      switchMode('closeup');
      showToast('🎮 直接点击或涂抹卡面即可互动游玩！');
    } else {
      stage.selectCard(clickedIdx);
      syncModeUI();
    }
  } else if (curMode === 'closeup') {
    if (clickedIdx === stage.getActiveIndex()) {
      if (stage.getIsFlipped()) {
        // Clicking the back flips cleanly back to front!
        stage.toggleFlip();
        musicBox.playFlipTick();
        syncModeUI();
      } else {
        // Clicking the front plays the interactive 3D card game!
        const frontHit = hits.find((h) => h.object.userData.isFrontFace && h.object.userData.cardIndex === clickedIdx);
        const uv = frontHit?.uv || { x: 0.5, y: 0.5 };
        stage.handleCardPointerTap(clickedIdx, uv);
        syncModeUI();
      }
    } else {
      stage.selectCard(clickedIdx);
      syncModeUI();
    }
  }
});

let lastWheelStepTime = 0;
renderer.domElement.addEventListener('wheel', (e) => {
  if (stage.getMode() === 'gallery') {
    e.preventDefault();
    const now = performance.now();
    if (Math.abs(e.deltaY) > 14 && now - lastWheelStepTime > 480) {
      lastWheelStepTime = now;
      stage.stepCard(e.deltaY > 0 ? 1 : -1);
      syncModeUI();
    }
  }
}, { passive: false });

// =========================================================================
// 4. AUDIO MUSIC BOX, WISHING STAR MODAL, SHARE & CUSTOMIZE DRAWER
// =========================================================================
const musicBtn = document.getElementById('btn-music');
const musicLabel = document.getElementById('music-label');

musicBtn.addEventListener('click', async () => {
  const playing = await musicBox.toggle();
  musicBtn.classList.toggle('active-audio', playing);
  musicLabel.textContent = playing ? '八音盒播放中' : '八音盒';
  if (playing) showToast('♪ 圣诞八音盒已开启 · 极光将随旋律柔和呼吸');
});

const wishModal = document.getElementById('modal-wish');
const wishInput = document.getElementById('wish-input');
const wishAuthorInput = document.getElementById('wish-author');

document.getElementById('btn-wish').addEventListener('click', () => {
  wishModal.classList.remove('hidden');
  wishInput.focus();
});

document.querySelectorAll('.chip-btn').forEach((chip) => {
  chip.addEventListener('click', () => {
    wishInput.value = chip.dataset.wish;
  });
});

document.getElementById('btn-submit-wish').addEventListener('click', () => {
  const text = wishInput.value.trim() || '愿岁岁常欢愉，万事皆胜意 ✨';
  const author = wishAuthorInput.value.trim() || appState.recipient;
  const newWish = { text, author, time: '刚刚点亮' };

  wishesList.push(newWish);
  saveWishes(wishesList);
  wishModal.classList.add('hidden');
  wishInput.value = '';

  if (stage.getMode() !== 'tree') {
    switchMode('tree');
  }

  musicBox.playWishChime();
  showToast('✦ 许愿星已起飞，正沿圣诞树盘旋升空...');

  wishSystem.launchWish(
    newWish,
    () => {
      stage.triggerApexStarBurst();
      musicBox.playWishChime();
    },
    () => {
      refreshGreetingUI();
      showToast('✨ 愿望已点亮树顶星光，化作夜空常亮许愿星！');
    }
  );
});

document.getElementById('btn-share').addEventListener('click', async () => {
  const shareUrl = new URL(window.location.href);
  shareUrl.searchParams.set('to', appState.recipient);
  shareUrl.searchParams.set('msg', appState.greeting);
  const linkStr = shareUrl.toString();
  try {
    await navigator.clipboard.writeText(linkStr);
    showToast('🔗 专属极光圣诞贺卡链接已复制到剪贴板！');
  } catch (_) {
    prompt('复制下方专属链接发给 TA：', linkStr);
  }
});

// Customize Drawer
const customDrawer = document.getElementById('drawer-custom');
const inputRecipient = document.getElementById('input-recipient');
const inputGreeting = document.getElementById('input-greeting');
const cardsEditorList = document.getElementById('cards-editor-list');
let draftCards = [];

function resizeImageToDataURL(file, maxSide = 720) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.86));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderCardsEditor() {
  cardsEditorList.innerHTML = '';
  draftCards.forEach((card, idx) => {
    const item = document.createElement('div');
    item.className = 'card-edit-item';
    item.innerHTML = `
      <div class="card-thumb-wrap">
        <img src="${card.image}" alt="card" />
        <label class="card-mini-btn">
          换图
          <input type="file" accept="image/*" data-replace-idx="${idx}" hidden />
        </label>
      </div>
      <div class="card-edit-fields">
        <div class="card-item-toprow">
          <input type="text" maxlength="17" value="${card.title.replace(/"/g, '&quot;')}" data-title-idx="${idx}" placeholder="正面标题" />
          <input type="text" maxlength="18" value="${(card.date || '').replace(/"/g, '&quot;')}" data-date-idx="${idx}" placeholder="标签" style="max-width: 115px;" />
          ${draftCards.length > 1 ? `<button type="button" class="card-delete-btn" data-del-idx="${idx}" title="删除">×</button>` : ''}
        </div>
        <textarea maxlength="90" data-note-idx="${idx}" placeholder="贺卡背面手写悄悄话...">${card.note || ''}</textarea>
      </div>
    `;
    cardsEditorList.appendChild(item);
  });

  cardsEditorList.querySelectorAll('[data-title-idx]').forEach((el) => {
    el.addEventListener('input', (e) => {
      draftCards[Number(e.target.dataset.titleIdx)].title = e.target.value;
    });
  });
  cardsEditorList.querySelectorAll('[data-date-idx]').forEach((el) => {
    el.addEventListener('input', (e) => {
      draftCards[Number(e.target.dataset.dateIdx)].date = e.target.value;
    });
  });
  cardsEditorList.querySelectorAll('[data-note-idx]').forEach((el) => {
    el.addEventListener('input', (e) => {
      draftCards[Number(e.target.dataset.noteIdx)].note = e.target.value;
    });
  });
  cardsEditorList.querySelectorAll('[data-del-idx]').forEach((el) => {
    el.addEventListener('click', (e) => {
      draftCards.splice(Number(e.target.dataset.delIdx), 1);
      renderCardsEditor();
    });
  });
  cardsEditorList.querySelectorAll('[data-replace-idx]').forEach((el) => {
    el.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const dataUrl = await resizeImageToDataURL(file, 720);
      draftCards[Number(e.target.dataset.replaceIdx)].image = dataUrl;
      renderCardsEditor();
    });
  });
}

document.getElementById('btn-open-custom').addEventListener('click', () => {
  inputRecipient.value = appState.recipient;
  inputGreeting.value = appState.greeting;
  draftCards = JSON.parse(JSON.stringify(appState.cards));
  renderCardsEditor();
  customDrawer.classList.remove('hidden');
});

document.getElementById('input-add-photo').addEventListener('change', async (e) => {
  const files = Array.from(e.target.files || []);
  for (const file of files) {
    const dataUrl = await resizeImageToDataURL(file, 720);
    draftCards.unshift({
      id: `c_${Date.now()}_${Math.random()}`,
      title: file.name.replace(/\.[^.]+$/, '').slice(0, 12) || '冬日珍藏',
      date: '#奶蛙 #圣诞纪念',
      gameType: 'poke',
      actionLabel: '🐸 戳一戳互动',
      note: '这一刻的温柔星光，想和你一起珍藏。圣诞快乐！',
      image: dataUrl
    });
  }
  e.target.value = '';
  renderCardsEditor();
});

document.getElementById('input-custom-audio').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  await musicBox.loadCustomFile(file);
  musicBtn.classList.add('active-audio');
  musicLabel.textContent = '自定义音乐中';
  showToast(`🎵 已切换背景音乐：${file.name}`);
});

document.getElementById('btn-save-custom').addEventListener('click', () => {
  appState = {
    recipient: inputRecipient.value.trim() || '奶蛙',
    greeting: inputGreeting.value.trim() || '圣诞快乐！✨ #圣诞节 #圣诞树 #奶蛙 #代码 #奶家人',
    cards: draftCards
  };
  saveState(appState);
  stage.rebuildCards(appState.cards, appState.recipient);
  refreshGreetingUI();
  syncModeUI();
  customDrawer.classList.add('hidden');
  showToast('✨ 专属互动贺卡已更新！');
});

document.getElementById('btn-reset-defaults').addEventListener('click', () => {
  resetSavedState();
  window.history.replaceState({}, '', window.location.pathname);
  appState = getDefaultState();
  stage.rebuildCards(appState.cards, appState.recipient);
  refreshGreetingUI();
  syncModeUI();
  customDrawer.classList.add('hidden');
  showToast('已恢复默认互动贺卡套装');
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
  });
});

// =========================================================================
// 5. HIGH-RESPONSIVENESS WEBCAM GESTURE CONTROLLER
// =========================================================================
const gestureBtn = document.getElementById('btn-gesture');
const gestureBtnText = document.getElementById('gesture-btn-text');
const pipToggleBtn = document.getElementById('btn-pip-toggle');
const cameraPip = document.getElementById('camera-pip');
const cameraSelectEl = document.getElementById('camera-select');

const gestureCtrl = createGestureController({
  videoEl: document.getElementById('webcam-video'),
  canvasEl: document.getElementById('landmark-canvas'),
  statusLabelEl: document.getElementById('gesture-detected-label'),
  pillTextEl: gestureBtnText,
  onGestureMode: (targetMode) => {
    if (targetMode === 'tree' && stage.getMode() !== 'tree') {
      switchMode('tree');
    } else if (targetMode === 'gallery' && stage.getMode() === 'tree') {
      switchMode('gallery');
    }
  },
  onSwipeStep: (step) => {
    if (stage.getMode() === 'tree') {
      switchMode('gallery');
    } else {
      stage.stepCard(step);
      musicBox.playFlipTick();
      syncModeUI();
    }
  },
  onPinchTap: () => {
    if (stage.getMode() !== 'closeup') {
      switchMode('closeup');
    } else {
      stage.triggerActiveCardAction();
      syncModeUI();
    }
  },
  onOrbitRotate: (omegaOffset) => {
    stage.addSpinImpulse(omegaOffset);
  },
  onPointerTilt: (nx, ny) => {
    stage.setPointerTilt(nx, ny);
  },
  onDevicesUpdated: (devices, activeId) => {
    cameraSelectEl.innerHTML = '';
    if (!devices.length) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '未检测到摄像头设备';
      cameraSelectEl.appendChild(opt);
      return;
    }
    let onlyVirtual = true;
    devices.forEach((dev, i) => {
      const opt = document.createElement('option');
      opt.value = dev.deviceId;
      const rawName = dev.label || `摄像头 ${i + 1}`;
      const isVirt = /eos webcam|virtual|obs/i.test(rawName);
      if (!isVirt) onlyVirtual = false;
      opt.textContent = isVirt ? `⚠️ ${rawName} (虚拟)` : `📷 ${rawName}`;
      if (dev.deviceId === activeId) opt.selected = true;
      cameraSelectEl.appendChild(opt);
    });
    if (onlyVirtual) {
      cameraPip.classList.remove('hidden');
    }
  }
});

cameraSelectEl.addEventListener('change', async (e) => {
  const chosenId = e.target.value;
  if (!chosenId) return;
  try {
    await gestureCtrl.switchCamera(chosenId);
    showToast('📷 已切换摄像头设备');
  } catch (err) {
    showToast(`切换摄像头失败：${err.message || '设备被占用'}`);
  }
});

async function toggleGestureCamera() {
  if (gestureCtrl.isActive()) {
    gestureCtrl.stop();
    cameraPip.classList.add('hidden');
    pipToggleBtn.classList.add('hidden');
    gestureBtn.classList.remove('active');
    gestureBtnText.textContent = '📷 开启手势控制';
    showToast('已切换回鼠标/触控模式');
    return;
  }

  gestureBtn.classList.add('active');
  pipToggleBtn.classList.remove('hidden');
  cameraPip.classList.remove('hidden');
  gestureBtnText.textContent = '正在连接镜头...';
  try {
    await gestureCtrl.start();
    showToast('🖐️ 高灵敏手势已开启：张手散星穹 · 挥手切卡 · 捏合玩卡 · 握拳聚树');
  } catch (err) {
    gestureBtn.classList.remove('active');
    gestureBtnText.textContent = '📷 重试手势控制';

    const statusEl = document.getElementById('gesture-detected-label');
    const errName = err?.name || '';
    let friendlyReason = err?.message || '未知原因';

    if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError' || errName === 'SecurityError') {
      friendlyReason = '内置预览窗未授予摄像头权限，请在系统 Chrome/Edge 打开 http://127.0.0.1:5174/';
      if (statusEl) statusEl.textContent = '⚠️ 预览窗拦截权限：请用 Chrome/Edge 打开此网址';
    } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
      friendlyReason = '未检测到物理摄像头设备，请检查摄像头连接';
      if (statusEl) statusEl.textContent = '⚠️ 未检测到摄像头硬件连接';
    } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
      friendlyReason = '摄像头被其他程序占用，请在小窗下拉框切换其他镜头';
      if (statusEl) statusEl.textContent = '⚠️ 镜头被占用，请在下方下拉框切换设备';
    } else {
      if (statusEl) statusEl.textContent = `⚠️ 启动失败：${friendlyReason}`;
    }

    // Populate device list even on error if possible so user can pick another camera!
    if (navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then((all) => {
        const cams = all.filter((d) => d.kind === 'videoinput');
        if (cams.length > 0) {
          cameraSelectEl.innerHTML = '<option value="">-- 请手动选择其他摄像头重试 --</option>';
          cams.forEach((dev, i) => {
            const opt = document.createElement('option');
            opt.value = dev.deviceId;
            opt.textContent = `📷 ${dev.label || `摄像头设备 ${i + 1}`}`;
            cameraSelectEl.appendChild(opt);
          });
        }
      }).catch(() => {});
    }

    showToast(`⚠️ ${friendlyReason}`);
  }
}

gestureBtn.addEventListener('click', toggleGestureCamera);
pipToggleBtn.addEventListener('click', () => {
  cameraPip.classList.toggle('hidden');
});
document.getElementById('btn-close-cam').addEventListener('click', () => {
  cameraPip.classList.add('hidden');
});

// =========================================================================
// 6. MAIN RENDER LOOP
// =========================================================================
const clock = new THREE.Clock();
const defaultCamPos = new THREE.Vector3(0, 0.75, 11.2);
const defaultTarget = new THREE.Vector3(0, 0.25, 0);

let frameCounter = 0;
let fpsAccum = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  const audioEnergy = musicBox.getEnergy();
  const { focusDimValue, morphValue } = stage.update(elapsed, dt, audioEnergy);
  environment.update(elapsed, dt, audioEnergy, focusDimValue);
  wishSystem.update(elapsed, dt);

  // Silky, non-flashing velvet bloom (0.42 .. 0.50)
  bloomPass.strength = THREE.MathUtils.lerp(0.44, 0.48, morphValue) + audioEnergy * 0.08;

  if (stage.getMode() === 'tree') {
    controls.update();
  } else {
    const alignEase = 1.0 - Math.exp(-3.8 * dt);
    camera.position.lerp(defaultCamPos, alignEase);
    controls.target.lerp(defaultTarget, alignEase);
    camera.lookAt(controls.target);
  }

  composer.render();

  frameCounter++;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    const fps = Math.round(frameCounter / fpsAccum);
    fpsEl.textContent = `${fps} FPS`;
    frameCounter = 0;
    fpsAccum = 0;
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(window.innerWidth, window.innerHeight);
});

animate();
