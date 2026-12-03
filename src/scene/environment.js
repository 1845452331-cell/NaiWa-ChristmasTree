import * as THREE from 'three';

function createSoftGlowSpriteTex(inner = 'rgba(253, 230, 138, 0.95)', mid = 'rgba(245, 158, 11, 0.38)') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, inner);
  g.addColorStop(0.32, mid);
  g.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * Draws a storybook silhouette of Santa's sleigh pulled by 3 bounding reindeer
 */
function createSleighSilhouetteTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, 512, 160);

  // Subtle golden magical aura behind silhouette
  const aura = ctx.createLinearGradient(40, 80, 470, 80);
  aura.addColorStop(0, 'rgba(253, 230, 138, 0)');
  aura.addColorStop(0.4, 'rgba(253, 230, 138, 0.22)');
  aura.addColorStop(0.85, 'rgba(94, 234, 212, 0.18)');
  aura.addColorStop(1, 'rgba(94, 234, 212, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(260, 84, 210, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  const ink = '#060d1c';
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;

  // Sleigh body (left side, heading right)
  ctx.beginPath();
  ctx.moveTo(62, 98);
  ctx.quadraticCurveTo(50, 74, 72, 68);
  ctx.lineTo(106, 72);
  ctx.quadraticCurveTo(126, 68, 138, 54);
  ctx.quadraticCurveTo(146, 82, 128, 98);
  ctx.closePath();
  ctx.fill();

  // Sleigh curved runners
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(52, 108);
  ctx.lineTo(136, 108);
  ctx.quadraticCurveTo(154, 108, 158, 94);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(74, 98);
  ctx.lineTo(74, 108);
  ctx.moveTo(118, 98);
  ctx.lineTo(118, 108);
  ctx.stroke();

  // Gift sack & driver silhouette in sleigh
  ctx.beginPath();
  ctx.arc(82, 64, 13, 0, Math.PI * 2);
  ctx.arc(105, 58, 10, 0, Math.PI * 2);
  ctx.arc(106, 45, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Draw 3 bounding reindeer silhouettes at x = 215, 305, 395
  const drawReindeer = (rx, ry, leapPhase) => {
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(leapPhase * 0.08);
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;

    // Torso
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 9.5, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Neck & head
    ctx.beginPath();
    ctx.moveTo(14, -4);
    ctx.lineTo(24, -19);
    ctx.lineTo(36, -17);
    ctx.quadraticCurveTo(37, -11, 27, -10);
    ctx.lineTo(20, 2);
    ctx.closePath();
    ctx.fill();

    // Antlers
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(25, -18);
    ctx.lineTo(21, -31);
    ctx.moveTo(23, -25);
    ctx.lineTo(16, -28);
    ctx.moveTo(28, -18);
    ctx.lineTo(28, -32);
    ctx.moveTo(28, -26);
    ctx.lineTo(34, -29);
    ctx.stroke();

    // Bounding legs
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(15, 5);
    ctx.lineTo(29, 17);
    ctx.lineTo(36, 13);
    ctx.moveTo(10, 6);
    ctx.lineTo(20, 21);
    ctx.moveTo(-14, 4);
    ctx.lineTo(-28, 19);
    ctx.moveTo(-18, 2);
    ctx.lineTo(-34, 13);
    ctx.stroke();

    // Tiny tail
    ctx.beginPath();
    ctx.ellipse(-23, -4, 4, 2.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawReindeer(215, 82, -1);
  drawReindeer(305, 74, 0.6);
  drawReindeer(395, 68, -0.5);

  // Glowing red nose on lead reindeer!
  const noseGlow = ctx.createRadialGradient(432, 52, 1, 432, 52, 11);
  noseGlow.addColorStop(0, 'rgba(254, 202, 202, 1)');
  noseGlow.addColorStop(0.4, 'rgba(239, 68, 68, 0.85)');
  noseGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = noseGlow;
  ctx.beginPath();
  ctx.arc(432, 52, 11, 0, Math.PI * 2);
  ctx.fill();

  // Golden reins connecting sleigh to reindeer
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(132, 68);
  ctx.quadraticCurveTo(175, 82, 232, 72);
  ctx.quadraticCurveTo(270, 78, 322, 64);
  ctx.quadraticCurveTo(360, 70, 412, 58);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEnvironment(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const warmGlowTex = createSoftGlowSpriteTex();

  // =========================================================================
  // 1. STARRY FAIRYTALE NIGHT SKY DOME + MILKY WAY STARDUST
  // =========================================================================
  const skyGeo = new THREE.SphereGeometry(78, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFocusDim: { value: 1.0 }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uFocusDim;
      varying vec3 vDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        float h = clamp(vDir.y, -0.2, 1.0);
        vec3 horizon = vec3(0.055, 0.125, 0.235);
        vec3 midSky  = vec3(0.024, 0.062, 0.145);
        vec3 zenith  = vec3(0.008, 0.018, 0.052);

        vec3 col = mix(horizon, midSky, smoothstep(-0.04, 0.28, h));
        col = mix(col, zenith, smoothstep(0.26, 0.88, h));

        // Subtle diagonal Milky Way nebula mist above horizon
        float bandCoord = vDir.x * 0.55 + vDir.z * 0.35 - vDir.y * 0.45;
        float milky = exp(-bandCoord * bandCoord * 9.0) * smoothstep(0.05, 0.45, h);
        col += vec3(0.04, 0.08, 0.16) * milky * mix(0.5, 1.0, uFocusDim);

        // Crisp multi-scale twinkling starfield
        if (h > 0.02) {
          vec3 grid1 = floor(vDir * 210.0);
          float r1 = hash(grid1);
          if (r1 > 0.991) {
            vec3 cellCenter = (grid1 + 0.5) / 210.0;
            float d = length(normalize(cellCenter) - vDir) * 210.0;
            float tw = 0.65 + 0.35 * sin(uTime * 2.2 + r1 * 80.0);
            float star = smoothstep(0.42, 0.04, d) * tw * smoothstep(0.02, 0.16, h);
            vec3 sCol = mix(vec3(0.82, 0.9, 1.0), vec3(1.0, 0.92, 0.76), fract(r1 * 31.7));
            col += sCol * star * 0.72 * mix(0.45, 1.0, uFocusDim);
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // =========================================================================
  // 2. WARM CRESCENT MOON + PERIODIC REINDEER SLEIGH SILHOUETTE
  // =========================================================================
  const moonGeo = new THREE.PlaneGeometry(7.2, 7.2);
  const moonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uFocusDim: { value: 1.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uFocusDim;
      varying vec2 vUv;
      void main() {
        float dMain = length(vUv);
        // Offset shadow sphere creates crisp poetic crescent
        float dCut = length(vUv - vec2(0.19, 0.11));

        float disc = smoothstep(0.38, 0.355, dMain);
        float shadow = smoothstep(0.355, 0.33, dCut);
        float crescent = clamp(disc - shadow * 0.94, 0.0, 1.0);

        // Soft warm lunar halo
        float halo = exp(-dMain * 3.4) * 0.32 + exp(-dMain * 7.5) * 0.25;
        vec3 moonCol = vec3(0.96, 0.90, 0.74);
        vec3 haloCol = vec3(0.85, 0.76, 0.55);

        vec3 finalCol = mix(haloCol, moonCol, crescent);
        float alpha = clamp(crescent * 0.86 + halo, 0.0, 0.86) * mix(0.5, 1.0, uFocusDim);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(10.8, 7.2, -28);
  moonMesh.lookAt(0, 1, 10);
  group.add(moonMesh);

  // Flying Reindeer Sleigh + Stardust Wake
  const sleighTex = createSleighSilhouetteTexture();
  const sleighMat = new THREE.MeshBasicMaterial({
    map: sleighTex,
    transparent: true,
    depthWrite: false,
    fog: false,
    opacity: 0
  });
  const sleighMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.75), sleighMat);
  sleighMesh.position.set(-18, 11.5, -26);
  group.add(sleighMesh);

  // Tiny trailing fairy dust behind sleigh
  const sleighTrailCount = 28;
  const sleighTrailPos = new Float32Array(sleighTrailCount * 3);
  const sleighTrailGeo = new THREE.BufferGeometry();
  sleighTrailGeo.setAttribute('position', new THREE.BufferAttribute(sleighTrailPos, 3));
  const sleighTrailMat = new THREE.PointsMaterial({
    color: '#fde68a',
    size: 0.22,
    map: warmGlowTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sleighTrail = new THREE.Points(sleighTrailGeo, sleighTrailMat);
  group.add(sleighTrail);

  // =========================================================================
  // 3. MULTI-LAYER SILK RIBBON AURORA BOREALIS (Rich vertical ray curtains)
  // =========================================================================
  function createAuroraRibbon(radius, height, yPos, speedSign, seedOffset) {
    const geo = new THREE.CylinderGeometry(radius, radius * 1.12, height, 128, 28, true, Math.PI * 0.58, Math.PI * 0.84);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAudio: { value: 0 },
        uFocusDim: { value: 1.0 },
        uSeed: { value: seedOffset },
        uDir: { value: speedSign }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uSeed;
        uniform float uDir;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float t = uTime * 0.28 * uDir + uSeed;
          float fold = sin(uv.x * 16.0 + t) * 2.2
                     + cos(uv.x * 9.0 - t * 0.7) * 2.8
                     + sin(uv.x * 27.0 + t * 1.3) * 0.85;
          pos.x += fold * (0.35 + uv.y * 0.85);
          pos.z += cos(uv.x * 12.0 + t * 0.9) * 2.1 * uv.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAudio;
        uniform float uFocusDim;
        uniform float uSeed;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

          // Sinuous narrow aurora wave path (like the X-crossing cyan ribbons in the reference video!)
          float waveCenter = 0.24 + 0.16 * sin(vUv.x * 12.566 + uTime * 0.25 + uSeed);
          float dy = vUv.y - waveCenter;

          // Crisp luminous lower ribbon spine + soft upward northern-light rays (leaves 80% of sky deep midnight!)
          float lowerCut = smoothstep(-0.04, 0.015, dy);
          float upperTail = exp(-max(0.0, dy) * 7.5);
          float spine = exp(-pow(dy * 26.0, 2.0));

          float rays = noise(vec2(vUv.x * 58.0 + uTime * 0.14 + uSeed, vUv.y * 2.5));
          float rayCurtain = lowerCut * upperTail * smoothstep(0.28, 0.88, rays);

          vec3 emerald = vec3(0.06, 0.90, 0.96);
          vec3 iceCyan = vec3(0.14, 0.56, 0.98);
          vec3 violet  = vec3(0.42, 0.32, 0.92);

          vec3 col = mix(emerald, iceCyan, clamp(dy * 3.5, 0.0, 1.0));
          col = mix(col, violet, clamp(dy * 6.5 - 0.5, 0.0, 1.0));

          float breathe = 0.90 + uAudio * 0.35;
          float alpha = edge * (rayCurtain * 0.42 + spine * 0.55) * breathe * mix(0.75, 1.0, uFocusDim);
          gl_FragColor = vec4(col * 0.95, clamp(alpha, 0.0, 0.65));
        }
      `
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, -5);
    group.add(mesh);
    return mat;
  }

  const auroraMat1 = createAuroraRibbon(34, 18, 6.2, 1.0, 0.0);
  const auroraMat2 = createAuroraRibbon(39, 20, 7.6, -0.85, 3.6);

  // =========================================================================
  // 4. SMOOTH MISTY NORDIC MOUNTAIN RIDGES (Replaces harsh flat triangles!)
  // =========================================================================
  function createSmoothRidgeRing(radius, baseHeight, amp, zOffset, darkHex, snowHex, opacity) {
    const radialSegs = 180;
    const heightSegs = 16;
    const geo = new THREE.CylinderGeometry(radius, radius, baseHeight, radialSegs, heightSegs, true);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const baseCol = new THREE.Color(darkHex);
    const snowCol = new THREE.Color(snowHex);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const theta = Math.atan2(z, x);

      // Keep front-facing viewing corridor slightly lower, gentle rolling peaks behind
      const backWeight = 0.55 + 0.45 * Math.max(0, -Math.sin(theta));
      const ridgeProfile = (
        Math.sin(theta * 3.0 + zOffset) * 0.48 +
        Math.cos(theta * 7.0 - zOffset * 1.4) * 0.28 +
        Math.sin(theta * 13.0 + 1.1) * 0.14 +
        0.9
      ) * amp * backWeight;

      const uY = (y + baseHeight * 0.5) / baseHeight; // 0 at bottom, 1 at ridge crest
      const finalY = -4.2 + uY * (2.2 + ridgeProfile);
      pos.setY(i, finalY);

      const snowMix = Math.pow(uY, 2.2) * (0.45 + 0.35 * backWeight);
      const c = baseCol.clone().lerp(snowCol, snowMix);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      transparent: opacity < 1,
      opacity
    });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
  }

  // Far misty ridge + mid moonlit ridge
  createSmoothRidgeRing(54, 12, 5.2, 0.4, '#071326', '#27476e', 0.92);
  createSmoothRidgeRing(42, 10, 3.4, 2.1, '#061121', '#355c87', 0.96);

  // =========================================================================
  // 5. SNOWY SHORELINE BANKS + LAYERED SNOW-LADEN PINE FOREST
  // =========================================================================
  const forestGroup = new THREE.Group();
  group.add(forestGroup);

  // Helper to build a lush tiered Nordic Snow Spruce
  const darkPineMat = new THREE.MeshLambertMaterial({ color: '#081e26' });
  const snowCapMat = new THREE.MeshLambertMaterial({ color: '#8ab0d4' });
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#1e1512' });

  function createSnowSpruce(height, scaleW = 1.0) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scaleW, 0.14 * scaleW, height * 0.32, 6), trunkMat);
    trunk.position.y = height * 0.14;
    tree.add(trunk);

    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1); // 0 bottom -> 1 top
      const r = (height * 0.32 * scaleW) * (1.0 - frac * 0.62);
      const h = height * (0.36 - frac * 0.05);
      const y = height * (0.26 + frac * 0.56);

      const foliage = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), darkPineMat);
      foliage.position.y = y;
      tree.add(foliage);

      // Soft snow mantle resting on upper boughs
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.94, h * 0.58, 9), snowCapMat);
      snowCap.position.y = y + h * 0.22;
      tree.add(snowCap);
    }
    return tree;
  }

  // Populate layered forest around back, left, and right lakeshores (leaving front view open!)
  const totalTrees = 68;
  for (let i = 0; i < totalTrees; i++) {
    // Angle spans mostly behind and flanking the lake (-PI*1.12 .. +PI*0.12 in Z-negative northern semicircle)
    const u = i / (totalTrees - 1);
    const angle = Math.PI * (0.86 + u * 1.28); // wraps left (-X) -> back (-Z) -> right (+X)
    const depthLayer = i % 3;
    const radius = 17.5 + depthLayer * 4.2 + ((i * 19) % 7) * 0.65;
    const h = 2.6 + depthLayer * 1.15 + ((i * 31) % 5) * 0.42;

    const spruce = createSnowSpruce(h, 0.92 + (i % 3) * 0.12);
    spruce.position.set(
      Math.cos(angle) * radius,
      -3.68,
      Math.sin(angle) * radius - 1.5
    );
    spruce.rotation.y = i * 1.1;
    forestGroup.add(spruce);
  }

  // Soft snowbank shoreline mounds cradling the trees BEHIND the lakeside cabins
  const snowBankMat = new THREE.MeshLambertMaterial({ color: '#4c6d91' });
  for (let i = 0; i < 22; i++) {
    const angle = Math.PI * (0.84 + (i / 21) * 1.32);
    const r = 19.8 + (i % 2) * 3.0;
    const mound = new THREE.Mesh(new THREE.SphereGeometry(5.2 + (i % 3) * 1.2, 16, 10), snowBankMat);
    mound.scale.set(1.35, 0.18, 1.0);
    mound.position.set(Math.cos(angle) * r, -3.98, Math.sin(angle) * r - 1.5);
    mound.rotation.y = angle;
    group.add(mound);
  }

  // =========================================================================
  // 6. FAIRYTALE SNOW CABINS WITH WARM GLOWING WINDOWS & CHIMNEY SMOKE
  // =========================================================================
  const cabinConfigs = [
    { x: -8.6,  z: -12.6, rot: 0.56,  scale: 1.28 },
    { x: 9.2,   z: -12.2, rot: -0.52, scale: 1.24 },
    { x: -13.8, z: -6.8,  rot: 0.98,  scale: 1.15 },
    { x: 14.0,  z: -6.4,  rot: -0.95, scale: 1.16 },
    { x: 3.4,   z: -15.2, rot: -0.18, scale: 1.08 }
  ];

  const smokeParticles = [];
  const wallMat = new THREE.MeshLambertMaterial({ color: '#2b1c14' });
  const roofSnowMat = new THREE.MeshLambertMaterial({ color: '#9ec0e0' });
  const chimneyMat = new THREE.MeshLambertMaterial({ color: '#334155' });
  const windowGlowMat = new THREE.MeshBasicMaterial({ color: '#fbbf24', fog: false });

  cabinConfigs.forEach((cfg, cIdx) => {
    const cabin = new THREE.Group();

    // Timber cabin body
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.25, 1.5), wallMat);
    body.position.y = 0.62;
    cabin.add(body);

    // Gabled snow-covered roof
    const roofGeo = new THREE.ConeGeometry(1.68, 1.05, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofSnowMat);
    roof.scale.set(1.15, 1.0, 0.95);
    roof.position.y = 1.68;
    cabin.add(roof);

    // Chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, 0.28), chimneyMat);
    chimney.position.set(0.52, 1.88, -0.22);
    cabin.add(chimney);

    // Warm glowing multi-pane windows on front & sides
    const winFrontL = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.38), windowGlowMat);
    winFrontL.position.set(-0.42, 0.66, 0.76);
    const winFrontR = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.38), windowGlowMat);
    winFrontR.position.set(0.42, 0.66, 0.76);
    const doorWarm = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.56), windowGlowMat);
    doorWarm.position.set(0, 0.48, 0.76);
    cabin.add(winFrontL, winFrontR, doorWarm);

    // Soft warm amber halo outside cabin
    const porchGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: warmGlowTex,
        color: '#f59e0b',
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    porchGlow.position.set(0, 0.7, 1.05);
    porchGlow.scale.set(3.2, 2.2, 1);
    cabin.add(porchGlow);

    cabin.position.set(cfg.x, -3.62, cfg.z);
    cabin.rotation.y = cfg.rot;
    cabin.scale.setScalar(cfg.scale);
    group.add(cabin);

    // Wispy chimney smoke puffs for each cabin
    const chimneyWorld = new THREE.Vector3(0.52 * cfg.scale, 2.28 * cfg.scale, -0.22 * cfg.scale)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), cfg.rot)
      .add(cabin.position);

    for (let s = 0; s < 6; s++) {
      const sMat = new THREE.SpriteMaterial({
        map: warmGlowTex,
        color: '#cbd5e1',
        transparent: true,
        opacity: 0.16,
        depthWrite: false
      });
      const puff = new THREE.Sprite(sMat);
      group.add(puff);
      smokeParticles.push({
        sprite: puff,
        mat: sMat,
        origin: chimneyWorld.clone(),
        offset: (s / 6) + cIdx * 0.17
      });
    }
  });

  // =========================================================================
  // 7. WINDING WARM-GOLD PATH LANTERN STRING ALONG SNOWY LAKESHORES
  // =========================================================================
  const postMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fde68a', fog: false });
  const lanternSprites = [];

  // Left shore winding lantern path + Right shore winding lantern path (unobstructed along water's edge)
  const lanternCoords = [
    [-6.6, -11.4], [-7.8, -9.8], [-9.2, -8.2], [-10.6, -6.5], [-11.5, -4.6], [-11.0, -2.5], [-9.8, -0.6],
    [6.8, -11.0],  [8.2, -9.4],  [9.6, -7.8],  [10.9, -6.1],  [11.7, -4.2],  [11.2, -2.2],  [10.0, -0.4]
  ];

  lanternCoords.forEach(([lx, lz], idx) => {
    const lGroup = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.68, 6), postMat);
    post.position.y = 0.34;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), bulbMat);
    bulb.position.y = 0.7;
    lGroup.add(post, bulb);

    const haloMat = new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: '#fbbf24',
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.7;
    halo.scale.set(1.25, 1.25, 1);
    lGroup.add(halo);
    lanternSprites.push({ mat: haloMat, phase: idx * 0.9 });

    lGroup.position.set(lx, -3.62, lz);
    group.add(lGroup);
  });

  // =========================================================================
  // 8. CENTER SNOWY ISLAND + DEEP CRYSTAL MIRROR LAKE SHADER (乙)
  // =========================================================================
  // Seamless snow island + deep mirror-ice lake rendered together in a unified shader
  // so the snowy mound feathers naturally into dark crystal lake ice with zero hard ring!
  const lakeGeo = new THREE.CircleGeometry(35, 128);
  const lakeMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uFocusDim: { value: 1.0 },
      uAudio: { value: 0 }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uFocusDim;
      uniform float uAudio;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 xz = vWorldPos.xz;
        float r = length(xz);
        float angle = atan(xz.y, xz.x);

        // Organic scalloped snowy island shoreline under the Christmas tree
        float shoreWave = sin(angle * 5.0) * 0.22 + cos(angle * 9.0 + 1.2) * 0.14;
        float islandRadius = 3.75 + shoreWave;
        float onIsland = smoothstep(islandRadius + 0.55, islandRadius - 0.35, r);

        // Deep sapphire-midnight frozen mirror lake base
        vec3 deepLake = vec3(0.014, 0.038, 0.092);
        vec3 midLake  = vec3(0.028, 0.076, 0.158);
        float ripple = noise(xz * vec2(1.6, 3.8) + vec2(0.0, uTime * 0.14));
        float frost  = noise(xz * 0.48 - vec2(uTime * 0.015));
        vec3 iceCol  = mix(deepLake, midLake, frost * 0.55 + 0.12);

        // 1) Reflected Silk Aurora Shimmer across the dark mirror water
        float auroraRef = noise(vec2(xz.x * 0.15 + uTime * 0.08, xz.y * 0.11 - ripple * 0.38));
        vec3 auroraTint = mix(vec3(0.08, 0.58, 0.50), vec3(0.26, 0.28, 0.68), smoothstep(-2.0, -16.0, xz.y));
        iceCol += auroraTint * smoothstep(0.30, 0.86, auroraRef) * 0.28 * (0.85 + uAudio * 0.35) * mix(0.55, 1.0, uFocusDim);

        // 2) Reflected Golden Christmas Tree Shimmer Column on front mirror ice
        float waterStreak = exp(-abs(xz.x) * (0.52 + ripple * 0.28)) * smoothstep(-2.0, 12.0, xz.y) * exp(-max(0.0, xz.y - 3.2) * 0.18);
        iceCol += vec3(0.95, 0.75, 0.35) * waterStreak * (0.34 + uAudio * 0.18) * uFocusDim;

        // 3) Warm Amber Shimmer Trails from Lakeside Cabins & Lanterns!
        float leftRefl  = exp(-length((xz - vec2(-8.6, -10.2)) * vec2(0.45, 0.22))) * 0.85
                        + exp(-length((xz - vec2(-10.5, -5.0)) * vec2(0.5, 0.28))) * 0.65;
        float rightRefl = exp(-length((xz - vec2(9.2, -9.8)) * vec2(0.45, 0.22))) * 0.85
                        + exp(-length((xz - vec2(10.8, -4.6)) * vec2(0.5, 0.28))) * 0.65;
        float waterRip  = 0.72 + 0.28 * sin(xz.y * 6.5 + ripple * 5.0 + uTime * 2.0);
        iceCol += vec3(0.98, 0.66, 0.22) * (leftRefl + rightRefl) * waterRip * 0.32;

        // Soft moonlit powdery snow on the center tree island + warm golden tree underglow
        vec3 snowBase = mix(vec3(0.36, 0.49, 0.66), vec3(0.56, 0.69, 0.84), smoothstep(islandRadius, 0.0, r));
        float warmTreeGlow = exp(-r * 0.62) * (0.42 + uAudio * 0.14) * uFocusDim;
        snowBase = mix(snowBase, vec3(0.94, 0.78, 0.48), clamp(warmTreeGlow, 0.0, 0.65));

        // Delicate frosted ice edge where snow meets dark water
        float frostEdge = smoothstep(islandRadius + 0.7, islandRadius + 0.1, r) * (1.0 - onIsland);
        iceCol += vec3(0.22, 0.36, 0.54) * frostEdge * (0.45 + frost * 0.35);

        vec3 finalCol = mix(iceCol, snowBase, onIsland);
        float outerFade = smoothstep(34.5, 22.5, r);
        gl_FragColor = vec4(finalCol, outerFade * 0.98);
      }
    `
  });
  const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
  lakeMesh.rotation.x = -Math.PI / 2;
  lakeMesh.position.y = -3.60;
  group.add(lakeMesh);

  // =========================================================================
  // 9. CALM, DELICATE WINTER SNOWFALL
  // =========================================================================
  const snowCount = 560;
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 38;
    snowPos[i * 3 + 1] = Math.random() * 19 - 3.6;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 38;
    snowVel[i] = 0.32 + Math.random() * 0.5;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));

  const snowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uFocusDim: { value: 1.0 }
    },
    vertexShader: `
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(24.0 / -mvPosition.z, 1.4, 4.2);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uFocusDim;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float alpha = smoothstep(1.0, 0.15, d) * 0.30 * mix(0.45, 1.0, uFocusDim);
        gl_FragColor = vec4(0.86, 0.92, 0.99, alpha);
      }
    `
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // =========================================================================
  // ANIMATION UPDATE
  // =========================================================================
  function update(elapsed, dt, audioEnergy, focusDim) {
    skyMat.uniforms.uTime.value = elapsed;
    skyMat.uniforms.uFocusDim.value = focusDim;
    moonMat.uniforms.uFocusDim.value = focusDim;

    auroraMat1.uniforms.uTime.value = elapsed;
    auroraMat1.uniforms.uAudio.value = audioEnergy;
    auroraMat1.uniforms.uFocusDim.value = focusDim;

    auroraMat2.uniforms.uTime.value = elapsed;
    auroraMat2.uniforms.uAudio.value = audioEnergy;
    auroraMat2.uniforms.uFocusDim.value = focusDim;

    lakeMat.uniforms.uTime.value = elapsed;
    lakeMat.uniforms.uFocusDim.value = focusDim;
    lakeMat.uniforms.uAudio.value = audioEnergy;

    snowMat.uniforms.uFocusDim.value = focusDim;

    // Gentle chimney smoke curls rising into night sky
    for (const p of smokeParticles) {
      const life = (elapsed * 0.22 + p.offset) % 1.0;
      p.sprite.position.set(
        p.origin.x + Math.sin(elapsed * 0.8 + p.offset * 10) * 0.25 + life * 0.45,
        p.origin.y + life * 2.1,
        p.origin.z
      );
      p.sprite.scale.setScalar(0.35 + life * 0.95);
      p.mat.opacity = Math.sin(life * Math.PI) * 0.16 * mixVal(0.5, 1.0, focusDim);
    }

    // Subtle warm lantern candle flicker
    for (const l of lanternSprites) {
      l.mat.opacity = (0.48 + 0.12 * Math.sin(elapsed * 2.6 + l.phase)) * mixVal(0.6, 1.0, focusDim);
    }

    // Periodic Reindeer Sleigh Flight across the Crescent Moon & Aurora (every 18s, 9s flight)
    const cycle = (elapsed + 15.5) % 19.0; // First flight starts ~3.5s after page load!
    if (cycle < 9.5) {
      const u = cycle / 9.5;
      const sx = THREE.MathUtils.lerp(-20.0, 20.0, u);
      const sy = 6.4 + Math.sin(u * Math.PI) * 2.4 + Math.sin(elapsed * 5.2) * 0.08;
      const sz = -26.5;
      sleighMesh.position.set(sx, sy, sz);
      sleighMesh.rotation.z = Math.cos(u * Math.PI) * 0.12;
      const fade = Math.sin(u * Math.PI);
      sleighMat.opacity = Math.min(1.0, fade * 1.6) * 0.88 * mixVal(0.45, 1.0, focusDim);

      // Update trailing stardust behind sleigh
      const tArr = sleighTrailGeo.attributes.position.array;
      for (let k = sleighTrailCount - 1; k > 0; k--) {
        tArr[k * 3] = tArr[(k - 1) * 3];
        tArr[k * 3 + 1] = tArr[(k - 1) * 3 + 1] - 0.008;
        tArr[k * 3 + 2] = tArr[(k - 1) * 3 + 2];
      }
      tArr[0] = sx - 2.1;
      tArr[1] = sy - 0.12;
      tArr[2] = sz;
      sleighTrailGeo.attributes.position.needsUpdate = true;
      sleighTrailMat.opacity = sleighMat.opacity * 0.65;
    } else {
      sleighMat.opacity = 0;
      sleighTrailMat.opacity = 0;
    }

    // Falling snow
    const pos = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      pos[i * 3 + 1] -= snowVel[i] * dt;
      pos[i * 3] += Math.sin(elapsed * 0.4 + i) * 0.12 * dt;
      if (pos[i * 3 + 1] < -3.65) {
        pos[i * 3 + 1] = 15.2;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  return { group, update };
}

function mixVal(a, b, t) {
  return a + (b - a) * t;
}
