import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]
];

const VIRTUAL_CAM_REGEX = /eos webcam|virtual|obs|manycam|snap camera|xsplit|droidcam|iriun|camo|vmix|ndi|youcam/i;
const IR_CAM_REGEX = /\bir\b|infrared|windows hello|depth/i;

export function isVirtualCameraLabel(label = '') {
  return VIRTUAL_CAM_REGEX.test(label);
}

function cameraPriorityScore(label = '') {
  if (isVirtualCameraLabel(label)) return 2;
  if (IR_CAM_REGEX.test(label)) return 1;
  return 0; // Real RGB physical webcam first!
}

export function createGestureController({
  videoEl,
  canvasEl,
  statusLabelEl,
  pillTextEl,
  onGestureMode,
  onSwipeStep,
  onPinchTap,
  onOrbitRotate,
  onPointerTilt,
  onDevicesUpdated
}) {
  let handLandmarker = null;
  let stream = null;
  let active = false;
  let rafId = null;
  let lastVideoTime = -1;
  let currentDeviceId = '';

  let smoothX = null;
  let smoothY = null;
  let prevSmoothX = null;
  let swipeWindow = [];

  let fistScore = 0;
  let palmScore = 0;
  let confirmedPose = null;
  let lastModeSwitchTime = 0;

  let pinchScore = 0;
  let wasPinching = false;
  let lastPinchTime = 0;
  let lastSwipeTime = 0;
  let currentCamIsVirtualOnly = false;

  async function initLandmarker() {
    if (handLandmarker) return handLandmarker;
    statusLabelEl.textContent = '正在加载本地手势模型...';

    // 100% relative/base-aware local WASM & model URLs so GitHub Pages subpaths (/repo-name/) work seamlessly!
    const baseHref = new URL(import.meta.env.BASE_URL || './', window.location.href).href;
    const localWasmBase = new URL('wasm', baseHref).href;
    const localModelUrl = new URL('models/hand_landmarker.task', baseHref).href;

    let vision;
    try {
      vision = await FilesetResolver.forVisionTasks(localWasmBase);
    } catch (_) {
      vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
      );
    }

    const modelUrls = [
      localModelUrl,
      'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
    ];

    let lastErr = null;
    for (const modelUrl of modelUrls) {
      // Try GPU delegate first, then seamlessly fallback to CPU delegate if WebGL context conflicts!
      for (const delegate of ['GPU', 'CPU']) {
        try {
          handLandmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: modelUrl,
              delegate
            },
            runningMode: 'VIDEO',
            numHands: 1
          });
          return handLandmarker;
        } catch (err) {
          lastErr = err;
        }
      }
    }
    throw lastErr || new Error('手势模型初始化失败');
  }

  function dist2D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function drawLandmarks(landmarks) {
    if (!canvasEl) return;
    const ctx = canvasEl.getContext('2d');
    if (canvasEl.width !== 320) {
      canvasEl.width = 320;
      canvasEl.height = 240;
    }
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    if (!landmarks) return;

    ctx.strokeStyle = 'rgba(94, 234, 212, 0.86)';
    ctx.lineWidth = 2.4;
    for (const [i, j] of HAND_CONNECTIONS) {
      const p1 = landmarks[i];
      const p2 = landmarks[j];
      ctx.beginPath();
      ctx.moveTo(p1.x * canvasEl.width, p1.y * canvasEl.height);
      ctx.lineTo(p2.x * canvasEl.width, p2.y * canvasEl.height);
      ctx.stroke();
    }

    for (let i = 0; i < landmarks.length; i++) {
      const p = landmarks[i];
      ctx.fillStyle = (i === 4 || i === 8) ? '#fde047' : '#5eead4';
      ctx.beginPath();
      ctx.arc(p.x * canvasEl.width, p.y * canvasEl.height, (i === 4 || i === 8) ? 5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function resetTrackingFilter() {
    smoothX = null;
    smoothY = null;
    prevSmoothX = null;
    swipeWindow = [];
    fistScore = 0;
    palmScore = 0;
    pinchScore = 0;
  }

  function analyzeHand(lm, now) {
    const wrist = lm[0];
    const palmCenter = lm[9];
    const palmRef = Math.max(0.065, dist2D(wrist, palmCenter));

    const rawX = 1.0 - palmCenter.x;
    const rawY = (0.5 - palmCenter.y) * 2.0;

    if (smoothX === null) {
      smoothX = rawX;
      smoothY = rawY;
      prevSmoothX = rawX;
    } else {
      const speed = Math.hypot(rawX - smoothX, rawY - smoothY);
      const alpha = Math.min(0.62, Math.max(0.14, 0.12 + speed * 7.5));
      smoothX += (rawX - smoothX) * alpha;
      smoothY += (rawY - smoothY) * alpha;
    }

    const cx = (smoothX - 0.5) * 2.0;
    const tx = Math.abs(cx) < 0.18 ? 0 : (cx - Math.sign(cx) * 0.18) * 0.35;
    const ty = Math.abs(smoothY) < 0.18 ? 0 : (smoothY - Math.sign(smoothY) * 0.18) * 0.35;
    onPointerTilt?.(tx, ty);

    const fingerPairs = [[8, 6], [12, 10], [16, 14], [20, 18]];
    let extended = 0;
    let avgTipToPalm = 0;
    for (const [tip, pip] of fingerPairs) {
      if (dist2D(wrist, lm[tip]) > dist2D(wrist, lm[pip]) * 1.12) {
        extended++;
      }
      avgTipToPalm += dist2D(palmCenter, lm[tip]) / palmRef;
    }
    avgTipToPalm /= 4.0;

    const pinchRatio = dist2D(lm[4], lm[8]) / palmRef;
    const isPinchPose = pinchRatio < 0.37 && extended >= 1 && avgTipToPalm > 0.58;

    if (isPinchPose) {
      pinchScore = Math.min(1.0, pinchScore + 0.42);
    } else {
      pinchScore = Math.max(0.0, pinchScore - 0.35);
      if (pinchRatio > 0.44) wasPinching = false;
    }

    if (pinchScore >= 0.82 && !wasPinching && now - lastPinchTime > 520) {
      wasPinching = true;
      lastPinchTime = now;
      swipeWindow = [];
      statusLabelEl.textContent = '🤏 捏合触发：放大特写 / 互动玩卡';
      if (pillTextEl) pillTextEl.textContent = '🤏 捏合互动!';
      onPinchTap?.();
      prevSmoothX = smoothX;
      return;
    }

    const isFistLike = !isPinchPose && (extended <= 1 && avgTipToPalm < 0.92);
    const isPalmLike = !isPinchPose && (extended >= 3 && avgTipToPalm > 0.85);

    fistScore = isFistLike ? Math.min(1.0, fistScore + 0.28) : Math.max(0.0, fistScore - 0.22);
    palmScore = isPalmLike ? Math.min(1.0, palmScore + 0.28) : Math.max(0.0, palmScore - 0.22);

    if (fistScore >= 0.80 && confirmedPose !== 'fist' && now - lastModeSwitchTime > 480) {
      confirmedPose = 'fist';
      lastModeSwitchTime = now;
      swipeWindow = [];
      statusLabelEl.textContent = '✊ 握拳：聚拢星光圣诞树';
      if (pillTextEl) pillTextEl.textContent = '✊ 星光圣诞树';
      onGestureMode?.('tree');
      prevSmoothX = smoothX;
      return;
    }

    if (palmScore >= 0.80 && confirmedPose !== 'palm' && now - lastModeSwitchTime > 480) {
      confirmedPose = 'palm';
      lastModeSwitchTime = now;
      swipeWindow = [];
      statusLabelEl.textContent = '🖐️ 张手：绽放斐波那契星穹';
      if (pillTextEl) pillTextEl.textContent = '🖐️ 星穹散开';
      onGestureMode?.('gallery');
      prevSmoothX = smoothX;
      return;
    }

    if (now - lastModeSwitchTime < 320 || now - lastPinchTime < 320) {
      prevSmoothX = smoothX;
      swipeWindow = [];
      return;
    }

    const dx = smoothX - prevSmoothX;
    prevSmoothX = smoothX;

    if (extended >= 1 && Math.abs(dx) > 0.0032) {
      onOrbitRotate?.(dx * 20.0);
    }

    swipeWindow.push({ x: smoothX, y: smoothY, t: now });
    while (swipeWindow.length > 0 && now - swipeWindow[0].t > 170) {
      swipeWindow.shift();
    }

    if (swipeWindow.length >= 3 && extended >= 2 && now - lastSwipeTime > 460) {
      const first = swipeWindow[0];
      const netDx = smoothX - first.x;
      const netDy = Math.abs(smoothY - first.y);
      if (Math.abs(netDx) > 0.082 && netDy < 0.26) {
        lastSwipeTime = now;
        swipeWindow = [];
        const step = netDx > 0 ? -1 : 1;
        statusLabelEl.textContent = netDx > 0 ? '👋 向右挥手：上一张贺卡' : '👋 向左挥手：下一张贺卡';
        if (pillTextEl) pillTextEl.textContent = netDx > 0 ? '👋 上一张' : '👋 下一张';
        onSwipeStep?.(step);
      }
    }
  }

  function loop() {
    if (!active) return;
    const now = performance.now();

    if (videoEl.readyState >= 2 && videoEl.currentTime !== lastVideoTime && handLandmarker) {
      lastVideoTime = videoEl.currentTime;
      try {
        const result = handLandmarker.detectForVideo(videoEl, now);
        if (result.landmarks && result.landmarks.length > 0) {
          currentCamIsVirtualOnly = false;
          const lm = result.landmarks[0];
          drawLandmarks(lm);
          analyzeHand(lm, now);
        } else {
          drawLandmarks(null);
          resetTrackingFilter();
          confirmedPose = null;
          if (!currentCamIsVirtualOnly) {
            statusLabelEl.textContent = '手势识别中：请伸出手掌';
            if (pillTextEl) pillTextEl.textContent = '📷 手势识别中';
          }
        }
      } catch (_) {
        // Ignore transient video frame decode hiccups
      }
    }
    rafId = requestAnimationFrame(loop);
  }

  function stopTracksOnly() {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
  }

  async function attachAndPlayStream(mediaStream, fallbackId = '') {
    stream = mediaStream;
    videoEl.srcObject = stream;
    videoEl.muted = true;
    videoEl.playsInline = true;

    await new Promise((resolve) => {
      if (videoEl.readyState >= 1) {
        resolve();
      } else {
        const done = () => {
          videoEl.removeEventListener('loadedmetadata', done);
          resolve();
        };
        videoEl.addEventListener('loadedmetadata', done);
        setTimeout(done, 1200);
      }
    });

    await videoEl.play().catch(() => {});
    lastVideoTime = -1;

    const track = stream.getVideoTracks()[0];
    const settings = track?.getSettings?.() || {};
    currentDeviceId = settings.deviceId || fallbackId || '';
    return track;
  }

  async function openStreamWithFallbacks(preferredId = '') {
    stopTracksOnly();

    const candidateConstraints = [];
    if (preferredId) {
      candidateConstraints.push({
        video: { deviceId: { exact: preferredId }, width: { ideal: 320 }, height: { ideal: 240 } },
        audio: false
      });
      candidateConstraints.push({
        video: { deviceId: { exact: preferredId } },
        audio: false
      });
    }

    // Enumerate any already-known video devices and try physical RGB ones first
    if (navigator.mediaDevices.enumerateDevices) {
      try {
        const known = (await navigator.mediaDevices.enumerateDevices())
          .filter((d) => d.kind === 'videoinput' && d.deviceId && d.deviceId !== preferredId)
          .sort((a, b) => cameraPriorityScore(a.label) - cameraPriorityScore(b.label));

        for (const dev of known) {
          if (dev.label && !isVirtualCameraLabel(dev.label)) {
            candidateConstraints.push({
              video: { deviceId: { exact: dev.deviceId }, width: { ideal: 320 }, height: { ideal: 240 } },
              audio: false
            });
          }
        }
      } catch (_) {}
    }

    // Generic fallbacks (works even before labels are unlocked or on desktop USB cams without facingMode!)
    candidateConstraints.push({
      video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
      audio: false
    });
    candidateConstraints.push({
      video: { width: { ideal: 320 }, height: { ideal: 240 } },
      audio: false
    });
    candidateConstraints.push({ video: true, audio: false });

    let lastError = null;
    for (const c of candidateConstraints) {
      try {
        const s = await navigator.mediaDevices.getUserMedia(c);
        await attachAndPlayStream(s, preferredId);
        return s;
      } catch (err) {
        lastError = err;
        // If user or browser policy explicitly denied permission, don't spam prompts—break immediately
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError' || err?.name === 'SecurityError') {
          throw err;
        }
      }
    }
    throw lastError || new Error('未找到可用视频源');
  }

  async function refreshDeviceListAndPreferReal(allowAutoSwitch = false) {
    let videoInputs = [];
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      videoInputs = all.filter((d) => d.kind === 'videoinput');
    } catch (_) {}

    const sorted = [...videoInputs].sort((a, b) => cameraPriorityScore(a.label) - cameraPriorityScore(b.label));
    const activeTrack = stream?.getVideoTracks?.()[0];
    const activeLabel = activeTrack?.label || '';

    if (allowAutoSwitch && (isVirtualCameraLabel(activeLabel) || IR_CAM_REGEX.test(activeLabel))) {
      const bestReal = sorted.find(
        (d) => d.deviceId && d.deviceId !== currentDeviceId && cameraPriorityScore(d.label) === 0
      );
      if (bestReal) {
        try {
          statusLabelEl.textContent = '正在切换至物理摄像头...';
          const s = await navigator.mediaDevices.getUserMedia({
            video: { deviceId: { exact: bestReal.deviceId }, width: { ideal: 320 }, height: { ideal: 240 } },
            audio: false
          });
          stopTracksOnly();
          await attachAndPlayStream(s, bestReal.deviceId);
          currentCamIsVirtualOnly = false;
        } catch (_) {
          // Keep existing working stream if switching failed!
        }
      }
    }

    const finalLabel = stream?.getVideoTracks?.()[0]?.label || '';
    currentCamIsVirtualOnly = isVirtualCameraLabel(finalLabel);
    if (currentCamIsVirtualOnly) {
      statusLabelEl.textContent = '当前为虚拟相机，请在下方切换真实镜头';
    }

    onDevicesUpdated?.(sorted, currentDeviceId);
    return sorted;
  }

  async function start(preferredDeviceId = '') {
    if (active) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      const e = new Error('当前内置预览环境不支持摄像头 API，请用 Chrome/Edge 打开');
      e.name = 'UnsupportedEnvironmentError';
      throw e;
    }

    statusLabelEl.textContent = '正在请求摄像头权限...';
    await openStreamWithFallbacks(preferredDeviceId);
    await refreshDeviceListAndPreferReal(!preferredDeviceId);

    await initLandmarker();
    active = true;
    resetTrackingFilter();
    confirmedPose = null;
    if (!currentCamIsVirtualOnly) {
      statusLabelEl.textContent = '高灵敏防抖手势已就绪 ✨';
      if (pillTextEl) pillTextEl.textContent = '📷 手势识别中';
    }
    loop();
    return true;
  }

  async function switchCamera(deviceId) {
    if (!deviceId || deviceId === currentDeviceId) return;
    statusLabelEl.textContent = '正在切换摄像头...';
    await openStreamWithFallbacks(deviceId);
    await refreshDeviceListAndPreferReal(false);
    resetTrackingFilter();
    if (!active) {
      await initLandmarker();
      active = true;
      loop();
    }
    if (!currentCamIsVirtualOnly) {
      statusLabelEl.textContent = '已切换摄像头 · 请伸出手掌';
    }
  }

  if (navigator.mediaDevices?.addEventListener) {
    navigator.mediaDevices.addEventListener('devicechange', () => {
      if (active) refreshDeviceListAndPreferReal(false).catch(() => {});
    });
  }

  function stop() {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    stopTracksOnly();
    videoEl.srcObject = null;
    drawLandmarks(null);
  }

  return {
    start,
    stop,
    switchCamera,
    isActive: () => active
  };
}
