// =========================================================================
// 全域變數與生態模擬系統狀態
// =========================================================================
var scene, camera, renderer, controls;
var mainWorm = null;
var partnerWorm = null;
var showPartner = false;

var terrainMesh, terrainMaterial;
var algaePatches = [];
var shellShards = [];
var saltColumns = [];
var rainParticles, rainGeo;
var guideBeacon;

// 生態與行為狀態
var hasShell = true;           // true: 有殼態 (半透白裡透微光藍), false: 無殼交配態 (矽膠乳白)
var locomotionMode = 'crawl';  // 'crawl' (側向蛇行) 或 'drill' (阿基米德螺旋鑽探)
var isRaining = false;         // 是否超級暴雨
var rainTimer = 0;
var isBurrowed = false;        // 是否鑽入地底潛伏
var burrowDepth = 0.0;
var followMouse = true;        // 是否跟隨滑鼠即時導引

// 生理數值
var waterLevel = 88.0;
var shellHealth = 100.0;

// 動態運動參數
var moveSpeed = 3.2;
var waveAmp = 25.0;
var waveFreq = 0.11;
var drillAngle = 0.0;

// 攝影機模式
var cameraMode = 'free'; // 'free', 'follow', 'underground', 'head', 'top'

// 滑鼠地表射線導引
var raycaster = new THREE.Raycaster();
var mouseVec = new THREE.Vector2();
var groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
var guideTarget = new THREE.Vector3(0, 0, 0);
var hasGuideTarget = false;

// 光源物件
var dirLight, ambientLight, skyFillLight, undergroundLight;

// 進食狀態與微粒
var isFeeding = false;
var feedingTimer = 0;
var feedingProgress = 0.0;
var feedingParticles = [];

// 地層與透視狀態
var sandLayerMesh = null;
var fossilLayerMesh = null;
var bedrockLayerMesh = null;
var stratumRulerGroup = null;
var groundTransparent = false;

// 程序化共用紋理
var sharedVascularTexture = null;
var sharedVascularBumpTexture = null;
var sharedShellNormalTexture = null;
