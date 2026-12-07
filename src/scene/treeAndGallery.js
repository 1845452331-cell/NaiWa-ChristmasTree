import * as THREE from 'three';
import { buildPolaroidBackTexture } from '../data/defaults.js';
import { createInteractiveCardController } from '../data/interactiveCards.js';

function createSoftGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  g.addColorStop(0, 'rgba(255, 253, 240, 1.0)');
  g.addColorStop(0.3, 'rgba(253, 230, 138, 0.58)');
  g.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createTreeAndGallery(scene, renderer, initialState, audioCallbacks = {}) {
  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const galaxyGroup = new THREE.Group();
  rootGroup.add(galaxyGroup);

  const skeletonGroup = new THREE.Group();
  rootGroup.add(skeletonGroup);

  const cardsContainer = new THREE.Group();
  rootGroup.add(cardsContainer);

  const glowTex = createSoftGlowTexture();

  // =========================================================================
  // 1A. SILKY HELICAL SPIRAL LIGHT-RIBBON SKELETON + WARM BASE GLOW
  //     (Steady velvet luminance — zero harsh strobe!)
  // =========================================================================
  const RIBBON_COUNT = 1350;
  const ribPositions = new Float32Array(RIBBON_COUNT * 3);
  const ribColors = new Float32Array(RIBBON_COUNT * 3);
  const ribSizes = new Float32Array(RIBBON_COUNT);
  const ribPhases = new Float32Array(RIBBON_COUNT);

  const cChampagne = new THREE.Color('#fde68a');
  const cPearl = new THREE.Color('#fef9c3');
  const cIceMint = new THREE.Color('#99f6e4');

  for (let i = 0; i < RIBBON_COUNT; i++) {
    const u = i / RIBBON_COUNT;
    const strand = i % 2;
    const y = -3.38 + u * 7.45;
    const coneR = (1.0 - u) * 2.80 + 0.05;
    const spiralAngle = u * Math.PI * 13.0 + strand * Math.PI * 0.38 + (Math.random() - 0.5) * 0.07;
    const r = coneR + (Math.random() - 0.5) * 0.05;

    ribPositions[i * 3] = Math.cos(spiralAngle) * r;
    ribPositions[i * 3 + 1] = y;
    ribPositions[i * 3 + 2] = Math.sin(spiralAngle) * r;

    const col = i % 10 === 0 ? cIceMint : (strand === 0 ? cPearl : cChampagne);
    ribColors[i * 3] = col.r;
    ribColors[i * 3 + 1] = col.g;
    ribColors[i * 3 + 2] = col.b;
    ribSizes[i] = 1.2 + (i % 4) * 0.22;
    ribPhases[i] = u * 10.0;
  }

  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribPositions, 3));
  ribbonGeo.setAttribute('aColor', new THREE.BufferAttribute(ribColors, 3));
  ribbonGeo.setAttribute('aSize', new THREE.BufferAttribute(ribSizes, 1));
  ribbonGeo.setAttribute('aPhase', new THREE.BufferAttribute(ribPhases, 1));

  const ribbonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAudio: { value: 0 },
      uMorph: { value: 0 },
      uFocusDim: { value: 1.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uAudio;
      uniform float uMorph;
      uniform float uFocusDim;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        // Gentle, silky wave flow (no harsh rapid flashing!)
        float flow = 0.92 + 0.08 * sin(aPhase - uTime * 1.1) + uAudio * 0.16;
        gl_PointSize = clamp((aSize * 30.0 * uPixelRatio) / -mvPos.z, 1.6, 14.0);
        gl_Position = projectionMatrix * mvPos;
        vColor = aColor * (1.18 * flow);
        vAlpha = mix(0.68, 0.42, 1.0 - uFocusDim) * mix(0.75, 0.58, uMorph);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        gl_FragColor = vec4(vColor, pow(1.0 - d, 2.0) * vAlpha);
      }
    `
  });
  skeletonGroup.add(new THREE.Points(ribbonGeo, ribbonMat));

  // Warm Golden Floor Pool
  const floorPoolGeo = new THREE.PlaneGeometry(8.2, 8.2);
  const floorPoolMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAudio: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv - 0.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uAudio;
      varying vec2 vUv;
      void main() {
        float d = length(vUv) * 2.0;
        float glow = exp(-d * 3.8) * (0.36 + uAudio * 0.12);
        float ring = smoothstep(0.82, 0.74, d) * smoothstep(0.64, 0.74, d) * 0.18;
        vec3 col = vec3(0.95, 0.70, 0.30);
        gl_FragColor = vec4(col, clamp(glow + ring, 0.0, 0.48));
      }
    `
  });
  const floorPool = new THREE.Mesh(floorPoolGeo, floorPoolMat);
  floorPool.rotation.x = -Math.PI / 2;
  floorPool.position.y = -3.56;
  skeletonGroup.add(floorPool);

  const trunkMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.26, 1.15, 10),
    new THREE.MeshStandardMaterial({ color: '#24150e', roughness: 0.9 })
  );
  trunkMesh.position.y = -3.08;
  skeletonGroup.add(trunkMesh);

  // =========================================================================
  // 1B. FIBONACCI UNIFORM CELESTIAL DOME + 8-PETAL LOTUS SILK UNFURL (6,400 pts)
  //     Mathematically even 360° spacing + zero strobe flicker!
  // =========================================================================
  const FOLIAGE_COUNT = 6400;
  const treePositions = new Float32Array(FOLIAGE_COUNT * 3);
  const galaxyPositions = new Float32Array(FOLIAGE_COUNT * 3);
  const petalArcs = new Float32Array(FOLIAGE_COUNT * 3);
  const delays = new Float32Array(FOLIAGE_COUNT);
  const treeColors = new Float32Array(FOLIAGE_COUNT * 3);
  const scatterColors = new Float32Array(FOLIAGE_COUNT * 3);
  const sizes = new Float32Array(FOLIAGE_COUNT);
  const phases = new Float32Array(FOLIAGE_COUNT);

  const treePalette = [
    new THREE.Color('#10b981'),
    new THREE.Color('#059669'),
    new THREE.Color('#34d399'),
    new THREE.Color('#f6d386'),
    new THREE.Color('#fef3c7'),
    new THREE.Color('#38bdf8')
  ];

  // Luxurious non-glare jewel & champagne stardust palette
  const galaxyPalette = [
    new THREE.Color('#fde68a'), // Champagne gold
    new THREE.Color('#fef3c7'), // Soft pearl ivory
    new THREE.Color('#99f6e4'), // Aurora Tiffany mint
    new THREE.Color('#bae6fd'), // Celestial sapphire mist
    new THREE.Color('#fbcfe8')  // Subtle rose-gold shimmer
  ];

  const GOLDEN_ANGLE = Math.PI * (3.0 - Math.sqrt(5.0));

  for (let i = 0; i < FOLIAGE_COUNT; i++) {
    // Tree Conical Position (also using golden-angle spiral for ultra-even lush boughs!)
    const u = Math.pow((i + 0.5) / FOLIAGE_COUNT, 0.74);
    const heightNorm = 1.0 - u;
    const ty = -3.38 + heightNorm * 7.35;
    const tierWave = 0.84 + 0.19 * Math.sin(heightNorm * Math.PI * 15.0);
    const maxR = u * 3.0 * tierWave;
    const r = maxR * (0.35 + 0.65 * Math.sqrt(((i * 73) % 100) / 100));
    const theta = i * GOLDEN_ANGLE;
    const tx = Math.cos(theta) * r;
    const tz = Math.sin(theta) * r;

    treePositions[i * 3] = tx;
    treePositions[i * 3 + 1] = ty;
    treePositions[i * 3 + 2] = tz;

    const tCol = treePalette[i % treePalette.length];
    const sCol = galaxyPalette[i % galaxyPalette.length];

    treeColors[i * 3] = tCol.r;
    treeColors[i * 3 + 1] = tCol.g;
    treeColors[i * 3 + 2] = tCol.b;

    scatterColors[i * 3] = sCol.r;
    scatterColors[i * 3 + 1] = sCol.g;
    scatterColors[i * 3 + 2] = sCol.b;

    // MATHEMATICALLY UNIFORM FIBONACCI MULTI-SHELL + ROYAL EQUATORIAL RING!
    // Guarantees silky, palace-chandelier evenness across the entire sky — zero clumps!
    let gx, gy, gz;
    const band = i % 10;

    if (band < 2) {
      // 20%: Graceful Inclined Double Satin Ring framing the scene evenly!
      const ringIdx = Math.floor(i / 5);
      const ringTotal = Math.ceil(FOLIAGE_COUNT * 0.2);
      const ringAngle = (ringIdx / ringTotal) * Math.PI * 2.0 + (band * 0.04);
      const ringR = (band === 0 ? 6.6 : 9.4) + Math.sin(ringAngle * 6.0) * 0.35;
      const rawRx = Math.cos(ringAngle) * ringR * 1.18;
      const rawRz = Math.sin(ringAngle) * ringR - 0.8;
      // Gentle 16-degree royal astrolabe tilt
      gx = rawRx;
      gy = Math.sin(ringAngle) * 2.1 + 0.35;
      gz = rawRz;
    } else {
      // 80%: 3 Concentric Uniform Fibonacci Spherical Shells (r = 5.6, 8.8, 12.4)
      const shellGroup = i % 3;
      const shellR = shellGroup === 0 ? 5.6 : shellGroup === 1 ? 8.8 : 12.4;
      const fibIdx = Math.floor(i * 0.8);
      const fibTotal = Math.ceil(FOLIAGE_COUNT * 0.8);
      // Sample upper & mid celestial hemisphere [-0.42 .. +0.96] evenly!
      const fyNorm = -0.42 + (fibIdx / fibTotal) * 1.38;
      const radiusAtY = Math.sqrt(Math.max(0.02, 1.0 - fyNorm * fyNorm));
      const fibTheta = fibIdx * GOLDEN_ANGLE;

      gx = Math.cos(fibTheta) * radiusAtY * shellR * 1.24;
      gy = fyNorm * shellR * 0.78 + 0.65;
      gz = Math.sin(fibTheta) * radiusAtY * shellR - 1.0;
    }

    // Keep the closeup photo corridor cleanly unobstructed
    if (gz > 4.2 && Math.abs(gx) < 2.0 && Math.abs(gy - 0.22) < 1.9) {
      gz = -gz - 2.0;
    }

    galaxyPositions[i * 3] = gx;
    galaxyPositions[i * 3 + 1] = gy;
    galaxyPositions[i * 3 + 2] = gz;

    // 8-Fold Harmonic Lotus-Petal Unfurl Arc during mid-scatter!
    const petalFactor = 1.6 + 1.1 * Math.cos(theta * 8.0);
    petalArcs[i * 3] = Math.cos(theta + 0.65) * petalFactor;
    petalArcs[i * 3 + 1] = 1.2 + Math.sin(theta * 8.0) * 0.65;
    petalArcs[i * 3 + 2] = Math.sin(theta + 0.65) * petalFactor;

    delays[i] = (1.0 - heightNorm) * 0.22 + (band * 0.012);
    // Harmonious, uniform pearl sizes (no huge blinding blobs!)
    sizes[i] = 0.85 + (i % 5) * 0.24;
    phases[i] = (i % 31) * 0.2;
  }

  const foliageGeo = new THREE.BufferGeometry();
  foliageGeo.setAttribute('position', new THREE.BufferAttribute(treePositions, 3));
  foliageGeo.setAttribute('aGalPos', new THREE.BufferAttribute(galaxyPositions, 3));
  foliageGeo.setAttribute('aPetalArc', new THREE.BufferAttribute(petalArcs, 3));
  foliageGeo.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));
  foliageGeo.setAttribute('aTreeColor', new THREE.BufferAttribute(treeColors, 3));
  foliageGeo.setAttribute('aGalColor', new THREE.BufferAttribute(scatterColors, 3));
  foliageGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  foliageGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const foliageMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uFocusDim: { value: 1.0 },
      uAudio: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    },
    vertexShader: `
      attribute vec3 aGalPos;
      attribute vec3 aPetalArc;
      attribute float aDelay;
      attribute vec3 aTreeColor;
      attribute vec3 aGalColor;
      attribute float aSize;
      attribute float aPhase;

      uniform float uTime;
      uniform float uMorph;
      uniform float uFocusDim;
      uniform float uAudio;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float rawT = clamp((uMorph * 1.34 - aDelay) / 1.0, 0.0, 1.0);
        // Quintic silk S-curve for regal acceleration & feather-soft landing
        float smoothT = rawT * rawT * rawT * (rawT * (rawT * 6.0 - 15.0) + 10.0);
        float midWave = sin(smoothT * 3.14159265);

        // Graceful 8-petal spiral ribbon unfurl
        float swirl = midWave * 1.35;
        float cs = cos(swirl);
        float sn = sin(swirl);

        vec3 mixed = mix(position, aGalPos, smoothT) + aPetalArc * midWave;
        // Slow, serene celestial float (no jittery motion)
        mixed.y += sin(uTime * 0.45 + aPhase) * mix(0.015, 0.10, smoothT);

        vec3 pos = vec3(
          mixed.x * cs - mixed.z * sn,
          mixed.y,
          mixed.x * sn + mixed.z * cs
        );

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);

        // ULTRA-CALM VELVET BREATHING (0.94..1.00 — ZERO harsh flashing!)
        float calmGlow = 0.94 + 0.06 * sin(uTime * 0.70 + aPhase) + uAudio * 0.14;
        float sizeBoost = mix(0.72, 0.96, smoothT) * (1.0 + midWave * 0.28);

        gl_PointSize = clamp((aSize * 34.0 * uPixelRatio * sizeBoost) / -mvPos.z, 1.8, 15.5);
        gl_Position = projectionMatrix * mvPos;

        vec3 baseCol = mix(aTreeColor * 1.02, aGalColor * 1.18, smoothT);
        vColor = baseCol * calmGlow;
        vAlpha = mix(0.72, 0.68, smoothT) * mix(0.72, 1.0, uFocusDim);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float dist = length(gl_PointCoord - 0.5) * 2.0;
        if (dist > 1.0) discard;
        // Silky pearl falloff: crisp round core + soft velvet aura
        float pearl = smoothstep(1.0, 0.20, dist) * 0.68 + pow(1.0 - dist, 2.4) * 0.32;
        gl_FragColor = vec4(vColor, pearl * vAlpha);
      }
    `
  });
  galaxyGroup.add(new THREE.Points(foliageGeo, foliageMat));

  // Double Concentric Silk Ripple Rings during Scatter/Coalesce!
  const waveGeo = new THREE.RingGeometry(0.8, 2.2, 128);
  const waveMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 1.0 },
      uColorA: { value: new THREE.Color('#fde68a') },
      uColorB: { value: new THREE.Color('#5eead4') }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float ring = sin(vUv.y * 3.14159265);
        float fade = pow(1.0 - uProgress, 2.0);
        gl_FragColor = vec4(mix(uColorA, uColorB, uProgress) * 1.15, ring * fade * 0.48);
      }
    `
  });
  const shockwaveMesh = new THREE.Mesh(waveGeo, waveMat);
  shockwaveMesh.rotation.x = -Math.PI / 2;
  shockwaveMesh.visible = false;
  rootGroup.add(shockwaveMesh);

  let shockwaveT = 1.0;
  let shockwaveDir = 1;
  function triggerTransitionWave(expanding = true) {
    shockwaveT = 0.0;
    shockwaveDir = expanding ? 1 : -1;
    shockwaveMesh.visible = true;
  }

  // =========================================================================
  // 2. SCULPTED 3D TOPPER STAR (Warm golden glow without blinding glare)
  // =========================================================================
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.46 : 0.20;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2
  });
  starGeo.center();

  const starMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 1.35,
    metalness: 0.35,
    roughness: 0.22
  });
  const topStar = new THREE.Mesh(starGeo, starMat);
  topStar.position.set(0, 4.22, 0);
  skeletonGroup.add(topStar);

  const topHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: '#fde68a',
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const topHalo = new THREE.Sprite(topHaloMat);
  topHalo.scale.set(2.4, 2.4, 1);
  topStar.add(topHalo);

  // =========================================================================
  // 3. EVENLY DISTRIBUTED ROYAL ORBITAL RINGS OF GIFTS (28) & BAUBLES (40)
  // =========================================================================
  const spaceProps = [];
  const giftThemes = [
    { box: '#dc2626', rib: '#f8fafc' },
    { box: '#0284c7', rib: '#fde047' },
    { box: '#7dd3fc', rib: '#a855f7' },
    { box: '#f1f5f9', rib: '#e11d48' },
    { box: '#15803d', rib: '#fbbf24' }
  ];

  for (let i = 0; i < 28; i++) {
    const gGroup = new THREE.Group();
    const theme = giftThemes[i % giftThemes.length];
    const w = 0.34 + (i % 3) * 0.09;
    const h = 0.30 + (i % 2) * 0.10;

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, w),
      new THREE.MeshStandardMaterial({ color: theme.box, roughness: 0.4, metalness: 0.12 })
    );
    const ribMat = new THREE.MeshStandardMaterial({ color: theme.rib, roughness: 0.3, metalness: 0.4 });
    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, h * 1.04, w * 0.19), ribMat);
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.19, h * 1.04, w * 1.04), ribMat);
    gGroup.add(box, rib1, rib2);

    const angle = (i / 28) * Math.PI * 2;
    const baseR = 1.4 + (i % 3) * 0.54;
    const treePos = new THREE.Vector3(Math.cos(angle) * baseR, -3.52 + h * 0.5, Math.sin(angle) * baseR);

    // Evenly spaced along 2 harmonious inclined orbital rings (always safely above snow floor!)
    const ringTier = i % 2;
    const orbitR = ringTier === 0 ? 6.0 : 9.0;
    const orbitA = (Math.floor(i / 2) / 14) * Math.PI * 2 + ringTier * 0.22;
    const gx = Math.cos(orbitA) * orbitR * 1.16;
    const gy = Math.max(-2.1, Math.sin(orbitA + ringTier * 1.5) * 1.6 + (ringTier === 0 ? -0.35 : 1.15));
    const gz = Math.sin(orbitA) * orbitR - 1.2;

    gGroup.position.copy(treePos);
    galaxyGroup.add(gGroup);
    spaceProps.push({
      mesh: gGroup,
      treePos,
      galPos: new THREE.Vector3(gx, gy, gz),
      treeRot: new THREE.Euler(0, angle * 1.4, 0),
      tumbleSpeed: new THREE.Vector3(0.18, 0.24, 0.15),
      phase: i * 0.65
    });
  }

  const baubleColors = ['#fde047', '#ef4444', '#38bdf8', '#f1f5f9', '#34d399'];
  const sphereGeo = new THREE.SphereGeometry(0.14, 16, 16);
  for (let i = 0; i < 40; i++) {
    const colHex = baubleColors[i % baubleColors.length];
    const bMat = new THREE.MeshStandardMaterial({
      color: colHex,
      emissive: colHex,
      emissiveIntensity: 0.22,
      metalness: 0.68,
      roughness: 0.20
    });
    const bauble = new THREE.Mesh(sphereGeo, bMat);

    const u = (i + 0.5) / 40;
    const ty = -3.0 + u * 6.4;
    const tr = (1.0 - (ty + 3.4) / 7.4) * 2.55;
    const tAngle = i * GOLDEN_ANGLE;
    const treePos = new THREE.Vector3(Math.cos(tAngle) * tr, ty, Math.sin(tAngle) * tr);

    // Uniform Fibonacci sphere placement for baubles (safely above snow floor!)
    const fy = -0.25 + (i / 40) * 1.15;
    const rAtY = Math.sqrt(Math.max(0.05, 1.0 - fy * fy));
    const bR = 7.4 + (i % 3) * 1.7;
    const gx = Math.cos(tAngle) * rAtY * bR * 1.2;
    const gy = Math.max(-2.1, fy * bR * 0.68 + 0.65);
    const gz = Math.sin(tAngle) * rAtY * bR - 1.2;

    bauble.position.copy(treePos);
    galaxyGroup.add(bauble);
    spaceProps.push({
      mesh: bauble,
      treePos,
      galPos: new THREE.Vector3(gx, gy, gz),
      treeRot: new THREE.Euler(0, 0, 0),
      tumbleSpeed: new THREE.Vector3(0.15, 0.2, 0.12),
      phase: i * 0.9
    });
  }

  // =========================================================================
  // 4. 3D METALLIC PICTURE FRAMES (Zero Back-Side Glare + Live Playable Canvas!)
  // =========================================================================
  let cardEntries = [];
  let mode = 'tree';
  let activeIndex = 0;
  let isFlipped = false;

  let morphProgress = 0;
  let focusDimValue = 1.0;
  let starPulse = 0;

  const TREE_IDLE_OMEGA = 0.052;
  const GALAXY_IDLE_OMEGA = 0.024;
  let manualAngularVel = 0;
  let pointerTilt = { x: 0, y: 0 };
  let smoothTilt = { x: 0, y: 0 };

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  function buildMetallicPictureFrameMesh(frontTex, backTex, idx) {
    const group = new THREE.Group();
    group.userData = { cardIndex: idx };

    const metalFrameMat = new THREE.MeshStandardMaterial({
      color: '#ede2ce',
      emissive: '#6e5835',
      emissiveIntensity: 0.34,
      metalness: 0.30,
      roughness: 0.26
    });

    const outerSize = 1.72;
    const barThick = 0.092;
    const frameDepth = 0.085;

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(outerSize, barThick, frameDepth), metalFrameMat);
    topBar.position.y = (outerSize - barThick) * 0.5;
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(outerSize, barThick, frameDepth), metalFrameMat);
    botBar.position.y = -(outerSize - barThick) * 0.5;

    const sideLen = outerSize - barThick * 2;
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, sideLen, frameDepth), metalFrameMat);
    leftBar.position.x = -(outerSize - barThick) * 0.5;
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, sideLen, frameDepth), metalFrameMat);
    rightBar.position.x = (outerSize - barThick) * 0.5;

    [topBar, botBar, leftBar, rightBar].forEach((m) => {
      m.userData = { cardIndex: idx };
      group.add(m);
    });

    // Solid opaque liner core between front & back (prevents ANY light bleeding through from behind!)
    const linerMat = new THREE.MeshStandardMaterial({
      color: '#3f3121',
      metalness: 0.3,
      roughness: 0.65
    });
    const liner = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.55, 0.044), linerMat);
    liner.userData = { cardIndex: idx };
    group.add(liner);

    // Front Interactive Playable Face
    const frontMat = new THREE.MeshBasicMaterial({ map: frontTex, toneMapped: true });
    const frontMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.53, 1.53), frontMat);
    frontMesh.position.z = 0.025;
    frontMesh.userData = { cardIndex: idx, isFrontFace: true };
    group.add(frontMesh);

    // Back Handwritten Postcard Face (NO auraSprite anywhere inside group, so 0 glare when flipped 180°!)
    const backMat = new THREE.MeshBasicMaterial({ map: backTex, toneMapped: true });
    const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.53, 1.53), backMat);
    backMesh.position.z = -0.025;
    backMesh.rotation.y = Math.PI;
    backMesh.userData = { cardIndex: idx, isBackFace: true };
    group.add(backMesh);

    return { group, frontMesh, frontMat, backMat };
  }

  function rebuildCards(cardsData, recipientName) {
    for (const entry of cardEntries) {
      entry.controller.dispose();
      entry.backTex.dispose();
      cardsContainer.remove(entry.group);
    }
    cardEntries = [];

    const count = cardsData.length;
    cardsData.forEach((card, idx) => {
      const controller = createInteractiveCardController(card, maxAniso, audioCallbacks);
      const backTex = buildPolaroidBackTexture(card, recipientName, maxAniso);
      const { group, frontMesh, frontMat, backMat } = buildMetallicPictureFrameMesh(controller.texture, backTex, idx);

      const angle = (idx / Math.max(count, 1)) * Math.PI * 2 + 0.45;
      const treeY = -1.65 + (idx / Math.max(count - 1, 1)) * 3.5;
      const treeR = (1.0 - (treeY + 3.4) / 7.3) * 2.85 + 1.35;

      // Staggered orbital ring in Scattered mode (alternating radii & heights so cards never touch!)
      const galR = 5.6 + (idx % 3) * 0.95;
      const galY = -0.85 + ((idx % 4) * 0.68);

      group.scale.setScalar(0.22);
      group.position.set(Math.cos(angle) * treeR, treeY, Math.sin(angle) * treeR);
      cardsContainer.add(group);

      cardEntries.push({
        card,
        controller,
        group,
        frontMesh,
        backTex,
        frontMat,
        backMat,
        baseAngle: angle,
        treeY,
        treeR,
        galR,
        galY,
        flipAngle: 0
      });
    });

    if (activeIndex >= count) activeIndex = Math.max(0, count - 1);
  }

  rebuildCards(initialState.cards, initialState.recipient);

  function setMode(nextMode) {
    const prevMode = mode;
    mode = nextMode;
    if (nextMode !== 'closeup') {
      isFlipped = false;
    }
    if (prevMode === 'tree' && nextMode !== 'tree') {
      triggerTransitionWave(true);
      starPulse = 0.7;
    } else if (prevMode !== 'tree' && nextMode === 'tree') {
      triggerTransitionWave(false);
      starPulse = 0.8;
    }
  }

  function stepCard(delta) {
    const n = cardEntries.length;
    if (n === 0) return;
    activeIndex = (activeIndex + delta + n) % n;
    isFlipped = false;
  }

  function selectCard(idx) {
    if (idx < 0 || idx >= cardEntries.length) return;
    activeIndex = idx;
    isFlipped = false;
  }

  function toggleFlip() {
    if (mode !== 'closeup') {
      if (mode === 'tree') triggerTransitionWave(true);
      mode = 'closeup';
      isFlipped = true;
    } else {
      isFlipped = !isFlipped;
    }
    return isFlipped;
  }

  function handleCardPointerMove(cardIdx, uv, isDragging) {
    const entry = cardEntries[cardIdx];
    if (!entry || isFlipped || !uv) return false;
    return entry.controller.handlePointerMove(uv.x, uv.y, isDragging);
  }

  function handleCardPointerTap(cardIdx, uv) {
    const entry = cardEntries[cardIdx];
    if (!entry || isFlipped || !uv) return false;
    return entry.controller.handlePointerTap(uv.x, uv.y);
  }

  function triggerActiveCardAction() {
    const entry = cardEntries[activeIndex];
    if (!entry) return;
    if (mode !== 'closeup') {
      setMode('closeup');
    }
    isFlipped = false;
    entry.controller.triggerPrimaryAction();
  }

  function getActiveActionLabel() {
    return cardEntries[activeIndex]?.controller?.actionLabel || '✨ 互动祝福';
  }

  function triggerApexStarBurst() {
    starPulse = 0.9;
  }

  function addSpinImpulse(targetOmegaOffset) {
    const clamped = THREE.MathUtils.clamp(targetOmegaOffset, -0.65, 0.65);
    manualAngularVel += (clamped - manualAngularVel) * 0.18;
  }

  function setPointerTilt(nx, ny) {
    pointerTilt.x = THREE.MathUtils.clamp(nx, -0.4, 0.4);
    pointerTilt.y = THREE.MathUtils.clamp(ny, -0.4, 0.4);
  }

  function update(elapsed, dt, audioEnergy) {
    const dimDamp = 1.0 - Math.exp(-3.0 * dt);
    const cardGlideDamp = 1.0 - Math.exp(-3.6 * dt);
    const flipDamp = 1.0 - Math.exp(-4.2 * dt);

    const targetMorph = mode === 'tree' ? 0.0 : 1.0;
    if (morphProgress < targetMorph) {
      morphProgress = Math.min(1.0, morphProgress + dt * 0.68);
    } else if (morphProgress > targetMorph) {
      morphProgress = Math.max(0.0, morphProgress - dt * 0.76);
    }
    const smoothMorph = morphProgress * morphProgress * (3.0 - 2.0 * morphProgress);

    const targetDim = mode === 'tree' ? 1.0 : mode === 'gallery' ? 0.82 : 0.64;
    focusDimValue += (targetDim - focusDimValue) * dimDamp;

    if (shockwaveT < 1.0) {
      shockwaveT = Math.min(1.0, shockwaveT + dt * 0.88);
      const easeOut = 1.0 - Math.pow(1.0 - shockwaveT, 2.4);
      const scaleR = shockwaveDir > 0
        ? THREE.MathUtils.lerp(0.6, 8.6, easeOut)
        : THREE.MathUtils.lerp(8.0, 0.5, easeOut);
      shockwaveMesh.scale.setScalar(scaleR);
      shockwaveMesh.position.y = shockwaveDir > 0
        ? THREE.MathUtils.lerp(-1.2, 1.5, easeOut)
        : THREE.MathUtils.lerp(1.2, -0.5, easeOut);
      waveMat.uniforms.uProgress.value = shockwaveT;
      if (shockwaveT >= 1.0) shockwaveMesh.visible = false;
    }

    const idleOmega = mode === 'tree' ? TREE_IDLE_OMEGA : mode === 'gallery' ? GALAXY_IDLE_OMEGA : 0.012;
    galaxyGroup.rotation.y += (idleOmega + manualAngularVel) * dt;
    skeletonGroup.rotation.y += (TREE_IDLE_OMEGA * 0.75 + manualAngularVel * 0.45) * dt;
    manualAngularVel *= Math.exp(-5.0 * dt);

    smoothTilt.x += (pointerTilt.x - smoothTilt.x) * (1.0 - Math.exp(-3.5 * dt));
    smoothTilt.y += (pointerTilt.y - smoothTilt.y) * (1.0 - Math.exp(-3.5 * dt));

    ribbonMat.uniforms.uTime.value = elapsed;
    ribbonMat.uniforms.uAudio.value = audioEnergy;
    ribbonMat.uniforms.uMorph.value = smoothMorph;
    ribbonMat.uniforms.uFocusDim.value = focusDimValue;
    floorPoolMat.uniforms.uTime.value = elapsed;
    floorPoolMat.uniforms.uAudio.value = audioEnergy;

    foliageMat.uniforms.uTime.value = elapsed;
    foliageMat.uniforms.uMorph.value = morphProgress;
    foliageMat.uniforms.uFocusDim.value = focusDimValue;
    foliageMat.uniforms.uAudio.value = audioEnergy;

    starPulse = Math.max(0, starPulse - dt * 0.75);
    const starScale = 1.0 + starPulse * 0.42 + audioEnergy * 0.10;
    topStar.scale.setScalar(starScale);
    topStar.rotation.y = elapsed * 0.32;
    starMat.emissiveIntensity = 1.25 + starPulse * 1.4 + audioEnergy * 0.25;
    topHaloMat.opacity = 0.68 + starPulse * 0.16;

    const midLift = Math.sin(smoothMorph * Math.PI) * 1.15;
    const rotY = galaxyGroup.rotation.y;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);

    for (const prop of spaceProps) {
      prop.mesh.position.lerpVectors(prop.treePos, prop.galPos, smoothMorph);
      prop.mesh.position.y += midLift * 0.55 + Math.sin(elapsed * 0.7 + prop.phase) * 0.10 * smoothMorph;

      // Dynamic world-space safe-zone repulsion around active foreground card (eliminates ALL clipping!)
      if (smoothMorph > 0.08 && mode !== 'tree') {
        const lx = prop.mesh.position.x;
        const lz = prop.mesh.position.z;
        // Local -> World X/Z (Three.js Y-rotation: wx = x*cos + z*sin, wz = -x*sin + z*cos)
        let wx = lx * cosR + lz * sinR;
        let wz = -lx * sinR + lz * cosR;
        const wy = prop.mesh.position.y;

        if (wz > 1.2 && Math.abs(wx) < 2.75 && wy > -1.85 && wy < 2.25) {
          const pushSign = wx >= 0 ? 1 : -1;
          const targetWx = pushSign * 2.85;
          const targetWz = Math.min(wz, 1.35);
          wx = THREE.MathUtils.lerp(wx, targetWx, smoothMorph);
          wz = THREE.MathUtils.lerp(wz, targetWz, smoothMorph);
          // World -> Local X/Z
          prop.mesh.position.x = wx * cosR - wz * sinR;
          prop.mesh.position.z = wx * sinR + wz * cosR;
        }
        // Never sink into snow/lake floor
        if (prop.mesh.position.y < -2.35) {
          prop.mesh.position.y = -2.35;
        }
      }

      if (smoothMorph > 0.02) {
        prop.mesh.rotation.x = THREE.MathUtils.lerp(0, elapsed * prop.tumbleSpeed.x + prop.phase, smoothMorph);
        prop.mesh.rotation.y = THREE.MathUtils.lerp(prop.treeRot.y, elapsed * prop.tumbleSpeed.y + prop.phase, smoothMorph);
        prop.mesh.rotation.z = THREE.MathUtils.lerp(0, elapsed * prop.tumbleSpeed.z, smoothMorph);
      } else {
        prop.mesh.rotation.set(0, prop.treeRot.y, 0);
      }
    }

    cardEntries.forEach((entry, idx) => {
      const isSelected = idx === activeIndex;
      if (isSelected || mode !== 'tree') {
        entry.controller.update(dt);
      }

      const treeAngle = entry.baseAngle + galaxyGroup.rotation.y;
      const treePos = new THREE.Vector3(
        Math.cos(treeAngle) * entry.treeR,
        entry.treeY + Math.sin(elapsed * 0.8 + idx) * 0.05,
        Math.sin(treeAngle) * entry.treeR
      );

      // Background orbital slot with safe exclusion corridor around active center card!
      let gx = Math.cos(treeAngle) * entry.galR * 1.12;
      let gy = entry.galY + Math.sin(elapsed * 0.65 + idx * 1.4) * 0.10;
      let gz = Math.sin(treeAngle) * entry.galR - 1.4;
      if (gz > 1.1 && Math.abs(gx) < 2.85) {
        gx = (gx >= 0 ? 1 : -1) * 2.95;
        gz = Math.min(gz, 1.25);
      }
      const galPos = new THREE.Vector3(gx, gy, gz);

      let targetPos = treePos;
      let targetScale = 0.22;
      let targetRotY = smoothTilt.x * 0.08 + Math.sin(elapsed * 0.55 + idx) * 0.10;
      let targetRotX = Math.cos(elapsed * 0.45 + idx) * 0.05;
      let frontShade = 0.72;
      let backShade = 0.72;

      if (mode === 'gallery') {
        if (isSelected) {
          targetPos = new THREE.Vector3(0, 0.2, 4.35);
          targetScale = 0.94;
          targetRotY = smoothTilt.x * 0.10;
          targetRotX = -smoothTilt.y * 0.07;
          frontShade = 0.74;
        } else {
          targetPos = galPos;
          targetScale = 0.32;
          targetRotY = Math.sin(elapsed * 0.45 + idx) * 0.16;
          targetRotX = Math.cos(elapsed * 0.4 + idx) * 0.06;
          frontShade = 0.64;
        }
      } else if (mode === 'closeup') {
        if (isSelected) {
          targetPos = new THREE.Vector3(0, 0.22, 6.25);
          targetScale = 1.42;
          // Keep card squarely facing viewer when playing/reading back so text & scratch-off feel crisp!
          targetRotY = smoothTilt.x * 0.08;
          targetRotX = -smoothTilt.y * 0.06;
          frontShade = 0.75;
          backShade = 0.74; // Crisp matte parchment, 0 bloom glare!
        } else {
          targetPos = galPos;
          targetScale = 0.26;
          targetRotY = Math.sin(elapsed * 0.45 + idx) * 0.14;
          targetRotX = 0;
          frontShade = 0.50;
        }
      }

      const desiredFlip = (mode === 'closeup' && isSelected && isFlipped) ? Math.PI : 0;
      entry.flipAngle += (desiredFlip - entry.flipAngle) * flipDamp;

      entry.group.position.lerp(targetPos, cardGlideDamp);
      const nextScale = THREE.MathUtils.lerp(entry.group.scale.x, targetScale, cardGlideDamp);
      entry.group.scale.setScalar(nextScale);

      const desiredTotalY = targetRotY + entry.flipAngle;
      let rotDiff = desiredTotalY - entry.group.rotation.y;
      while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
      while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
      entry.group.rotation.y += rotDiff * cardGlideDamp;
      entry.group.rotation.x += (targetRotX - entry.group.rotation.x) * cardGlideDamp;

      entry.frontMat.color.setScalar(frontShade);
      entry.backMat.color.setScalar(backShade);
    });

    return { focusDimValue, morphValue: smoothMorph };
  }

  function getInteractiveCardMeshes() {
    const list = [];
    for (const entry of cardEntries) {
      list.push(...entry.group.children);
    }
    return list;
  }

  return {
    rebuildCards,
    setMode,
    getMode: () => mode,
    stepCard,
    selectCard,
    getActiveIndex: () => activeIndex,
    getCardCount: () => cardEntries.length,
    toggleFlip,
    getIsFlipped: () => isFlipped,
    handleCardPointerMove,
    handleCardPointerTap,
    triggerActiveCardAction,
    getActiveActionLabel,
    triggerApexStarBurst,
    addSpinImpulse,
    setPointerTilt,
    getInteractiveCardMeshes,
    update
  };
}
