// =========================================================================
// 程序化生醫紋理生成器：微分生長立體微血管網 & 石膏外殼法線紋理
// =========================================================================

/**
 * 在指定 Canvas 2D Context 上繪製平滑二次貝茲血管路徑。
 */
function strokeSmoothedPaths(targetCtx, paths, colorForOrder, widthForOrder) {
  for (var pi = 0; pi < paths.length; pi++) {
    var nodes = paths[pi].nodes;
    if (nodes.length < 2) continue;
    var order = paths[pi].order;
    targetCtx.strokeStyle = typeof colorForOrder === 'function' ? colorForOrder(order) : colorForOrder;
    targetCtx.lineWidth = widthForOrder(order);
    targetCtx.beginPath();
    targetCtx.moveTo(nodes[0].x, nodes[0].y);
    for (var i = 1; i < nodes.length - 1; i++) {
      var xc = (nodes[i].x + nodes[i + 1].x) * 0.5;
      var yc = (nodes[i].y + nodes[i + 1].y) * 0.5;
      targetCtx.quadraticCurveTo(nodes[i].x, nodes[i].y, xc, yc);
    }
    targetCtx.lineTo(nodes[nodes.length - 1].x, nodes[nodes.length - 1].y);
    targetCtx.stroke();
  }
}

/**
 * 繪製微血管網狀吻合分支 (Capillary Anastomoses)。
 */
function strokeAnastomoses(targetCtx, anastomoses, strokeColor, lineWidth) {
  targetCtx.strokeStyle = strokeColor;
  targetCtx.lineWidth = lineWidth;
  for (var a = 0; a < anastomoses.length; a++) {
    var an = anastomoses[a];
    targetCtx.beginPath();
    targetCtx.moveTo(an.x1, an.y1);
    targetCtx.quadraticCurveTo(an.cpx, an.cpy, an.x2, an.y2);
    targetCtx.stroke();
  }
}

/**
 * 由 Rust WASM 生成體表微分生長 (Differential Growth) 藍光機油微血管顏色與立體凹凸貼圖。
 */
async function createDifferentialGrowthVascularTexture() {
  var width = 2048;
  var height = 1024;

  var canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  var ctx = canvas.getContext('2d');

  var bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  var bumpCtx = bumpCanvas.getContext('2d');

  // 1. 基底肉質：溫潤乳白矽膠帶極淡皮下粉膚透射感，環向對稱無接縫
  var grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0.0, '#f7f3f5');  // 背側乳白矽膠
  grad.addColorStop(0.28, '#efe8ec'); // 側腹柔嫩半透質地
  grad.addColorStop(0.50, '#e5e9f2'); // 腹側微透藍暈底
  grad.addColorStop(0.72, '#efe8ec'); // 另一側腹對稱過渡
  grad.addColorStop(1.0, '#f7f3f5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 皮下微光藍色液體瀰漫微粒
  for (var b = 0; b < 1800; b++) {
    var bx = Math.random() * width;
    var by = Math.random() * height;
    var br = 3 + Math.random() * 14;
    ctx.fillStyle = 'rgba(0, 225, 255, ' + (0.018 + Math.random() * 0.032) + ')';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  bumpCtx.fillStyle = '#000000';
  bumpCtx.fillRect(0, 0, width, height);

  // 2. 呼叫 Rust WebAssembly 執行微分生長模擬
  var wasm = rustWasmInstance || (await initRustWasm());
  var paths = [];
  var anastomoses = [];

  if (wasm && wasm.exports.generate_differential_growth_vasculature) {
    var t0 = performance.now();
    var bufLen = wasm.exports.generate_differential_growth_vasculature(Date.now() & 0x7fffffff);
    var ptr = wasm.exports.get_result_buffer_ptr();
    var mem = new Float32Array(wasm.exports.memory.buffer, ptr, bufLen);

    var numPaths = Math.round(mem[0]);
    var offset = 1;
    for (var p = 0; p < numPaths; p++) {
      var numNodes = Math.round(mem[offset++]);
      var order = Math.round(mem[offset++]);
      var pathNodes = [];
      for (var n = 0; n < numNodes; n++) {
        pathNodes.push({ x: mem[offset++], y: mem[offset++] });
      }
      paths.push({ nodes: pathNodes, order: order });
    }

    var numAnastomoses = Math.round(mem[offset++]);
    for (var a = 0; a < numAnastomoses; a++) {
      anastomoses.push({
        x1: mem[offset++],
        y1: mem[offset++],
        cpx: mem[offset++],
        cpy: mem[offset++],
        x2: mem[offset++],
        y2: mem[offset++],
        isCapillary: Math.round(mem[offset++])
      });
    }

    // 讓微分生長管路更有機蜿蜒，並於兩端平滑延展至吻尖與尾端，消除直條感與斷裂感
    for (var pi2 = 0; pi2 < paths.length; pi2++) {
      var pArr = paths[pi2].nodes;
      for (var ni2 = 0; ni2 < pArr.length; ni2++) {
        var nd = pArr[ni2];
        nd.y += Math.sin(nd.x * 0.014 + pi2 * 1.3) * 14.0 + Math.cos(nd.x * 0.031 - pi2) * 6.5;
      }
      if (paths[pi2].order < 2 && pArr.length >= 2) {
        if (pArr[0].x > 5 && pArr[0].x < 80) {
          pArr.unshift({ x: 0, y: pArr[0].y + (Math.random() - 0.5) * 10 });
        }
        var lastN = pArr[pArr.length - 1];
        if (lastN.x < width - 5 && lastN.x > width - 80) {
          pArr.push({ x: width, y: lastN.y + (Math.random() - 0.5) * 10 });
        }
      }
    }
    var dt = performance.now() - t0;
    console.log('Rust WASM 微分生長完成: ' + dt.toFixed(2) + ' ms, 管路: ' + paths.length + ', 吻合支: ' + anastomoses.length);
  } else {
    var numSeedPaths = 18;
    for (var p = 0; p < numSeedPaths; p++) {
      var path = [];
      var baseY = (p + 0.5) * (height / numSeedPaths);
      for (var n = 0; n < 24; n++) {
        path.push({
          x: (n / 23) * (width - 60) + 30,
          y: baseY + (Math.random() - 0.5) * 20
        });
      }
      paths.push({ nodes: path, order: p % 2 === 0 ? 0 : 1 });
    }
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  bumpCtx.lineCap = 'round';
  bumpCtx.lineJoin = 'round';

  // 3. 物理立體 Bump 高度階層繪製 (細緻有機立體管壁，不過度厚重)
  var bumpLayers = [
    { color: 'rgba(110, 110, 110, 0.35)', widths: [28.0, 18.0, 12.0], anastW: 11.0 },
    { color: 'rgba(215, 215, 215, 0.72)', widths: [17.0, 11.0, 7.5], anastW: 7.0 },
    { color: '#ffffff', widths: [8.5, 5.5, 3.6], anastW: 3.5 }
  ];
  for (var bl = 0; bl < bumpLayers.length; bl++) {
    var layer = bumpLayers[bl];
    strokeSmoothedPaths(bumpCtx, paths, layer.color, function(ord) {
      return layer.widths[ord] || layer.widths[2];
    });
    strokeAnastomoses(bumpCtx, anastomoses, layer.color, layer.anastW);
  }

  // 4. 顏色與自發光階層繪製 (有機精細微血管脈絡)
  var colorLayers = [
    { color: 'rgba(6, 28, 62, 0.55)', widths: [28.0, 19.0, 13.0], anastW: 12.0 },
    { color: '#0369a1', widths: [20.0, 13.5, 9.0], anastW: 8.5 },
    { color: '#0ea5e9', widths: [13.5, 9.0, 6.0], anastW: 5.5 },
    { color: '#22d3ee', widths: [7.5, 5.0, 3.4], anastW: 3.2 },
    { color: 'rgba(224, 247, 255, 0.92)', widths: [2.6, 1.8, 1.2], anastW: 1.1 }
  ];
  for (var cl = 0; cl < colorLayers.length; cl++) {
    var cLayer = colorLayers[cl];
    strokeSmoothedPaths(ctx, paths, cLayer.color, function(ord) {
      return cLayer.widths[ord] || cLayer.widths[2];
    });
    strokeAnastomoses(ctx, anastomoses, cLayer.color, cLayer.anastW);
  }

  var texColor = new THREE.CanvasTexture(canvas);
  texColor.wrapS = THREE.RepeatWrapping;
  texColor.wrapT = THREE.RepeatWrapping;
  texColor.anisotropy = 8;

  var texBump = new THREE.CanvasTexture(bumpCanvas);
  texBump.wrapS = THREE.RepeatWrapping;
  texBump.wrapT = THREE.RepeatWrapping;
  texBump.anisotropy = 8;

  return { map: texColor, bumpMap: texBump };
}

/**
 * 生成半透明乳白石膏外殼的結晶解理與生長紋理法線貼圖。
 */
function createShellNormalTexture() {
  var canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  var ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgb(128, 128, 255)';
  ctx.fillRect(0, 0, 512, 512);

  ctx.lineWidth = 1.4;
  for (var i = 0; i < 60; i++) {
    var y = (i / 60) * 512;
    var rVal = 128 + Math.floor((Math.random() - 0.5) * 32);
    var gVal = 128 + Math.floor((Math.random() - 0.5) * 32);
    ctx.strokeStyle = 'rgb(' + rVal + ',' + gVal + ', 250)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (var x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.04 + i) * 3.0);
    }
    ctx.stroke();
  }

  var tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
