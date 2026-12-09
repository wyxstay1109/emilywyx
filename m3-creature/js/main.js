// =========================================================================
// 主場景初始化、攝影機控制、介面互動與渲染主循環
// =========================================================================

async function init() {
  var container = document.getElementById('canvas-container');
  var w = container.clientWidth || (window.innerWidth - 415);
  var h = container.clientHeight || window.innerHeight;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x110e0b);
  scene.fog = new THREE.FogExp2(0x110e0b, 0.00065);

  camera = new THREE.PerspectiveCamera(45, w / h, 1, 6000);
  camera.position.set(270, 185, 135);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI - 0.02;
  controls.minPolarAngle = 0.01;
  controls.minDistance = 25;
  controls.maxDistance = 2500;
  controls.target.set(0, 8, -100);
  controls.update();

  setupLighting();

  await initRustWasm();
  var vascularResult = await createDifferentialGrowthVascularTexture();
  sharedVascularTexture = vascularResult.map;
  sharedVascularBumpTexture = vascularResult.bumpMap;
  sharedShellNormalTexture = createShellNormalTexture();

  createSaltTerrain();
  createAlgaePatches(22);

  mainWorm = new Wyrm3D(0, 0, false);

  setupRainSystem();
  setupGuideBeacon();

  window.addEventListener('resize', onWindowResize, false);
  renderer.domElement.addEventListener('pointermove', onPointerMove, false);
  renderer.domElement.addEventListener('pointerdown', onPointerDown, false);

  animate();
}

function setCameraMode(mode) {
  cameraMode = mode;
  var buttons = document.querySelectorAll('.cam-btn');
  buttons.forEach(function(b) { b.classList.remove('active'); });

  var activeBtn = document.getElementById('cam-' + mode);
  if (activeBtn) activeBtn.classList.add('active');

  if (mode === 'top') {
    var targetPos = mainWorm ? mainWorm.headPos : new THREE.Vector3(0, 0, 0);
    controls.target.set(targetPos.x, 0, targetPos.z);
    camera.position.set(targetPos.x, 720, targetPos.z + 0.1);
    controls.update();
  } else if (mode === 'underground' && mainWorm) {
    var hPos = mainWorm.headPos;
    controls.target.set(hPos.x, hPos.y, hPos.z);
    camera.position.set(hPos.x + 95, hPos.y + 22, hPos.z + 130);
    controls.update();
  } else if (mode === 'head' && mainWorm) {
    var hPosHead = mainWorm.headPos;
    var fwd = new THREE.Vector3(Math.sin(mainWorm.headYaw), 0, Math.cos(mainWorm.headYaw));
    camera.position.copy(hPosHead).addScaledVector(fwd, 55).add(new THREE.Vector3(0, 14, 0));
    controls.target.copy(hPosHead);
    controls.update();
  }
}

function resetCamera() {
  setCameraMode('free');
  camera.position.set(270, 185, 135);
  controls.target.set(0, 8, -100);
  controls.update();
}

function updateCameraView() {
  if (!mainWorm) return;

  if (cameraMode === 'follow') {
    var fwd = new THREE.Vector3(Math.sin(mainWorm.headYaw), 0, Math.cos(mainWorm.headYaw));
    var targetCamPos = mainWorm.headPos.clone()
      .addScaledVector(fwd, -210)
      .add(new THREE.Vector3(0, 85, 0));
    camera.position.lerp(targetCamPos, 0.05);
    controls.target.lerp(mainWorm.headPos, 0.08);
  } else if (cameraMode === 'underground') {
    var hPos = mainWorm.headPos;
    var targetCam = new THREE.Vector3(hPos.x + 95, hPos.y + 22, hPos.z + 130);
    camera.position.lerp(targetCam, 0.06);
    controls.target.lerp(hPos, 0.08);
  } else if (cameraMode === 'head') {
    var fwdHead = new THREE.Vector3(Math.sin(mainWorm.headYaw), 0, Math.cos(mainWorm.headYaw));
    var targetHeadCam = mainWorm.headPos.clone()
      .addScaledVector(fwdHead, 55)
      .add(new THREE.Vector3(0, 14, 0));
    camera.position.lerp(targetHeadCam, 0.06);
    controls.target.lerp(mainWorm.headPos, 0.08);
  } else if (cameraMode === 'top') {
    var hTop = mainWorm.headPos;
    controls.target.lerp(new THREE.Vector3(hTop.x, 0, hTop.z), 0.08);
    camera.position.x = controls.target.x;
    camera.position.z = controls.target.z + 0.1;
  }
}

function onPointerMove(event) { updateGuidePoint(event); }
function onPointerDown(event) {
  if (event.button === 0) updateGuidePoint(event);
}

function updateGuidePoint(event) {
  var rect = renderer.domElement.getBoundingClientRect();
  mouseVec.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouseVec.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouseVec, camera);
  var intersectPoint = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(groundPlane, intersectPoint)) {
    guideTarget.copy(intersectPoint);
    hasGuideTarget = true;
    if (guideBeacon && followMouse) {
      guideBeacon.position.set(intersectPoint.x, 0.45, intersectPoint.z);
      guideBeacon.visible = true;
    }
  }
}

function onWindowResize() {
  var container = document.getElementById('canvas-container');
  var w = container.clientWidth || (window.innerWidth - 415);
  var h = container.clientHeight || window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

// =========================================================================
// UI 操作事件
// =========================================================================
function toggleMouseGuide(enable) {
  followMouse = enable;
  document.getElementById('btn-guide-mouse').classList.toggle('active', followMouse);
  document.getElementById('btn-guide-auto').classList.toggle('active', !followMouse);

  var guideText = document.getElementById('overlay-guide-text');
  if (guideText) {
    guideText.innerText = followMouse
      ? '移動游標指引蠕蛇前進，游動方向完全隨滑鼠即時對應'
      : '自主巡弋漫遊中：蠕蛇正感知地形與藻席自主探索';
  }
  if (guideBeacon) guideBeacon.visible = followMouse && hasGuideTarget;
}

function setShellMode(enableShell) {
  if (hasShell === enableShell) return;
  hasShell = enableShell;

  document.getElementById('btn-shelled').classList.toggle('active', hasShell);
  document.getElementById('btn-naked').classList.toggle('active', !hasShell);

  var desc = document.getElementById('morph-desc');
  var overlay = document.getElementById('overlay-status');
  var shellVal = document.getElementById('shell-val');
  var shellBar = document.getElementById('shell-bar');

  if (!hasShell) {
    if (mainWorm) {
      for (var i = 0; i < mainWorm.numSegments; i += 2) {
        shellShards.push(new ShellShard3D(mainWorm.positions[i], mainWorm.angles[i], mainWorm.radii[i]));
      }
    }
    shellHealth = 0;
    if (shellVal) shellVal.innerText = '0% (脫落光裸)';
    if (shellBar) shellBar.style.width = '0%';
    if (desc) desc.innerHTML = '<b>無殼交配態</b>：外殼完全脫落！露出連續流線的乳白矽膠肉體與<b>遍佈體表的微分生長微血管網絡</b>；吻端顯露永久「琥珀角質護盾」。';
    if (overlay) overlay.innerText = '🪱 脫殼完成：進入交配軟體狀態 (連續無縫肉體與微血管顯露)';
  } else {
    shellHealth = 100;
    if (shellVal) shellVal.innerText = '100% (完好)';
    if (shellBar) shellBar.style.width = '100%';
    if (desc) desc.innerHTML = '<b>有殼態</b>：覆蓋連續平滑的半透明乳白螺旋石膏甲，無任何分割接縫，透出內部粉嫩矽膠肉體與<b>微分生長藍光微血管網絡</b>。';
    if (overlay) overlay.innerText = '🛡️ 造殼完成：連續半透明乳白螺紋甲，體表微分生長微血管溫潤透射！';
  }
}

function setLocomotionMode(mode) {
  locomotionMode = mode;
  document.getElementById('btn-crawl').classList.toggle('active', mode === 'crawl');
  document.getElementById('btn-drill').classList.toggle('active', mode === 'drill');

  var overlay = document.getElementById('overlay-status');
  if (overlay) {
    overlay.innerText = mode === 'drill'
      ? '🔩 螺旋鑽探模式：連續軀體軸向自轉，阿基米德螺旋外殼化身鑽頭！'
      : '🐍 側向蛇行模式：流暢連續側向波動，腹足貼地滑行。';
  }
}

function triggerFeedingBehavior() {
  if (isFeeding) return;
  isFeeding = true;
  feedingTimer = 0;
  feedingProgress = 0.0;
  var btn = document.getElementById('btn-feed-action');
  if (btn) btn.classList.add('active');
  var tVal = document.getElementById('teeth-val');
  if (tVal) {
    tVal.innerText = '高速刮削藻席中...';
    tVal.style.color = '#38bdf8';
  }
  var overlay = document.getElementById('overlay-status');
  if (overlay) {
    overlay.innerText = '🍽️ 呈現進食樣子：吻部俯低，角質牙齒高速刮削鹽層與活化綠藻，藍光微血管與體表蠕動湧流！';
  }
}

function toggleGroundTransparency() {
  groundTransparent = !groundTransparent;
  var btn = document.getElementById('btn-ground-trans');
  if (btn) btn.classList.toggle('active', groundTransparent);

  if (terrainMaterial) {
    terrainMaterial.transparent = groundTransparent;
    terrainMaterial.opacity = groundTransparent ? 0.35 : 1.0;
    terrainMaterial.wireframe = groundTransparent;
  }
  if (sandLayerMesh) {
    sandLayerMesh.material.opacity = groundTransparent ? 0.22 : 0.92;
    sandLayerMesh.material.wireframe = groundTransparent;
  }
  if (fossilLayerMesh) {
    fossilLayerMesh.material.opacity = groundTransparent ? 0.50 : 0.95;
  }
  if (bedrockLayerMesh) {
    bedrockLayerMesh.material.opacity = groundTransparent ? 0.25 : 0.96;
    bedrockLayerMesh.material.wireframe = groundTransparent;
  }
  var overlay = document.getElementById('overlay-status');
  if (overlay) {
    overlay.innerText = groundTransparent
      ? '🌐 地表透視已開啟：可直接自地表俯視觀察地底生物鑽行與地質層！'
      : '🌐 地表透視已關閉：恢復實體地質與地表白鹽原。';
  }
}

function toggleRain() {
  isRaining = !isRaining;
  var btn = document.getElementById('btn-rain');
  var hum = document.getElementById('humidity-val');
  var water = document.getElementById('water-val');
  var bar = document.getElementById('water-bar');
  var overlay = document.getElementById('overlay-status');

  if (isRaining) {
    rainTimer = 750;
    btn.classList.add('active');
    btn.innerHTML = '🌧️ 暴雨狂瀉中 (雨季)';
    if (hum) hum.innerText = '98.5% (百年暴雨狂瀉中)';
    waterLevel = 100;
    if (water) water.innerText = '100% (吸飽水囊)';
    if (bar) bar.style.width = '100%';
    if (overlay) overlay.innerText = '🌧️ 超級暴雨降臨：藻席活化，吻部感濕受器啟動！';
    terrainMaterial.roughness = 0.28;
    terrainMaterial.metalness = 0.35;
    ambientLight.color.setHex(0x94a3b8);
    dirLight.intensity = 0.75;
  } else {
    btn.classList.remove('active');
    btn.innerHTML = '🌧️ 降下超級暴雨 (百年雨季)';
    if (hum) hum.innerText = '0.8% (極度乾燥)';
    if (overlay) overlay.innerText = '☀️ 暴雨消退：鹽原重歸炙熱死寂！';
    terrainMaterial.roughness = 0.76;
    terrainMaterial.metalness = 0.08;
    ambientLight.color.setHex(0xe8e0d5);
    dirLight.intensity = 1.45;
  }
}

function toggleBurrow() {
  isBurrowed = !isBurrowed;
  var btn = document.getElementById('btn-burrow');
  var state = document.getElementById('state-text');
  if (isBurrowed) {
    btn.classList.add('active');
    btn.innerHTML = '⛏️ 鑽出地表';
    state.innerText = '潛入地底休眠 (甲片摩擦脫落中)';
    state.style.color = '#fbbf24';
  } else {
    btn.classList.remove('active');
    btn.innerHTML = '⛏️ 鑽地潛伏 (穿入沙層與岩層)';
    state.innerText = '地表進食與巡弋';
    state.style.color = '#34d399';
  }
}

function triggerSaltExtrusion() {
  if (!mainWorm) return;
  var tailPos = mainWorm.positions[mainWorm.numSegments - 1];
  var tailAng = mainWorm.angles[mainWorm.numSegments - 1];
  createSaltColumn(
    tailPos.x - Math.sin(tailAng) * 14,
    tailPos.z - Math.cos(tailAng) * 14,
    tailAng
  );
  var overlay = document.getElementById('overlay-status');
  if (overlay) overlay.innerText = '⚡ 排鹽腺已觸發：自尾端排泄出固態高純度六角鹽柱！';
}

function feedAndRegrow() {
  shellHealth = 100;
  var shellVal = document.getElementById('shell-val');
  var shellBar = document.getElementById('shell-bar');
  if (shellVal) shellVal.innerText = '100% (吞沙新生)';
  if (shellBar) shellBar.style.width = '100%';

  if (!hasShell) {
    setShellMode(true);
  } else {
    var overlay = document.getElementById('overlay-status');
    if (overlay) overlay.innerText = '🏜️ 吞沙修復：吸收石膏與矽質，半透明乳白石膏甲晶體增厚！';
  }

  if (mainWorm) {
    for (var i = 0; i < 20; i++) {
      var segIdx = Math.floor(Math.random() * mainWorm.numSegments);
      mainWorm.addSlimeParticle(mainWorm.positions[segIdx], 0xffffff);
    }
  }
}

function togglePartner() {
  showPartner = !showPartner;
  var btn = document.getElementById('btn-mate');
  if (btn) btn.classList.toggle('active', showPartner);

  if (showPartner) {
    partnerWorm = new Wyrm3D(mainWorm.headPos.x + 50, mainWorm.headPos.z - 20, true);
    var overlay = document.getElementById('overlay-status');
    if (overlay) overlay.innerText = '👫 尋獲伴侶／無性分裂！雙蟲並行同游，防穿模避碰系統已啟動！';
  } else {
    if (partnerWorm) {
      partnerWorm.destroy();
      partnerWorm = null;
    }
    var overlayOff = document.getElementById('overlay-status');
    if (overlayOff) overlayOff.innerText = '🍂 繁衍完成／獨自游動：分道揚鑣各自鑽入深層地府。';
  }
}

function updateSliders() {
  moveSpeed = parseFloat(document.getElementById('slider-speed').value);
  waveAmp = parseFloat(document.getElementById('slider-amp').value);
  waveFreq = parseFloat(document.getElementById('slider-freq').value);

  document.getElementById('speed-display').innerText = moveSpeed.toFixed(1);
  document.getElementById('amp-display').innerText = waveAmp;
  document.getElementById('freq-display').innerText = waveFreq.toFixed(2);
}

function updateUI() {
  document.getElementById('water-val').innerText = Math.round(waterLevel) + '%';
  document.getElementById('water-bar').style.width = waterLevel + '%';

  document.getElementById('shell-val').innerText = Math.round(shellHealth) + '%';
  document.getElementById('shell-bar').style.width = shellHealth + '%';

  if (mainWorm) {
    var curY = mainWorm.headPos.y;
    var zChip = document.getElementById('z-elevation-chip');
    var stratumChip = document.getElementById('stratum-name-chip');
    if (zChip && stratumChip) {
      if (curY >= -3.0) {
        zChip.innerText = '📐 垂直向 Z 軸：+Z 地表上方 (Y: ' + curY.toFixed(1) + ')';
        zChip.style.background = 'rgba(56, 189, 248, 0.25)';
        stratumChip.innerText = '🏜️ 地表層：高山沙漠白鹽原 (厚鹽層)';
        stratumChip.style.background = 'rgba(234, 179, 8, 0.25)';
      } else if (curY >= -24.0) {
        zChip.innerText = '📐 垂直向 Z 軸：-Z 地下沙層 (Y: ' + curY.toFixed(1) + ')';
        zChip.style.background = 'rgba(245, 158, 11, 0.25)';
        stratumChip.innerText = '⏳ 沙層：沙漠細砂沉積層 (-12m)';
        stratumChip.style.background = 'rgba(245, 158, 11, 0.25)';
      } else if (curY >= -36.0) {
        zChip.innerText = '📐 垂直向 Z 軸：-Z 人類化石薄層 (Y: ' + curY.toFixed(1) + ')';
        zChip.style.background = 'rgba(239, 68, 68, 0.35)';
        stratumChip.innerText = '🦴 化石層：人類滅絕5000萬年薄層 (-30m)';
        stratumChip.style.background = 'rgba(239, 68, 68, 0.35)';
      } else {
        zChip.innerText = '📐 垂直向 Z 軸：-Z 深層基岩 (Y: ' + curY.toFixed(1) + ')';
        zChip.style.background = 'rgba(147, 51, 234, 0.35)';
        stratumChip.innerText = '⛏️ 岩層：深層堅硬岩盤 (鑽頭穿鑿 -60m)';
        stratumChip.style.background = 'rgba(147, 51, 234, 0.35)';
      }
    }
  }
}

function animate() {
  requestAnimationFrame(animate);

  controls.update();
  updateCameraView();

  if (mainWorm) {
    mainWorm.update();
  }

  if (showPartner && partnerWorm) {
    partnerWorm.update();
    resolveWormCollisions(mainWorm, partnerWorm);
  }

  updateAlgaePatches();
  updateFeedingParticles();
  updateRain();

  for (var s = shellShards.length - 1; s >= 0; s--) {
    shellShards[s].update();
    if (shellShards[s].isDead()) {
      shellShards[s].destroy();
      shellShards.splice(s, 1);
    }
  }

  if (guideBeacon && guideBeacon.visible) {
    var beaconScale = 1.0 + Math.sin(Date.now() * 0.007) * 0.12;
    guideBeacon.scale.set(beaconScale, beaconScale, 1);
  }

  updateUI();
  renderer.render(scene, camera);
}

window.addEventListener('DOMContentLoaded', init);
