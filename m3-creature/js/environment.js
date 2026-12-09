// =========================================================================
// 5000萬年後鹽漠地層環境、綠藻席、暴雨、水氣導引圈與物理微粒系統
// =========================================================================

function setupLighting() {
  ambientLight = new THREE.AmbientLight(0xe8e0d5, 0.68);
  scene.add(ambientLight);

  dirLight = new THREE.DirectionalLight(0xfff7ea, 1.45);
  dirLight.position.set(550, 750, 400);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 100;
  dirLight.shadow.camera.far = 2000;
  var d = 750;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.bias = -0.0004;
  scene.add(dirLight);

  skyFillLight = new THREE.DirectionalLight(0x7dd3fc, 0.48);
  skyFillLight.position.set(-450, 320, -350);
  scene.add(skyFillLight);

  var groundWarmLight = new THREE.DirectionalLight(0xfca5a5, 0.22);
  groundWarmLight.position.set(0, -200, 0);
  scene.add(groundWarmLight);

  undergroundLight = new THREE.PointLight(0x38bdf8, 2.2, 1600);
  undergroundLight.position.set(0, -60, 0);
  scene.add(undergroundLight);

  var undergroundWarm = new THREE.DirectionalLight(0xfef08a, 0.68);
  undergroundWarm.position.set(0, -160, 0);
  scene.add(undergroundWarm);
}

function spawnFeedingParticle(headPos) {
  if (feedingParticles.length > 90) return;
  var isAlgae = Math.random() < 0.65;
  var color = isAlgae ? 0x10b981 : 0xffffff;
  var size = isAlgae ? 1.4 : 1.0;
  var pGeo = new THREE.SphereGeometry(size, 6, 6);
  var pMat = new THREE.MeshBasicMaterial({ color: color });
  var pMesh = new THREE.Mesh(pGeo, pMat);

  var offsetRad = 12.0 + Math.random() * 22.0;
  var offsetAng = Math.random() * Math.PI * 2;
  pMesh.position.set(
    headPos.x + Math.cos(offsetAng) * offsetRad,
    headPos.y + 0.3,
    headPos.z + Math.sin(offsetAng) * offsetRad
  );
  scene.add(pMesh);
  feedingParticles.push({
    mesh: pMesh,
    startPos: pMesh.position.clone(),
    target: headPos.clone(),
    progress: 0.0,
    speed: 0.05 + Math.random() * 0.04
  });
}

function updateFeedingParticles() {
  for (var i = feedingParticles.length - 1; i >= 0; i--) {
    var fp = feedingParticles[i];
    fp.progress += fp.speed;
    if (mainWorm) {
      fp.target.copy(mainWorm.headPos);
    }
    fp.mesh.position.lerpVectors(fp.startPos, fp.target, fp.progress);
    fp.mesh.position.y += Math.sin(fp.progress * Math.PI) * 2.8;

    if (fp.progress >= 1.0) {
      scene.remove(fp.mesh);
      fp.mesh.geometry.dispose();
      fp.mesh.material.dispose();
      feedingParticles.splice(i, 1);
    }
  }
}

function createSaltTerrain() {
  var canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  var ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2b231c';
  ctx.fillRect(0, 0, 1024, 1024);

  var points = [];
  for (var i = 0; i < 75; i++) {
    points.push({ x: Math.random() * 1024, y: Math.random() * 1024 });
  }

  ctx.strokeStyle = 'rgba(240, 243, 248, 0.32)';
  ctx.lineWidth = 3.2;
  for (var p1 = 0; p1 < points.length; p1++) {
    for (var p2 = p1 + 1; p2 < points.length; p2++) {
      var dx = points[p1].x - points[p2].x;
      var dy = points[p1].y - points[p2].y;
      if (Math.hypot(dx, dy) < 145) {
        ctx.beginPath();
        ctx.moveTo(points[p1].x, points[p1].y);
        ctx.lineTo(points[p2].x, points[p2].y);
        ctx.stroke();
      }
    }
  }

  for (var n = 0; n < 5500; n++) {
    ctx.fillStyle = 'rgba(255, 255, 255, ' + (Math.random() * 0.22) + ')';
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }

  var saltTexture = new THREE.CanvasTexture(canvas);
  saltTexture.wrapS = THREE.RepeatWrapping;
  saltTexture.wrapT = THREE.RepeatWrapping;
  saltTexture.repeat.set(9, 9);

  var geo = new THREE.PlaneGeometry(3200, 3200, 70, 70);
  geo.rotateX(-Math.PI / 2);

  var posAttr = geo.attributes.position;
  for (var v = 0; v < posAttr.count; v++) {
    var vx = posAttr.getX(v);
    var vz = posAttr.getZ(v);
    posAttr.setY(v, Math.sin(vx * 0.0025) * Math.cos(vz * 0.0025) * 5.5);
  }
  geo.computeVertexNormals();

  terrainMaterial = new THREE.MeshStandardMaterial({
    map: saltTexture,
    roughness: 0.76,
    metalness: 0.08,
    bumpMap: saltTexture,
    bumpScale: 1.8
  });

  terrainMesh = new THREE.Mesh(geo, terrainMaterial);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 地質垂直剖面層次 (Top 面位於 -6m 以下，避免與起伏鹽漠地形重疊穿模)
  sandLayerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2900, 24, 2900),
    new THREE.MeshStandardMaterial({
      color: 0xa16207, roughness: 0.92, metalness: 0.04, transparent: true, opacity: 0.92
    })
  );
  sandLayerMesh.position.set(0, -18.0, 0);
  scene.add(sandLayerMesh);

  fossilLayerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2900, 8, 2900),
    new THREE.MeshStandardMaterial({
      color: 0x334155, roughness: 0.65, metalness: 0.20,
      emissive: 0x0f172a, emissiveIntensity: 0.5, transparent: true, opacity: 0.95
    })
  );
  fossilLayerMesh.position.set(0, -34.0, 0);
  scene.add(fossilLayerMesh);

  bedrockLayerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2900, 80, 2900),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a, roughness: 0.88, metalness: 0.12, transparent: true, opacity: 0.96
    })
  );
  bedrockLayerMesh.position.set(0, -78.0, 0);
  scene.add(bedrockLayerMesh);

  createStratumRuler();
}

function createStratumRuler() {
  stratumRulerGroup = new THREE.Group();
  stratumRulerGroup.position.set(320, 0, 320);

  var pole = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 220, 16),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7, emissive: 0x00f0ff, emissiveIntensity: 0.6, metalness: 0.8, roughness: 0.2
    })
  );
  stratumRulerGroup.add(pole);

  var labels = [
    { y: 80, text: '+Z: 地表上方 (+100m 劇烈溫差大氣)', col: '#38bdf8' },
    { y: 2, text: '0: 地表白鹽原 (厚鹽結晶覆蓋沙漠)', col: '#fbbf24' },
    { y: -14, text: '-Z: 沙漠沙層 (細砂沉積層 -12m)', col: '#f59e0b' },
    { y: -29, text: '-Z: 5000萬年人類化石薄層 (唯一遺留 -30m)', col: '#f87171' },
    { y: -65, text: '-Z: 深層堅硬岩層 (石膏鑽頭穿鑿處 -60m)', col: '#c084fc' }
  ];

  for (var li = 0; li < labels.length; li++) {
    var item = labels[li];
    var spr = createRulerLabelSprite(item.text, item.col);
    spr.position.set(18, item.y, 0);
    spr.scale.set(65, 16, 1);
    stratumRulerGroup.add(spr);

    var ringGeo = new THREE.TorusGeometry(3.5, 0.6, 8, 24);
    ringGeo.rotateX(Math.PI / 2);
    var ringMesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    ringMesh.position.set(0, item.y, 0);
    stratumRulerGroup.add(ringMesh);
  }

  scene.add(stratumRulerGroup);
}

function createRulerLabelSprite(text, colorHex) {
  var cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 128;
  var c = cv.getContext('2d');
  c.fillStyle = 'rgba(15, 23, 42, 0.88)';
  c.roundRect(4, 4, 504, 120, 16);
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = colorHex;
  c.roundRect(4, 4, 504, 120, 16);
  c.stroke();

  c.font = 'bold 24px "PingFang TC", "Microsoft JhengHei", sans-serif';
  c.fillStyle = colorHex;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 256, 64);

  var tex = new THREE.CanvasTexture(cv);
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
}

function createAlgaePatches(count) {
  var canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  var ctx = canvas.getContext('2d');
  var grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  grad.addColorStop(0, 'rgba(52, 211, 153, 0.95)');
  grad.addColorStop(0.35, 'rgba(16, 185, 129, 0.78)');
  grad.addColorStop(0.7, 'rgba(5, 150, 105, 0.38)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  var algaeTexture = new THREE.CanvasTexture(canvas);

  for (var i = 0; i < count; i++) {
    var x = (Math.random() - 0.5) * 2200;
    var z = (Math.random() - 0.5) * 2200;
    var radius = 45 + Math.random() * 65;

    var mat = new THREE.MeshBasicMaterial({
      map: algaeTexture, transparent: true, opacity: 0.28, depthWrite: false
    });
    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.35, z);
    scene.add(mesh);

    algaePatches.push({
      x: x, z: z, radius: radius, mesh: mesh, material: mat, bloomLevel: 0.25
    });
  }
}

function updateAlgaePatches() {
  for (var i = 0; i < algaePatches.length; i++) {
    var ap = algaePatches[i];
    if (isRaining) {
      ap.bloomLevel = Math.min(1.0, ap.bloomLevel + 0.015);
    } else {
      ap.bloomLevel = Math.max(0.2, ap.bloomLevel - 0.001);
    }
    var pulse = Math.sin(Date.now() * 0.003 + i) * 0.05;
    var baseOpacity = THREE.MathUtils.mapLinear(ap.bloomLevel, 0.2, 1.0, 0.25, 0.9);
    ap.material.opacity = Math.max(0.12, baseOpacity + pulse);

    var scale = 1.0 + (ap.bloomLevel - 0.2) * 0.28;
    ap.mesh.scale.set(scale, scale, 1);
  }
}

function setupRainSystem() {
  var rainCount = 2600;
  rainGeo = new THREE.BufferGeometry();
  var positions = new Float32Array(rainCount * 6);
  var velocities = [];

  for (var i = 0; i < rainCount; i++) {
    var rx = (Math.random() - 0.5) * 2400;
    var ry = Math.random() * 550;
    var rz = (Math.random() - 0.5) * 2400;
    var len = 18 + Math.random() * 24;

    positions[i * 6 + 0] = rx;
    positions[i * 6 + 1] = ry;
    positions[i * 6 + 2] = rz;
    positions[i * 6 + 3] = rx - 2.0;
    positions[i * 6 + 4] = ry - len;
    positions[i * 6 + 5] = rz - 1.5;

    velocities.push(19 + Math.random() * 15);
  }

  rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  var rainMat = new THREE.LineBasicMaterial({
    color: 0x93c5fd, transparent: true, opacity: 0.0, linewidth: 1
  });

  rainParticles = new THREE.LineSegments(rainGeo, rainMat);
  rainParticles.userData = { velocities: velocities };
  scene.add(rainParticles);
}

function updateRain() {
  if (!rainParticles) return;
  var rainMat = rainParticles.material;

  if (isRaining) {
    rainMat.opacity = Math.min(0.72, rainMat.opacity + 0.035);
    var pos = rainGeo.attributes.position.array;
    var vels = rainParticles.userData.velocities;
    for (var i = 0; i < vels.length; i++) {
      var spd = vels[i];
      pos[i * 6 + 1] -= spd;
      pos[i * 6 + 4] -= spd;
      pos[i * 6 + 0] -= 1.6;
      pos[i * 6 + 3] -= 1.6;

      if (pos[i * 6 + 4] < 0) {
        var rx = (Math.random() - 0.5) * 2400;
        var ry = 450 + Math.random() * 60;
        var rz = (Math.random() - 0.5) * 2400;
        var len = 18 + Math.random() * 24;
        pos[i * 6 + 0] = rx;
        pos[i * 6 + 1] = ry;
        pos[i * 6 + 2] = rz;
        pos[i * 6 + 3] = rx - 2.0;
        pos[i * 6 + 4] = ry - len;
        pos[i * 6 + 5] = rz - 1.5;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;
    rainTimer--;
    if (rainTimer <= 0) toggleRain();
  } else if (rainMat.opacity > 0) {
    rainMat.opacity = Math.max(0, rainMat.opacity - 0.02);
  }
}

function setupGuideBeacon() {
  guideBeacon = new THREE.Group();

  var outerGeo = new THREE.RingGeometry(14, 18, 36);
  outerGeo.rotateX(-Math.PI / 2);
  guideBeacon.add(new THREE.Mesh(outerGeo, new THREE.MeshBasicMaterial({
    color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.65
  })));

  var innerGeo = new THREE.RingGeometry(4, 7, 28);
  innerGeo.rotateX(-Math.PI / 2);
  guideBeacon.add(new THREE.Mesh(innerGeo, new THREE.MeshBasicMaterial({
    color: 0x22d3ee, side: THREE.DoubleSide, transparent: true, opacity: 0.85
  })));

  guideBeacon.position.set(0, 0.45, 0);
  guideBeacon.visible = false;
  scene.add(guideBeacon);
}

function ShellShard3D(pos, angle, size) {
  this.size = size;
  var shape = new THREE.Shape();
  shape.moveTo(-size * 0.45, -size * 0.2);
  shape.lineTo(size * 0.5, -size * 0.15);
  shape.lineTo(size * 0.35, size * 0.3);
  shape.lineTo(-size * 0.5, size * 0.2);
  shape.closePath();

  this.mat = new THREE.MeshStandardMaterial({
    color: 0xfafcff, roughness: 0.25, metalness: 0.05,
    transparent: true, opacity: 0.92, side: THREE.DoubleSide
  });

  this.mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), this.mat);
  this.mesh.rotation.x = -Math.PI / 2;
  this.mesh.rotation.z = angle + (Math.random() - 0.5) * 0.5;
  this.mesh.position.copy(pos);
  this.mesh.position.y += Math.random() * 4 + 3;

  this.vel = new THREE.Vector3(
    (Math.random() - 0.5) * 3.5, Math.random() * 4.5 + 2.0, (Math.random() - 0.5) * 3.5
  );
  this.rotSpeed = new THREE.Vector3(
    (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25
  );
  this.alpha = 1.0;
  this.decay = 0.009 + Math.random() * 0.007;
  scene.add(this.mesh);

  this.update = function() {
    this.mesh.position.add(this.vel);
    this.mesh.rotation.x += this.rotSpeed.x;
    this.mesh.rotation.y += this.rotSpeed.y;
    this.mesh.rotation.z += this.rotSpeed.z;
    if (this.mesh.position.y > 0.5) {
      this.vel.y -= 0.18;
    } else {
      this.vel.set(0, 0, 0);
      this.mesh.position.y = 0.5;
    }
    this.alpha -= this.decay;
    this.mat.opacity = Math.max(0, this.alpha);
  };

  this.isDead = function() { return this.alpha <= 0; };

  this.destroy = function() {
    scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mat.dispose();
  };
}

function createSaltColumn(x, z, rot) {
  var height = 18 + Math.random() * 12;
  var radius = 4.2 + Math.random() * 1.5;

  var geo = new THREE.CylinderGeometry(radius * 0.85, radius, height, 6);
  var mat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc, roughness: 0.25, metalness: 0.1, clearcoat: 0.8,
    transmission: 0.2, transparent: true, opacity: 0.95
  });

  var mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, height / 2, z);
  mesh.rotation.y = rot;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  saltColumns.push(mesh);
  if (saltColumns.length > 30) {
    var old = saltColumns.shift();
    scene.remove(old);
    old.geometry.dispose();
    old.material.dispose();
  }
}
