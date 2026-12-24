(() => {
  "use strict";

  /* ------------------------------------------------------------
     0. DOM：沿用既有 index.html，不需修改 HTML / CSS
     ------------------------------------------------------------ */
  const $ = id => document.getElementById(id);
  const body = document.body;
  const canvas = $("scene");
  const titleEl = $("title");
  const memoryEl = $("memory");
  const captionEl = $("caption");
  const hintEl = $("hint");
  const soundBtn = $("sound");
  const cursorEl = $("cursor");
  const fadeEl = $("fade");
  const fallbackEl = $("fallback");

  function fatal(msg) {
    if (fallbackEl) {
      const p = fallbackEl.querySelector("p");
      if (p && msg) p.textContent = msg;
      fallbackEl.hidden = false;
    }
    if (titleEl) titleEl.classList.add("gone");
    body.classList.add("no-cursor");
  }
  if (!canvas) { fatal("找不到畫布元素。"); return; }
  if (!window.THREE) { fatal("Three.js 未能載入，請檢查網路連線後重新整理。"); return; }

  /* ------------------------------------------------------------
     1. 注入樣式（已移除左側觀測儀 #rail）
     ------------------------------------------------------------ */
  (function injectStyles() {
    const css = `
#grain{position:fixed;inset:-70px;z-index:12;pointer-events:none;opacity:.048;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/></filter><rect width='180' height='180' filter='url(%23n)'/></svg>");
  animation:ed-grain 1.1s steps(4) infinite;}
@keyframes ed-grain{0%{transform:translate(0,0)}25%{transform:translate(-14px,8px)}50%{transform:translate(9px,-11px)}75%{transform:translate(-7px,-6px)}100%{transform:translate(0,0)}}
#vignette{position:fixed;inset:0;z-index:11;pointer-events:none;
  background:radial-gradient(122% 100% at 50% 46%,rgba(4,8,14,0) 42%,rgba(4,8,14,.36) 76%,rgba(4,8,14,.74) 100%);}

#words{position:fixed;inset:0;z-index:24;pointer-events:none;overflow:hidden;}
.risen{position:absolute;transform:translate(-50%,-50%);font-size:.94rem;font-weight:200;
  letter-spacing:.42em;text-indent:.42em;color:rgba(207,233,255,.82);white-space:nowrap;
  text-shadow:0 0 22px rgba(137,194,217,.55);animation:ed-rise 4.6s cubic-bezier(.22,.61,.36,1) forwards;}
@keyframes ed-rise{
  0%{opacity:0;filter:blur(6px);transform:translate(-50%,-50%) scale(.9)}
  22%{opacity:.9;filter:blur(0);transform:translate(-50%,-64%) scale(1)}
  70%{opacity:.5;filter:blur(1px);transform:translate(-50%,-108%) scale(1.02)}
  100%{opacity:0;filter:blur(7px);transform:translate(-50%,-160%) scale(1.06)}}

.sub-lede{margin-top:16px;font-size:.8rem;letter-spacing:.2em;line-height:2.1;color:rgba(137,194,217,.74);max-width:24em;}
#lastCard{margin-top:20px;padding:8px 18px;
  background:rgba(8,20,32,.36);border:1px solid rgba(137,194,217,.26);border-radius:2px;
  color:rgba(186,220,238,.78);font-family:inherit;font-weight:300;font-size:.66rem;
  letter-spacing:.26em;text-indent:.26em;cursor:pointer;transition:color .35s,border-color .35s,background .35s;}
#lastCard:hover,#lastCard:focus-visible{color:#f0f8ff;border-color:rgba(207,233,255,.6);background:rgba(14,32,48,.58);outline:none;}

#card{position:fixed;z-index:65;inset:0;display:flex;align-items:center;justify-content:center;
  padding:28px 20px;background:rgba(4,9,15,.82);
  backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);animation:ed-fade 1s both;}
#card[hidden]{display:none;}
@keyframes ed-fade{from{opacity:0}to{opacity:1}}

.card-shell{width:min(620px,100%);max-height:100%;overflow-y:auto;animation:ed-up 1.2s cubic-bezier(.22,.61,.36,1) both;}
@keyframes ed-up{from{opacity:0;transform:translateY(20px);filter:blur(8px)}to{opacity:1;transform:none;filter:blur(0)}}

.card-paper{
  position:relative;
  padding:40px 44px 36px;
  background:linear-gradient(160deg,rgba(14,28,42,.82),rgba(5,11,18,.94));
  border:1px solid rgba(137,194,217,.28);
  box-shadow:0 40px 110px rgba(0,0,0,.68);
}
.card-paper::before{
  content:"";position:absolute;inset:8px;pointer-events:none;
  border:1px solid rgba(137,194,217,.10);
}
.card-head{
  display:flex;align-items:baseline;justify-content:space-between;
  padding-bottom:18px;
  border-bottom:1px solid rgba(137,194,217,.22);
}
.card-head-zh{font-size:1rem;font-weight:300;letter-spacing:.44em;color:rgba(240,248,255,.9);}
.card-head-en{font-family:"Cormorant Garamond",serif;font-style:italic;font-size:.76rem;letter-spacing:.26em;color:rgba(137,194,217,.62);}
.card-no{margin-top:24px;font-size:.66rem;letter-spacing:.3em;color:rgba(128,144,160,.82);}
.card-metrics{margin-top:18px;display:flex;flex-direction:column;gap:10px;}
.card-metrics p{font-size:.92rem;font-weight:300;letter-spacing:.16em;line-height:1.8;color:rgba(232,244,252,.86);}
.card-metrics b{font-family:"Cormorant Garamond",serif;font-weight:400;font-size:1.12rem;color:#7ecbe4;margin:0 4px;}
.card-words-wrap{margin-top:28px;}
.card-label{font-size:.62rem;letter-spacing:.28em;color:rgba(137,194,217,.6);margin-bottom:14px;}
.card-words{font-size:1.22rem;font-weight:200;letter-spacing:.3em;line-height:1.9;color:rgba(218,238,252,.94);text-shadow:0 0 22px rgba(137,194,217,.38);}
.card-line{margin-top:24px;padding-left:16px;border-left:1px solid rgba(137,194,217,.36);font-size:.82rem;line-height:1.9;letter-spacing:.18em;color:rgba(156,204,228,.82);}
.card-close{margin-top:34px;}
.card-close p{font-size:1.18rem;font-weight:200;letter-spacing:.34em;line-height:2;color:rgba(244,250,255,.94);}
.card-close p:last-child{color:rgba(196,220,236,.78);}
.card-foot{margin-top:26px;font-size:.6rem;letter-spacing:.26em;color:rgba(128,144,160,.62);}

.card-actions{display:flex;align-items:center;gap:12px;margin-top:16px;}
.card-actions button{
  flex:1;padding:12px 16px;
  font-family:inherit;font-weight:300;font-size:.74rem;letter-spacing:.26em;text-indent:.26em;
  color:rgba(212,234,248,.84);
  background:rgba(8,20,32,.66);
  border:1px solid rgba(137,194,217,.26);
  border-radius:2px;cursor:pointer;
  transition:color .3s,border-color .3s,background .3s;
}
.card-actions button:hover,.card-actions button:focus-visible{color:#f0f8ff;border-color:rgba(180,224,244,.55);background:rgba(14,32,48,.82);outline:none;}
.card-actions button.primary{
  flex:1.28;color:#05101a;font-weight:400;
  background:#7ecbe4;border-color:#7ecbe4;
}
.card-actions button.primary:hover,.card-actions button.primary:focus-visible{background:#9ad8ec;border-color:#9ad8ec;color:#040c14;}
.card-actions button.done{color:#89c2d9;}
.card-tip{margin-top:14px;text-align:center;font-size:.62rem;letter-spacing:.22em;color:rgba(128,144,160,.66);}

@media (max-width:720px){
  .title-inner{grid-template-columns:1fr;grid-template-areas:"title" "latin" "lede" "meta" "enter";gap:0;}
  .enter{justify-self:start;margin-top:28px;}
  .card-paper{grid-template-columns:1fr;}
  .card-side{flex-direction:row;align-items:center;padding:20px 24px;border-right:none;border-bottom:1px solid rgba(168,210,232,.12);}
  .card-glyph{display:none;}
  .card-no{font-size:2.8rem;margin:0;}
  .card-main{padding:24px;}
}
body.card-open #hud,body.card-open #cursor{opacity:0;}
body.orbiting #cursor::before{border-style:dashed;transform:scale(1.2);}

@media (max-width:860px){
  #hud{inset:calc(66px + env(safe-area-inset-top)) 0 auto 0;padding:0 20px;}
  #title{padding-bottom:24vh;}
  #title .keys{display:none;}
  .card-paper{padding:30px 24px 24px;}
  .card-actions button{min-width:calc(50% - 5px);}
  .card-actions button.primary{flex-basis:100%;}
}
@media (prefers-reduced-motion:reduce){#grain{animation:none;}}
`;
    const el = document.createElement("style");
    el.textContent = css;
    document.head.appendChild(el);
  })();

  /* ------------------------------------------------------------
     2. 附加 DOM
     ------------------------------------------------------------ */
  function mk(tag, cls, parent, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    (parent || body).appendChild(e);
    return e;
  }
  const vignetteEl = mk("div", "", body); vignetteEl.id = "vignette";
  const grainEl = mk("div", "", body); grainEl.id = "grain";
  const wordsEl = mk("div", "", body); wordsEl.id = "words";

  if (titleEl) {
    const inner = titleEl.querySelector(".title-inner");
    const lede = titleEl.querySelector(".lede");
    if (inner && lede) {
      const sub = document.createElement("p");
      sub.className = "sub-lede";
      sub.textContent = "你每一次讓它清晰，都是從別處借來的。";
      lede.insertAdjacentElement("afterend", sub);
    }
  }
  const lastBtn = mk("button", "", titleEl ? titleEl.querySelector(".title-inner") : body);
  lastBtn.id = "lastCard"; lastBtn.type = "button";
  lastBtn.textContent = "帶走上一場夢的殘句";
  lastBtn.hidden = true;

  const cardEl = mk("section", "", body);
  cardEl.id = "card"; cardEl.hidden = true;
  cardEl.setAttribute("role", "dialog");
  cardEl.setAttribute("aria-modal", "true");
  cardEl.setAttribute("aria-label", "夢的殘句");
  cardEl.innerHTML =
    '<div class="card-shell"><article class="card-paper">' +
      '<div class="card-head"><span class="card-head-zh">熵夢</span><span class="card-head-en">Entropy Dream</span></div>' +
      '<p class="card-no" id="cardIndex">第 01 場夢</p>' +
      '<div class="card-metrics" id="cardMetrics"></div>' +
      '<div class="card-words-wrap"><p class="card-label">散開的時候，它們留下這些字</p><div class="card-words" id="cardWords"></div></div>' +
      '<p class="card-line" id="cardLine"></p>' +
      '<div class="card-close"><p>沒有什麼壞掉了。</p><p>只是不再有差別。</p></div>' +
      '<p class="card-foot">熱力學第二定律 · 孤立系統的熵永不減少</p>' +
    '</article>' +
    '<div class="card-actions">' +
      '<button id="copyBtn" type="button">複製殘句</button>' +
      '<button id="saveBtn" type="button">存成圖</button>' +
      '<button id="againBtn" type="button" class="primary">再作一場夢</button>' +
    '</div><p class="card-tip" id="cardTip">這些字，是這場夢唯一能被帶走的東西。</p></div>';
  const cardIndex = $("cardIndex"), cardMetrics = $("cardMetrics"), cardWords = $("cardWords"),
    cardLine = $("cardLine"), copyBtn = $("copyBtn"), saveBtn = $("saveBtn"),
    againBtn = $("againBtn"), cardTip = $("cardTip");

  /* ------------------------------------------------------------
     3. 文案
     ------------------------------------------------------------ */
  const COPY = {
    open: ["開始的時候，一切還分得清楚。"],
    firstShape: ["你把無數種可能，換成了一個形狀。"],
    firstHold: ["你按住它的時候，別的地方正在變模糊。"],
    firstTrail: ["你走過的路，也變成了熱。"],
    idle: ["你不動，它也在散。"],
    mid: ["差別正在減少。這就是時間的方向。", "形狀是例外，模糊才是常態。"],
    late: ["你留下的東西，開始忘記自己。", "回聲比原聲活得更久。"],
    almost: ["還剩下的差別，不多了。"],
    noMore: ["這裡已經沒有足夠的差別，長不出一個形狀。"],
    silenceA: "謝謝你的不打擾。",
    silenceB: "你什麼都沒做，它還是散了。",
    endA: "沒有什麼壞掉了。",
    endB: "只是不再有差別。",
    skipHint: "點一下，帶走它的殘句",
    words: ["稜", "霜", "暫", "借", "隙", "餘溫", "例外", "對稱", "罕見", "剛才", "還沒", "薄", "停", "亮過", "之間", "幾乎", "一點", "曾經"]
  };
  const WITNESS_ORDER = ["firstHold", "firstShape", "late", "mid", "firstTrail", "idle", "open"];
  const HINT_PLAY = "左鍵撥霧 · 點擊凝聚 · 長按維持 · 右鍵環視 3D 空間 · 滾輪穿行";

  /* ------------------------------------------------------------
     4. 色板、狀態與隨機參數
     ------------------------------------------------------------ */
  const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
  const PAL = {
    abyss: lin("#050a11"), deep: lin("#0c1d2e"), mist: lin("#223f58"),
    ice: lin("#89c2d9"), halo: lin("#cfe9ff"), silver: lin("#f0f8ff"),
    end: lin("#8090a0"), frost: lin("#5ec8e0")
  };
  const isTouch = matchMedia("(hover:none)").matches;
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const STORE = "entropy-dream-v3";

  const P = {
    density: 1.0, flow: 1.0, warp: 1.0, hue: 0.0,
    motes: isTouch ? 420 : 800,
    crystalScale: 1.0, timeScale: 1.0,
    terrainAmp: 1.0,
    dist: 11.5, azimuth: 0, elevation: 4,
    drift: true, quality: "high"
  };

  function randomizeParams() {
    P.density = 0.65 + Math.random() * 0.75;
    P.flow = 0.45 + Math.random() * 1.1;
    P.warp = 0.45 + Math.random() * 1.1;
    P.hue = Math.random();
    P.motes = isTouch ? (340 + ((Math.random() * 240) | 0)) : (620 + ((Math.random() * 480) | 0));
    P.crystalScale = 0.85 + Math.random() * 0.5;
    P.timeScale = 0.8 + Math.random() * 0.45;
    P.terrainAmp = 0.7 + Math.random() * 0.7;
    P.azimuth = (Math.random() * 2 - 1) * 26;
    P.elevation = -4 + Math.random() * 18;
    P.dist = 9.5 + Math.random() * 4.5;
  }

  const S = {
    phase: "title", dispersion: 0, coherence: 1, residue: 0, visits: 0,
    lastInput: performance.now(), interacted: false,
    pointerDown: false, downAt: 0, holding: false, holdTarget: null, holdStart: 0,
    orbiting: false, said: {}, used: new Set(), session: null, lastCard: null
  };
  function newSession() {
    return { shapes: 0, longestHold: 0, walk: 0, startedAt: performance.now(), duration: 0, words: [], lines: [], silence: false };
  }
  S.session = newSession();
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const d = JSON.parse(raw);
      S.visits = Number(d.visits) || 0;
      S.residue = Math.min(0.24, Number(d.residue) || 0);
      S.lastCard = d.lastCard || null;
    }
  } catch (e) { }
  S.dispersion = S.residue;
  S.coherence = 1 - S.residue * 0.45;
  function memoryLine() {
    if (S.visits === 1) return "夢記得你曾來過。";
    if (S.visits > 1 && S.visits < 4) return "你來過 " + S.visits + " 次。霧比第一次更厚。";
    if (S.visits >= 4) return "第 " + S.visits + " 次。你已經知道結局了。";
    return "";
  }
  if (memoryEl && S.visits > 0) { memoryEl.textContent = memoryLine(); memoryEl.hidden = false; }
  if (S.lastCard) lastBtn.hidden = false;

  /* ------------------------------------------------------------
     5. 渲染器與 3D 場景（FogExp2 + 遠近層次）
     ------------------------------------------------------------ */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch (err) { fatal("WebGL 初始化失敗：" + err.message); return; }
  if (!renderer.getContext()) { fatal("無法取得 WebGL 上下文。"); return; }

  const QUALITY = { high: { dpr: 1.5, fogLayers: 7 }, mid: { dpr: 1.2, fogLayers: 5 }, low: { dpr: 1.0, fogLayers: 4 } };
  let dprCap = QUALITY[P.quality].dpr;
  function currentDPR() { return Math.min(window.devicePixelRatio || 1, isTouch ? Math.min(dprCap, 1.25) : dprCap); }

  renderer.setPixelRatio(currentDPR());
  renderer.setSize(innerWidth, innerHeight);
  renderer.setClearColor(new THREE.Color("#050a11"), 1);
  renderer.outputEncoding = THREE.LinearEncoding;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const fogColorA = new THREE.Color("#06101a");
  const fogColorB = new THREE.Color("#687888");
  const sceneFog = new THREE.FogExp2(0x06101a, 0.042);
  scene.fog = sceneFog;

  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 120);
  camera.position.set(0, 1.2, 11.5);
  scene.add(camera);

  const U = {
    uTime: { value: 0 },
    uDispersion: { value: S.dispersion },
    uCoherence: { value: S.coherence },
    uDensity: { value: P.density },
    uFlow: { value: P.flow },
    uWarp: { value: P.warp },
    uHue: { value: P.hue },
    uTerrainAmp: { value: P.terrainAmp },
    uExposure: { value: 1.38 },
    uPixelRatio: { value: currentDPR() },
    uMouseWorld: { value: new THREE.Vector3(0, 0, 0) },
    uMouseStrength: { value: 0 },
    uLightDirA: { value: new THREE.Vector3(0.45, 0.72, 0.52).normalize() },
    uLightDirB: { value: new THREE.Vector3(-0.68, 0.25, -0.68).normalize() },
    uRippleWorld: { value: new THREE.Vector3(0, 0, 0) },
    uRippleTime: { value: 10 },
    uRippleAmp: { value: 0 }
  };
  const share = keys => { const o = {}; keys.forEach(k => { o[k] = U[k]; }); return o; };

  /* ------------------------------------------------------------
     6. GLSL 共用
     ------------------------------------------------------------ */
  const GLSL = `
float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*0.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){
  vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash12(i),hash12(i+vec2(1.0,0.0)),u.x),
             mix(hash12(i+vec2(0.0,1.0)),hash12(i+vec2(1.0,1.0)),u.x), u.y);
}
const mat2 ROT = mat2(0.80,-0.60,0.60,0.80);
float fbm3(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<3;i++){ v+=a*vnoise(p); p=ROT*p*2.03+vec2(1.7,9.2); a*=0.5; } return v/0.875; }
float fbm2(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<2;i++){ v+=a*vnoise(p); p=ROT*p*2.07+vec2(3.1,1.7); a*=0.5; } return v/0.75; }
vec3 filmic(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
vec3 tone(vec3 c, float e){ return pow(max(filmic(c*e), 0.0), vec3(1.0/2.2)); }
`;

  const haloTex = (function () {
    const s = 128, c = document.createElement("canvas");
    c.width = c.height = s;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0.00, "rgba(210,236,255,0.65)");
    grd.addColorStop(0.28, "rgba(137,194,217,0.22)");
    grd.addColorStop(0.62, "rgba(90,145,175,0.06)");
    grd.addColorStop(1.00, "rgba(90,145,175,0)");
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    const t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  })();

  /* ------------------------------------------------------------
     7. 3D 多層空間霧（真正的 z 深度視差與撥霧通道）
     ------------------------------------------------------------ */
  const fogLayers = [];
  const FOG_Z = [-18, -13.5, -9.5, -5.8, -2.6, 0.8, 3.6];
  const fogLayerVS = `
varying vec2 vUv; varying vec3 vW;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
  const fogLayerFS = `
precision highp float;
${GLSL}
varying vec2 vUv; varying vec3 vW;
uniform float uTime, uDispersion, uDensity, uFlow, uWarp, uHue, uExposure;
uniform float uMouseStrength, uRippleTime, uRippleAmp, uLayerSeed, uLayerAlpha;
uniform vec3 uMouseWorld, uRippleWorld, cDeep, cMist, cIce, cHalo, cEnd;

void main(){
  vec2 edge = abs(vUv - 0.5) * 2.0;
  float vignette = smoothstep(1.0, 0.22, max(edge.x, edge.y));
  if (vignette < 0.01) discard;

  float t = uTime * uFlow * (0.65 + uLayerSeed * 0.22);
  vec2 p = vW.xy * 0.14 + vec2(uLayerSeed * 4.7, -uLayerSeed * 2.3);
  vec2 warp = vec2(
    fbm2(p * 0.85 + vec2(t * 0.045, -t * 0.024)),
    fbm2(p * 0.85 + vec2(3.4, 7.1) + vec2(-t * 0.032, t * 0.019))
  ) - 0.5;
  float body = fbm3(p + uWarp * 1.15 * warp + vec2(t * 0.018, 0.0));
  float mist = smoothstep(0.32, 0.82, body);

  float d3 = length(vW - uMouseWorld);
  float carve = exp(-d3 * d3 * 0.068) * uMouseStrength;
  float rim = exp(-pow((d3 - 3.6) * 0.55, 2.0)) * uMouseStrength;
  mist *= (1.0 - carve * 0.82);

  float rd = length(vW - uRippleWorld);
  float ring = exp(-pow((rd - uRippleTime * 5.2) * 0.65, 2.0)) * exp(-uRippleTime * 1.15) * uRippleAmp;

  vec3 baseCol = mix(cDeep, mix(cMist, cMist * vec3(0.84, 1.02, 1.14), uHue), mist * 0.85);
  baseCol += cIce * rim * 0.075 * (0.4 + mist);
  baseCol += cHalo * ring * 0.14 * (1.0 - uDispersion * 0.5);
  baseCol = mix(baseCol, cEnd * 0.42, smoothstep(0.0, 1.0, uDispersion) * 0.85);

  float a = (mist * uDensity * uLayerAlpha + ring * 0.09) * vignette;
  a *= mix(1.0, 1.35, uDispersion * 0.5);
  gl_FragColor = vec4(tone(baseCol, uExposure), clamp(a, 0.0, 0.44));
}`;

  const fogGroup = new THREE.Group();
  FOG_Z.forEach((z, idx) => {
    const geo = new THREE.PlaneGeometry(36 + Math.abs(z) * 1.15, 22 + Math.abs(z) * 0.72);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: Object.assign(share([
        "uTime", "uDispersion", "uDensity", "uFlow", "uWarp", "uHue",
        "uExposure", "uMouseWorld", "uMouseStrength", "uRippleWorld", "uRippleTime", "uRippleAmp"
      ]), {
        uLayerSeed: { value: idx * 1.37 + 0.5 },
        uLayerAlpha: { value: 0.13 + (idx === FOG_Z.length - 1 ? 0.05 : (idx < 2 ? 0.10 : 0.0)) },
        cDeep: { value: PAL.deep }, cMist: { value: PAL.mist },
        cIce: { value: PAL.ice }, cHalo: { value: PAL.halo }, cEnd: { value: PAL.end }
      }),
      vertexShader: fogLayerVS, fragmentShader: fogLayerFS
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0, z);
    mesh.rotation.y = (idx % 2 === 0 ? 1 : -1) * 0.04;
    mesh.renderOrder = idx < 4 ? (-8 + idx) : (16 + idx);
    mesh.userData = { baseZ: z, baseRotY: mesh.rotation.y, idx };
    fogGroup.add(mesh);
    fogLayers.push(mesh);
  });
  scene.add(fogGroup);

  /* ------------------------------------------------------------
     8. 3D 遠方冰原／地形（低熵起伏 → 高熵完全拉平）
     ------------------------------------------------------------ */
  const terrainGeo = new THREE.PlaneGeometry(66, 66, 72, 72);
  terrainGeo.rotateX(-Math.PI / 2);
  const terrainMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: Object.assign(share([
      "uTime", "uDispersion", "uHue", "uTerrainAmp", "uExposure", "uLightDirA", "uLightDirB", "uMouseWorld", "uMouseStrength"
    ]), {
      cDeep: { value: PAL.deep }, cIce: { value: PAL.ice }, cHalo: { value: PAL.halo }, cEnd: { value: PAL.end }
    }),
    vertexShader: `
${GLSL}
uniform float uTime, uDispersion, uTerrainAmp;
varying float vH; varying float vDist; varying vec3 vW;
void main(){
  vec3 p = position;
  float t = uTime * 0.16;
  float h = (fbm3(p.xz * 0.11 + vec2(t, -t * 0.6)) - 0.5) * 2.8 * uTerrainAmp;
  h += (fbm2(p.xz * 0.28 - vec2(t * 0.7, t * 0.4)) - 0.5) * 0.9 * uTerrainAmp;
  float order = pow(max(1.0 - uDispersion, 0.0), 1.35);
  p.y += h * order;
  vH = h * order;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vW = wp.xyz;
  vDist = length(p.xz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,
    fragmentShader: `
precision highp float;
uniform float uDispersion, uHue, uExposure, uMouseStrength;
uniform vec3 uMouseWorld, uLightDirA, uLightDirB, cDeep, cIce, cHalo, cEnd;
varying float vH; varying float vDist; varying vec3 vW;
vec3 filmic(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
vec3 tone(vec3 c, float e){ return pow(max(filmic(c*e), 0.0), vec3(1.0/2.2)); }
void main(){
  float fade = smoothstep(32.0, 6.0, vDist);
  if (fade < 0.01) discard;
  float crest = smoothstep(-0.35, 1.05, vH);
  float mSpot = exp(-dot(vW.xz - uMouseWorld.xz, vW.xz - uMouseWorld.xz) * 0.045) * uMouseStrength;
  vec3 tint = mix(cIce, cHalo, uHue * 0.45);
  vec3 col = mix(cDeep * 0.55, tint * 0.48, crest * 0.72);
  col += cHalo * (pow(crest, 2.2) * 0.14 + mSpot * 0.12) * (1.0 - uDispersion * 0.75);
  col = mix(col, cEnd * 0.26, uDispersion * 0.88);
  float a = (0.12 + crest * 0.26 * (1.0 - uDispersion * 0.65)) * fade;
  gl_FragColor = vec4(tone(col, uExposure), clamp(a, 0.0, 0.42));
}`
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.position.y = -5.6;
  terrain.renderOrder = -2;
  scene.add(terrain);

  /* ------------------------------------------------------------
     9. 浮游 3D 光塵（圍繞游標立體渦旋）
     ------------------------------------------------------------ */
  const MOTE_MAX = 1400;
  const moteGeo = new THREE.BufferGeometry();
  {
    const pos = new Float32Array(MOTE_MAX * 3), seed = new Float32Array(MOTE_MAX);
    for (let i = 0; i < MOTE_MAX; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 1] = -6 + Math.random() * 19;
      pos[i * 3 + 2] = -18 + Math.random() * 24;
      seed[i] = Math.random();
    }
    moteGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    moteGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  }
  moteGeo.setDrawRange(0, P.motes);
  const moteMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: Object.assign(share(["uTime", "uDispersion", "uPixelRatio", "uMouseWorld", "uMouseStrength"]), {
      cIce: { value: PAL.ice }, cSilver: { value: PAL.silver }
    }),
    vertexShader: `
attribute float aSeed;
uniform float uTime, uPixelRatio, uDispersion, uMouseStrength;
uniform vec3 uMouseWorld;
varying float vTw; varying float vNear;
void main(){
  vec3 p = position;
  float ang = uTime * (0.08 + aSeed * 0.1) + aSeed * 6.283;
  float order = 1.0 - uDispersion * 0.7;
  p.x += sin(ang) * (0.65 + uDispersion * 0.9);
  p.y += cos(uTime * 0.09 + aSeed * 9.42) * 0.65;
  p.z += cos(ang) * 0.55 * order;

  vec3 toM = p - uMouseWorld;
  float dist2 = dot(toM, toM);
  vNear = uMouseStrength * exp(-dist2 * 0.055);
  if (dist2 > 0.01 && uMouseStrength > 0.01){
    vec3 dir = normalize(toM);
    vec3 swirl = normalize(vec3(-dir.z, 0.25, dir.x));
    p += (dir * 0.85 + swirl * 0.55) * vNear;
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vTw = 0.45 + 0.55 * sin(uTime * 0.75 + aSeed * 24.0);
  float s = (0.75 + aSeed * 1.4) * (1.0 - uDispersion * 0.45);
  gl_PointSize = clamp(s * uPixelRatio * (135.0 / max(-mv.z, 0.1)), 1.0, 7.5 * uPixelRatio);
}`,
    fragmentShader: `
precision highp float;
varying float vTw; varying float vNear;
uniform vec3 cIce, cSilver; uniform float uDispersion;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.04, d) * (0.11 + vTw * 0.19 + vNear * 0.42) * (1.0 - uDispersion * 0.68);
  gl_FragColor = vec4(mix(cIce, cSilver, vNear * 0.7) * (0.65 + vNear * 0.9), a);
}`
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.renderOrder = 10; motes.frustumCulled = false;
  scene.add(motes);

  /* ------------------------------------------------------------
     10. 光屑與 3D 絲帶拖痕（Ribbon Triangle Strip）
     ------------------------------------------------------------ */
  const SPARKS = 900;
  const sPos = new Float32Array(SPARKS * 3), sLife = new Float32Array(SPARKS),
    sTint = new Float32Array(SPARKS), sSize = new Float32Array(SPARKS),
    sVel = new Float32Array(SPARKS * 3), sMax = new Float32Array(SPARKS);
  let sCount = 0;
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  sparkGeo.setAttribute("aLife", new THREE.BufferAttribute(sLife, 1));
  sparkGeo.setAttribute("aTint", new THREE.BufferAttribute(sTint, 1));
  sparkGeo.setAttribute("aSize", new THREE.BufferAttribute(sSize, 1));
  sparkGeo.setDrawRange(0, 0);
  const sparkMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: Object.assign(share(["uPixelRatio", "uDispersion"]), { cIce: { value: PAL.ice }, cSilver: { value: PAL.silver } }),
    vertexShader: `
attribute float aLife; attribute float aTint; attribute float aSize;
uniform float uPixelRatio, uDispersion;
varying float vL; varying float vT;
void main(){
  vL = aLife; vT = aTint;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float s = aSize * (0.30 + aLife * 0.85) * (1.0 - uDispersion * 0.45);
  gl_PointSize = clamp(s * uPixelRatio * (110.0 / max(-mv.z, 0.1)), 1.0, 11.0 * uPixelRatio);
}`,
    fragmentShader: `
precision highp float;
varying float vL; varying float vT;
uniform vec3 cIce, cSilver;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.03, d) * smoothstep(0.0, 0.22, vL) * vL;
  gl_FragColor = vec4(mix(cIce, cSilver, vT) * (0.45 + vL * 0.65), a * 0.48);
}`
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.renderOrder = 14; sparks.frustumCulled = false;
  scene.add(sparks);

  function emit(x, y, z, vx, vy, vz, life, tint, size) {
    if (sCount >= SPARKS) return;
    const i = sCount++;
    sPos[i * 3] = x; sPos[i * 3 + 1] = y; sPos[i * 3 + 2] = z;
    sVel[i * 3] = vx; sVel[i * 3 + 1] = vy; sVel[i * 3 + 2] = vz;
    sMax[i] = life; sLife[i] = 1; sTint[i] = tint; sSize[i] = size;
  }
  function burst(p, n, speed, life) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832, b = Math.acos(2 * Math.random() - 1);
      const s = speed * (0.35 + Math.random() * 0.8);
      emit(p.x, p.y, p.z,
        Math.sin(b) * Math.cos(a) * s,
        Math.cos(b) * s * 0.7 + 0.14,
        Math.sin(b) * Math.sin(a) * s * 0.8,
        life * (0.6 + Math.random() * 0.7), Math.random() * 0.7, 0.8 + Math.random() * 1.2);
    }
  }
  function updateSparks(dt, idleSec) {
    const rate = idleSec > 6 ? 2.2 : 1.0;
    for (let i = sCount - 1; i >= 0; i--) {
      sLife[i] -= (dt * rate) / sMax[i];
      if (sLife[i] <= 0) {
        const j = --sCount;
        if (j !== i) {
          sPos[i * 3] = sPos[j * 3]; sPos[i * 3 + 1] = sPos[j * 3 + 1]; sPos[i * 3 + 2] = sPos[j * 3 + 2];
          sVel[i * 3] = sVel[j * 3]; sVel[i * 3 + 1] = sVel[j * 3 + 1]; sVel[i * 3 + 2] = sVel[j * 3 + 2];
          sLife[i] = sLife[j]; sMax[i] = sMax[j]; sTint[i] = sTint[j]; sSize[i] = sSize[j];
        }
        continue;
      }
      sVel[i * 3] *= 0.982;
      sVel[i * 3 + 1] = sVel[i * 3 + 1] * 0.982 + 0.04 * dt;
      sVel[i * 3 + 2] *= 0.982;
      sPos[i * 3] += sVel[i * 3] * dt;
      sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt;
      sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
    }
    sparkGeo.setDrawRange(0, sCount);
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.aLife.needsUpdate = true;
    sparkGeo.attributes.aTint.needsUpdate = true;
    sparkGeo.attributes.aSize.needsUpdate = true;
  }

  const TRAIL_MAX = 72;
  const trailPts = [];
  const ribbonPos = new Float32Array(TRAIL_MAX * 2 * 3);
  const ribbonAlpha = new Float32Array(TRAIL_MAX * 2);
  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute("position", new THREE.BufferAttribute(ribbonPos, 3));
  ribbonGeo.setAttribute("aAlpha", new THREE.BufferAttribute(ribbonAlpha, 1));
  const ribbonIdx = [];
  for (let i = 0; i < TRAIL_MAX - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    ribbonIdx.push(a, b, c, b, d, c);
  }
  ribbonGeo.setIndex(ribbonIdx);
  ribbonGeo.setDrawRange(0, 0);
  const ribbonMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: Object.assign(share(["uDispersion"]), { cIce: { value: PAL.ice }, cSilver: { value: PAL.silver } }),
    vertexShader: "attribute float aAlpha; varying float vA; void main(){ vA=aAlpha; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `
precision highp float;
varying float vA; uniform float uDispersion; uniform vec3 cIce, cSilver;
void main(){
  float a = vA * vA * (0.48 - uDispersion * 0.3);
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(cIce, cSilver, vA * 0.72), a);
}`
  });
  const trailRibbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  trailRibbon.renderOrder = 13; trailRibbon.frustumCulled = false;
  scene.add(trailRibbon);

  function clearTrail() {
    trailPts.length = 0;
    ribbonGeo.setDrawRange(0, 0);
  }
  const _tan = new THREE.Vector3(), _side = new THREE.Vector3(), _camDir = new THREE.Vector3();
  function pushTrail(p) {
    trailPts.push({ p: p.clone(), age: 0 });
    if (trailPts.length > TRAIL_MAX) trailPts.shift();
  }
  function updateTrail(dt, idleSec) {
    if (!trailPts.length) return;
    const decay = (0.42 + S.dispersion * 0.32) * (idleSec > 6 ? 2.2 : 1.0);
    for (let i = trailPts.length - 1; i >= 0; i--) {
      trailPts[i].age += dt * decay;
      trailPts[i].p.y += dt * 0.035;
      if (trailPts[i].age >= 1) trailPts.splice(i, 1);
    }
    if (trailPts.length < 2) { ribbonGeo.setDrawRange(0, 0); return; }

    for (let i = 0; i < trailPts.length; i++) {
      const cur = trailPts[i].p;
      const prev = trailPts[Math.max(0, i - 1)].p;
      const next = trailPts[Math.min(trailPts.length - 1, i + 1)].p;
      _tan.subVectors(next, prev);
      if (_tan.lengthSq() < 1e-6) _tan.set(1, 0, 0); else _tan.normalize();
      _camDir.subVectors(camera.position, cur).normalize();
      _side.crossVectors(_tan, _camDir);
      if (_side.lengthSq() < 1e-6) _side.set(0, 1, 0); else _side.normalize();

      const life = Math.max(0, 1 - trailPts[i].age);
      const tNorm = i / Math.max(1, trailPts.length - 1);
      const w = 0.02 + 0.12 * life * Math.sin(tNorm * Math.PI);

      const v0 = i * 2 * 3, v1 = v0 + 3;
      ribbonPos[v0] = cur.x + _side.x * w;
      ribbonPos[v0 + 1] = cur.y + _side.y * w;
      ribbonPos[v0 + 2] = cur.z + _side.z * w;
      ribbonPos[v1] = cur.x - _side.x * w;
      ribbonPos[v1 + 1] = cur.y - _side.y * w;
      ribbonPos[v1 + 2] = cur.z - _side.z * w;
      ribbonAlpha[i * 2] = life;
      ribbonAlpha[i * 2 + 1] = life;
    }
    ribbonGeo.setDrawRange(0, (trailPts.length - 1) * 6);
    ribbonGeo.attributes.position.needsUpdate = true;
    ribbonGeo.attributes.aAlpha.needsUpdate = true;
  }

  function ripple(worldPos, amp) {
    U.uRippleWorld.value.copy(worldPos);
    U.uRippleTime.value = 0;
    U.uRippleAmp.value = amp;
  }

  /* ------------------------------------------------------------
     11. 升起的字
     ------------------------------------------------------------ */
  const projV = new THREE.Vector3();
  function riseWord(worldPos, word) {
    if (wordsEl.childElementCount > 5) return;
    projV.copy(worldPos).project(camera);
    if (projV.z > 1) return;
    const el = document.createElement("span");
    el.className = "risen";
    el.textContent = word;
    el.style.left = ((projV.x * 0.5 + 0.5) * innerWidth) + "px";
    el.style.top = ((-projV.y * 0.5 + 0.5) * innerHeight) + "px";
    wordsEl.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 4800);
  }

  /* ------------------------------------------------------------
     12. 3D 冰晶群落（主晶 + 多根子晶針）＋ 3D 張力連線網
     ------------------------------------------------------------ */
  const crystals = [];
const crystalVS = `
varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vR;
uniform float uRadius;
void main(){
  vL = position; vR = uRadius;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
  const crystalFS = `
precision highp float;
${GLSL}
uniform float uTime, uDissolve, uAppear, uSeed, uDispersion, uHold, uExposure;
uniform vec3 cIce, cEdge, cDeep, cHalo, uLightDirA, uLightDirB;
varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vR;
float ihash(vec3 p){ p=fract(p*0.3183099+vec3(0.1,0.2,0.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float inoise(vec3 x){
  vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(ihash(i),ihash(i+vec3(1,0,0)),f.x),mix(ihash(i+vec3(0,1,0)),ihash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(ihash(i+vec3(0,0,1)),ihash(i+vec3(1,0,1)),f.x),mix(ihash(i+vec3(0,1,1)),ihash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float ifbm(vec3 p){ float v=0.0,a=0.5; for(int i=0;i<3;i++){ v+=a*inoise(p); p*=2.05; a*=0.5; } return v; }
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  float ndv = max(dot(N, V), 0.0);
  float fres = pow(1.0 - ndv, 2.6);
  float radial = clamp(length(vL) / max(vR, 0.001), 0.0, 1.4);
  float n = ifbm(vL * 2.4 + vec3(uSeed * 3.1, uTime * 0.12, uSeed));
  float field = radial * 0.50 + fres * 0.22 + n * 0.56;
  float thr = mix(1.56, 0.04, uDissolve);
  if (field > thr) discard;
  float edge = smoothstep(thr - 0.13, thr, field) * step(0.02, uDissolve);

  // 內部冰層細紋與冰心深淺差
  float vein = smoothstep(0.42, 0.78, ifbm(vec3(vL.xy * 3.8, vL.z * 1.4 + uSeed)));
  float coreDepth = smoothstep(0.0, 0.85, radial);

  // 銳利切面冷光
  float diffA = max(dot(N, uLightDirA), 0.0);
  float diffB = max(dot(N, uLightDirB), 0.0);
  float specA = pow(max(dot(N, normalize(uLightDirA + V)), 0.0), 96.0);
  float specB = pow(max(dot(N, normalize(uLightDirB + V)), 0.0), 48.0);

  // 模擬冰塊微弱折射環境色
  vec3 R = refract(-V, N, 0.76);
  vec3 env = mix(cDeep * 0.85, cHalo, smoothstep(-0.4, 0.95, R.y));

  vec3 coreCol = mix(cDeep * 0.9, cIce * 0.85, coreDepth);
  vec3 rimTint = mix(cIce, vec3(0.82, 0.93, 1.0), fres * 0.7);
  vec3 tint = mix(coreCol, vec3(0.55, 0.63, 0.72), uDispersion * 0.7);

  // 極淡邊緣色散（冰藍到銀白）
  vec3 dispEdge = mix(vec3(0.52, 0.86, 0.96), cEdge, clamp(fres * 1.1, 0.0, 1.0));

  vec3 col = tint * (0.22 + diffA * 0.48 + diffB * 0.20)
           + env * (0.18 + fres * 0.42) * (0.65 + uHold * 0.4)
           + cIce * vein * 0.14 * (1.0 - uDispersion * 0.65)
           + rimTint * fres * 0.75
           + dispEdge * (specA * 1.15 + specB * 0.42 + edge * 1.55 + uHold * 0.22);

  float a = (0.34 + fres * 0.56 + specA * 0.25 + edge * 0.45 + uHold * 0.12) * uAppear * (1.0 - uDissolve * 0.28);
  gl_FragColor = vec4(tone(col, uExposure), clamp(a, 0.0, 0.94));
}`;

  function facetedGeometry(r, elongY) {
    const h = r * 2.2 * elongY;
    const g = new THREE.CylinderGeometry(r * 0.86, r * 0.96, h, 6, 3, false).toNonIndexed();
    const p = g.attributes.position;
    const twist = (Math.random() - 0.5) * 0.25;
    const skewX = 0.86 + Math.random() * 0.28;
    const skewZ = 0.86 + Math.random() * 0.28;

    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ny = y / (h * 0.5); // -1 .. +1
      if (ny > 0.95) {
        x *= 0.04; z *= 0.04; y = h * 0.72;
      } else if (ny < -0.95) {
        x *= 0.04; z *= 0.04; y = -h * 0.72;
      } else {
        const a = twist * ny;
        const rx = x * Math.cos(a) - z * Math.sin(a);
        const rz = x * Math.sin(a) + z * Math.cos(a);
        x = rx * skewX;
        z = rz * skewZ;
      }
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  }

  const MAX_LINKS = 120;
  const linkPos = new Float32Array(MAX_LINKS * 2 * 3);
  const linkAlpha = new Float32Array(MAX_LINKS * 2);
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute("position", new THREE.BufferAttribute(linkPos, 3));
  linkGeo.setAttribute("aAlpha", new THREE.BufferAttribute(linkAlpha, 1));
  linkGeo.setDrawRange(0, 0);
  const linkMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: Object.assign(share(["uDispersion"]), { cIce: { value: PAL.ice }, cSilver: { value: PAL.silver } }),
    vertexShader: "attribute float aAlpha; varying float vA; void main(){ vA=aAlpha; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `
precision highp float;
varying float vA; uniform float uDispersion; uniform vec3 cIce, cSilver;
void main(){
  float a = vA * (1.0 - uDispersion * 0.78);
  if (a < 0.005) discard;
  gl_FragColor = vec4(mix(cIce, cSilver, vA * 0.5), a);
}`
  });
  const linkLines = new THREE.LineSegments(linkGeo, linkMat);
  linkLines.renderOrder = 3; linkLines.frustumCulled = false;
  scene.add(linkLines);

  function updateLinks() {
    let idx = 0;
    const maxDist = 7.2 * (1 - S.dispersion * 0.32);
    for (let i = 0; i < crystals.length; i++) {
      const a = crystals[i];
      for (let j = i + 1; j < crystals.length; j++) {
        if (idx >= MAX_LINKS) break;
        const b = crystals[j];
        const d = a.group.position.distanceTo(b.group.position);
        if (d < maxDist) {
          const strength = (1 - d / maxDist) * Math.min(a.vis, b.vis) * 0.38;
          const v0 = idx * 6;
          linkPos[v0] = a.group.position.x; linkPos[v0 + 1] = a.group.position.y; linkPos[v0 + 2] = a.group.position.z;
          linkPos[v0 + 3] = b.group.position.x; linkPos[v0 + 4] = b.group.position.y; linkPos[v0 + 5] = b.group.position.z;
          linkAlpha[idx * 2] = strength;
          linkAlpha[idx * 2 + 1] = strength;
          idx++;
        }
      }
    }
    linkGeo.setDrawRange(0, idx * 2);
    linkGeo.attributes.position.needsUpdate = true;
    linkGeo.attributes.aAlpha.needsUpdate = true;
  }

  function spawnCrystal(pos) {
    if (S.phase !== "dream" || S.coherence <= 0.001) return null;
    if (crystals.length >= 20) removeCrystal(0, false);

    const r = (0.42 + Math.random() * 0.42) * (1 - S.dispersion * 0.28);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: Object.assign(share(["uTime", "uDispersion", "uExposure", "uLightDirA", "uLightDirB"]), {
        uDissolve: { value: 0 }, uAppear: { value: 0 }, uHold: { value: 0 },
        uSeed: { value: Math.random() * 100 }, uRadius: { value: r * 1.65 },
        cIce: { value: PAL.ice }, cEdge: { value: PAL.silver },
        cDeep: { value: PAL.deep }, cHalo: { value: PAL.halo }
      }),
      vertexShader: crystalVS, fragmentShader: crystalFS
    });

    const group = new THREE.Group();
    const mainMesh = new THREE.Mesh(facetedGeometry(r, 1.05 + Math.random() * 0.35), mat);
    mainMesh.rotation.set(Math.random() * 0.4, Math.random() * 6.28, (Math.random() - 0.5) * 0.45);
    mainMesh.renderOrder = 5;
    group.add(mainMesh);

    const shards = [];
    const shardCount = S.dispersion > 0.68 ? 1 : (2 + ((Math.random() * 3) | 0));
    for (let s = 0; s < shardCount; s++) {
      const sr = r * (0.28 + Math.random() * 0.24);
      const sg = facetedGeometry(sr, 1.25 + Math.random() * 0.55);
      const sm = new THREE.Mesh(sg, mat);
      const ang = (s / shardCount) * Math.PI * 2 + Math.random() * 0.7;
      const dist = r * (0.55 + Math.random() * 0.38);
      sm.position.set(Math.cos(ang) * dist, (Math.random() - 0.5) * r * 0.6, Math.sin(ang) * dist);
      sm.rotation.set((Math.random() - 0.5) * 1.5, Math.random() * 6.28, (Math.random() - 0.5) * 1.5);
      sm.renderOrder = 5;
      sm.userData = { basePos: sm.position.clone(), dir: sm.position.clone().normalize() };
      group.add(sm);
      shards.push(sm);
    }

    raycaster.setFromCamera(ndc, camera);
    const camDist = camera.position.length();
    const spawnDist = Math.max(4.5, camDist + (Math.random() - 0.5) * 5.2);
    raycaster.ray.at(spawnDist, group.position);
    scene.add(group);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex, color: 0x89c2d9, transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending, opacity: 0
    }));
    halo.renderOrder = 4;
    halo.scale.setScalar(r * 5.2);
    halo.position.copy(group.position);
    scene.add(halo);

    const c = {
      group, shards, halo, mat, r, age: 0, vis: 0,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.08, 0.04 + Math.random() * 0.06, (Math.random() - 0.5) * 0.06),
      hold: (2.2 + Math.random() * 1.8) * (1 - S.dispersion * 0.32),
      diss: (3.8 + Math.random() * 2.2) * (1 - S.dispersion * 0.25),
      rot: new THREE.Vector3((Math.random() - 0.5) * 0.36, (Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.22),
      force: false, held: 0,
      word: COPY.words[(Math.random() * COPY.words.length) | 0]
    };
    crystals.push(c);
    S.session.shapes++;
    S.coherence = Math.max(0, S.coherence - 0.010);
    S.dispersion = Math.min(1, S.dispersion + 0.007);
    Sound.chime(); Sound.iceCrack(0.75);
    once("firstShape", COPY.firstShape);
    return c;
  }

  function removeCrystal(i, spark) {
    const c = crystals[i]; if (!c) return;
    if (spark) {
      burst(c.group.position, 22, 0.95, 2.2);
      if (S.phase === "dream") {
        riseWord(c.group.position, c.word);
        if (S.session.words.indexOf(c.word) < 0 && S.session.words.length < 8) S.session.words.push(c.word);
      }
    }
    if (S.holdTarget === c) { S.holdTarget = null; S.holding = false; }
    c.group.traverse(obj => { if (obj.geometry) obj.geometry.dispose(); });
    c.mat.dispose();
    c.halo.material.dispose();
    scene.remove(c.group); scene.remove(c.halo);
    crystals.splice(i, 1);
  }

  /* ------------------------------------------------------------
     13. 聲音（冰洞殘響）
     ------------------------------------------------------------ */
  const Sound = {
    ctx: null, master: null, reverb: null, dryLP: null, airGain: null, airFilter: null, holdGain: null,
    enabled: true, ok: false,
    coldIR(ctx, dur, decay) {
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch); let lp = 0;
        for (let i = 0; i < len; i++) {
          lp = lp * 0.58 + (Math.random() * 2 - 1) * 0.42;
          d[i] = lp * Math.pow(1 - i / len, decay);
        }
      }
      return buf;
    },
    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { this.disable(); return; }
      try {
        const ctx = new AC(); this.ctx = ctx;
        const master = ctx.createGain();
        master.gain.value = this.enabled ? 0.78 : 0.0;
        master.connect(ctx.destination); this.master = master;

        const dryLP = ctx.createBiquadFilter();
        dryLP.type = "lowpass"; dryLP.frequency.value = 6500; dryLP.Q.value = 0.5;
        dryLP.connect(master); this.dryLP = dryLP;

        const rev = ctx.createConvolver();
        rev.buffer = this.coldIR(ctx, 3.2, 2.5);
        const rg = ctx.createGain(); rg.gain.value = 0.65;
        rev.connect(rg); rg.connect(dryLP); this.reverb = rev;

        const len = Math.floor(ctx.sampleRate * 4);
        const buf = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const d = buf.getChannelData(ch);
          let b0 = 0, b1 = 0, b2 = 0;
          for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + w * 0.029;
            b1 = 0.985 * b1 + w * 0.032;
            b2 = 0.950 * b2 + w * 0.048;
            d[i] = (b0 + b1 + b2) * 0.65;
          }
        }
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        const af = ctx.createBiquadFilter(); af.type = "lowpass"; af.frequency.value = 220; af.Q.value = 0.7;
        const ag = ctx.createGain(); ag.gain.value = 0.18;
        src.connect(af); af.connect(ag); ag.connect(master); src.start();
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.045;
        const lg = ctx.createGain(); lg.gain.value = 55;
        lfo.connect(lg); lg.connect(af.frequency); lfo.start();
        this.airGain = ag; this.airFilter = af;

        const hg = ctx.createGain(); hg.gain.value = 0;
        const ho = ctx.createOscillator(); ho.type = "sine"; ho.frequency.value = 587.33;
        const hl = ctx.createOscillator(); hl.frequency.value = 5.2;
        const hlg = ctx.createGain(); hlg.gain.value = 2.4;
        hl.connect(hlg); hlg.connect(ho.frequency);
        ho.connect(hg); hg.connect(rev); ho.start(); hl.start();
        this.holdGain = hg;
        this.ok = true;
      } catch (e) { this.disable(); }
    },
    disable() {
      this.ok = false;
      if (soundBtn) {
        soundBtn.disabled = true;
        const st = soundBtn.querySelector(".state");
        if (st) st.textContent = "無";
        soundBtn.setAttribute("aria-pressed", "false");
      }
    },
    resume() { if (this.ctx && this.ctx.state === "suspended") this.ctx.resume(); },
    setEnabled(on) {
      this.enabled = on;
      if (soundBtn) {
        soundBtn.setAttribute("aria-pressed", String(on));
        const st = soundBtn.querySelector(".state");
        if (st) st.textContent = on ? "開" : "關";
      }
      if (this.ok) {
        const t = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(t);
        this.master.gain.setTargetAtTime(on ? 0.78 : 0.0, t, 0.28);
      }
    },
    chime() {
      if (!this.ok || !this.enabled) return;
      const ctx = this.ctx, t = ctx.currentTime, base = 360 + Math.random() * 520;
      [[1, 0.045, 2.6], [2.756, 0.020, 1.4], [5.404, 0.008, 0.7]].forEach(pair => {
        const o = ctx.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(base * pair[0], t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(pair[1] * (1 - S.dispersion * 0.65), t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + pair[2]);
        o.connect(g); g.connect(this.reverb); g.connect(this.dryLP);
        o.start(t); o.stop(t + pair[2] + 0.08);
        o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) { } };
      });
    },
    iceCrack(intensity) {
      if (!this.ok || !this.enabled) return;
      const ctx = this.ctx;
      const n = 1 + (Math.random() < 0.6 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const t = ctx.currentTime + k * (0.014 + Math.random() * 0.028);
        const dur = 0.010 + Math.random() * 0.014;
        const buf = ctx.createBuffer(1, Math.max(8, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 5);
        const src = ctx.createBufferSource(); src.buffer = buf;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
        bp.frequency.setValueAtTime(3200 + Math.random() * 3400, t); bp.Q.value = 1.8;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.048 * intensity * (1 - S.dispersion * 0.78), t);
        src.connect(bp); bp.connect(g); g.connect(this.reverb); src.start(t);
        src.onended = () => { try { src.disconnect(); bp.disconnect(); g.disconnect(); } catch (e) { } };
      }
    },
    dissolve() {
      if (!this.ok || !this.enabled) return;
      const ctx = this.ctx, t = ctx.currentTime, dur = 1.1;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        const env = Math.sin((i / ch.length) * Math.PI) * Math.pow(1 - i / ch.length, 1.8);
        ch[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
      bp.frequency.setValueAtTime(2200 + Math.random() * 900, t); bp.Q.value = 1.2;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.02 * (1 - S.dispersion * 0.6), t);
      src.connect(bp); bp.connect(g); g.connect(this.reverb); src.start(t);
      src.onended = () => { try { src.disconnect(); bp.disconnect(); g.disconnect(); } catch (e) { } };
    },
    bell() {
      if (!this.ok || !this.enabled) return;
      const ctx = this.ctx, t = ctx.currentTime;
      [[1, 0.085, 5.5], [2.04, 0.030, 3.8], [3.17, 0.014, 2.2]].forEach(pair => {
        const o = ctx.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(92 * pair[0], t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(pair[1], t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t + pair[2]);
        o.connect(g); g.connect(this.reverb);
        o.start(t); o.stop(t + pair[2] + 0.1);
        o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) { } };
      });
    },
    update(disp, holding) {
      if (!this.ok) return;
      const t = this.ctx.currentTime;
      const silence = Math.max(0, 1 - Math.max(0, (disp - 0.85) / 0.15));
      this.dryLP.frequency.setTargetAtTime(6500 - disp * 5800, t, 0.45);
      this.airGain.gain.setTargetAtTime((0.18 - disp * 0.08) * silence, t, 0.7);
      this.airFilter.frequency.setTargetAtTime(220 - disp * 90, t, 0.7);
      this.holdGain.gain.setTargetAtTime(holding ? 0.018 * silence : 0.0, t, 0.25);
    }
  };
  if (soundBtn) {
    soundBtn.addEventListener("click", e => {
      e.stopPropagation();
      Sound.init(); Sound.resume(); Sound.setEnabled(!Sound.enabled);
    });
  }

  /* ------------------------------------------------------------
     14. 字幕與參數套用
     ------------------------------------------------------------ */
  let capT1 = null, capT2 = null;
  const timers = [];
  function later(fn, ms) { const id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() {
    timers.forEach(clearTimeout); timers.length = 0;
    clearTimeout(capT1); clearTimeout(capT2);
  }
  function say(text, hold, record) {
    if (!captionEl) return;
    clearTimeout(capT1); clearTimeout(capT2);
    captionEl.style.opacity = "0";
    capT1 = setTimeout(() => {
      captionEl.textContent = text;
      captionEl.style.opacity = "1";
      if (record !== false && S.session && S.session.lines.indexOf(text) < 0) S.session.lines.push(text);
      capT2 = setTimeout(() => { captionEl.style.opacity = "0"; }, hold || 4600);
    }, 620);
  }
  function once(key, pool) {
    if (S.said[key]) return;
    S.said[key] = true;
    let line = pool[0];
    for (let i = 0; i < pool.length; i++) { if (!S.used.has(pool[i])) { line = pool[i]; break; } }
    S.used.add(line);
    say(line);
  }

  function applyParams() {
    U.uDensity.value = P.density;
    U.uFlow.value = P.flow;
    U.uWarp.value = P.warp;
    U.uHue.value = P.hue;
    U.uTerrainAmp.value = P.terrainAmp;
    dprCap = QUALITY[P.quality].dpr;
    moteGeo.setDrawRange(0, Math.max(0, Math.min(MOTE_MAX, P.motes | 0)));
    const showN = QUALITY[P.quality].fogLayers;
    fogLayers.forEach((m, i) => { m.visible = i < showN; });
  }
  randomizeParams();
  applyParams();

  /* ------------------------------------------------------------
     15. 指針互動：3D 射線平面、右鍵/Shift 環視、滾輪穿行
     ------------------------------------------------------------ */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2(0, 0);
  const viewPlane = new THREE.Plane();
  const planeNormal = new THREE.Vector3();
  const hitTmp = new THREE.Vector3();
  const mouseWorld = new THREE.Vector3(0, 0, 0);
  const mouseSmooth = new THREE.Vector3(0, 0, 0);
  const lastTrail = new THREE.Vector3(999, 999, 999);
  let pointerActive = false, pointerType = "mouse";
  let clientX = innerWidth / 2, clientY = innerHeight / 2, cursorX = clientX, cursorY = clientY;
  let orbitLastX = 0, orbitLastY = 0;
  const activeTouches = new Map();
  let pinchDist = 0;

  function readPointer(x, y) {
    clientX = x; clientY = y;
    ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    pointerActive = true;
    S.lastInput = performance.now();
    if (!isTouch && S.phase !== "card") body.classList.add("cursor-on");
  }
  function updateRay() {
    camera.getWorldDirection(planeNormal);
    viewPlane.setFromNormalAndCoplanarPoint(planeNormal.negate(), new THREE.Vector3(0, 0, 0));
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.ray.intersectPlane(viewPlane, hitTmp);
    if (hit) {
      hitTmp.x = Math.max(-18, Math.min(18, hitTmp.x));
      hitTmp.y = Math.max(-10, Math.min(12, hitTmp.y));
      hitTmp.z = Math.max(-14, Math.min(14, hitTmp.z));
      mouseWorld.copy(hitTmp);
    }
  }
  function setOrbit(dx, dy) {
    P.azimuth = Math.max(-180, Math.min(180, P.azimuth - dx * 0.22));
    P.elevation = Math.max(-24, Math.min(34, P.elevation + dy * 0.14));
  }

  addEventListener("pointermove", e => {
    pointerType = e.pointerType;
    if (activeTouches.has(e.pointerId)) activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (S.orbiting) {
      setOrbit(e.clientX - orbitLastX, e.clientY - orbitLastY);
      orbitLastX = e.clientX; orbitLastY = e.clientY;
      S.lastInput = performance.now();
      return;
    }
    if (activeTouches.size === 2) {
      const pts = Array.from(activeTouches.values());
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchDist > 0) P.dist = Math.max(5.5, Math.min(20, P.dist - (d - pinchDist) * 0.02));
      pinchDist = d;
      setOrbit(e.movementX || 0, e.movementY || 0);
      return;
    }
    readPointer(e.clientX, e.clientY);
    if (S.phase === "dream") S.interacted = true;
  }, { passive: true });

  addEventListener("pointerleave", () => { pointerActive = false; body.classList.remove("cursor-on"); });

  addEventListener("pointerdown", e => {
    if (e.target.closest && e.target.closest("button, input, select, #card")) return;
    if (e.pointerType === "touch") {
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouches.size === 2) { releasePointer(); pinchDist = 0; return; }
    }
    const wantOrbit = (e.button === 2) || (e.button === 1) || (e.button === 0 && e.shiftKey);
    if (wantOrbit) {
      S.orbiting = true; orbitLastX = e.clientX; orbitLastY = e.clientY;
      body.classList.add("orbiting");
      Sound.init(); Sound.resume();
      return;
    }
    if (e.button !== 0 && e.pointerType === "mouse") return;

    pointerType = e.pointerType;
    readPointer(e.clientX, e.clientY);
    Sound.init(); Sound.resume();

    if (S.phase === "title") { startDream(); return; }
    if (S.phase === "ending") { finishEnding(); return; }
    if (S.phase !== "dream") return;

    S.interacted = true;
    S.pointerDown = true; S.downAt = performance.now();
    body.classList.add("pressing");
    updateRay();
    if (S.dispersion > 0.84) {
      ripple(mouseWorld, 0.55);
      burst(mouseWorld, 5, 0.3, 1.2);
      S.dispersion = Math.min(1, S.dispersion + 0.008);
      S.holdTarget = null;
      once("noMore", COPY.noMore);
    } else {
      ripple(mouseWorld, 1.0);
      S.holdTarget = spawnCrystal(mouseWorld);
    }
    lastTrail.copy(mouseWorld);
  });

  function releasePointer() {
    if (S.holding && S.holdStart) {
      const d = (performance.now() - S.holdStart) / 1000;
      if (d > S.session.longestHold) S.session.longestHold = d;
    }
    S.holdStart = 0;
    S.pointerDown = false; S.holding = false; S.holdTarget = null;
    body.classList.remove("pressing");
    if (pointerType === "touch") { pointerActive = false; body.classList.remove("cursor-on"); }
  }
  function endOrbit() { S.orbiting = false; body.classList.remove("orbiting"); }
  addEventListener("pointerup", e => {
    activeTouches.delete(e.pointerId);
    if (activeTouches.size < 2) pinchDist = 0;
    endOrbit(); releasePointer();
  });
  addEventListener("pointercancel", e => {
    activeTouches.delete(e.pointerId);
    pinchDist = 0; endOrbit(); releasePointer();
  });
  addEventListener("wheel", e => {
    if (S.phase === "card") return;
    P.dist = Math.max(5.5, Math.min(20, P.dist + Math.sign(e.deltaY) * 0.6));
    S.lastInput = performance.now(); S.interacted = true;
  }, { passive: true });

  addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    if (k === "m") { Sound.init(); Sound.resume(); Sound.setEnabled(!Sound.enabled); }
    if (k === "h" && S.phase !== "card") body.classList.toggle("hud-hidden");
    if ((k === "enter" || k === " ") && S.phase === "title") {
      e.preventDefault(); Sound.init(); Sound.resume(); startDream();
    }
    if (k === "escape") {
      if (S.phase === "dream") beginEnding("leave");
      else if (S.phase === "card") closeCard();
    }
  });
  addEventListener("contextmenu", e => e.preventDefault());

  /* ------------------------------------------------------------
     16. 流程與殘句卡
     ------------------------------------------------------------ */
  function startDream() {
    if (S.phase !== "title") return;
    S.phase = "dream";
    S.session = newSession();
    randomizeParams();
    applyParams();
    S.used.clear(); S.said = {};
    body.classList.remove("state-title");
    body.classList.add("state-dream");
    if (titleEl) titleEl.classList.add("gone");
    if (hintEl) { hintEl.textContent = HINT_PLAY; hintEl.style.opacity = ""; }
    S.lastInput = performance.now();
    S.interacted = false;
    once("open", COPY.open);
    Sound.bell();
  }
  function beginEnding(reason) {
    if (S.phase !== "dream") return;
    S.phase = "ending";
    S.session.duration = (performance.now() - S.session.startedAt) / 1000;
    S.session.silence = (reason === "silence");
    body.classList.remove("state-dream");
    body.classList.add("state-ending");
    releasePointer(); endOrbit(); clearTrail();
    crystals.forEach(c => { c.force = true; });
    Sound.bell();
    if (hintEl) hintEl.textContent = COPY.skipHint;
    if (reason === "silence") {
      say(COPY.silenceA, 3600, false);
      later(() => say(COPY.silenceB, 3600, false), 4400);
      later(endCouplet, 8600);
    } else {
      endCouplet();
    }
  }
  function endCouplet() {
    say(COPY.endA, 2800, false);
    later(() => say(COPY.endB, 3800, false), 3300);
    later(() => { if (fadeEl) fadeEl.classList.add("on"); }, 7400);
    later(finishEnding, 9200);
  }
  function finishEnding() {
    if (S.phase !== "ending") return;
    clearTimers();
    S.phase = "card";
    if (fadeEl) fadeEl.classList.remove("on");
    for (let i = crystals.length - 1; i >= 0; i--) removeCrystal(i, false);
    linkGeo.setDrawRange(0, 0);
    sCount = 0; sparkGeo.setDrawRange(0, 0);
    clearTrail();
    wordsEl.innerHTML = "";
    U.uRippleAmp.value = 0;
    S.visits += 1;
    S.residue = Math.min(0.24, S.residue * 0.6 + 0.055);
    const data = {
      index: S.visits,
      shapes: S.session.shapes,
      longestHold: S.session.longestHold,
      steps: Math.round(S.session.walk / 0.4),
      duration: S.session.duration,
      words: S.session.words.slice(0, 6),
      line: pickWitness(),
      silence: S.session.silence
    };
    S.lastCard = data;
    try { localStorage.setItem(STORE, JSON.stringify({ visits: S.visits, residue: S.residue, lastCard: data })); } catch (e) { }
    S.dispersion = S.residue;
    S.coherence = 1 - S.residue * 0.45;
    P.dist = 11.5;
    body.classList.remove("state-ending", "state-dream");
    openCard(data);
  }
  function pickWitness() {
    const lines = S.session.lines;
    for (let i = 0; i < WITNESS_ORDER.length; i++) {
      const pool = COPY[WITNESS_ORDER[i]];
      for (let j = 0; j < pool.length; j++) if (lines.indexOf(pool[j]) >= 0) return pool[j];
    }
    return lines.length ? lines[0] : COPY.open[0];
  }
  function fmtDuration(sec) {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + " 分 " + (s < 10 ? "0" : "") + s + " 秒";
  }
  function metricLines(d) {
    const out = [];
    if (d.silence && d.shapes === 0) {
      out.push("你沒有留下任何形狀。");
      out.push("你只是看著它，自己散開。");
    } else {
      out.push("你讓 <b>" + d.shapes + "</b> 個形狀短暫存在。");
      if (d.longestHold > 0.25) out.push("最長的一次，你按住了 <b>" + d.longestHold.toFixed(1) + "</b> 秒。");
      if (d.steps > 0) out.push("你在霧裡走了 <b>" + d.steps + "</b> 步。");
    }
    out.push("這場夢，歷時 <b>" + fmtDuration(d.duration) + "</b>。");
    return out;
  }
  function plainMetrics(d) { return metricLines(d).map(s => s.replace(/<\/?b>/g, "")); }

  function openCard(d) {
    S.phase = "card";
    body.classList.add("card-open");
    if (titleEl) titleEl.classList.add("gone");
    cardIndex.textContent = "第 " + d.index + " 場夢";
    cardMetrics.innerHTML = metricLines(d).map(s => "<p>" + s + "</p>").join("");
    cardWords.textContent = d.words.length ? d.words.join(" · ") : "它們什麼字也沒留下。";
    cardLine.textContent = d.line;
    cardEl.hidden = false;
    copyBtn.textContent = "複製殘句"; copyBtn.classList.remove("done");
    saveBtn.textContent = "存成圖"; saveBtn.classList.remove("done");
    setTimeout(() => againBtn.focus(), 60);
  }
  function closeCard() {
    cardEl.hidden = true;
    body.classList.remove("card-open");
    body.classList.add("state-title");
    if (titleEl) titleEl.classList.remove("gone");
    if (memoryEl) { memoryEl.textContent = memoryLine(); memoryEl.hidden = false; }
    if (S.lastCard) lastBtn.hidden = false;
    if (captionEl) captionEl.style.opacity = "0";
    if (hintEl) hintEl.textContent = HINT_PLAY;
    S.phase = "title";
  }
  function cardText(d) {
    return [
      "熵夢 Entropy Dream ｜ 第 " + d.index + " 場夢", "",
      plainMetrics(d).join("\n"), "",
      "散開的時候，它們留下這些字：",
      d.words.length ? d.words.join(" · ") : "它們什麼字也沒留下。", "",
      d.line, "", COPY.endA, COPY.endB, "",
      "熱力學第二定律 · 孤立系統的熵永不減少"
    ].join("\n");
  }
  copyBtn.addEventListener("click", () => {
    if (!S.lastCard) return;
    const text = cardText(S.lastCard);
    const done = ok => {
      copyBtn.textContent = ok ? "已複製" : "複製失敗";
      copyBtn.classList.toggle("done", ok);
      setTimeout(() => { copyBtn.textContent = "複製殘句"; copyBtn.classList.remove("done"); }, 1900);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => done(true)).catch(() => done(fallbackCopy(text)));
    } else done(fallbackCopy(text));
  });
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0;";
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { }
    document.body.removeChild(ta);
    return ok;
  }
  saveBtn.addEventListener("click", () => {
    if (!S.lastCard) return;
    saveBtn.textContent = "繪製中";
    const finish = ok => {
      saveBtn.textContent = ok ? "已存圖" : "存圖失敗";
      saveBtn.classList.toggle("done", ok);
      setTimeout(() => { saveBtn.textContent = "存成圖"; saveBtn.classList.remove("done"); }, 1900);
    };
    const go = () => {
      try {
        const c = drawCardCanvas(S.lastCard);
        c.toBlob(blob => {
          if (!blob) { finish(false); return; }
          downloadBlob(blob, "熵夢-殘句-" + S.lastCard.index + ".png");
          finish(true);
        }, "image/png");
      } catch (e) { finish(false); }
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go).catch(go);
    else go();
  });
  againBtn.addEventListener("click", closeCard);
  lastBtn.addEventListener("click", e => { e.stopPropagation(); if (S.lastCard) openCard(S.lastCard); });

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function tracked(g, text, x, y, tracking, align) {
    const chars = Array.from(text);
    const widths = chars.map(c => g.measureText(c).width);
    let total = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
    let cx = align === "center" ? x - total / 2 : x;
    for (let i = 0; i < chars.length; i++) { g.fillText(chars[i], cx, y); cx += widths[i] + tracking; }
    return total;
  }
  function wrapChars(g, text, maxW) {
    const lines = []; let cur = "";
    const chars = Array.from(text);
    for (let i = 0; i < chars.length; i++) {
      if (g.measureText(cur + chars[i]).width > maxW && cur) { lines.push(cur); cur = chars[i]; }
      else cur += chars[i];
    }
    if (cur) lines.push(cur);
    return lines;
  }
  const FONT = '"Noto Serif TC","PingFang TC","Microsoft JhengHei",serif';
  function drawCardCanvas(d) {
    const W = 1080, H = 1440;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, W * 0.5, H);
    bg.addColorStop(0, "#0d2032"); bg.addColorStop(0.55, "#071019"); bg.addColorStop(1, "#04080e");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const rg = g.createRadialGradient(W * 0.74, H * 0.20, 0, W * 0.74, H * 0.20, W * 0.85);
    rg.addColorStop(0, "rgba(137,194,217,0.17)"); rg.addColorStop(1, "rgba(137,194,217,0)");
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 6500; i++) {
      g.fillStyle = "rgba(207,233,255," + (Math.random() * 0.035).toFixed(3) + ")";
      g.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5);
    }
    g.strokeStyle = "rgba(137,194,217,0.28)"; g.lineWidth = 2; g.strokeRect(60, 60, W - 120, H - 120);
    g.strokeStyle = "rgba(137,194,217,0.10)"; g.lineWidth = 1; g.strokeRect(76, 76, W - 152, H - 152);
    const L = 130; let y = 178;
    g.textBaseline = "alphabetic";
    g.fillStyle = "rgba(240,248,255,0.88)"; g.font = "300 30px " + FONT;
    tracked(g, "熵夢", L, y, 15, "left");
    g.fillStyle = "rgba(137,194,217,0.62)"; g.font = "italic 300 22px " + FONT;
    const en = "Entropy Dream";
    tracked(g, en, W - L - (g.measureText(en).width + 5 * (en.length - 1)), y, 5, "left");
    y += 40;
    const lg = g.createLinearGradient(L, 0, W - L, 0);
    lg.addColorStop(0, "rgba(137,194,217,0)"); lg.addColorStop(0.5, "rgba(137,194,217,0.5)"); lg.addColorStop(1, "rgba(137,194,217,0)");
    g.fillStyle = lg; g.fillRect(L, y, W - 2 * L, 1);
    y += 62;
    g.fillStyle = "rgba(128,144,160,0.9)"; g.font = "300 21px " + FONT;
    tracked(g, "第 " + d.index + " 場夢", L, y, 8, "left");
    y += 62; g.font = "300 29px " + FONT;
    plainMetrics(d).forEach(line => {
      wrapChars(g, line, W - 2 * L).forEach(seg => {
        g.fillStyle = "rgba(240,248,255,0.86)";
        tracked(g, seg, L, y, 3, "left"); y += 54;
      });
    });
    y += 34;
    g.fillStyle = "rgba(137,194,217,0.64)"; g.font = "300 20px " + FONT;
    tracked(g, "散開的時候，它們留下這些字", L, y, 7, "left");
    y += 62;
    g.fillStyle = "rgba(207,233,255,0.95)"; g.font = "200 42px " + FONT;
    g.shadowColor = "rgba(137,194,217,0.5)"; g.shadowBlur = 26;
    wrapChars(g, d.words.length ? d.words.join(" · ") : "它們什麼字也沒留下。", W - 2 * L).forEach(seg => {
      tracked(g, seg, L, y, 10, "left"); y += 66;
    });
    g.shadowBlur = 0; y += 26;
    g.fillStyle = "rgba(137,194,217,0.3)"; g.fillRect(L, y - 26, 1, 74);
    g.fillStyle = "rgba(137,194,217,0.8)"; g.font = "300 25px " + FONT;
    wrapChars(g, d.line, W - 2 * L - 30).forEach(seg => { tracked(g, seg, L + 26, y, 3, "left"); y += 46; });
    y = H - 300;
    g.fillStyle = "rgba(240,248,255,0.96)"; g.font = "300 44px " + FONT;
    g.shadowColor = "rgba(137,194,217,0.45)"; g.shadowBlur = 30;
    tracked(g, COPY.endA, W / 2, y, 16, "center");
    g.fillStyle = "rgba(207,233,255,0.82)";
    tracked(g, COPY.endB, W / 2, y + 76, 16, "center");
    g.shadowBlur = 0;
    g.fillStyle = "rgba(128,144,160,0.75)"; g.font = "300 19px " + FONT;
    tracked(g, "熱力學第二定律 · 孤立系統的熵永不減少", W / 2, H - 128, 5, "center");
    return c;
  }

  /* ------------------------------------------------------------
     17. 視窗調整與主循環
     ------------------------------------------------------------ */
  function onResize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    const dpr = currentDPR();
    renderer.setPixelRatio(dpr);
    renderer.setSize(innerWidth, innerHeight);
    U.uPixelRatio.value = dpr;
  }
  addEventListener("resize", onResize);
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); fatal("繪圖上下文遺失，請重新整理頁面。"); });

  const clock = new THREE.Clock();
  const camState = { dist: P.dist, az: 0, el: 0.08 };
  const _repel = new THREE.Vector3();
  const _bgCol = new THREE.Color();
  const _bgA = new THREE.Color("#050a11");
  const _bgB = new THREE.Color("#4f5d6c");
  let frameAvg = 16, lastAdjust = performance.now(), hidden = false, crashed = false;
  document.addEventListener("visibilitychange", () => { hidden = document.hidden; });

  function frame() {
    requestAnimationFrame(frame);
    if (crashed || hidden) { clock.getDelta(); return; }
    try {
      const raw = clock.getDelta();
      const dt = Math.min(raw, 0.05);
      const now = performance.now();
      const t0 = now;

      U.uTime.value += dt * P.timeScale;
      const t = U.uTime.value;

      U.uLightDirA.value.set(Math.sin(t * 0.14) * 0.65, 0.72, Math.cos(t * 0.14) * 0.65).normalize();
      U.uLightDirB.value.set(Math.cos(t * 0.11 + 2.1) * 0.75, 0.25, Math.sin(t * 0.11 + 2.1) * 0.75).normalize();

      camState.dist += (P.dist - camState.dist) * 0.06;
      camState.az += (P.azimuth * Math.PI / 180 - camState.az) * 0.07;
      camState.el += (P.elevation * Math.PI / 180 - camState.el) * 0.07;
      const dAmp = (P.drift && !reduced) ? 1 : 0;
      const az = camState.az + Math.sin(t * 0.08) * 0.06 * dAmp;
      const el = camState.el + Math.cos(t * 0.06) * 0.03 * dAmp;
      const ce = Math.cos(el);
      camera.position.set(Math.sin(az) * ce * camState.dist, Math.sin(el) * camState.dist, Math.cos(az) * ce * camState.dist);
      camera.lookAt(0, -0.35, 0);

      _bgCol.copy(_bgA).lerp(_bgB, Math.pow(S.dispersion, 1.15) * 0.78);
      renderer.setClearColor(_bgCol, 1);
      sceneFog.color.copy(fogColorA).lerp(fogColorB, S.dispersion * 0.85);
      sceneFog.density = 0.036 + S.dispersion * 0.042;

      fogLayers.forEach((m, i) => {
        m.position.x = Math.sin(t * 0.05 + i * 1.4) * 1.4;
        m.position.y = Math.cos(t * 0.04 + i * 1.1) * 0.7;
        m.rotation.y = m.userData.baseRotY + az * 0.18;
      });

      updateRay();
      mouseSmooth.lerp(mouseWorld, 0.12);
      U.uMouseWorld.value.copy(mouseSmooth);
      const strengthTarget = (pointerActive && S.phase !== "card") ? 1 : 0;
      U.uMouseStrength.value += (strengthTarget - U.uMouseStrength.value) * 0.07;
      U.uRippleTime.value += dt;

      const idleSec = (now - S.lastInput) / 1000;

      if (S.phase === "dream" && S.pointerDown && !S.orbiting) {
        if (!S.holding && now - S.downAt > 210 && S.holdTarget) {
          S.holding = true; S.holdStart = now;
        }
        if (S.holding && S.holdTarget) {
          if (mouseSmooth.distanceTo(S.holdTarget.group.position) > 3.6) {
            const d = (now - S.holdStart) / 1000;
            if (d > S.session.longestHold) S.session.longestHold = d;
            S.holdStart = 0; S.holding = false; S.holdTarget = null;
          } else {
            const un = S.holdTarget.mat.uniforms;
            un.uDissolve.value = Math.max(0, un.uDissolve.value - dt * 0.28);
            S.holdTarget.age = Math.max(0.35, S.holdTarget.age - dt * 0.85);
            S.dispersion = Math.min(1, S.dispersion + dt * 0.024);
            S.coherence = Math.max(0, S.coherence - dt * 0.010);
            once("firstHold", COPY.firstHold);
            if (Math.random() < dt * 7) {
              burst(S.holdTarget.group.position, 1, 0.24, 1.1);
              ripple(mouseSmooth, 0.45);
            }
          }
        }
        const step = mouseWorld.distanceTo(lastTrail);
        if (step > 0.14) {
          lastTrail.copy(mouseWorld);
          S.session.walk += step;
          pushTrail(mouseWorld);
          S.dispersion = Math.min(1, S.dispersion + 0.0007);
          S.coherence = Math.max(0, S.coherence - 0.0003);
          once("firstTrail", COPY.firstTrail);
          emit(mouseWorld.x, mouseWorld.y, mouseWorld.z,
            (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16 + 0.05, (Math.random() - 0.5) * 0.16,
            (1.0 + Math.random() * 0.8) * (idleSec > 6 ? 0.5 : 1.0),
            0.75 + Math.random() * 0.25, 0.8 + Math.random() * 0.7);
        }
      }
      updateTrail(dt, idleSec);

      for (let i = crystals.length - 1; i >= 0; i--) {
        const c = crystals[i];
        c.age += dt;
        const appear = Math.min(c.age / 0.42, 1);
        const un = c.mat.uniforms;
        un.uAppear.value = appear;
        const pop = (0.72 + 0.28 * (1 - Math.pow(1 - appear, 3))) * P.crystalScale;
        c.group.scale.setScalar(pop);

        if (U.uMouseStrength.value > 0.05 && !(S.holding && S.holdTarget === c)) {
          _repel.subVectors(c.group.position, mouseSmooth);
          const d = _repel.length();
          if (d > 0.05 && d < 3.6) {
            const push = (1 - d / 3.6) * 0.8 * U.uMouseStrength.value * dt;
            c.vel.addScaledVector(_repel.normalize(), push);
          }
        }
        c.vel.multiplyScalar(0.985);
        c.group.position.addScaledVector(c.vel, dt * (1.0 + S.dispersion * 0.6));
        c.group.rotation.x += c.rot.x * dt;
        c.group.rotation.y += c.rot.y * dt;
        c.group.rotation.z += c.rot.z * dt;
        c.halo.position.copy(c.group.position);

        const held = (S.holding && S.holdTarget === c) ? 1 : 0;
        c.held += (held - c.held) * 0.09;
        un.uHold.value = c.held;

        if (c.force) c.age += dt * 4.5;
        if (c.age > c.hold && !(S.holding && S.holdTarget === c)) {
          const k = (c.age - c.hold) / c.diss;
          const s = Math.min(Math.max(k, 0), 1);
          un.uDissolve.value = s * s * (3 - 2 * s);
          if (k >= 1) { Sound.dissolve(); Sound.iceCrack(0.5); removeCrystal(i, true); continue; }
        }

        const dis = un.uDissolve.value;
        c.vis = appear * (1 - dis);
        c.halo.scale.setScalar(c.r * 5.2 * pop * (0.85 + c.held * 0.35));
        c.halo.material.opacity = c.vis * (0.14 + c.held * 0.12) * (1 - S.dispersion * 0.55);
      }

      updateLinks();
      updateSparks(dt, idleSec);

      if (S.phase === "dream") {
        S.dispersion = Math.min(1, S.dispersion + dt * 0.0018);
        S.coherence = Math.max(0, S.coherence - dt * 0.0006);
        if (idleSec > 45 && S.interacted) once("idle", COPY.idle);
        if (idleSec >= 180) beginEnding("silence");
        if (S.dispersion > 0.36 && S.interacted) once("mid", COPY.mid);
        if (S.dispersion > 0.62 && S.interacted) once("late", COPY.late);
        if (S.dispersion > 0.84) once("almost", COPY.almost);
        if (S.dispersion >= 1 || S.coherence <= 0) beginEnding("spent");
      } else if (S.phase === "ending") {
        S.dispersion = Math.min(1, S.dispersion + dt * 0.18);
      }
      U.uDispersion.value = S.dispersion;
      U.uCoherence.value = S.coherence;
      Sound.update(S.dispersion, S.holding);

      if (!isTouch && cursorEl) {
        cursorX += (clientX - cursorX) * 0.28;
        cursorY += (clientY - cursorY) * 0.28;
        cursorEl.style.transform = "translate3d(" + cursorX + "px," + cursorY + "px,0)";
      }

      renderer.render(scene, camera);

      const ms = performance.now() - t0;
      frameAvg += (ms - frameAvg) * 0.05;
      if (now - lastAdjust > 3200) {
        if (frameAvg > 32 && P.quality !== "low") {
          P.quality = P.quality === "high" ? "mid" : "low";
          applyParams(); onResize();
          frameAvg = 16;
        }
        lastAdjust = now;
      }
    } catch (err) {
      crashed = true;
      console.error("[熵夢]", err);
      fatal("渲染中斷：" + (err && err.message ? err.message : String(err)));
    }
  }

  if (hintEl) hintEl.textContent = HINT_PLAY;
  onResize();
  frame();
})();