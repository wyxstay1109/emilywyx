// =========================================================================
// 白蜃蠕蛇連續流線 3D 解剖幾何引擎 (Continuous Spine-Skinned Anatomy)
// 徹底消除分塊斷裂感：使用 Catmull-Rom 脊椎曲線 + 無扭轉平行傳輸框架
// 即時驅動單一連續肉體、連續儲水囊、連續阿基米德螺旋外殼與流線吻部構造
// =========================================================================

var WYRM_ANATOMY_CFG = {
  bodyRings: 136,
  bodyRad: 28,
  pouchRings: 64,
  pouchRad: 16,
  shellRings: 128,
  shellRad: 26,
  casqueRings: 26,
  casqueRad: 18,
  drillRings: 18,
  drillRad: 20
};

/**
 * 平滑階躍插值 (Smoothstep)，用於外殼邊緣與頭尾無縫漸隱收邊。
 */
function smoothstep(edge0, edge1, x) {
  var t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * 計算白蜃蠕蛇從吻尖 (u=0) 到尾尖 (u=1) 的連續有機身體半徑剖面。
 * 無任何接縫或台階斷層，精準呈現食蟻獸狀細長吻端、飽滿肌理軀幹與流線尾端。
 */
function getContinuousBodyRadius(u, shellScale) {
  var base;
  if (u < 0.018) {
    // 吻尖圓潤封口球冠 (Dome closure)
    var domeT = Math.max(0.0001, u / 0.018);
    base = 3.2 * Math.sqrt(domeT);
  } else if (u < 0.085) {
    // 食蟻獸式修長流線吻管 (Elongated anteater snout)
    var sT = (u - 0.018) / (0.085 - 0.018);
    base = 3.2 + 5.8 * Math.pow(sT, 0.85);
  } else if (u < 0.22) {
    // 頭頸至前胸平滑過渡擴張 (Seamless cranial-thoracic flare)
    var nT = (u - 0.085) / (0.22 - 0.085);
    var smoothN = nT * nT * (3 - 2 * nT);
    base = 9.0 + 7.8 * smoothN;
  } else if (u < 0.52) {
    // 中前段飽滿肌理與儲水囊區 (Muscular hydrostatic trunk)
    var mT = (u - 0.22) / (0.52 - 0.22);
    base = 16.8 + Math.sin(mT * Math.PI) * 2.2 - mT * 1.4;
  } else if (u < 0.975) {
    // 後段流線收束至尾部排鹽腺 (Smooth organic tail taper)
    var tT = (u - 0.52) / (0.975 - 0.52);
    base = 15.4 * Math.pow(1.0 - tT * 0.84, 1.18);
  } else {
    // 尾尖圓潤封閉 (Tail tip dome)
    var endT = Math.max(0.0001, (1.0 - u) / 0.025);
    base = 2.0 * Math.sqrt(endT);
  }
  return base * shellScale;
}

/**
 * 根據角度 theta (0=背頂, PI/2=右側, PI=腹底, 3PI/2=左側) 產生寫實有機橫截面：
 * 背部圓潤隆起、腹部自然貼地微扁，並具雙側腹足肌肉微弧。
 */
function getOrganicCrossSection(radius, theta) {
  var cosT = Math.cos(theta);
  var sinT = Math.sin(theta);

  // 水平寬度：兩側自然圓潤飽滿
  var rx = radius * 1.06;

  // 垂直高度：背側圓拱，腹側爬行面平滑微扁貼地
  var ryFactor = cosT >= 0
    ? 0.86
    : (0.52 + 0.10 * (1.0 + cosT));
  var ry = radius * ryFactor;

  return {
    dx: rx * sinT,
    dy: ry * cosT
  };
}

/**
 * 建立高解析度連續索引管狀網格 (支援全圓周封閉或背側弧片)。
 */
function createDynamicStripGeometry(rings, radSegs, isClosedLoop, uRepeat) {
  var cols = radSegs + 1;
  var rows = rings;
  var vertCount = rows * cols;

  var positions = new Float32Array(vertCount * 3);
  var normals = new Float32Array(vertCount * 3);
  var uvs = new Float32Array(vertCount * 2);
  var indices = [];

  for (var r = 0; r < rows; r++) {
    var lengthU = (r / (rows - 1)) * uRepeat;
    for (var s = 0; s < cols; s++) {
      var radialV = s / radSegs;
      var idx = r * cols + s;
      // 將貼圖 X 軸對應軀體縱向 (頭→尾)、Y 軸對應環向，讓血管自然沿身體縱向流淌延伸
      uvs[idx * 2] = lengthU;
      uvs[idx * 2 + 1] = radialV;
    }
  }

  for (var r = 0; r < rows - 1; r++) {
    for (var s = 0; s < radSegs; s++) {
      var a = r * cols + s;
      var b = (r + 1) * cols + s;
      var c = (r + 1) * cols + (s + 1);
      var d = r * cols + (s + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * 計算無扭轉平行傳輸脊柱框架 (Parallel Transport / Bishop Frames)。
 * 避免 Frenet 曲線在 S 型反曲點發生 180 度翻轉斷裂。
 */
function computeParallelTransportFrames(curve, sampleCount, headUpHint, drillMode, drillPhase, burrowBlend) {
  var points = [];
  var tangents = [];
  var normals = [];
  var binormals = [];

  var worldUp = new THREE.Vector3(0, 1, 0);
  var tmpQuat = new THREE.Quaternion();
  var prevT = new THREE.Vector3();
  var curT = new THREE.Vector3();
  var curN = new THREE.Vector3();
  var curB = new THREE.Vector3();
  var rollQuat = new THREE.Quaternion();

  for (var i = 0; i < sampleCount; i++) {
    var u = i / (sampleCount - 1);
    var p = curve.getPoint(u);
    var t = curve.getTangent(u).normalize();
    points.push(p);
    tangents.push(t);

    if (i === 0) {
      // 起始背向向量：投影 headUpHint 垂直於 t
      curN.copy(headUpHint).addScaledVector(t, -headUpHint.dot(t));
      if (curN.lengthSq() < 0.001) {
        curN.set(0, 0, 1).addScaledVector(t, -t.z);
      }
      curN.normalize();
      curB.crossVectors(curN, t).normalize();
      curN.crossVectors(t, curB).normalize();
    } else {
      prevT.copy(tangents[i - 1]);
      curT.copy(t);
      tmpQuat.setFromUnitVectors(prevT, curT);

      curN.copy(normals[i - 1]).applyQuaternion(tmpQuat);
      // 爬行模式時微弱回正至地表上方，維持腹足穩固貼地而不扭曲
      if (!drillMode && burrowBlend < 0.85) {
        var flatUp = worldUp.clone().addScaledVector(curT, -worldUp.dot(curT));
        if (flatUp.lengthSq() > 0.01) {
          flatUp.normalize();
          curN.lerp(flatUp, 0.14 * (1.0 - burrowBlend * 0.7)).normalize();
        }
      }
      curB.crossVectors(curN, curT).normalize();
      curN.crossVectors(curT, curB).normalize();
    }

    normals.push(curN.clone());
    binormals.push(curB.clone());
  }

  // 若為阿基米德螺旋鑽探模式，整條軀體沿軸線連續流暢自轉
  if (drillMode) {
    for (var k = 0; k < sampleCount; k++) {
      var uFrac = k / (sampleCount - 1);
      var twist = drillPhase + uFrac * Math.PI * 2.5;
      rollQuat.setFromAxisAngle(tangents[k], twist);
      normals[k].applyQuaternion(rollQuat).normalize();
      binormals[k].crossVectors(normals[k], tangents[k]).normalize();
    }
  }

  return {
    points: points,
    tangents: tangents,
    normals: normals,
    binormals: binormals
  };
}

/**
 * 依據樣條索引範圍 (uStart..uEnd) 從框架中雙線性插值取得任意位置的座標與局部座標軸。
 */
function sampleFrameAtU(frames, u) {
  var maxIdx = frames.points.length - 1;
  var clamped = Math.max(0, Math.min(1, u));
  var fIdx = clamped * maxIdx;
  var i0 = Math.floor(fIdx);
  var i1 = Math.min(maxIdx, i0 + 1);
  var alpha = fIdx - i0;

  var p = new THREE.Vector3().lerpVectors(frames.points[i0], frames.points[i1], alpha);
  var t = new THREE.Vector3().lerpVectors(frames.tangents[i0], frames.tangents[i1], alpha).normalize();
  var n = new THREE.Vector3().lerpVectors(frames.normals[i0], frames.normals[i1], alpha).normalize();
  var b = new THREE.Vector3().crossVectors(n, t).normalize();
  n.crossVectors(t, b).normalize();

  return { p: p, t: t, n: n, b: b };
}
