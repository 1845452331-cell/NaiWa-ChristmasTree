import * as THREE from 'three';

function createStarFlareTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Soft radial halo
  const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 60);
  g.addColorStop(0, 'rgba(255, 251, 235, 1)');
  g.addColorStop(0.25, 'rgba(246, 211, 134, 0.68)');
  g.addColorStop(1, 'rgba(246, 211, 134, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  // Crisp 4-point diamond star rays
  ctx.fillStyle = 'rgba(255, 250, 230, 0.9)';
  ctx.beginPath();
  ctx.moveTo(64, 6);
  ctx.quadraticCurveTo(67, 60, 122, 64);
  ctx.quadraticCurveTo(67, 68, 64, 122);
  ctx.quadraticCurveTo(61, 68, 6, 64);
  ctx.quadraticCurveTo(61, 60, 64, 6);
  ctx.fill();

  return new THREE.CanvasTexture(c);
}

export function createWishingStarSystem(scene, initialWishes = []) {
  const group = new THREE.Group();
  scene.add(group);

  const starTex = createStarFlareTexture();
  const permanentStars = [];
  const activeComets = [];

  function computeSkySlot(index) {
    // Spread wishing stars naturally across the upper aurora sky
    const goldenAngle = index * 2.39996;
    const x = Math.sin(goldenAngle * 1.7 + 0.6) * (4.2 + (index % 5) * 2.1);
    const y = 5.0 + (index % 4) * 1.15 + Math.cos(index * 1.3) * 0.45;
    const z = -4.5 - (index % 3) * 2.4;
    return new THREE.Vector3(x, y, z);
  }

  function addPermanentStar(wish, index, animatePop = false) {
    const pos = computeSkySlot(index);
    const mat = new THREE.SpriteMaterial({
      map: starTex,
      color: '#fde68a',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(pos);
    const baseScale = 0.82 + (index % 3) * 0.14;
    sprite.scale.setScalar(animatePop ? 0.05 : baseScale);

    // Invisible slightly larger sphere for easy mouse hover/click raycasting
    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.copy(pos);
    hitMesh.userData = { wishIndex: permanentStars.length };

    group.add(sprite, hitMesh);
    permanentStars.push({
      wish,
      sprite,
      mat,
      hitMesh,
      baseScale,
      currentScale: animatePop ? 0.05 : baseScale,
      phase: index * 1.37
    });
  }

  initialWishes.forEach((w, idx) => addPermanentStar(w, idx, false));

  function launchWish(wish, onReachApex, onSettled) {
    const targetSkyIndex = permanentStars.length;
    const skyDest = computeSkySlot(targetSkyIndex);

    // Comet head sprite
    const headMat = new THREE.SpriteMaterial({
      map: starTex,
      color: '#fef08a',
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const head = new THREE.Sprite(headMat);
    head.scale.setScalar(1.15);
    group.add(head);

    // Trailing ribbon of 36 warm golden sparks
    const trailLen = 36;
    const trailPositions = new Float32Array(trailLen * 3);
    const startPos = new THREE.Vector3(0, -3.1, 2.8);
    for (let i = 0; i < trailLen; i++) {
      trailPositions[i * 3] = startPos.x;
      trailPositions[i * 3 + 1] = startPos.y;
      trailPositions[i * 3 + 2] = startPos.z;
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trailMat = new THREE.PointsMaterial({
      color: '#f6d386',
      size: 0.16,
      map: starTex,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const trailPoints = new THREE.Points(trailGeo, trailMat);
    group.add(trailPoints);

    activeComets.push({
      wish,
      skyDest,
      targetSkyIndex,
      head,
      headMat,
      trailGeo,
      trailMat,
      trailPoints,
      trailLen,
      t: 0,
      duration: 3.4,
      apexTriggered: false,
      onReachApex,
      onSettled
    });
  }

  function sampleCometPath(u, skyDest) {
    // Phase 1 (0 .. 0.65): Spiral 2.5 turns gracefully around the Christmas tree to Top Star (0, 4.15, 0)
    if (u <= 0.65) {
      const k = u / 0.65;
      const ease = 1.0 - Math.pow(1.0 - k, 1.8);
      const y = -3.1 + ease * 7.25;
      const r = (1.0 - ease) * 3.1 + 0.08;
      const angle = ease * Math.PI * 5.2;
      return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
    }
    // Phase 2 (0.65 .. 1.0): Arc from Top Star up into permanent sky slot
    const k2 = (u - 0.65) / 0.35;
    const smoothK = k2 * k2 * (3.0 - 2.0 * k2);
    const apex = new THREE.Vector3(0, 4.15, 0);
    const pos = new THREE.Vector3().lerpVectors(apex, skyDest, smoothK);
    pos.y += Math.sin(k2 * Math.PI) * 1.25;
    return pos;
  }

  function update(elapsed, dt) {
    // Twinkle permanent wishing stars gently
    for (const s of permanentStars) {
      s.currentScale += (s.baseScale - s.currentScale) * Math.min(1, dt * 5.0);
      const twinkle = 0.88 + 0.16 * Math.sin(elapsed * 2.1 + s.phase);
      s.sprite.scale.setScalar(s.currentScale * twinkle);
      s.mat.opacity = 0.72 + 0.24 * Math.sin(elapsed * 1.7 + s.phase);
    }

    // Advance active wish comets
    for (let i = activeComets.length - 1; i >= 0; i--) {
      const c = activeComets[i];
      c.t += dt;
      const u = Math.min(1.0, c.t / c.duration);
      const curPos = sampleCometPath(u, c.skyDest);
      c.head.position.copy(curPos);

      // Shift trail positions
      const arr = c.trailGeo.attributes.position.array;
      for (let k = c.trailLen - 1; k > 0; k--) {
        arr[k * 3] = arr[(k - 1) * 3];
        arr[k * 3 + 1] = arr[(k - 1) * 3 + 1];
        arr[k * 3 + 2] = arr[(k - 1) * 3 + 2];
      }
      arr[0] = curPos.x;
      arr[1] = curPos.y;
      arr[2] = curPos.z;
      c.trailGeo.attributes.position.needsUpdate = true;

      if (!c.apexTriggered && u >= 0.65) {
        c.apexTriggered = true;
        if (c.onReachApex) c.onReachApex();
      }

      if (u >= 1.0) {
        group.remove(c.head, c.trailPoints);
        c.headMat.dispose();
        c.trailGeo.dispose();
        c.trailMat.dispose();
        addPermanentStar(c.wish, c.targetSkyIndex, true);
        activeComets.splice(i, 1);
        if (c.onSettled) c.onSettled();
      }
    }
  }

  function getHitMeshes() {
    return permanentStars.map((s) => s.hitMesh);
  }

  function getStarByIndex(idx) {
    return permanentStars[idx] || null;
  }

  function getCount() {
    return permanentStars.length;
  }

  return {
    launchWish,
    update,
    getHitMeshes,
    getStarByIndex,
    getCount
  };
}
