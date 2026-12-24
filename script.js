(() => {
  "use strict";

  /* ------------------------------------------------------------
     0. DOM：只取 HTML 既有元素，缺的一律由 JS 建立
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
     1. 注入樣式（本檔自帶，不动 style.css）
     ------------------------------------------------------------ */
  (function injectStyles() {
    const css = `
#grain{position:fixed;inset:-70px;z-index:12;pointer-events:none;opacity:.055;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/></filter><rect width='180' height='180' filter='url(%23n)'/></svg>");
  animation:ed-grain 1.1s steps(4) infinite;}
@keyframes ed-grain{0%{transform:translate(0,0)}25%{transform:translate(-14px,8px)}50%{transform:translate(9px,-11px)}75%{transform:translate(-7px,-6px)}100%{transform:translate(0,0)}}
#vignette{position:fixed;inset:0;z-index:11;pointer-events:none;
  background:radial-gradient(122% 100% at 50% 46%,rgba(4,8,14,0) 40%,rgba(4,8,14,.34) 76%,rgba(4,8,14,.72) 100%);}

#words{position:fixed;inset:0;z-index:24;pointer-events:none;overflow:hidden;}
.risen{position:absolute;transform:translate(-50%,-50%);font-size:.94rem;font-weight:200;
  letter-spacing:.42em;text-indent:.42em;color:rgba(207,233,255,.8);white-space:nowrap;
  text-shadow:0 0 22px rgba(137,194,217,.6);animation:ed-rise 4.6s cubic-bezier(.22,.61,.36,1) forwards;}
@keyframes ed-rise{
  0%{opacity:0;filter:blur(6px);transform:translate(-50%,-50%) scale(.9)}
  22%{opacity:.9;filter:blur(0);transform:translate(-50%,-64%) scale(1)}
  70%{opacity:.5;filter:blur(1px);transform:translate(-50%,-108%) scale(1.02)}
  100%{opacity:0;filter:blur(7px);transform:translate(-50%,-160%) scale(1.06)}}

.sub-lede{margin-top:16px;font-size:.8rem;letter-spacing:.2em;line-height:2.1;color:rgba(137,194,217,.74);max-width:24em;}
#lastCard{margin-top:18px;padding:9px 18px;background:transparent;border:1px solid rgba(137,194,217,.22);
  border-radius:2px;color:rgba(207,233,255,.82);font-family:inherit;font-weight:300;font-size:.68rem;
  letter-spacing:.26em;cursor:pointer;transition:border-color .4s,color .4s,background .4s;}
#lastCard:hover,#lastCard:focus-visible{border-color:rgba(137,194,217,.5);color:#f0f8ff;background:rgba(14,32,48,.5);outline:none;}

#rail{position:fixed;z-index:44;left:calc(20px + env(safe-area-inset-left));
  top:calc(74px + env(safe-area-inset-top));width:238px;
  max-height:calc(100vh - 148px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
  display:flex;flex-direction:column;
  background:linear-gradient(165deg,rgba(11,26,40,.74),rgba(5,12,20,.84));
  border:1px solid rgba(137,194,217,.22);
  backdrop-filter:blur(13px);-webkit-backdrop-filter:blur(13px);
  box-shadow:0 24px 60px rgba(0,0,0,.5),inset 0 0 44px rgba(36,66,94,.2);
  transition:opacity .7s,transform .7s;}
body.hud-hidden #rail,body.card-open #rail{opacity:0;pointer-events:none;transform:translateX(-14px);}
.rail-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:13px 14px 11px;border-bottom:1px solid rgba(137,194,217,.22);}
.rail-title{font-size:.74rem;letter-spacing:.4em;color:rgba(240,248,255,.88);}
.rail-sub{font-family:"Cormorant Garamond",serif;font-style:italic;font-size:.6rem;letter-spacing:.16em;color:rgba(137,194,217,.6);}
.readouts{padding:12px 14px 10px;border-bottom:1px solid rgba(137,194,217,.22);display:flex;flex-direction:column;gap:9px;}
.ro{display:grid;grid-template-columns:1fr auto;gap:3px 8px;align-items:baseline;}
.ro-k{font-size:.63rem;letter-spacing:.26em;color:rgba(137,194,217,.8);}
.ro-v{font-family:"Cormorant Garamond",serif;font-size:.78rem;letter-spacing:.1em;color:#5ec8e0;}
.bar{grid-column:1/3;display:block;height:2px;background:rgba(137,194,217,.16);overflow:hidden;}
.bar b{display:block;height:100%;width:0%;background:linear-gradient(90deg,#3d6480,#5ec8e0);transition:width .3s linear;}
.bar.coh b{background:linear-gradient(90deg,#24425e,#cfe9ff);}
.ro-mini{display:flex;justify-content:space-between;font-size:.6rem;letter-spacing:.16em;color:rgba(128,144,160,.92);}
.rail-body{padding:12px 14px 6px;overflow-y:auto;overflow-x:hidden;flex:1 1 auto;}
.ctrl{margin-bottom:13px;}
.ctrl-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px;}
.ctrl-label{font-size:.65rem;letter-spacing:.24em;color:rgba(207,233,255,.84);}
.ctrl-val{font-family:"Cormorant Garamond",serif;font-size:.68rem;color:rgba(137,194,217,.92);}
.ctrl-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:11px;}
#rail input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:14px;background:transparent;cursor:pointer;display:block;}
#rail input[type=range]::-webkit-slider-runnable-track{height:2px;background:linear-gradient(90deg,rgba(94,200,224,.55),rgba(137,194,217,.18));}
#rail input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:11px;height:11px;margin-top:-4.5px;border-radius:50%;background:#cfe9ff;border:1px solid rgba(4,8,14,.6);box-shadow:0 0 10px rgba(137,194,217,.85);transition:transform .2s;}
#rail input[type=range]:hover::-webkit-slider-thumb{transform:scale(1.25);}
#rail input[type=range]::-moz-range-track{height:2px;background:rgba(137,194,217,.22);}
#rail input[type=range]::-moz-range-progress{height:2px;background:rgba(94,200,224,.6);}
#rail input[type=range]::-moz-range-thumb{width:10px;height:10px;border-radius:50%;background:#cfe9ff;border:1px solid rgba(4,8,14,.6);box-shadow:0 0 10px rgba(137,194,217,.85);}
#rail input[type=range]:focus-visible{outline:none;}
.switch{position:relative;width:34px;height:16px;flex:0 0 auto;background:rgba(137,194,217,.14);border:1px solid rgba(137,194,217,.22);cursor:pointer;transition:background .3s,border-color .3s;}
.switch::after{content:"";position:absolute;top:1px;left:1px;width:12px;height:12px;background:rgba(128,144,160,.85);transition:transform .3s,background .3s,box-shadow .3s;}
.switch[aria-pressed="true"]{background:rgba(94,200,224,.22);border-color:rgba(94,200,224,.55);}
.switch[aria-pressed="true"]::after{transform:translateX(18px);background:#5ec8e0;box-shadow:0 0 10px rgba(94,200,224,.9);}
.switch:focus-visible{outline:1px solid rgba(137,194,217,.5);outline-offset:2px;}
#rail select{width:100%;padding:7px 9px;font-family:inherit;font-size:.66rem;letter-spacing:.2em;color:rgba(207,233,255,.78);background:rgba(6,16,26,.9);border:1px solid rgba(137,194,217,.22);border-radius:0;cursor:pointer;}
#rail select:focus-visible{outline:none;border-color:rgba(137,194,217,.5);}
.rail-actions{display:flex;gap:6px;padding:11px 14px 13px;border-top:1px solid rgba(137,194,217,.22);}
.rail-actions button{flex:1 1 auto;padding:9px 4px;font-family:inherit;font-weight:300;font-size:.63rem;letter-spacing:.16em;color:rgba(207,233,255,.78);background:rgba(10,24,38,.7);border:1px solid rgba(137,194,217,.22);cursor:pointer;transition:border-color .3s,color .3s,background .3s;}
.rail-actions button:hover,.rail-actions button:focus-visible{border-color:rgba(137,194,217,.5);color:#f0f8ff;background:rgba(20,46,68,.85);outline:none;}
.rail-actions button.accent{color:rgba(4,8,14,.92);background:linear-gradient(120deg,#89c2d9,#5ec8e0);border-color:transparent;font-weight:400;}
.rail-actions button.accent:hover{background:linear-gradient(120deg,#cfe9ff,#89c2d9);}
#rail *{scrollbar-width:thin;scrollbar-color:rgba(137,194,217,.45) rgba(8,20,32,.6);}
#rail ::-webkit-scrollbar{width:8px;}
#rail ::-webkit-scrollbar-track{background:rgba(8,20,32,.6);}
#rail ::-webkit-scrollbar-thumb{background:linear-gradient(#3d6480,#24425e);border:1px solid rgba(137,194,217,.18);}
#rail ::-webkit-scrollbar-thumb:hover{background:linear-gradient(#89c2d9,#3d6480);}

#card{position:fixed;z-index:65;inset:0;display:flex;align-items:center;justify-content:center;
  padding:calc(26px + env(safe-area-inset-top)) 20px calc(26px + env(safe-area-inset-bottom));
  background:radial-gradient(110% 80% at 62% 26%,rgba(18,40,60,.5) 0%,rgba(4,8,14,.9) 58%,rgba(4,8,14,.97) 100%);
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);animation:ed-fade 1.2s both;}
#card[hidden]{display:none;}
@keyframes ed-fade{from{opacity:0}to{opacity:1}}
.card-shell{width:min(560px,100%);max-height:100%;overflow-y:auto;display:flex;flex-direction:column;gap:20px;padding:2px;animation:ed-up 1.4s cubic-bezier(.22,.61,.36,1) both;}
@keyframes ed-up{from{opacity:0;transform:translateY(22px);filter:blur(8px)}to{opacity:1;transform:none;filter:blur(0)}}
.card-paper{position:relative;padding:38px 34px 30px;background:linear-gradient(158deg,rgba(16,36,54,.82),rgba(7,17,26,.9) 55%,rgba(4,8,14,.94));border:1px solid rgba(137,194,217,.22);box-shadow:0 30px 90px rgba(0,0,0,.6),inset 0 0 70px rgba(36,66,94,.28);}
.card-paper::after{content:"";position:absolute;inset:8px;border:1px solid rgba(137,194,217,.1);pointer-events:none;}
.card-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;}
.card-mark{font-size:.86rem;letter-spacing:.5em;color:rgba(240,248,255,.86);}
.card-latin{font-family:"Cormorant Garamond",serif;font-style:italic;font-size:.68rem;letter-spacing:.26em;color:rgba(137,194,217,.6);}
.card-rule{height:1px;margin:22px 0 24px;background:linear-gradient(to right,transparent,rgba(137,194,217,.45),transparent);}
.card-index{font-size:.66rem;letter-spacing:.36em;color:rgba(128,144,160,.9);margin-bottom:20px;}
.card-metrics{display:flex;flex-direction:column;gap:11px;margin-bottom:26px;}
.card-metrics p{font-size:.86rem;line-height:2;letter-spacing:.14em;color:rgba(240,248,255,.86);}
.card-metrics b{font-weight:400;color:#5ec8e0;padding:0 .18em;}
.card-label{font-size:.62rem;letter-spacing:.32em;color:rgba(137,194,217,.64);margin-bottom:12px;}
.card-words{font-size:1.16rem;font-weight:200;letter-spacing:.3em;line-height:2;color:rgba(207,233,255,.95);text-shadow:0 0 24px rgba(137,194,217,.4);margin-bottom:26px;}
.card-line{font-size:.82rem;line-height:2.2;letter-spacing:.18em;color:rgba(137,194,217,.8);padding-left:14px;border-left:1px solid rgba(137,194,217,.28);margin-bottom:30px;}
.card-close p{font-size:1.12rem;font-weight:300;letter-spacing:.36em;text-indent:.36em;line-height:2.1;color:#f0f8ff;text-shadow:0 0 30px rgba(137,194,217,.4);}
.card-close p:last-child{color:rgba(207,233,255,.82);}
.card-foot{margin-top:26px;font-size:.58rem;letter-spacing:.24em;color:rgba(128,144,160,.75);}
.card-actions{display:flex;gap:10px;flex-wrap:wrap;}
.card-actions button{flex:1 1 auto;min-width:118px;padding:13px 16px;font-family:inherit;font-weight:300;font-size:.72rem;letter-spacing:.26em;color:rgba(207,233,255,.78);background:rgba(10,24,38,.7);border:1px solid rgba(137,194,217,.22);border-radius:2px;cursor:pointer;transition:border-color .35s,color .35s,background .35s,transform .35s;}
.card-actions button:hover,.card-actions button:focus-visible{border-color:rgba(137,194,217,.5);color:#f0f8ff;background:rgba(20,46,68,.8);transform:translateY(-1px);outline:none;}
.card-actions button.primary{color:rgba(4,8,14,.92);background:linear-gradient(120deg,#89c2d9,#5ec8e0);border-color:transparent;font-weight:400;}
.card-actions button.primary:hover{background:linear-gradient(120deg,#cfe9ff,#89c2d9);}
.card-actions button.done{border-color:rgba(94,200,224,.7);color:#5ec8e0;}
.card-tip{text-align:center;font-size:.64rem;letter-spacing:.24em;color:rgba(128,144,160,.85);}
.card-shell{scrollbar-width:thin;scrollbar-color:rgba(137,194,217,.45) rgba(8,20,32,.6);}
.card-shell::-webkit-scrollbar{width:8px;}
.card-shell::-webkit-scrollbar-track{background:rgba(8,20,32,.6);}
.card-shell::-webkit-scrollbar-thumb{background:linear-gradient(#3d6480,#24425e);}
.card-shell::-webkit-scrollbar-thumb:hover{background:linear-gradient(#89c2d9,#3d6480);}
body.card-open #hud,body.card-open #cursor{opacity:0;}
body.orbiting #cursor::before{border-style:dashed;transform:scale(1.2);}

@media (max-width:860px){
  #hud{inset:calc(66px + env(safe-area-inset-top)) 0 auto 0;padding:0 20px;}
  #title{padding-bottom:36vh;}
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
     2. 由 JS 建立的附加 DOM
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

  /* 殘句卡 */
  const cardEl = mk("section", "", body);
  cardEl.id = "card"; cardEl.hidden = true;
  cardEl.setAttribute("role", "dialog");
  cardEl.setAttribute("aria-modal", "true");
  cardEl.setAttribute("aria-label", "夢的殘句");
  cardEl.innerHTML =
    '<div class="card-shell"><article class="card-paper">' +
    '<div class="card-head"><span class="card-mark">熵夢</span><span class="card-latin">Entropy&nbsp;Dream</span></div>' +
    '<div class="card-rule"></div>' +
    '<p class="card-index" id="cardIndex"></p>' +
    '<div class="card-metrics" id="cardMetrics"></div>' +
    '<p class="card-label">散開的時候，它們留下這些字</p>' +
    '<p class="card-words" id="cardWords"></p>' +
    '<p class="card-line" id="cardLine"></p>' +
    '<div class="card-close"><p>沒有什麼壞掉了。</p><p>只是不再有差別。</p></div>' +
    '<p class="card-foot">熱力學第二定律 · 孤立系統的熵永不減少</p>' +
    '</article><div class="card-actions">' +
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
  const HINT_PLAY = "左鍵撥霧 · 點擊凝聚 · 長按維持 · 右鍵轉視角 · 滾輪深淺";

  /* ------------------------------------------------------------
     4. 色板與參數
     ------------------------------------------------------------ */
  const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
  const PAL = {
    abyss: lin("#04080e"), deep: lin("#0b1a28"), mist: lin("#24425e"),
    ice: lin("#89c2d9"), halo: lin("#cfe9ff"), silver: lin("#f0f8ff"),
    end: lin("#8090a0"), frost: lin("#5ec8e0")
  };
  const isTouch = matchMedia("(hover:none)").matches;
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const STORE = "entropy-dream-v3";

  const DEFAULTS = {
    density: 1.0, flow: 1.0, warp: 1.0, shaft: 0.0, glow: 0.0, veil: 1.0, hue: 0.0,
    motes: isTouch ? 520 : 950, crystalScale: 1.0, timeScale: 1.0,
    dist: 10, azimuth: 0, elevation: 0, drift: true, guides: false, quality: "high"
  };
  const P = Object.assign({}, DEFAULTS);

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
     5. 渲染器（單 pass，無 RenderTarget）
     ------------------------------------------------------------ */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch (err) { fatal("WebGL 初始化失敗：" + err.message); return; }
  if (!renderer.getContext()) { fatal("無法取得 WebGL 上下文。"); return; }

  const QUALITY = { high: { dpr: 1.5, detail: 2 }, mid: { dpr: 1.2, detail: 1 }, low: { dpr: 1.0, detail: 0 } };
  let dprCap = QUALITY[P.quality].dpr;
  function currentDPR() { return Math.min(window.devicePixelRatio || 1, isTouch ? Math.min(dprCap, 1.25) : dprCap); }

  renderer.setPixelRatio(currentDPR());
  renderer.setSize(innerWidth, innerHeight);
  renderer.setClearColor(new THREE.Color("#04080e"), 1);
  renderer.outputEncoding = THREE.LinearEncoding;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 140);
  camera.position.set(0, 0, 10);
  scene.add(camera);

  const LIGHT_WORLD = new THREE.Vector3(3.4, 3.8, -13.0);
  const U = {
    uTime: { value: 0 }, uDispersion: { value: S.dispersion }, uCoherence: { value: S.coherence },
    uAspect: { value: innerWidth / innerHeight },
    uTanHalf: { value: Math.tan(camera.fov * Math.PI / 360) },
    uResolution: { value: new THREE.Vector2(innerWidth, innerHeight) },
    uPixelRatio: { value: currentDPR() },
    uDensity: { value: P.density }, uFlow: { value: P.flow }, uWarp: { value: P.warp },
    uShaft: { value: P.shaft }, uGlow: { value: P.glow }, uHue: { value: P.hue },
    uVeil: { value: P.veil }, uDetail: { value: QUALITY[P.quality].detail },
    uExposure: { value: 1.5 },
    uCamPos: { value: new THREE.Vector3() },
    uCamRight: { value: new THREE.Vector3(1, 0, 0) },
    uCamUp: { value: new THREE.Vector3(0, 1, 0) },
    uCamFwd: { value: new THREE.Vector3(0, 0, -1) },
    uMouseUV: { value: new THREE.Vector2(0.5, 0.5) },
    uMouseWorld: { value: new THREE.Vector3() },
    uMouseStrength: { value: 0 },
    uLightScreen: { value: new THREE.Vector2(0.62, 0.68) },
    uCrystalScreen: { value: new THREE.Vector2(0.5, 0.5) },
    uCrystalGlow: { value: 0 },
    uRipplePos: { value: new THREE.Vector2(0.5, 0.5) },
    uRippleTime: { value: 10 }, uRippleAmp: { value: 0 }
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
  const VERT_UV = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }";

  /* ------------------------------------------------------------
     7. 寒霧（相機子物件，永遠填滿視錐）
     ------------------------------------------------------------ */
  const fogMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: false,
    uniforms: Object.assign(share([
      "uTime", "uDispersion", "uAspect", "uTanHalf", "uDensity", "uFlow", "uWarp", "uShaft",
      "uGlow", "uHue", "uDetail", "uExposure", "uMouseUV", "uMouseStrength", "uLightScreen",
      "uCrystalScreen", "uCrystalGlow", "uRipplePos", "uRippleTime", "uRippleAmp",
      "uCamPos", "uCamRight", "uCamUp", "uCamFwd"
    ]), {
      cAbyss: { value: PAL.abyss }, cDeep: { value: PAL.deep }, cMist: { value: PAL.mist },
      cIce: { value: PAL.ice }, cHalo: { value: PAL.halo }, cEnd: { value: PAL.end }, cFrost: { value: PAL.frost }
    }),
    vertexShader: VERT_UV,
    fragmentShader: `
precision highp float;
varying vec2 vUv;
${GLSL}
uniform float uTime,uDispersion,uAspect,uTanHalf,uDensity,uFlow,uWarp,uShaft,uGlow,uHue,uDetail,uExposure;
uniform float uMouseStrength,uCrystalGlow,uRippleTime,uRippleAmp;
uniform vec2 uMouseUV,uLightScreen,uCrystalScreen,uRipplePos;
uniform vec3 uCamPos,uCamRight,uCamUp,uCamFwd;
uniform vec3 cAbyss,cDeep,cMist,cIce,cHalo,cEnd,cFrost;

vec2 layer(vec2 p, float t){
  vec2 w = vec2(
    fbm2(p*0.62 + vec2(t*0.021,-t*0.013)),
    fbm2(p*0.62 + vec2(4.7,1.9) + vec2(-t*0.017,t*0.011))
  ) - 0.5;
  float body = fbm3(p + uWarp*0.92*w);
  return vec2(smoothstep(0.34, 0.72, body), smoothstep(0.54, 0.90, body));
}

void main(){
  vec2 av = vec2(uAspect, 1.0);
  vec2 ndc = (vUv - 0.5) * 2.0;
  vec3 rd = normalize(uCamFwd + uCamRight*ndc.x*uTanHalf*uAspect + uCamUp*ndc.y*uTanHalf);
  vec2 sph = vec2(atan(rd.x, -rd.z), asin(clamp(rd.y, -1.0, 1.0)));

  vec2 p = (vUv - 0.5) * av;
  vec2 m = (uMouseUV - 0.5) * av;
  vec2 l = (uLightScreen - 0.5) * av;
  float t = uTime * uFlow;

  vec2 toM = p - m;
  float mDist = length(toM);
  float mInfl = exp(-mDist*mDist*5.0) * uMouseStrength;
  vec2 pd = p;
  if (mDist > 0.0001){
    vec2 dir = toM / mDist;
    pd -= (dir*0.115 - vec2(-dir.y, dir.x)*0.05) * mInfl;
  }

  vec2 base = sph*2.2 + uCamPos.xy*0.05 + pd*0.55;
  vec2 toL = l - p;
  float lDist = length(toL);
  vec2 lDir = toL / max(lDist, 0.0001);

  vec2 A = layer(base*1.05 + vec2(t*0.010,-t*0.005), t*0.55);
  vec2 B = layer(base*1.95 + vec2(-t*0.016,t*0.010) + vec2(3.7,-2.1), t*0.90);
  vec2 C = vec2(0.0);
  if (uDetail > 1.5){
    C = layer(base*3.40 + vec2(t*0.024,t*0.014) + vec2(-5.2,1.3), t*1.30);
  }

  float dFar  = clamp(A.x*uDensity, 0.0, 1.2);
  float dMid  = clamp(B.x*uDensity, 0.0, 1.2);
  float dNear = clamp(C.x*uDensity*0.7, 0.0, 1.0);

  float sFar = smoothstep(0.34, 0.72, fbm2(base*1.05 + lDir*0.15));
  float sMid = smoothstep(0.34, 0.72, fbm2(base*1.95 + lDir*0.11));
  float litFar = clamp(0.50 + (A.x - sFar)*1.15, 0.0, 1.0);
  float litMid = clamp(0.50 + (B.x - sMid)*1.25, 0.0, 1.0);

  float clearing = mInfl * 0.66;
  dFar *= (1.0 - clearing*0.55);
  dMid *= (1.0 - clearing*0.85);

  float core = exp(-lDist*lDist*17.0);
  float halo = exp(-lDist*lDist*5.0);
  float wide = exp(-lDist*lDist*1.2);

  vec3 deepTint = mix(cDeep, cDeep*vec3(0.86,0.98,1.10), uHue);
  vec3 mistTint = mix(cMist, cMist*vec3(0.80,1.02,1.16), uHue);
  vec3 iceTint  = mix(cIce,  cFrost, uHue*0.65);

  vec3 col = mix(cAbyss, deepTint, smoothstep(0.0,1.0,vUv.y)*0.88);
  col += cHalo*(core*0.20 + halo*0.09)*uGlow + iceTint*wide*0.042*uGlow;

  if (uDetail > 0.5){
    float ang = atan(toL.y, toL.x);
    float streak = smoothstep(0.40, 0.96, fbm3(vec2(ang*3.4, lDist*1.5 - t*0.035)));
    float shaft = streak * exp(-lDist*1.85) * (1.0 - clamp(dMid,0.0,1.0)*0.5);
    col += cHalo * shaft * uShaft * 0.46 * (1.0 - uDispersion*0.7);
  }

  vec3 farCol = mix(deepTint*0.88, mistTint*1.18, litFar)
              + cHalo*(halo*0.15 + core*0.09)*litFar*uGlow + iceTint*A.y*0.07;
  col = mix(col, farCol, clamp(dFar,0.0,1.0)*0.68);

  vec3 midCol = mix(deepTint*0.95, mix(mistTint, iceTint, 0.48), litMid)
              + cHalo*(halo*0.19 + core*0.11)*litMid*uGlow + cHalo*B.y*0.10;
  col = mix(col, midCol, clamp(dMid,0.0,1.0)*0.50);

  if (uDetail > 1.5){
    col = mix(col, mix(mistTint, cHalo, C.y*0.6), dNear*0.20);
  }

  col += iceTint*(halo*0.05 + wide*0.02)*(0.35 + dFar*0.45 + dMid*0.55)*uGlow;

  float rim = exp(-pow((mDist-0.25)*7.5, 2.0)) * uMouseStrength;
  col += cHalo * rim * 0.14 * (0.35 + dMid*0.9) * uGlow;
  col += iceTint * exp(-mDist*mDist*5.0) * uMouseStrength * (0.05 + dMid*0.13) * uGlow;

  vec2 rp = (uRipplePos - 0.5) * av;
  float rDist = length(p - rp);
  float ring = exp(-pow((rDist - uRippleTime*0.42)*17.0, 2.0)) * exp(-uRippleTime*1.5);
  col += cHalo * ring * uRippleAmp * 0.26 * (1.0 - uDispersion*0.55) * uGlow;

  vec2 cp = (uCrystalScreen - 0.5) * av;
  float cDist = length(p - cp);
  col += cFrost * exp(-cDist*cDist*11.0) * uCrystalGlow * (0.05 + dMid*0.10) * uGlow;

  vec3 heatDeath = cEnd * mix(0.30, 0.36, vUv.y*0.6 + 0.2);
  col = mix(col, heatDeath, smoothstep(0.0,1.0,uDispersion)*0.90);

  gl_FragColor = vec4(tone(col, uExposure), 1.0);
}`
  });
  const backFog = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fogMat);
  backFog.position.z = -8;
  backFog.renderOrder = -10;
  backFog.frustumCulled = false;
  camera.add(backFog);

  /* 前景薄霧 */
  const veilMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: Object.assign(share(["uTime", "uDispersion", "uAspect", "uMouseUV", "uMouseStrength", "uVeil", "uHue", "uExposure", "uFlow"]), {
      cMist: { value: PAL.mist }, cHalo: { value: PAL.halo }, cEnd: { value: PAL.end }
    }),
    vertexShader: VERT_UV,
    fragmentShader: `
precision highp float;
varying vec2 vUv;
${GLSL}
uniform float uTime,uDispersion,uAspect,uMouseStrength,uVeil,uHue,uExposure,uFlow;
uniform vec2 uMouseUV;
uniform vec3 cMist,cHalo,cEnd;
void main(){
  vec2 p = (vUv-0.5)*vec2(uAspect,1.0);
  vec2 m = (uMouseUV-0.5)*vec2(uAspect,1.0);
  float clear = exp(-dot(p-m,p-m)*6.0)*uMouseStrength;
  float t = uTime*uFlow;
  vec2 q = p*1.55 + vec2(t*0.020,-t*0.010);
  vec2 w = vec2(fbm2(q), fbm2(q+vec2(4.1,2.7))) - 0.5;
  float f = fbm3(q + 0.85*w + vec2(t*0.012, 0.0));
  float mist = smoothstep(0.44,0.88,f)*(1.0-clear*0.85);
  float wisp = smoothstep(0.60,0.94,f);
  vec3 col = mix(mix(cMist, cMist*vec3(0.82,1.0,1.14), uHue), cHalo, wisp*0.34);
  col = mix(col, cEnd, uDispersion*0.72);
  float a = mist*(0.10 + uDispersion*0.20)*uVeil;
  gl_FragColor = vec4(tone(col, uExposure), clamp(a, 0.0, 0.26));
}`
  });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), veilMat);
  veil.position.z = -3.4;
  veil.renderOrder = 30;
  veil.frustumCulled = false;
  camera.add(veil);

  function fitCameraPlanes() {
    const tan = Math.tan(camera.fov * Math.PI / 360);
    const h1 = 2 * tan * 8, h2 = 2 * tan * 3.4;
    backFog.geometry.dispose();
    backFog.geometry = new THREE.PlaneGeometry(h1 * camera.aspect * 1.25, h1 * 1.25);
    veil.geometry.dispose();
    veil.geometry = new THREE.PlaneGeometry(h2 * camera.aspect * 1.3, h2 * 1.3);
  }
  fitCameraPlanes();

  /* ------------------------------------------------------------
     8. 遠處冷光源（additive sprite）與座標導引
     ------------------------------------------------------------ */
  const haloTex = (function () {
    const s = 128, c = document.createElement("canvas");
    c.width = c.height = s;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0.00, "rgba(226,244,255,0.95)");
    grd.addColorStop(0.22, "rgba(160,208,232,0.42)");
    grd.addColorStop(0.55, "rgba(110,168,200,0.13)");
    grd.addColorStop(1.00, "rgba(110,168,200,0)");
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    const t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  })();

  const coreSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTex, color: 0xcfe9ff, transparent: true, depthWrite: false, depthTest: false,
    blending: THREE.AdditiveBlending, opacity: 0.55
  }));
  coreSprite.position.copy(LIGHT_WORLD);
  coreSprite.scale.setScalar(13);
  coreSprite.renderOrder = -5;
  scene.add(coreSprite);

  const guides = new THREE.Group();
  guides.visible = false;
  guides.renderOrder = 1;
  {
    const grid = new THREE.GridHelper(24, 24, 0x3d6480, 0x1b3348);
    grid.rotation.x = Math.PI / 2;
    grid.material.transparent = true;
    grid.material.opacity = 0.16;
    grid.material.depthWrite = false;
    guides.add(grid);
    const ringGeo = new THREE.RingGeometry(5.9, 6.0, 96);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
      color: 0x5ec8e0, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false
    }));
    guides.add(ring);
  }
  scene.add(guides);

  /* ------------------------------------------------------------
     9. 浮游光塵
     ------------------------------------------------------------ */
  const MOTE_MAX = 1600;
  const moteGeo = new THREE.BufferGeometry();
  {
    const pos = new Float32Array(MOTE_MAX * 3), seed = new Float32Array(MOTE_MAX);
    for (let i = 0; i < MOTE_MAX; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 22;
      pos[i * 3 + 2] = -15 + Math.random() * 20;
      seed[i] = Math.random();
    }
    moteGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    moteGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  }
  moteGeo.setDrawRange(0, P.motes);
  const moteMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: Object.assign(share(["uTime", "uDispersion", "uPixelRatio", "uMouseWorld", "uMouseStrength", "uGlow"]), {
      cIce: { value: PAL.ice }, cSilver: { value: PAL.silver }
    }),
    vertexShader: `
attribute float aSeed;
uniform float uTime,uPixelRatio,uDispersion,uMouseStrength;
uniform vec3 uMouseWorld;
varying float vTw; varying float vNear;
void main(){
  vec3 p = position;
  p.x += sin(uTime*0.11 + aSeed*6.28)*0.9;
  p.y += cos(uTime*0.08 + aSeed*9.42)*0.7;
  p.z += sin(uTime*0.06 + aSeed*3.14)*0.6;
  vec4 mv = modelViewMatrix * vec4(p,1.0);
  gl_Position = projectionMatrix * mv;
  vTw = 0.45 + 0.55*sin(uTime*0.7 + aSeed*24.0);
  vec3 d = p - uMouseWorld;
  vNear = uMouseStrength * exp(-dot(d,d)*0.05);
  float s = (0.9 + aSeed*1.6) * (1.0 - uDispersion*0.55);
  gl_PointSize = clamp(s*uPixelRatio*(150.0/max(-mv.z,0.1)), 1.0, 10.0*uPixelRatio);
}`,
    fragmentShader: `
precision highp float;
varying float vTw; varying float vNear;
uniform vec3 cIce,cSilver; uniform float uDispersion,uGlow;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5,0.03,d)*(0.14 + vTw*0.26 + vNear*0.6)*(1.0 - uDispersion*0.7);
  gl_FragColor = vec4(mix(cIce,cSilver,vNear*0.8)*(0.8 + vNear*1.6), a);
}`
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.renderOrder = 12; motes.frustumCulled = false;
  scene.add(motes);

  /* ------------------------------------------------------------
     10. 光屑與拖痕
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
    uniforms: Object.assign(share(["uPixelRatio", "uDispersion", "uGlow"]), { cIce: { value: PAL.ice }, cSilver: { value: PAL.silver } }),
    vertexShader: `
attribute float aLife; attribute float aTint; attribute float aSize;
uniform float uPixelRatio,uDispersion;
varying float vL; varying float vT;
void main(){
  vL = aLife; vT = aTint;
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  gl_Position = projectionMatrix * mv;
  float s = aSize*(0.30 + aLife*0.9)*(1.0 - uDispersion*0.45);
  gl_PointSize = clamp(s*uPixelRatio*(120.0/max(-mv.z,0.1)), 1.0, 14.0*uPixelRatio);
}`,
    fragmentShader: `
precision highp float;
varying float vL; varying float vT;
uniform vec3 cIce,cSilver; uniform float uGlow;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5,0.02,d)*smoothstep(0.0,0.22,vL)*vL;
  gl_FragColor = vec4(mix(cIce,cSilver,vT)*(0.5 + vL*0.8), a*0.55);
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
        Math.cos(b) * s * 0.7 + 0.12,
        Math.sin(b) * Math.sin(a) * s * 0.5,
        life * (0.6 + Math.random() * 0.7), Math.random() * 0.7, 0.9 + Math.random() * 1.4);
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
      sVel[i * 3 + 1] = sVel[i * 3 + 1] * 0.982 + 0.05 * dt;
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

  const TRAIL_MAX = 80;
  const trailPos = new Float32Array(TRAIL_MAX * 3), trailAge = new Float32Array(TRAIL_MAX);
  let trailLen = 0;
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute("position", new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute("aAge", new THREE.BufferAttribute(trailAge, 1));
  trailGeo.setDrawRange(0, 0);
  const trailMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: Object.assign(share(["uDispersion", "uGlow"]), { cIce: { value: PAL.ice }, cSilver: { value: PAL.silver } }),
    vertexShader: "attribute float aAge; varying float vAge; void main(){ vAge=aAge; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `
precision highp float;
varying float vAge; uniform float uDispersion,uGlow; uniform vec3 cIce,cSilver;
void main(){
  float life = clamp(1.0 - vAge, 0.0, 1.0);
  float a = life*life*(0.68 - uDispersion*0.42);
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(cIce,cSilver,life*0.75), a);
}`
  });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  trailLine.renderOrder = 13; trailLine.frustumCulled = false;
  scene.add(trailLine);

  function clearTrail() {
    trailLen = 0; trailAge.fill(1);
    trailGeo.setDrawRange(0, 0);
    trailGeo.attributes.aAge.needsUpdate = true;
  }
  function pushTrail(p) {
    if (trailLen < TRAIL_MAX) {
      const i = trailLen++;
      trailPos[i * 3] = p.x; trailPos[i * 3 + 1] = p.y; trailPos[i * 3 + 2] = p.z; trailAge[i] = 0;
    } else {
      for (let i = 0; i < TRAIL_MAX - 1; i++) {
        trailPos[i * 3] = trailPos[(i + 1) * 3];
        trailPos[i * 3 + 1] = trailPos[(i + 1) * 3 + 1];
        trailPos[i * 3 + 2] = trailPos[(i + 1) * 3 + 2];
        trailAge[i] = trailAge[i + 1];
      }
      const l = TRAIL_MAX - 1;
      trailPos[l * 3] = p.x; trailPos[l * 3 + 1] = p.y; trailPos[l * 3 + 2] = p.z; trailAge[l] = 0;
    }
    trailGeo.setDrawRange(0, trailLen);
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.aAge.needsUpdate = true;
  }
  function updateTrail(dt, idleSec) {
    if (!trailLen) return;
    const decay = (0.48 + S.dispersion * 0.35) * (idleSec > 6 ? 2.4 : 1.0);
    let gone = true;
    for (let i = 0; i < trailLen; i++) {
      trailAge[i] = Math.min(1, trailAge[i] + dt * decay);
      trailPos[i * 3 + 1] += dt * 0.04;
      if (trailAge[i] < 1) gone = false;
    }
    if (gone) clearTrail();
    else {
      trailGeo.attributes.position.needsUpdate = true;
      trailGeo.attributes.aAge.needsUpdate = true;
    }
  }
  function ripple(uv, amp) {
    U.uRipplePos.value.copy(uv);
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
     12. 冰晶（自帶光照，不依賴場景燈 / 環境貼圖）
     ------------------------------------------------------------ */
  const crystals = [];
  const crystalVS = `
varying vec3 vN; varying vec3 vW; varying vec3 vL;
uniform float uRadius;
varying float vR;
void main(){
  vL = position; vR = uRadius;
  vec4 wp = modelMatrix * vec4(position,1.0);
  vW = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
  const crystalFS = `
precision highp float;
${GLSL}
uniform float uTime,uDissolve,uAppear,uSeed,uDispersion,uHold,uExposure,uGlow;
uniform vec3 cIce,cEdge,cDeep,cHalo;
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
  float radial = clamp(length(vL)/max(vR,0.001), 0.0, 1.35);
  float fres = pow(1.0 - max(dot(N,V),0.0), 2.1);
  float n = ifbm(vL*2.6 + vec3(uSeed*3.1, uTime*0.14, uSeed));
  float field = radial*0.55 + fres*0.26 + n*0.56;
  float thr = mix(1.50, 0.04, uDissolve);
  if (field > thr) discard;
  float edge = smoothstep(thr-0.18, thr, field) * step(0.02, uDissolve);

  vec3 L1 = normalize(vec3(0.45,0.78,0.90));
  vec3 L2 = normalize(vec3(-0.70,-0.35,0.50));
  float diff = max(dot(N,L1),0.0);
  float back = max(dot(N,L2),0.0);
  float spec = pow(max(dot(N, normalize(L1+V)),0.0), 46.0);

  vec3 R = refract(-V, N, 0.74);
  vec3 env = mix(cDeep, cHalo, smoothstep(-0.5, 0.9, R.y));

  vec3 tint = mix(cIce, vec3(0.60,0.68,0.76), uDispersion*0.65);
  vec3 col = tint*(0.32 + diff*0.58 + back*0.24)
           + env*(0.30 + fres*0.45)*(0.70 + uHold*0.80)
           + cEdge*(fres*1.10 + spec*1.30 + edge*1.55 + uHold*0.35);

  float a = (0.42 + fres*0.52 + edge*0.45 + uHold*0.12) * uAppear;
  a *= (1.0 - uDissolve*0.25);
  gl_FragColor = vec4(tone(col, uExposure), clamp(a, 0.0, 0.96));
}`;

  function crystalGeometry(r) {
    const g = new THREE.IcosahedronGeometry(r, Math.random() < 0.62 ? 0 : 1);
    const p = g.attributes.position, map = new Map();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = x.toFixed(3) + "_" + y.toFixed(3) + "_" + z.toFixed(3);
      let f = map.get(k);
      if (f === undefined) { f = 0.76 + Math.random() * 0.46; map.set(k, f); }
      p.setXYZ(i, x * f, y * f, z * f);
    }
    g.computeVertexNormals();
    return g;
  }
  function spawnCrystal(pos) {
    if (S.phase !== "dream" || S.coherence <= 0.001) return null;
    if (crystals.length >= 22) removeCrystal(0, false);
    const r = (0.48 + Math.random() * 0.48) * (1 - S.dispersion * 0.32);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: Object.assign(share(["uTime", "uDispersion", "uExposure", "uGlow"]), {
        uDissolve: { value: 0 }, uAppear: { value: 0 }, uHold: { value: 0 },
        uSeed: { value: Math.random() * 100 }, uRadius: { value: r * 1.25 },
        cIce: { value: PAL.ice }, cEdge: { value: PAL.silver },
        cDeep: { value: PAL.deep }, cHalo: { value: PAL.halo }
      }),
      vertexShader: crystalVS, fragmentShader: crystalFS
    });
    const mesh = new THREE.Mesh(crystalGeometry(r), mat);
    mesh.position.set(pos.x, pos.y, (Math.random() - 0.5) * 1.3);
    mesh.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
    mesh.renderOrder = 4;
    scene.add(mesh);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex, color: 0x9fd8f0, transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending, opacity: 0
    }));
    halo.renderOrder = 3;
    halo.scale.setScalar(r * 7);
    halo.position.copy(mesh.position);
    scene.add(halo);

    const c = {
      mesh, halo, mat, r, age: 0,
      hold: (1.9 + Math.random() * 1.6) * (1 - S.dispersion * 0.35),
      diss: (3.8 + Math.random() * 2.2) * (1 - S.dispersion * 0.25),
      rot: new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.24),
      drift: 0.05 + Math.random() * 0.07, force: false, held: 0,
      word: COPY.words[(Math.random() * COPY.words.length) | 0]
    };
    crystals.push(c);
    S.session.shapes++;
    S.coherence = Math.max(0, S.coherence - 0.024);
    S.dispersion = Math.min(1, S.dispersion + 0.019);
    Sound.chime(); Sound.iceCrack(0.75);
    once("firstShape", COPY.firstShape);
    return c;
  }
  function removeCrystal(i, spark) {
    const c = crystals[i]; if (!c) return;
    if (spark) {
      burst(c.mesh.position, 22, 0.9, 2.1);
      if (S.phase === "dream") {
        riseWord(c.mesh.position, c.word);
        if (S.session.words.indexOf(c.word) < 0 && S.session.words.length < 8) S.session.words.push(c.word);
      }
    }
    if (S.holdTarget === c) { S.holdTarget = null; S.holding = false; }
    scene.remove(c.mesh); scene.remove(c.halo);
    c.mesh.geometry.dispose(); c.mesh.material.dispose(); c.halo.material.dispose();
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
     14. 字幕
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
    }, 720);
  }
  function once(key, pool) {
    if (S.said[key]) return;
    S.said[key] = true;
    let line = pool[0];
    for (let i = 0; i < pool.length; i++) { if (!S.used.has(pool[i])) { line = pool[i]; break; } }
    S.used.add(line);
    say(line);
  }

  /* ------------------------------------------------------------
     15. 觀測儀：建立與即時綁定
     ------------------------------------------------------------ */
  function randomizeParams() {
    P.density = 0.55 + Math.random() * 0.95;
    P.flow = 0.40 + Math.random() * 1.2;
    P.warp = 0.40 + Math.random() * 1.2;
    P.shaft = 0.0;
    P.glow = 0.0;
    P.veil = 0.35 + Math.random() * 0.85;
    P.hue = Math.random();
    P.motes = isTouch ? (360 + ((Math.random() * 280) | 0)) : (650 + ((Math.random() * 550) | 0));
    P.crystalScale = 0.78 + Math.random() * 0.62;
    P.timeScale = 0.75 + Math.random() * 0.55;
    P.azimuth = (Math.random() * 2 - 1) * 24;
    P.elevation = (Math.random() * 2 - 1) * 14;
    P.dist = 8.0 + Math.random() * 5.5;
  }
  function applyParams() {
    U.uDensity.value = P.density;
    U.uFlow.value = P.flow;
    U.uWarp.value = P.warp;
    U.uShaft.value = 0.0;
    U.uGlow.value = 0.0;
    U.uHue.value = P.hue;
    U.uVeil.value = P.veil;
    dprCap = QUALITY[P.quality].dpr;
    U.uDetail.value = QUALITY[P.quality].detail;
    moteGeo.setDrawRange(0, Math.max(0, Math.min(MOTE_MAX, P.motes | 0)));
    guides.visible = !!P.guides;
    coreSprite.visible = false;
  }
  randomizeParams();
  applyParams();

  /* ------------------------------------------------------------
     16. 指針：左鍵互動 / 右鍵或 Shift 轉視角 / 滾輪視距
     ------------------------------------------------------------ */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2(0, 0);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hitTmp = new THREE.Vector3();
  const mouseWorld = new THREE.Vector3();
  const mouseSmooth = new THREE.Vector3();
  const uvTarget = new THREE.Vector2(0.5, 0.5);
  const uvSmooth = new THREE.Vector2(0.5, 0.5);
  const lastTrail = new THREE.Vector3(999, 999, 999);
  let pointerActive = false, pointerType = "mouse";
  let clientX = innerWidth / 2, clientY = innerHeight / 2, cursorX = clientX, cursorY = clientY;
  let orbitLastX = 0, orbitLastY = 0;
  const activeTouches = new Map();
  let pinchDist = 0;

  function readPointer(x, y) {
    clientX = x; clientY = y;
    uvTarget.set(x / innerWidth, 1 - y / innerHeight);
    ndc.set(uvTarget.x * 2 - 1, uvTarget.y * 2 - 1);
    pointerActive = true;
    S.lastInput = performance.now();
    if (!isTouch && S.phase !== "card") body.classList.add("cursor-on");
  }
  function updateRay() {
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.ray.intersectPlane(plane, hitTmp);
    if (hit) {
      hitTmp.x = Math.max(-16, Math.min(16, hitTmp.x));
      hitTmp.y = Math.max(-11, Math.min(11, hitTmp.y));
      mouseWorld.copy(hitTmp);
    }
  }
  function setOrbit(dx, dy) {
    P.azimuth = Math.max(-35, Math.min(35, P.azimuth - dx * 0.16));
    P.elevation = Math.max(-22, Math.min(22, P.elevation + dy * 0.12));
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
      const dx = pts[0].x - pts[1].x, dy = pts[0].y - pts[1].y;
      const d = Math.hypot(dx, dy);
      if (pinchDist > 0) {
        P.dist = Math.max(6, Math.min(18, P.dist - (d - pinchDist) * 0.02));
      }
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
      ripple(uvTarget, 0.55);
      burst(mouseWorld, 4, 0.25, 1.1);
      S.dispersion = Math.min(1, S.dispersion + 0.008);
      S.holdTarget = null;
      once("noMore", COPY.noMore);
    } else {
      ripple(uvTarget, 1.0);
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
    P.dist = Math.max(6, Math.min(18, P.dist + Math.sign(e.deltaY) * 0.55));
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
     17. 流程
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
    say(COPY.endA, 2400, false);
    later(() => say(COPY.endB, 3400, false), 2900);
    later(() => { if (fadeEl) fadeEl.classList.add("on"); }, 6600);
    later(finishEnding, 8300);
  }
  function finishEnding() {
    if (S.phase !== "ending") return;
    clearTimers();
    S.phase = "card";
    if (fadeEl) fadeEl.classList.remove("on");
    for (let i = crystals.length - 1; i >= 0; i--) removeCrystal(i, false);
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
    P.dist = 10;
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
    cardMetrics.innerHTML = metricLines(d).map(t => "<p>" + t + "</p>").join("");
    cardWords.textContent = d.words.length ? d.words.join(" · ") : "它們什麼字也沒留下。";
    cardLine.textContent = d.line;
    cardEl.hidden = false;
    copyBtn.textContent = "複製殘句"; copyBtn.classList.remove("done");
    saveBtn.textContent = "存成圖"; saveBtn.classList.remove("done");
    cardTip.textContent = "這些字，是這場夢唯一能被帶走的東西。";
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
    } else {
      done(fallbackCopy(text));
    }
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
    for (let i = 0; i < 7000; i++) {
      g.fillStyle = "rgba(207,233,255," + (Math.random() * 0.035).toFixed(3) + ")";
      g.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5);
    }
    g.strokeStyle = "rgba(137,194,217,0.28)"; g.lineWidth = 2; g.strokeRect(60, 60, W - 120, H - 120);
    g.strokeStyle = "rgba(137,194,217,0.10)"; g.lineWidth = 1; g.strokeRect(76, 76, W - 152, H - 152);

    const L = 130;
    let y = 178;
    g.textBaseline = "alphabetic";
    g.fillStyle = "rgba(240,248,255,0.88)"; g.font = "300 30px " + FONT;
    tracked(g, "熵夢", L, y, 15, "left");
    g.fillStyle = "rgba(137,194,217,0.62)"; g.font = "italic 300 22px " + FONT;
    const en = "Entropy Dream";
    const enW = g.measureText(en).width + 5 * (en.length - 1);
    tracked(g, en, W - L - enW, y, 5, "left");

    y += 40;
    const lg = g.createLinearGradient(L, 0, W - L, 0);
    lg.addColorStop(0, "rgba(137,194,217,0)");
    lg.addColorStop(0.5, "rgba(137,194,217,0.5)");
    lg.addColorStop(1, "rgba(137,194,217,0)");
    g.fillStyle = lg; g.fillRect(L, y, W - 2 * L, 1);

    y += 62;
    g.fillStyle = "rgba(128,144,160,0.9)"; g.font = "300 21px " + FONT;
    tracked(g, "第 " + d.index + " 場夢", L, y, 8, "left");

    y += 62;
    g.font = "300 29px " + FONT;
    const ms = plainMetrics(d);
    for (let i = 0; i < ms.length; i++) {
      const segs = wrapChars(g, ms[i], W - 2 * L);
      for (let j = 0; j < segs.length; j++) {
        g.fillStyle = "rgba(240,248,255,0.86)";
        tracked(g, segs[j], L, y, 3, "left");
        y += 54;
      }
    }

    y += 34;
    g.fillStyle = "rgba(137,194,217,0.64)"; g.font = "300 20px " + FONT;
    tracked(g, "散開的時候，它們留下這些字", L, y, 7, "left");
    y += 62;
    g.fillStyle = "rgba(207,233,255,0.95)"; g.font = "200 42px " + FONT;
    g.shadowColor = "rgba(137,194,217,0.5)"; g.shadowBlur = 26;
    const words = d.words.length ? d.words.join(" · ") : "它們什麼字也沒留下。";
    const wsegs = wrapChars(g, words, W - 2 * L);
    for (let i = 0; i < wsegs.length; i++) { tracked(g, wsegs[i], L, y, 10, "left"); y += 66; }
    g.shadowBlur = 0;

    y += 26;
    g.fillStyle = "rgba(137,194,217,0.3)"; g.fillRect(L, y - 26, 1, 74);
    g.fillStyle = "rgba(137,194,217,0.8)"; g.font = "300 25px " + FONT;
    const lsegs = wrapChars(g, d.line, W - 2 * L - 30);
    for (let i = 0; i < lsegs.length; i++) { tracked(g, lsegs[i], L + 26, y, 3, "left"); y += 46; }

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
     18. 尺寸
     ------------------------------------------------------------ */
  function onResize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    const dpr = currentDPR();
    renderer.setPixelRatio(dpr);
    renderer.setSize(innerWidth, innerHeight);
    U.uAspect.value = camera.aspect;
    U.uTanHalf.value = Math.tan(camera.fov * Math.PI / 360);
    U.uPixelRatio.value = dpr;
    U.uResolution.value.set(innerWidth, innerHeight);
    fitCameraPlanes();
  }
  addEventListener("resize", onResize);
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); fatal("繪圖上下文遺失，請重新整理頁面。"); });

  /* ------------------------------------------------------------
     19. 主循環
     ------------------------------------------------------------ */
  const clock = new THREE.Clock();
  const projLight = new THREE.Vector3();
  const projCrystal = new THREE.Vector3();
  const camState = { dist: P.dist, az: 0, el: 0 };
  let frameAvg = 16, lastAdjust = performance.now(), hidden = false, crashed = false;
  let fpsAcc = 0, fpsFrames = 0, fpsLast = performance.now();
  document.addEventListener("visibilitychange", () => { hidden = document.hidden; });

  function renderScene() {
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }

  function frame() {
    requestAnimationFrame(frame);
    if (crashed || hidden) { clock.getDelta(); return; }
    try {
      const raw = clock.getDelta();
      const dt = Math.min(raw, 0.05);
      const now = performance.now();
      const t0 = now;

      U.uTime.value += dt * P.timeScale;

      /* 相機：滑軌阻尼 + 緩慢漂移 */
      camState.dist += (P.dist - camState.dist) * 0.06;
      camState.az += (P.azimuth * Math.PI / 180 - camState.az) * 0.07;
      camState.el += (P.elevation * Math.PI / 180 - camState.el) * 0.07;
      const dAmp = (P.drift && !reduced) ? 1 : 0;
      const az = camState.az + Math.sin(U.uTime.value * 0.07) * 0.035 * dAmp;
      const el = camState.el + Math.cos(U.uTime.value * 0.05) * 0.025 * dAmp;
      const ce = Math.cos(el);
      camera.position.set(Math.sin(az) * ce * camState.dist, Math.sin(el) * camState.dist, Math.cos(az) * ce * camState.dist);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();

      const e = camera.matrixWorld.elements;
      U.uCamPos.value.copy(camera.position);
      U.uCamRight.value.set(e[0], e[1], e[2]).normalize();
      U.uCamUp.value.set(e[4], e[5], e[6]).normalize();
      U.uCamFwd.value.set(-e[8], -e[9], -e[10]).normalize();

      projLight.copy(LIGHT_WORLD).project(camera);
      U.uLightScreen.value.set(projLight.x * 0.5 + 0.5, projLight.y * 0.5 + 0.5);

      updateRay();
      uvSmooth.lerp(uvTarget, 0.09);
      U.uMouseUV.value.copy(uvSmooth);
      mouseSmooth.lerp(mouseWorld, 0.13);
      U.uMouseWorld.value.copy(mouseSmooth);
      const strengthTarget = (pointerActive && S.phase !== "card") ? 1 : 0;
      U.uMouseStrength.value += (strengthTarget - U.uMouseStrength.value) * 0.07;
      U.uRippleTime.value += dt;

      const idleSec = (now - S.lastInput) / 1000;

      /* 長按維持 + 拖痕 */
      if (S.phase === "dream" && S.pointerDown && !S.orbiting) {
        if (!S.holding && now - S.downAt > 210 && S.holdTarget) {
          S.holding = true; S.holdStart = now;
        }
        if (S.holding && S.holdTarget) {
          if (mouseSmooth.distanceTo(S.holdTarget.mesh.position) > 2.4) {
            const d = (now - S.holdStart) / 1000;
            if (d > S.session.longestHold) S.session.longestHold = d;
            S.holdStart = 0; S.holding = false; S.holdTarget = null;
          } else {
            const un = S.holdTarget.mat.uniforms;
            un.uDissolve.value = Math.max(0, un.uDissolve.value - dt * 0.28);
            S.holdTarget.age = Math.max(0.35, S.holdTarget.age - dt * 0.85);
            S.dispersion = Math.min(1, S.dispersion + dt * 0.068);
            S.coherence = Math.max(0, S.coherence - dt * 0.026);
            once("firstHold", COPY.firstHold);
            if (Math.random() < dt * 7) {
              burst(S.holdTarget.mesh.position, 1, 0.22, 1.0);
              ripple(uvSmooth, 0.45);
            }
          }
        }
        const step = mouseWorld.distanceTo(lastTrail);
        if (step > 0.12) {
          lastTrail.copy(mouseWorld);
          S.session.walk += step;
          pushTrail(mouseWorld);
          S.dispersion = Math.min(1, S.dispersion + 0.0022);
          S.coherence = Math.max(0, S.coherence - 0.0010);
          once("firstTrail", COPY.firstTrail);
          emit(mouseWorld.x, mouseWorld.y, mouseWorld.z,
            (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16 + 0.05, (Math.random() - 0.5) * 0.10,
            (1.0 + Math.random() * 0.8) * (idleSec > 6 ? 0.5 : 1.0),
            0.75 + Math.random() * 0.25, 0.8 + Math.random() * 0.8);
        }
      }
      updateTrail(dt, idleSec);

      /* 冰晶生命 */
      let glow = 0, glowPos = null;
      for (let i = crystals.length - 1; i >= 0; i--) {
        const c = crystals[i];
        c.age += dt;
        const appear = Math.min(c.age / 0.35, 1);
        const un = c.mat.uniforms;
        un.uAppear.value = appear;
        const pop = (0.72 + 0.28 * (1 - Math.pow(1 - appear, 3))) * P.crystalScale;
        c.mesh.scale.setScalar(pop);
        c.mesh.rotation.x += c.rot.x * dt;
        c.mesh.rotation.y += c.rot.y * dt;
        c.mesh.rotation.z += c.rot.z * dt;
        c.mesh.position.y += c.drift * dt;
        c.halo.position.copy(c.mesh.position);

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
        const g = appear * (1 - un.uDissolve.value) * (0.75 + c.held * 0.9);
        c.halo.scale.setScalar(c.r * 7 * pop * (0.85 + c.held * 0.5));
        c.halo.material.opacity = g*0.14*(1 - S.dispersion*0.55);
        if (g > glow) { glow = g; glowPos = c.mesh.position; }
      }
      if (glowPos) {
        projCrystal.copy(glowPos).project(camera);
        U.uCrystalScreen.value.set(projCrystal.x * 0.5 + 0.5, projCrystal.y * 0.5 + 0.5);
      }
      U.uCrystalGlow.value += (glow - U.uCrystalGlow.value) * 0.12;
      updateSparks(dt, idleSec);

      /* 彌散：不可逆 */
      if (S.phase === "dream") {
        S.dispersion = Math.min(1, S.dispersion + dt * 0.0028);
        S.coherence = Math.max(0, S.coherence - dt * 0.0010);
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

      /* 游標 */
      if (!isTouch && cursorEl) {
        cursorX += (clientX - cursorX) * 0.28;
        cursorY += (clientY - cursorY) * 0.28;
        cursorEl.style.transform = "translate3d(" + cursorX + "px," + cursorY + "px,0)";
      }

      renderScene();

      /* 自適應畫質（帶遲滯，只降不升，避免震盪） */
      const ms = performance.now() - t0;
      frameAvg += (ms - frameAvg) * 0.05;
      if (now - lastAdjust > 3000) {
        if (frameAvg > 30 && P.quality !== "low") {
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