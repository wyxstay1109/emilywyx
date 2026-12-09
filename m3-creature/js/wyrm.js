// =========================================================================
// 白蜃蠕蛇 3D 生物類別 (Wyrm3D - 連續無縫超寫實仿生構造)
// =========================================================================

function Wyrm3D(x, z, isPartner) {
  this.isPartner = isPartner || false;
  this.numSegments = this.isPartner ? 32 : 38;
  this.segmentLength = 11.5;
  this.phase = 0;
  this.speed = moveSpeed;

  this.headPos = new THREE.Vector3(x, 0, z);
  this.headYaw = 0;
  this.headPitch = 0;
  this.feedingHeadDip = 0;

  this.positions = [];
  this.angles = [];
  this.radii = [];
  this.slimeParticles = [];

  for (var i = 0; i < this.numSegments; i++) {
    var initOffset = Math.sin(i * 0.24) * 14.0;
    this.positions.push(new THREE.Vector3(x + initOffset, 0, z - i * this.segmentLength));
    this.angles.push(0);
    this.radii.push(this.getBodyWidth(i));
  }

  this.group = new THREE.Group();
  scene.add(this.group);

  // 吻端感濕受器微光
  this.headPointLight = new THREE.PointLight(0x22d3ee, 0.55, 175, 2);
  scene.add(this.headPointLight);

  this._buildContinuousAnatomy();
}

Wyrm3D.prototype.getBodyWidth = function(index) {
  var u = 0.05 + (index / Math.max(1, this.numSegments - 1)) * 0.90;
  var shellScale = 0.85 + (shellHealth / 100) * 0.18;
  return getContinuousBodyRadius(u, shellScale);
};

Wyrm3D.prototype._buildContinuousAnatomy = function() {
  var cfg = WYRM_ANATOMY_CFG;

  // -------------------------------------------------------------------------
  // (A) 單一連續無縫乳白矽膠肉體 + 體表立體微分生長藍光微血管 (uRepeat=1.0 零接縫)
  // -------------------------------------------------------------------------
  this.bodyGeo = createDynamicStripGeometry(cfg.bodyRings, cfg.bodyRad, true, 1.0);
  this.bodyTex = sharedVascularTexture.clone();
  this.bodyTex.needsUpdate = true;
  this.bodyBump = sharedVascularBumpTexture.clone();
  this.bodyBump.needsUpdate = true;

  this.bodyMat = new THREE.MeshPhysicalMaterial({
    map: this.bodyTex,
    color: 0xfcf9fb,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
    bumpMap: this.bodyBump,
    bumpScale: 3.8,
    emissive: 0x00d8ff,
    emissiveMap: this.bodyTex,
    emissiveIntensity: 0.72
  });

  this.bodyMesh = new THREE.Mesh(this.bodyGeo, this.bodyMat);
  this.bodyMesh.castShadow = true;
  this.bodyMesh.receiveShadow = true;
  this.bodyMesh.frustumCulled = false;
  this.bodyMesh.renderOrder = 1;
  this.group.add(this.bodyMesh);

  // -------------------------------------------------------------------------
  // (B) 連續體內半透明儲水囊發光核心 (單一連續器官，無方塊節段)
  // -------------------------------------------------------------------------
  this.pouchGeo = createDynamicStripGeometry(cfg.pouchRings, cfg.pouchRad, true, 1.0);
  this.pouchMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.95,
    roughness: 0.14,
    metalness: 0.06,
    transparent: true,
    opacity: 0.68,
    depthWrite: false
  });
  this.pouchMesh = new THREE.Mesh(this.pouchGeo, this.pouchMat);
  this.pouchMesh.frustumCulled = false;
  this.pouchMesh.renderOrder = 2;
  this.group.add(this.pouchMesh);

  // -------------------------------------------------------------------------
  // (C) 單一連續半透明乳白阿基米德螺旋石膏外殼 (無分割塊片感，透出內層微光藍血管)
  // -------------------------------------------------------------------------
  this.shellGeo = createDynamicStripGeometry(cfg.shellRings, cfg.shellRad, false, 2.0);
  this.shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fbff,
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    normalMap: sharedShellNormalTexture,
    normalScale: new THREE.Vector2(0.18, 0.18),
    emissive: 0x0c2438,
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  this.shellMesh = new THREE.Mesh(this.shellGeo, this.shellMat);
  this.shellMesh.castShadow = true;
  this.shellMesh.receiveShadow = true;
  this.shellMesh.frustumCulled = false;
  this.shellMesh.renderOrder = 10;
  this.group.add(this.shellMesh);

  // -------------------------------------------------------------------------
  // (D) 貼合頭顱弧面的永久硬頭盾 (琥珀角質態 vs 乳白石膏礦化態)
  // -------------------------------------------------------------------------
  this.casqueGeo = createDynamicStripGeometry(cfg.casqueRings, cfg.casqueRad, false, 1.0);
  this.amberShieldMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97706,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.65,
    emissive: 0x78350f,
    emissiveIntensity: 0.38,
    side: THREE.DoubleSide
  });
  this.amberShieldMesh = new THREE.Mesh(this.casqueGeo, this.amberShieldMat);
  this.amberShieldMesh.castShadow = true;
  this.amberShieldMesh.frustumCulled = false;
  this.amberShieldMesh.renderOrder = 6;
  this.amberShieldMesh.visible = false;
  this.group.add(this.amberShieldMesh);

  this.mineralCasqueMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.03,
    clearcoat: 0.95,
    clearcoatRoughness: 0.07,
    normalMap: sharedShellNormalTexture,
    normalScale: new THREE.Vector2(0.20, 0.20),
    emissive: 0x0ea5e9,
    emissiveMap: this.bodyTex,
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  this.mineralCasqueMesh = new THREE.Mesh(this.casqueGeo, this.mineralCasqueMat);
  this.mineralCasqueMesh.castShadow = true;
  this.mineralCasqueMesh.frustumCulled = false;
  this.mineralCasqueMesh.renderOrder = 11;
  this.group.add(this.mineralCasqueMesh);

  // -------------------------------------------------------------------------
  // (E) 吻端連續礦化石膏尖銳鑽頭 (Mineralized Gypsum Drill Tip)
  // -------------------------------------------------------------------------
  this.drillTipGeo = createDynamicStripGeometry(cfg.drillRings, cfg.drillRad, true, 1.0);
  this.drillTipMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.16,
    metalness: 0.05,
    clearcoat: 0.95,
    normalMap: sharedShellNormalTexture,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  this.drillTipMesh = new THREE.Mesh(this.drillTipGeo, this.drillTipMat);
  this.drillTipMesh.castShadow = true;
  this.drillTipMesh.frustumCulled = false;
  this.drillTipMesh.renderOrder = 12;
  this.group.add(this.drillTipMesh);

  // -------------------------------------------------------------------------
  // (F) 吻側杏仁狀感濕受器孔與角質刮藻牙齒群 (跟隨頭部樣條框架)
  // -------------------------------------------------------------------------
  var pitGeo = new THREE.SphereGeometry(1.35, 14, 14);
  pitGeo.scale(0.85, 0.65, 1.5);
  this.pitMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.85,
    roughness: 0.2
  });
  this.leftPit = new THREE.Mesh(pitGeo, this.pitMat);
  this.rightPit = new THREE.Mesh(pitGeo, this.pitMat);
  this.leftPit.renderOrder = 13;
  this.rightPit.renderOrder = 13;
  this.group.add(this.leftPit);
  this.group.add(this.rightPit);

  this.mouthGroup = new THREE.Group();
  this.teethMeshes = [];
  var toothMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.25,
    metalness: 0.15
  });

  for (var t = 0; t < 10; t++) {
    var angle = -0.75 + (t / 9.0) * 1.5;
    var tx = Math.sin(angle) * 2.2;
    var tz = Math.cos(angle) * 2.0;
    var toothGeo = new THREE.ConeGeometry(0.55, 2.3, 6);
    toothGeo.rotateX(-Math.PI * 0.42);
    var toothMesh = new THREE.Mesh(toothGeo, toothMat);
    toothMesh.position.set(tx, -0.5, tz);
    this.mouthGroup.add(toothMesh);
    this.teethMeshes.push(toothMesh);
  }

  var radulaGeo = new THREE.CylinderGeometry(1.9, 1.9, 5.2, 10);
  radulaGeo.rotateX(Math.PI / 2);
  radulaGeo.scale(1.1, 0.38, 1.0);
  this.radulaMesh = new THREE.Mesh(radulaGeo, new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.32
  }));
  this.radulaMesh.position.set(0, -0.25, 0);
  this.mouthGroup.add(this.radulaMesh);
  this.group.add(this.mouthGroup);
};

/**
 * 依據即時脊椎曲線更新全部連續無縫 3D 幾何頂點，確保轉彎、鑽地、蠕動皆渾然一體。
 */
Wyrm3D.prototype._updateContinuousMeshes = function(now, feedData) {
  var cfg = WYRM_ANATOMY_CFG;
  var shellScale = 0.84 + (shellHealth / 100) * 0.18;
  var shellFactor = hasShell ? (shellHealth / 100) : 0.0;

  // 1. 建立從吻端至尾尖的連續平滑控制點 (沿頸部切線自然延伸，無急彎折角)
  var neckDir = new THREE.Vector3().subVectors(this.positions[0], this.positions[1]);
  if (neckDir.lengthSq() < 0.001) neckDir.set(0, 0, -1);
  neckDir.normalize();

  var yawDir = new THREE.Vector3(
    Math.sin(this.headYaw) * Math.cos(this.headPitch),
    Math.sin(this.headPitch),
    Math.cos(this.headYaw) * Math.cos(this.headPitch)
  ).normalize();
  var fwd = neckDir.clone().lerp(yawDir, 0.25).normalize();

  var dipExtra = this.feedingHeadDip;
  var snoutTip = this.headPos.clone()
    .addScaledVector(fwd, 23.0)
    .add(new THREE.Vector3(0, -1.6 + dipExtra * 7.5, 0));
  var snoutMid = this.headPos.clone()
    .addScaledVector(fwd, 11.5)
    .add(new THREE.Vector3(0, -0.3 + dipExtra * 2.5, 0));

  var lastIdx = this.positions.length - 1;
  var tailDir = new THREE.Vector3().subVectors(this.positions[lastIdx], this.positions[lastIdx - 1]).normalize();
  var tailTip = this.positions[lastIdx].clone().addScaledVector(tailDir, 10.5);

  var ctrlPoints = [snoutTip, snoutMid];
  for (var i = 0; i < this.positions.length; i++) {
    ctrlPoints.push(this.positions[i]);
  }
  ctrlPoints.push(tailTip);

  var curve = new THREE.CatmullRomCurve3(ctrlPoints, false, 'centripetal', 0.5);
  var headUpHint = new THREE.Vector3(0, 1, 0);
  var frames = computeParallelTransportFrames(
    curve,
    cfg.bodyRings,
    headUpHint,
    locomotionMode === 'drill',
    drillAngle,
    burrowDepth
  );

  // 2. 更新單一連續肉體網格頂點 (bodyGeo)
  var bodyPos = this.bodyGeo.attributes.position.array;
  var bodyCols = cfg.bodyRad + 1;
  var groundClearanceBlend = 1.0 - burrowDepth * 0.45;

  for (var r = 0; r < cfg.bodyRings; r++) {
    var u = r / (cfg.bodyRings - 1);
    var baseRadius = getContinuousBodyRadius(u, shellScale);

    // 柔和生命脈動波 + 進食食道蠕動膨脹波 (全體連續傳導)
    var breathWave = 1.0 + Math.sin(now * 4.2 - u * 16.0) * 0.026;
    var swallowWave = 1.0;
    if (feedData && feedData.peristalsisArray) {
      var segIdx = Math.min(this.numSegments - 1, Math.floor(u * this.numSegments));
      swallowWave += Math.max(0, feedData.peristalsisArray[segIdx * 3] || 0) * 0.085;
    }
    var radius = baseRadius * breathWave * swallowWave;

    var p = frames.points[r];
    var n = frames.normals[r];
    var b = frames.binormals[r];

    // 貼地高度補償：讓微扁腹足緊貼地表，不穿入地面也不懸空
    var lift = baseRadius * 0.50 * groundClearanceBlend;
    var cx = p.x + n.x * lift;
    var cy = p.y + n.y * lift;
    var cz = p.z + n.z * lift;

    for (var s = 0; s <= cfg.bodyRad; s++) {
      var theta = (s / cfg.bodyRad) * Math.PI * 2.0;
      var sec = getOrganicCrossSection(radius, theta);
      var vIdx = (r * bodyCols + s) * 3;
      bodyPos[vIdx] = cx + b.x * sec.dx + n.x * sec.dy;
      bodyPos[vIdx + 1] = cy + b.y * sec.dx + n.y * sec.dy;
      bodyPos[vIdx + 2] = cz + b.z * sec.dx + n.z * sec.dy;
    }
  }
  this.bodyGeo.attributes.position.needsUpdate = true;
  this.bodyGeo.computeVertexNormals();

  // 3. 更新連續體內儲水囊網格頂點 (pouchGeo: u ∈ [0.17, 0.72])
  var pouchPos = this.pouchGeo.attributes.position.array;
  var pouchCols = cfg.pouchRad + 1;
  var pouchU0 = 0.17;
  var pouchU1 = 0.72;

  for (var pr = 0; pr < cfg.pouchRings; pr++) {
    var pt = pr / (cfg.pouchRings - 1);
    var pu = pouchU0 + pt * (pouchU1 - pouchU0);
    var pf = sampleFrameAtU(frames, pu);
    var outerR = getContinuousBodyRadius(pu, shellScale);
    var pouchEnvelope = Math.pow(Math.sin(pt * Math.PI), 0.45);
    var feedSurge = isFeeding ? (1.0 + Math.max(0, Math.sin(now * 9.0 - pt * 8.0)) * 0.25) : 1.0;
    var waterFactor = 0.36 + (waterLevel / 100) * 0.16;
    var pouchR = outerR * waterFactor * pouchEnvelope * feedSurge;

    var pLift = outerR * 0.50 * groundClearanceBlend;
    var pcx = pf.p.x + pf.n.x * pLift;
    var pcy = pf.p.y + pf.n.y * pLift;
    var pcz = pf.p.z + pf.n.z * pLift;

    for (var ps = 0; ps <= cfg.pouchRad; ps++) {
      var pTheta = (ps / cfg.pouchRad) * Math.PI * 2.0;
      var px = Math.sin(pTheta) * pouchR * 0.96;
      var py = Math.cos(pTheta) * pouchR * 0.78;
      var pvIdx = (pr * pouchCols + ps) * 3;
      pouchPos[pvIdx] = pcx + pf.b.x * px + pf.n.x * py;
      pouchPos[pvIdx + 1] = pcy + pf.b.y * px + pf.n.y * py;
      pouchPos[pvIdx + 2] = pcz + pf.b.z * px + pf.n.z * py;
    }
  }
  this.pouchGeo.attributes.position.needsUpdate = true;
  this.pouchGeo.computeVertexNormals();

  // 4. 更新連續阿基米德螺旋半透石膏外殼 (shellGeo: u ∈ [0.055, 0.93])
  if (hasShell) {
    this.shellMesh.visible = true;
    var shellPos = this.shellGeo.attributes.position.array;
    var shellCols = cfg.shellRad + 1;
    var shU0 = 0.055;
    var shU1 = 0.93;
    var thicknessScale = 0.65 + shellFactor * 0.45;

    for (var sr = 0; sr < cfg.shellRings; sr++) {
      var st = sr / (cfg.shellRings - 1);
      var su = shU0 + st * (shU1 - shU0);
      var sf = sampleFrameAtU(frames, su);
      var baseR = getContinuousBodyRadius(su, shellScale);

      // 頭尾端優雅收邊羽化 (無生硬斷口)
      var endTaper = smoothstep(0.0, 0.07, st) * smoothstep(1.0, 0.90, st);
      var shLift = baseR * 0.50 * groundClearanceBlend;
      var scx = sf.p.x + sf.n.x * shLift;
      var scy = sf.p.y + sf.n.y * shLift;
      var scz = sf.p.z + sf.n.z * shLift;

      // 連續流線阿基米德螺旋脊棱 (全體連續纏繞約 3 圈平滑旋棱，絕無分割塊感)
      var growthMicro = 1.0;

      for (var ss = 0; ss <= cfg.shellRad; ss++) {
        var arcFrac = ss / cfg.shellRad; // 0 (左側腹緣) -> 1 (右側腹緣)
        var sTheta = (arcFrac - 0.5) * (Math.PI * 1.18); // 覆蓋整個背脊與雙側側面

        // 側緣貼近肉體平滑收攏 (Beveled organic shell margin)
        var sideFade = Math.pow(Math.sin(arcFrac * Math.PI), 0.55);

        // 連續流線阿基米德螺旋脊棱
        var helicalPhase = sTheta - su * 18.8;
        var dPhase = helicalPhase - Math.round(helicalPhase / (Math.PI * 2.0)) * (Math.PI * 2.0);
        var ridgeHeight = baseR * 0.22 * Math.exp(-(dPhase * dPhase) / 0.34);

        var shellOffset = (0.55 + baseR * 0.06 + ridgeHeight) * sideFade * endTaper * thicknessScale * growthMicro;
        var secShell = getOrganicCrossSection(baseR + shellOffset, sTheta);
        var svIdx = (sr * shellCols + ss) * 3;

        shellPos[svIdx] = scx + sf.b.x * secShell.dx + sf.n.x * secShell.dy;
        shellPos[svIdx + 1] = scy + sf.b.y * secShell.dx + sf.n.y * secShell.dy;
        shellPos[svIdx + 2] = scz + sf.b.z * secShell.dx + sf.n.z * secShell.dy;
      }
    }
    this.shellGeo.attributes.position.needsUpdate = true;
    this.shellGeo.computeVertexNormals();
  } else {
    this.shellMesh.visible = false;
  }

  // 5. 更新貼合頭顱弧面的永久硬頭盾 (casqueGeo: u ∈ [0.012, 0.115])
  var casPos = this.casqueGeo.attributes.position.array;
  var casCols = cfg.casqueRad + 1;
  var cU0 = 0.012;
  var cU1 = 0.115;

  for (var cr = 0; cr < cfg.casqueRings; cr++) {
    var ct = cr / (cfg.casqueRings - 1);
    var cu = cU0 + ct * (cU1 - cU0);
    var cf = sampleFrameAtU(frames, cu);
    var cBaseR = getContinuousBodyRadius(cu, shellScale);
    var cEndFade = smoothstep(0.0, 0.15, ct) * smoothstep(1.0, 0.82, ct);

    var cLift = cBaseR * 0.50 * groundClearanceBlend;
    var ccx = cf.p.x + cf.n.x * cLift;
    var ccy = cf.p.y + cf.n.y * cLift;
    var ccz = cf.p.z + cf.n.z * cLift;

    for (var cs = 0; cs <= cfg.casqueRad; cs++) {
      var cArc = cs / cfg.casqueRad;
      var cTheta = (cArc - 0.5) * (Math.PI * 0.94);
      var cSideFade = Math.pow(Math.sin(cArc * Math.PI), 0.55);
      var crest = Math.sin(cArc * Math.PI) * 0.55;
      var elev = (0.30 + 1.15 * cSideFade + crest) * cEndFade;
      var secCas = getOrganicCrossSection(cBaseR + elev, cTheta);

      var cvIdx = (cr * casCols + cs) * 3;
      casPos[cvIdx] = ccx + cf.b.x * secCas.dx + cf.n.x * secCas.dy;
      casPos[cvIdx + 1] = ccy + cf.b.y * secCas.dx + cf.n.y * secCas.dy;
      casPos[cvIdx + 2] = ccz + cf.b.z * secCas.dx + cf.n.z * secCas.dy;
    }
  }
  this.casqueGeo.attributes.position.needsUpdate = true;
  this.casqueGeo.computeVertexNormals();

  // 6. 更新吻端石膏螺旋鑽頭 (drillTipGeo: 從吻前尖端延展至 u=0.060，完全貼合吻尖無縫隙)
  if (hasShell) {
    this.drillTipMesh.visible = true;
    var tipPos = this.drillTipGeo.attributes.position.array;
    var tipCols = cfg.drillRad + 1;
    var tipJoinU = 0.022;
    var tipBaseFrame = sampleFrameAtU(frames, tipJoinU);
    var tipBaseR = getContinuousBodyRadius(tipJoinU, shellScale);
    var tipBaseLift = tipBaseR * 0.50 * groundClearanceBlend;
    var tipApex = tipBaseFrame.p.clone()
      .addScaledVector(tipBaseFrame.n, tipBaseLift)
      .addScaledVector(tipBaseFrame.t, -11.0); // 沿吻軸向前延伸形成尖銳鑽尖

    for (var dr = 0; dr < cfg.drillRings; dr++) {
      var dt = dr / (cfg.drillRings - 1); // 0(鑽尖) -> 1(融入吻部)
      var dPosCenter, df, dRadius;
      if (dt < 0.48) {
        var coneT = dt / 0.48;
        dPosCenter = new THREE.Vector3().lerpVectors(
          tipApex,
          tipBaseFrame.p.clone().addScaledVector(tipBaseFrame.n, tipBaseLift),
          coneT
        );
        df = tipBaseFrame;
        dRadius = 0.10 + Math.pow(coneT, 0.85) * (tipBaseR + 0.95);
      } else {
        var sleeveFrac = (dt - 0.48) / 0.52;
        var sleeveU = tipJoinU + sleeveFrac * 0.042;
        df = sampleFrameAtU(frames, sleeveU);
        var sleeveBaseR = getContinuousBodyRadius(sleeveU, shellScale);
        var sleeveLift = sleeveBaseR * 0.50 * groundClearanceBlend;
        dPosCenter = df.p.clone().addScaledVector(df.n, sleeveLift);
        dRadius = sleeveBaseR + (1.0 - sleeveFrac) * 0.95 + 0.15;
      }

      for (var ds = 0; ds <= cfg.drillRad; ds++) {
        var dTheta = (ds / cfg.drillRad) * Math.PI * 2.0;
        var augerFlute = Math.sin(dTheta * 2.0 - dt * 14.0) * 0.55 * Math.sin(dt * Math.PI);
        var secTip = getOrganicCrossSection(dRadius + augerFlute, dTheta);
        var dvIdx = (dr * tipCols + ds) * 3;
        tipPos[dvIdx] = dPosCenter.x + df.b.x * secTip.dx + df.n.x * secTip.dy;
        tipPos[dvIdx + 1] = dPosCenter.y + df.b.y * secTip.dx + df.n.y * secTip.dy;
        tipPos[dvIdx + 2] = dPosCenter.z + df.b.z * secTip.dx + df.n.z * secTip.dy;
      }
    }
    this.drillTipGeo.attributes.position.needsUpdate = true;
    this.drillTipGeo.computeVertexNormals();
  } else {
    this.drillTipMesh.visible = false;
  }

  // 7. 鎖定吻側感濕受器孔與吻唇角質牙齒到即時頭部框架
  var pitFrame = sampleFrameAtU(frames, 0.048);
  var pitBaseR = getContinuousBodyRadius(0.048, shellScale);
  var pitLift = pitBaseR * 0.50 * groundClearanceBlend;
  var pitCenter = pitFrame.p.clone().addScaledVector(pitFrame.n, pitLift);

  this.leftPit.position.copy(pitCenter)
    .addScaledVector(pitFrame.b, -pitBaseR * 0.95)
    .addScaledVector(pitFrame.n, pitBaseR * 0.25);
  this.rightPit.position.copy(pitCenter)
    .addScaledVector(pitFrame.b, pitBaseR * 0.95)
    .addScaledVector(pitFrame.n, pitBaseR * 0.25);

  var headBasis = new THREE.Matrix4().makeBasis(
    pitFrame.b,
    pitFrame.n,
    pitFrame.t.clone().negate()
  );
  this.leftPit.quaternion.setFromRotationMatrix(headBasis);
  this.rightPit.quaternion.setFromRotationMatrix(headBasis);

  var mouthFrame = sampleFrameAtU(frames, 0.025);
  var mouthR = getContinuousBodyRadius(0.025, shellScale);
  var mouthLift = mouthR * 0.50 * groundClearanceBlend;
  this.mouthGroup.position.copy(mouthFrame.p)
    .addScaledVector(mouthFrame.n, mouthLift - mouthR * 0.42);
  var mouthBasis = new THREE.Matrix4().makeBasis(
    mouthFrame.b,
    mouthFrame.n,
    mouthFrame.t.clone().negate()
  );
  this.mouthGroup.quaternion.setFromRotationMatrix(mouthBasis);
};

Wyrm3D.prototype.addSlimeParticle = function(pos, colHex) {
  if (this.slimeParticles.length > 160) {
    var old = this.slimeParticles.shift();
    scene.remove(old.mesh);
    old.mesh.geometry.dispose();
    old.mesh.material.dispose();
  }

  var geo = new THREE.CircleGeometry(4.5 + Math.random() * 4, 16);
  geo.rotateX(-Math.PI / 2);
  var mat = new THREE.MeshBasicMaterial({
    color: colHex, transparent: true, opacity: 0.55, depthWrite: false
  });
  var mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos.x + (Math.random() - 0.5) * 6, 0.35, pos.z + (Math.random() - 0.5) * 6);
  scene.add(mesh);
  this.slimeParticles.push({ mesh: mesh, material: mat, alpha: 0.55 });
};

Wyrm3D.prototype.updateSlimeParticles = function() {
  for (var s = this.slimeParticles.length - 1; s >= 0; s--) {
    var sp = this.slimeParticles[s];
    sp.alpha -= 0.0035;
    sp.material.opacity = Math.max(0, sp.alpha);
    if (sp.alpha <= 0) {
      scene.remove(sp.mesh);
      sp.mesh.geometry.dispose();
      sp.material.dispose();
      this.slimeParticles.splice(s, 1);
    }
  }
};

Wyrm3D.prototype.destroy = function() {
  for (var s = this.slimeParticles.length - 1; s >= 0; s--) {
    var sp = this.slimeParticles[s];
    scene.remove(sp.mesh);
    sp.mesh.geometry.dispose();
    sp.material.dispose();
  }
  this.slimeParticles = [];

  this.bodyGeo.dispose();
  this.bodyMat.dispose();
  this.bodyTex.dispose();
  this.bodyBump.dispose();
  this.pouchGeo.dispose();
  this.pouchMat.dispose();
  this.shellGeo.dispose();
  this.shellMat.dispose();
  this.casqueGeo.dispose();
  this.amberShieldMat.dispose();
  this.mineralCasqueMat.dispose();
  this.drillTipGeo.dispose();
  this.drillTipMat.dispose();

  scene.remove(this.group);
  scene.remove(this.headPointLight);
};

Wyrm3D.prototype.update = function() {
  this.speed = moveSpeed;

  // 1. 計算前進目標點
  var target = new THREE.Vector3();
  if (this.isPartner && mainWorm) {
    var leadHead = mainWorm.headPos;
    var leadYaw = mainWorm.headYaw;
    var rightVec = new THREE.Vector3(Math.cos(leadYaw), 0, -Math.sin(leadYaw));
    var forwardVec = new THREE.Vector3(Math.sin(leadYaw), 0, Math.cos(leadYaw));
    target.copy(leadHead)
      .addScaledVector(rightVec, 52)
      .addScaledVector(forwardVec, -16);
  } else if (followMouse && hasGuideTarget) {
    target.copy(guideTarget);
  } else {
    var bestPatch = null;
    var maxBloom = 0;
    for (var p = 0; p < algaePatches.length; p++) {
      var patch = algaePatches[p];
      var d = Math.hypot(this.headPos.x - patch.x, this.headPos.z - patch.z);
      if (patch.bloomLevel > maxBloom && d < 900) {
        maxBloom = patch.bloomLevel;
        bestPatch = patch;
      }
    }
    if (bestPatch && isRaining) {
      target.set(bestPatch.x, 0, bestPatch.z);
    } else {
      var wanderAngle = (Math.sin(Date.now() * 0.00075) + Math.cos(Date.now() * 0.0012)) * Math.PI;
      target.set(
        this.headPos.x + Math.sin(wanderAngle) * 350,
        0,
        this.headPos.z + Math.cos(wanderAngle) * 350
      );
    }
  }

  if (this.headPos.x < -1200) target.x = 300;
  if (this.headPos.x > 1200) target.x = -300;
  if (this.headPos.z < -1200) target.z = 300;
  if (this.headPos.z > 1200) target.z = -300;

  // 2. 轉向計算
  var dx = target.x - this.headPos.x;
  var dz = target.z - this.headPos.z;
  if (Math.hypot(dx, dz) > 12) {
    var desiredYaw = Math.atan2(dx, dz);
    var diff = desiredYaw - this.headYaw;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.headYaw += diff * (this.isPartner ? 0.075 : 0.052);
  }

  // 3. 波動振幅與鑽探/潛伏狀態
  this.phase += waveFreq;
  var effectiveAmp = (locomotionMode === 'drill') ? waveAmp * 0.35 : waveAmp;
  var lateralWiggle = Math.sin(this.phase) * THREE.MathUtils.degToRad(effectiveAmp);
  var actualHeadYaw = this.headYaw + lateralWiggle;

  if (locomotionMode === 'drill') {
    drillAngle += 0.16;
  }

  if (isBurrowed) {
    burrowDepth = Math.min(1.0, burrowDepth + 0.016);
    this.headPitch = -burrowDepth * 0.38;
    if (Math.random() < 0.22 && shellHealth > 5) {
      var shedIdx = THREE.MathUtils.randInt(4, this.numSegments - 4);
      shellShards.push(new ShellShard3D(this.positions[shedIdx], this.angles[shedIdx], this.radii[shedIdx]));
      shellHealth = Math.max(0, shellHealth - 0.35);
    }
  } else {
    burrowDepth = Math.max(0.0, burrowDepth + (0.0 - burrowDepth) * 0.038);
    this.headPitch += (0.0 - this.headPitch) * 0.12;
  }

  // 4. 頭部位置推進
  var curSpeed = this.speed;
  if (this.isPartner && mainWorm) {
    var dMain = this.headPos.distanceTo(mainWorm.headPos);
    if (dMain > 70) curSpeed *= 1.18;
    else if (dMain < 38) curSpeed *= 0.82;
  }

  this.headPos.x += Math.sin(actualHeadYaw) * curSpeed;
  this.headPos.z += Math.cos(actualHeadYaw) * curSpeed;
  var targetY = -burrowDepth * 60.0;
  this.headPos.y += (targetY - this.headPos.y) * 0.08;

  this.positions[0].copy(this.headPos);
  this.angles[0] = actualHeadYaw;

  // 5. 脊椎反向運動學與波浪傳播 (Rust WASM 或 JS 備援)
  var waveEffect = (locomotionMode === 'drill' ? 0.08 : 0.24);
  if (rustWasmInstance && rustWasmInstance.exports.compute_worm_ik) {
    if (!this.ikInputBuf || this.ikInputBuf.length !== this.numSegments * 3) {
      this.ikInputBuf = new Float32Array(this.numSegments * 3);
    }
    for (var seg = 0; seg < this.numSegments; seg++) {
      this.ikInputBuf[seg * 3] = this.positions[seg].x;
      this.ikInputBuf[seg * 3 + 1] = this.positions[seg].y;
      this.ikInputBuf[seg * 3 + 2] = this.positions[seg].z;
    }

    var inPtr = rustWasmInstance.exports.get_result_buffer_ptr();
    var wasmMem = new Float32Array(rustWasmInstance.exports.memory.buffer);
    wasmMem.set(this.ikInputBuf, inPtr / 4);

    rustWasmInstance.exports.compute_worm_ik(
      this.numSegments,
      this.segmentLength,
      this.headPos.x,
      this.headPos.y,
      this.headPos.z,
      this.phase,
      effectiveAmp,
      waveEffect,
      inPtr
    );

    var outPtr = rustWasmInstance.exports.get_ik_output_ptr();
    var outMem = new Float32Array(rustWasmInstance.exports.memory.buffer, outPtr, this.numSegments * 4);
    for (var seg = 1; seg < this.numSegments; seg++) {
      this.positions[seg].x = outMem[seg * 4];
      this.positions[seg].y = outMem[seg * 4 + 1];
      this.positions[seg].z = outMem[seg * 4 + 2];
      this.angles[seg] = outMem[seg * 4 + 3];
    }
  } else {
    for (var i = 1; i < this.numSegments; i++) {
      var prev = this.positions[i - 1];
      var curr = this.positions[i];
      var naturalAngle = Math.atan2(curr.x - prev.x, curr.z - prev.z);
      var bodyWave = Math.sin(this.phase - i * 0.24) * THREE.MathUtils.degToRad(effectiveAmp * 0.55);
      var targetAngle = naturalAngle + bodyWave * waveEffect;

      curr.x = prev.x + Math.sin(targetAngle) * this.segmentLength;
      curr.z = prev.z + Math.cos(targetAngle) * this.segmentLength;
      curr.y += (prev.y - curr.y) * 0.16;
      this.angles[i] = Math.atan2(prev.x - curr.x, prev.z - curr.z);
    }
  }

  for (var ri = 0; ri < this.numSegments; ri++) {
    this.radii[ri] = this.getBodyWidth(ri);
  }

  // 6. 進食動力學計算 (對齊 Rust WASM 三參數輸出結構)
  var feedData = null;
  if (isFeeding && !this.isPartner) {
    feedingTimer += 0.016;
    feedingProgress = Math.min(1.0, feedingTimer / 4.5);

    var mouthDilation = 0.8 + Math.sin(Date.now() * 0.018) * 0.35;
    var headDipAngle = -0.24;
    var pCount = 3;
    var surgeFactor = 1.65;
    var peristalsisArray = null;

    if (rustWasmInstance && rustWasmInstance.exports.compute_feeding_dynamics) {
      var totalOut = rustWasmInstance.exports.compute_feeding_dynamics(
        Date.now() * 0.001,
        feedingProgress,
        this.numSegments
      );
      var fPtr = rustWasmInstance.exports.get_feeding_output_ptr();
      var fMem = new Float32Array(rustWasmInstance.exports.memory.buffer, fPtr, totalOut);
      mouthDilation = fMem[0];
      headDipAngle = fMem[3];
      pCount = Math.max(1, Math.min(8, Math.round(fMem[4] * 0.25)));
      peristalsisArray = fMem.subarray(8);
      surgeFactor = 1.85;
    }

    this.feedingHeadDip += (headDipAngle - this.feedingHeadDip) * 0.25;
    feedData = { peristalsisArray: peristalsisArray, surgeFactor: surgeFactor };

    for (var ti = 0; ti < this.teethMeshes.length; ti++) {
      this.teethMeshes[ti].rotation.x = -Math.PI * 0.42 + Math.sin(Date.now() * 0.03 + ti) * 0.45 * mouthDilation;
      this.teethMeshes[ti].position.z = Math.cos(Date.now() * 0.03 + ti) * 0.7;
    }

    for (var pi = 0; pi < pCount; pi++) {
      spawnFeedingParticle(this.headPos);
    }

    waterLevel = Math.min(100, waterLevel + 0.16);

    if (feedingProgress >= 1.0) {
      isFeeding = false;
      var fBtn = document.getElementById('btn-feed-action');
      if (fBtn) fBtn.classList.remove('active');
      var tVal = document.getElementById('teeth-val');
      if (tVal) {
        tVal.innerText = '收攏微突 (備用)';
        tVal.style.color = '#6ee7b7';
      }
      triggerSaltExtrusion();
      var overlay = document.getElementById('overlay-status');
      if (overlay) {
        overlay.innerText = '進食與排鹽完成：水囊100%吸飽，多餘高純度鹽分已自尾端排泄出六角結晶柱！';
      }
    }
  } else {
    this.feedingHeadDip += (0.0 - this.feedingHeadDip) * 0.15;
  }

  // 7. 材質脈衝、外殼透明度與頭盾切換
  var now = Date.now() * 0.0018;
  var pulseWave = Math.sin(now * 4.8);
  var shellFactor = hasShell ? (shellHealth / 100) : 0.0;

  if (hasShell) {
    this.shellMat.opacity = 0.22 + shellFactor * 0.18;
    this.bodyMat.emissiveIntensity = (isFeeding ? 1.15 : 0.65) + pulseWave * 0.18;
    this.shellMat.emissiveIntensity = 0.10 + pulseWave * 0.05;
    this.mineralCasqueMesh.visible = true;
    this.amberShieldMesh.visible = false;
  } else {
    this.bodyMat.emissiveIntensity = (isFeeding ? 1.35 : 0.82) + pulseWave * 0.24;
    this.mineralCasqueMesh.visible = false;
    this.amberShieldMesh.visible = true;
  }

  // 即時更新全部連續 3D 幾何頂點
  this._updateContinuousMeshes(now, feedData);

  // 8. 感濕受器微光與環境互動
  var glowIntensity = isRaining ? 3.0 : (followMouse ? 1.6 : 0.45);
  this.pitMat.emissiveIntensity = glowIntensity;
  this.headPointLight.position.set(this.headPos.x, this.headPos.y + 8, this.headPos.z);
  this.headPointLight.intensity = glowIntensity * 0.8;

  for (var a = 0; a < algaePatches.length; a++) {
    var ap = algaePatches[a];
    var distToPatch = Math.hypot(this.headPos.x - ap.x, this.headPos.z - ap.z);
    if (distToPatch < ap.radius && ap.bloomLevel > 0.25) {
      waterLevel = Math.min(100, waterLevel + 0.12);
      if (Math.random() < 0.25) {
        this.addSlimeParticle(this.headPos, 0x34d399);
      }
    }
  }

  if (!isRaining) {
    waterLevel = Math.max(10, waterLevel - 0.015);
  } else {
    waterLevel = Math.min(100, waterLevel + 0.08);
  }

  if (Math.random() < 0.4 && burrowDepth < 0.6) {
    var midIdx = Math.floor(this.numSegments * 0.4);
    this.addSlimeParticle(this.positions[midIdx], hasShell ? 0xbbf7d0 : 0xfbcfe8);
  }

  this.updateSlimeParticles();
};

function resolveWormCollisions(w1, w2) {
  if (!w1 || !w2) return;

  var headDist = w1.headPos.distanceTo(w2.headPos);
  var minHeadDist = 38;
  if (headDist < minHeadDist && headDist > 0.001) {
    var pushDir = new THREE.Vector3().subVectors(w2.headPos, w1.headPos).normalize();
    var overlap = (minHeadDist - headDist) * 0.5;
    w2.headPos.addScaledVector(pushDir, overlap);
    w1.headPos.addScaledVector(pushDir, -overlap);
  }

  for (var i = 0; i < w1.numSegments; i += 2) {
    var p1 = w1.positions[i];
    var r1 = w1.radii[i];
    for (var j = 0; j < w2.numSegments; j += 2) {
      var p2 = w2.positions[j];
      var r2 = w2.radii[j];
      var dx = p2.x - p1.x;
      var dz = p2.z - p1.z;
      var dSq = dx * dx + dz * dz;
      var minR = (r1 + r2) * 1.08;

      if (dSq < minR * minR && dSq > 0.0001) {
        var d = Math.sqrt(dSq);
        var pushMag = (minR - d) * 0.45;
        var nx = (dx / d) * pushMag;
        var nz = (dz / d) * pushMag;
        p2.x += nx;
        p2.z += nz;
        p1.x -= nx;
        p1.z -= nz;
      }
    }
  }
}
