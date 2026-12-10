/* ================= 奶龙快跑 · 主页跑酷小游戏 =================
   纯 canvas 绘制，三车道，奶龙奔跑躲车，撞车即结束。
   成绩计入金币，并存进同一份本地存档。
============================================================== */
'use strict';

/* ================= 音效 =================
   全部用 Web Audio 现场合成，不依赖任何音频文件。
   浏览器要求先有用户手势才能出声，所以第一次点「开始跑酷」时解锁。
========================================== */
const Sfx = (() => {
  let ac = null, master = null, noiseBuf = null;
  let muted = false;
  let plays = 0;                  // 累计播放次数（调试/自检用）
  let lastCoinAt = -99, coinCombo = 0;

  function ensure(){
    if (ac){
      if (ac.state === 'suspended'){ try { ac.resume(); } catch(e){} }
      return ac;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.8;
      master.connect(ac.destination);
    } catch(e){ ac = null; master = null; }
    return ac;
  }

  function noise(){
    if (noiseBuf) return noiseBuf;
    const len = Math.floor(ac.sampleRate * 0.7);
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  /* 一个音：freq→to 滑音，dur 秒，type 波形，vol 音量 */
  function tone(o){
    if (!ac || muted) return;
    const t0 = ac.currentTime + (o.at || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, o.freq), t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + o.dur);
    const vol = o.vol == null ? 0.25 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + o.dur + 0.03);
    plays++;
  }

  /* 一段噪声：用来做撞击、风声、摩擦 */
  function hiss(o){
    if (!ac || muted) return;
    const t0 = ac.currentTime + (o.at || 0);
    const src = ac.createBufferSource();
    src.buffer = noise();
    const f = ac.createBiquadFilter();
    f.type = o.filter || 'lowpass';
    f.Q.value = o.q == null ? 1 : o.q;
    f.frequency.setValueAtTime(Math.max(60, o.freq || 1600), t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(Math.max(60, o.to), t0 + o.dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(o.vol == null ? 0.2 : o.vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + o.dur + 0.03);
    plays++;
  }

  return {
    unlock(){ ensure(); },
    get muted(){ return muted; },
    get plays(){ return plays; },
    setMuted(v){
      muted = !!v;
      if (master) master.gain.value = muted ? 0 : 0.8;
      return muted;
    },
    toggle(){ return this.setMuted(!muted); },

    /* 起跑 */
    start(){
      if (!ensure()) return;
      tone({ freq: 523, to: 784, dur: .16, type: 'triangle', vol: .22 });
      tone({ freq: 784, to: 1175, dur: .2, type: 'triangle', vol: .2, at: .12 });
      hiss({ freq: 400, to: 2400, dur: .3, vol: .07, filter: 'bandpass', q: .8 });
    },

    /* 金币：连吃音高一路往上（地铁跑酷那种叮叮叮） */
    coin(){
      if (!ensure()) return;
      const now = ac.currentTime;
      if (now - lastCoinAt > 0.85) coinCombo = 0;
      else coinCombo = Math.min(coinCombo + 1, 9);
      lastCoinAt = now;
      const f = 1318.5 * Math.pow(2, coinCombo / 12);   // E6 起步，每次升半音
      tone({ freq: f,        dur: .07, type: 'triangle', vol: .26, attack: .004 });
      tone({ freq: f * 1.5,  dur: .11, type: 'triangle', vol: .2,  at: .05, attack: .004 });
      tone({ freq: f * 3,    dur: .045, type: 'sine',    vol: .06, at: .008, attack: .003 });
    },

    /* 换道：很轻的一下风声，不吵 */
    lane(){
      if (!ensure()) return;
      hiss({ freq: 900, to: 2600, dur: .1, vol: .06, filter: 'bandpass', q: 1.2 });
    },

    /* 撞车：低频闷响 + 金属碎裂 */
    crash(){
      if (!ensure()) return;
      hiss({ freq: 2800, to: 200, dur: .45, vol: .32 });
      tone({ freq: 190, to: 46, dur: .5, type: 'sawtooth', vol: .26 });
      tone({ freq: 96,  to: 38, dur: .55, type: 'sine', vol: .3 });
      tone({ freq: 740, to: 120, dur: .22, type: 'square', vol: .1, at: .01 });
    },

    /* 无敌状态把车撞飞：爆一声，带点金属脆响 */
    wreck(){
      if (!ensure()) return;
      hiss({ freq: 3200, to: 320, dur: .28, vol: .28 });
      tone({ freq: 680, to: 140, dur: .2, type: 'square', vol: .14 });
      tone({ freq: 1560, to: 320, dur: .16, type: 'triangle', vol: .1, at: .02 });
    },

    /* 开无敌：上行的四连音 + 低音托底 */
    shield(){
      if (!ensure()) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone({ freq: f, dur: .17, type: 'triangle', vol: .2, at: i * .07 });
      });
      tone({ freq: 130.8, dur: .55, type: 'sine', vol: .16, at: .04 });
      hiss({ freq: 600, to: 3200, dur: .4, vol: .07, filter: 'bandpass', q: .7 });
    },

    /* 狂暴化：一声低沉咆哮 + 上冲的能量，跟普通开无敌区分开 */
    roar(){
      if (!ensure()) return;
      tone({ freq: 168, to: 52,  dur: .75, type: 'sawtooth', vol: .3,  attack: .04 });
      tone({ freq: 226, to: 78,  dur: .62, type: 'square',   vol: .15, attack: .05, at: .02 });
      tone({ freq: 84,  to: 40,  dur: .9,  type: 'sine',     vol: .3,  attack: .05, at: .05 });
      hiss({ freq: 420, to: 90,  dur: .55, vol: .2, filter: 'lowpass', q: 2.2 });
    },

    /* 暂停 / 继续 */
    pause(){ if (!ensure()) return; tone({ freq: 520, to: 300, dur: .13, type: 'triangle', vol: .18 }); },
    resume(){ if (!ensure()) return; tone({ freq: 320, to: 560, dur: .13, type: 'triangle', vol: .18 }); },

    /* 换皮肤：一层「唰」的换装声 + 两粒亮音 */
    skin(){
      if (!ensure()) return;
      hiss({ freq: 700, to: 3000, dur: .22, vol: .08, filter: 'bandpass', q: 1.1 });
      tone({ freq: 880,  dur: .09, type: 'triangle', vol: .16, at: .02 });
      tone({ freq: 1318, dur: .13, type: 'triangle', vol: .13, at: .09 });
    },

    /* 结算小旋律 */
    finish(){
      if (!ensure()) return;
      [659.25, 830.6, 987.77].forEach((f, i) => {
        tone({ freq: f, dur: .16, type: 'triangle', vol: .19, at: i * .09 });
      });
    },

    /* 通用点按 */
    ui(){ if (!ensure()) return; tone({ freq: 880, dur: .05, type: 'square', vol: .07 }); }
  };
})();

const RunGame = (() => {
  let cv, ctx, W = 0, H = 0, dpr = 1;
  let raf = null, lastT = 0;
  let running = false, over = false, paused = false;

  // 游戏状态
  const LANES = 3;
  let lane = 1;            // 0 左 1 中 2 右
  let laneX = 0;           // 平滑跟随
  let speed = 0;           // 当前前进速度（用于计分与整体节奏）
  let approachSpeed = 0.225; // 车辆/景物推进速度（距离/秒，决定躲避难度）
  let dist = 0;            // 本局距离（米）
  let obstacles = [];      // 车辆
  let coins = [];          // 路上的金币
  let scenery = [];        // 路边景物（树、路灯、楼房）
  let shake = 0;
  let hitFlash = 0;
  let elapsed = 0;
  let roadOffset = 0;      // 路面滚动累加量（与车流同速）
  let spawnTimer = 0;
  let coinTimer = 0;
  let sprite = null;       // 奶龙贴图
  let skinFilter = 'none'; // 当前形象（奶娃肤色）的画布滤镜
  let bikeFilter = 'none'; // 当前座驾涂装的画布滤镜
  let bikeRainbow = false;
  let skinRainbow = false; // 彩虹皮肤：色相循环

  // 人物装扮（商城买的帽子/墨镜/围巾/耳机/王冠），贴在奶娃头上
  let accId = null;
  const accImgs = {};      // 装扮 id -> 已经转成图片的 SVG

  // 无敌滑板：踩上当前座驾滑一段，用一块少一块（库存由 app 层管，这里只负责表现）
  const INV_TIME = 30;
  let invLeft = 0;         // 剩余无敌秒数
  let boardsLeft = 0;      // 当前座驾还剩几块滑板（app 同步进来，只为按钮显示）
  let wrecks = [];         // 被撞飞的车
  let shieldFlash = 0;     // 无敌金光闪
  let rage = 0;            // 狂暴化进度 0→1（无敌期间变成红色巨型奶娃）

  // 视角参数：近处宽、远处窄（伪透视）
  const HORIZON = 0.34;    // 地平线位置（相对高度）
  const ROAD_TOP_W = 0.20; // 路在远处时的宽度占比
  const ROAD_BOT_W = 0.94; // 路在近处的宽度占比

  function loadSprite(){
    const img = new Image();
    img.onload = () => { sprite = img; };
    img.src = 'naiwa-cut.png';
    return img;
  }

  function resize(){
    const rect = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = 'high';
  }

  // 透视：把 0(地平线)~1(近处) 的进度映射到屏幕 y
  function yAt(z){ return H * HORIZON + (H * (1 - HORIZON)) * z; }
  // 某一深度处道路半宽
  function halfRoadAt(z){
    const w = ROAD_TOP_W + (ROAD_BOT_W - ROAD_TOP_W) * z;
    return W * w / 2;
  }

  /* ---- 透视推进 ----
     物体记录到观察者的距离 d，屏幕进度 z = A / (A + d)。
     d 越大（越远）z 变化越慢，d 越小（越近）z 变化越快，
     这样远处车辆是缓缓出现、慢慢变大，接近时才明显加快，
     与地铁跑酷的观感一致。 */
  const PERS_A = 0.085;               // 透视系数，越小远处越“慢”
  function zOfDist(d){ return PERS_A / (PERS_A + Math.max(0, d)); }
  function distOfZ(z){
    const zz = Math.min(0.999, Math.max(0.001, z));
    return PERS_A * (1 - zz) / zz;
  }
  const Z_NEAR_MAX = 0.90;            // 驶过这个进度就算通过/消失
  const D_FAR = distOfZ(0.075);       // 远处进场距离
  const D_END = distOfZ(Z_NEAR_MAX);  // 近端结束距离

  // 某一深度处第 lane 条车道中心 x
  function laneCenterAt(z, l){
    const half = halfRoadAt(z);
    const step = (half * 2) / LANES;
    return W / 2 + (l - (LANES - 1) / 2) * step;
  }

  function reset(){
    lane = 1;
    laneX = laneCenterAt(1, 1);
    speed = 280;          // 计分/里程速度
    approachSpeed = 0.225; // 车辆/景物推进速度（距离/秒）
    dist = 0;
    obstacles = [];
    coins = [];
    scenery = [];
    spawnTimer = 1.5;
    coinTimer = 1.3;
    elapsed = 0;
    roadOffset = 0;
    shake = 0;
    hitFlash = 0;
    over = false;
    leanS = 0;
    lastFeetX = null;
    invLeft = 0;
    wrecks = [];
    shieldFlash = 0;
    rage = 0;
    gotCoins = 0;         // 每局金币从 0 开始（以前忘了清，第二局会累计上一局的）
    // 路边景物初始排布（密一些，两侧交替）
    for (let i = 0; i < 24; i++){
      const z0 = 0.03 + (i / 24) * 0.9;
      const d0 = distOfZ(z0);
      scenery.push({
        z: z0,
        d: d0,
        side: i % 2 ? -1 : 1,
        kind: i % 4 === 0 ? 'block' : (i % 2 ? 'tree' : 'lamp'),
        h: 0.55 + Math.random() * 0.6
      });
    }
  }

  function start(onEnd){
    if (idleRaf){ cancelAnimationFrame(idleRaf); idleRaf = null; }
    if (!cv) init();
    resize();
    reset();
    running = true;
    over = false;
    paused = false;
    endCb = onEnd || null;
    lastT = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    // 保证起点所在车道是空的
    obstacles.length = 0;
    Sfx.start();
  }

  let endCb = null;

  function stop(){
    running = false;
    paused = false;
    invLeft = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  /* ---- 暂停 / 继续 ---- */
  function pause(){
    if (!running || over || paused) return false;
    paused = true;
    if (raf){ cancelAnimationFrame(raf); raf = null; }
    draw();                       // 定格在当前画面
    Sfx.pause();
    return true;
  }

  function resume(){
    if (!paused) return false;
    paused = false;
    if (!running) return false;
    lastT = 0;                    // 避免把暂停的时长算进 dt
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    Sfx.resume();
    return true;
  }

  function togglePause(){ return paused ? resume() : pause(); }

  /* ---- 主动结束本局（结算，保留成绩） ---- */
  function finish(){
    if (!running && !over) return null;
    // 金币只按这一局实际吃到多少结算，跑得远不再额外折成金币
    const gain = gotCoins;
    const res = { dist: Math.round(dist), coins: gotCoins, gain };
    stop();
    over = true;
    Sfx.finish();
    return res;
  }

  function move(dir){
    if (!running || paused) return;
    const next = Math.max(0, Math.min(LANES - 1, lane + dir));
    if (next !== lane){ lane = next; Sfx.lane(); }
  }

  /* ---- 无敌滑板：踩上当前座驾滑 30 秒，一块滑板一次 ---- */
  function activateInvincible(){
    if (!running || over || paused) return false;
    if (invLeft > 0) return false;      // 已经在滑了，不能叠加
    invLeft = INV_TIME;
    shieldFlash = 1;
    rage = 0.001;          // 由小长大，别一帧就蹦成三倍
    Sfx.roar();
    Sfx.shield();
    updateShieldUI();
    return true;
  }

  /* app 层扣完库存后同步进来，按钮上的数字跟着变 */
  function setBoardsLeft(n){
    boardsLeft = Math.max(0, Number(n) || 0);
    updateShieldUI();
  }

  function spawnObstacle(){
    // 避免三条车道同时堵死：至少留一条空
    const taken = new Set();
    obstacles.forEach(o => { if (o.d < D_FAR * 0.35) taken.add(o.lane); });
    const free = [];
    for (let l = 0; l < LANES; l++) if (!taken.has(l)) free.push(l);
    if (free.length <= 1) return;       // 只剩一条就这轮不生成，保证可过
    const l = free[Math.floor(Math.random() * free.length)];
    const type = Math.random() < 0.34 ? 'van' : (Math.random() < 0.6 ? 'car' : 'taxi');
    obstacles.push({ lane: l, d: D_FAR, z: 0.02, type, hue: Math.random() });
  }

  function spawnCoins(){
    const l = Math.floor(Math.random() * LANES);
    // 不与正前方很近的车重叠
    const blocked = obstacles.some(o => o.lane === l && o.z < 0.35);
    if (blocked) return;
    coins.push({ lane: l, d: D_FAR, z: 0.04, got: false });
  }

  function update(dt){
    elapsed += dt;
    speed = Math.min(280 + elapsed * 18, 760);   // 里程与节奏
    dist += speed * dt * 0.052;

    // 车辆/景物的距离推进速度（距离/秒）
    // 距离跨度约 1.04，此处 0.225 约等于“从远处到眼前 4.5 秒”
    // 由于透视关系，前 3 秒多车子都在远处缓缓移动，接近时才明显加速
    const targetApproach = 0.225 + Math.min(elapsed, 90) * 0.0015;
    approachSpeed += (Math.min(targetApproach, 0.345) - approachSpeed) * Math.min(1, dt * 0.9);

    // 车道平滑移动
    const targetX = laneCenterAt(1, lane);
    laneX += (targetX - laneX) * Math.min(1, dt * 13);

    // 生成节奏
    spawnTimer -= dt;
    if (spawnTimer <= 0){
      spawnObstacle();
      const base = Math.max(1.15, 1.7 - elapsed * 0.005);
      spawnTimer = base + Math.random() * 0.4;
    }
    coinTimer -= dt;
    if (coinTimer <= 0){
      spawnCoins();
      coinTimer = 1.2 + Math.random() * 1.5;
    }

    // 按距离推进，再由距离换算屏幕进度（远处慢、近处快）
    obstacles.forEach(o => {
      o.d -= approachSpeed * dt;
      o.z = zOfDist(o.d);
    });
    coins.forEach(c => {
      c.d -= approachSpeed * dt;
      c.z = zOfDist(c.d);
    });
    roadOffset += approachSpeed * dt;

    // 撞车判定：车已到近处且同一车道
    for (const o of obstacles){
      if (o.hit) continue;
      if (o.z > 0.82 && o.lane === lane){
        o.hit = true;
        if (invLeft > 0){ wreckCar(o); continue; }   // 无敌：把车撞飞
        crash();
        return;
      }
    }
    obstacles = obstacles.filter(o => o.z < Z_NEAR_MAX + 0.06);

    // 吃金币
    for (const c of coins){
      if (c.got) continue;
      if (c.z > 0.80 && c.lane === lane){
        c.got = true;
        gotCoins++;
        Sfx.coin();
      }
    }
    coins = coins.filter(c => c.z < Z_NEAR_MAX + 0.05 && !c.got);

    // 路边景物循环（同样按距离推进，透视一致）
    scenery.forEach(s => {
      if (s.d === undefined) s.d = distOfZ(Math.min(0.999, Math.max(0.02, s.z)));
      s.d -= approachSpeed * dt * 1.05;
      s.z = zOfDist(s.d);
      if (s.z >= Z_NEAR_MAX){
        // 从最远处重新开始
        s.d = D_FAR * (0.92 + Math.random() * 0.14);
        s.z = zOfDist(s.d);
        s.side = Math.random() < 0.5 ? -1 : 1;
        s.kind = Math.random() < 0.42 ? 'tree' : (Math.random() < 0.65 ? 'lamp' : 'block');
        s.h = 0.5 + Math.random() * 0.7;
      }
    });

    if (shake > 0) shake = Math.max(0, shake - dt * 5);
    if (hitFlash > 0) hitFlash = Math.max(0, hitFlash - dt * 2.2);

    // 无敌倒计时：时间到就落地
    if (invLeft > 0){
      invLeft = Math.max(0, invLeft - dt);
      if (invLeft === 0){
        try {
          document.dispatchEvent(new CustomEvent('naiwa:inv', { detail: { state: 'end' } }));
        } catch (e) {}
      }
    }
    // 狂暴化：无敌开始时 0→1（约 0.35 秒长成三倍），结束时 1→0 缩回来
    const rageTgt = invLeft > 0 ? 1 : 0;
    if (rage !== rageTgt){
      rage += (rageTgt - rage) * Math.min(1, dt * 7.5);
      if (rage < 0.004) rage = 0;
      else if (rage > 0.996) rage = 1;
    }
    if (shieldFlash > 0) shieldFlash = Math.max(0, shieldFlash - dt * 1.6);

    // 被撞飞的车：抛物线 + 旋转 + 淡出
    if (wrecks.length){
      for (const w of wrecks){
        w.t += dt;
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        w.vy += 1500 * dt;
        w.rot += w.spin * dt;
        w.scale += dt * 0.9;
      }
      wrecks = wrecks.filter(w => w.t < 0.9);
    }
  }

  let gotCoins = 0;

  /* 撞飞一辆车（无敌状态下） */
  function wreckCar(o){
    const y = yAt(o.z);
    const scale = 0.22 + o.z * 2.15;
    wrecks.push({
      x: laneCenterAt(o.z, o.lane),
      y,
      scale: scale * 1.05,
      type: o.type,
      vx: (Math.random() - 0.5) * 340,
      vy: -560 - Math.random() * 180,
      rot: (Math.random() - 0.5) * 0.3,
      spin: (Math.random() - 0.5) * 10,
      t: 0
    });
    gotCoins += 3;          // 撞碎一辆车 +3 金币
    shake = 0.6;
    shieldFlash = 1;
    Sfx.wreck();
  }

  function crash(){
    over = true;
    running = false;
    shake = 1;
    hitFlash = 1;
    Sfx.crash();
    setTimeout(() => {
      stop();
      const gain = gotCoins;      // 同上：只结算吃到的金币
      if (typeof endCb === 'function') endCb({ dist: Math.round(dist), coins: gotCoins, gain });
    }, 520);
  }

  /* ---------------- 绘制 ---------------- */
  function drawSky(){
    const g = ctx.createLinearGradient(0, 0, 0, H * HORIZON + 6);
    g.addColorStop(0, '#a9e2ff');
    g.addColorStop(1, '#e8f8ff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H * HORIZON + 8);

    // 远处楼房剪影
    const groundY = yAt(0);
    ctx.fillStyle = 'rgba(146,190,214,.55)';
    let x = -20;
    let seed = 7;
    while (x < W + 40){
      seed = (seed * 9301 + 49297) % 233280;
      const rnd = seed / 233280;
      const bw = 26 + rnd * 40;
      const bh = 30 + rnd * 84;
      ctx.fillRect(x, groundY - bh, bw, bh);
      x += bw + 8 + rnd * 16;
    }
    // 云
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 4; i++){
      const cx = ((i * 0.31 + elapsed * 0.012) % 1.25 - 0.12) * W;
      const cy = H * 0.09 + (i % 2) * H * 0.06;
      const r = 16 + (i % 3) * 8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.8, cy + 3, r * 0.78, 0, Math.PI * 2);
      ctx.arc(cx - r * 0.8, cy + 4, r * 0.66, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGround(){
    const top = yAt(0);
    // 两侧人行道底色
    ctx.fillStyle = '#d8cba6';
    ctx.fillRect(0, top, W, H - top);

    // 两侧建筑带（近大远小的方块，填补空地）
    const hTop0 = halfRoadAt(0), hBot0 = halfRoadAt(1);
    const BAND = [
      {from: 1.00, to: 0.62, color: '#c4b48c'},
      {from: 0.62, to: 0.30, color: '#cfc099'},
      {from: 0.30, to: 0.00, color: '#d8cba6'}
    ];
    BAND.forEach((b, bi) => {
      const yA = yAt(b.to), yB = yAt(b.from);
      ctx.fillStyle = b.color;
      ctx.fillRect(0, yA, W, yB - yA);
    });
    // 人行道砖缝（横线，按透视间距）
    ctx.strokeStyle = 'rgba(150,135,105,.45)';
    for (let i = 1; i < 9; i++){
      const z = i / 9;
      const yy = yAt(z * z * 0.98);
      ctx.lineWidth = 0.6 + z * 1.8;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(W, yy);
      ctx.stroke();
    }

    // 道路
    const hTop = halfRoadAt(0), hBot = halfRoadAt(1);
    ctx.beginPath();
    ctx.moveTo(W / 2 - hTop, yAt(0));
    ctx.lineTo(W / 2 + hTop, yAt(0));
    ctx.lineTo(W / 2 + hBot, yAt(1.02));
    ctx.lineTo(W / 2 - hBot, yAt(1.02));
    ctx.closePath();
    const rg = ctx.createLinearGradient(0, yAt(0), 0, yAt(1));
    rg.addColorStop(0, '#8d8b86');
    rg.addColorStop(1, '#5f5c57');
    ctx.fillStyle = rg;
    ctx.fill();

    // 路沿
    ctx.strokeStyle = '#3a3630';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 车道虚线（按透视分布，滚动速度与车流一致）
    ctx.strokeStyle = 'rgba(255,255,255,.92)';
    const DASH_SPAN = D_FAR - D_END * 0.4;      // 虚线覆盖的距离范围
    const gap = DASH_SPAN / 15;                  // 虚线间距
    const dashShift = (roadOffset * 1.0) % gap;  // 循环滚动
    for (let i = 1; i < LANES; i++){
      const l = i - 0.5;
      for (let s = 0; s < 16; s++){
        const dDash = D_FAR - (s * gap) - dashShift;
        if (dDash <= D_END * 0.42) continue;
        const z0 = zOfDist(dDash);
        if (z0 >= Z_NEAR_MAX) continue;
        const z1 = Math.min(Z_NEAR_MAX, zOfDist(dDash * 0.70));
        const x0 = laneCenterAt(z0, l), x1 = laneCenterAt(z1, l);
        ctx.lineWidth = 1 + 5 * z0;
        ctx.beginPath();
        ctx.moveTo(x0, yAt(z0));
        ctx.lineTo(x1, yAt(z1));
        ctx.stroke();
      }
    }
  }

  function drawScenery(){
    const sorted = scenery.slice().sort((a, b) => a.z - b.z);
    for (const s of sorted){
      if (s.z < 0) continue;
      const y = yAt(s.z);
      const scale = 0.24 + s.z * 1.5;
      const edge = halfRoadAt(s.z);
      const x = W / 2 + s.side * (edge + 18 * scale);
      if (s.kind === 'tree'){
        const th = 54 * scale * s.h;
        ctx.fillStyle = '#7a5c3a';
        ctx.fillRect(x - 2.2 * scale, y - th * 0.42, 4.4 * scale, th * 0.42);
        ctx.fillStyle = '#4fae5a';
        ctx.beginPath();
        ctx.arc(x, y - th * 0.6, 15 * scale * s.h, 0, Math.PI * 2);
        ctx.arc(x - 9 * scale * s.h, y - th * 0.44, 11 * scale * s.h, 0, Math.PI * 2);
        ctx.arc(x + 9 * scale * s.h, y - th * 0.46, 11 * scale * s.h, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 'lamp'){
        const th = 66 * scale;
        ctx.strokeStyle = '#4a4a4a';
        ctx.lineWidth = Math.max(1, 2.4 * scale);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - th);
        ctx.lineTo(x - s.side * 11 * scale, y - th);
        ctx.stroke();
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath();
        ctx.arc(x - s.side * 12 * scale, y - th + 2 * scale, 3.4 * scale, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const bw = 34 * scale * s.h, bh = 56 * scale * s.h;
        ctx.fillStyle = '#c9b58e';
        ctx.fillRect(x - bw / 2, y - bh, bw, bh);
        ctx.fillStyle = '#a8916a';
        ctx.fillRect(x - bw / 2, y - bh, bw, 5 * scale);
        ctx.fillStyle = 'rgba(255,255,255,.5)';
        for (let wy = 1; wy < 3; wy++){
          for (let wx = 0; wx < 2; wx++){
            ctx.fillRect(x - bw / 2 + 5 * scale + wx * 13 * scale, y - bh + wy * 15 * scale, 7 * scale, 8 * scale);
          }
        }
      }
    }
  }

  /* 以 (cx, y) 为地面中心点画一辆车，撞飞时也复用 */
  function drawCarBody(cx, y, scale, type){
    const carW = 68 * scale;
    const carH = 46 * scale;
    const colors = type === 'van' ? ['#8fd28f', '#5aa85a'] : (type === 'taxi' ? ['#ffd75e', '#e8a91b'] : ['#ff7a6b', '#d94f3d']);
    const bodyH = type === 'van' ? carH * 1.35 : carH;
    const topY = y - bodyH;

    // 车顶/车窗
    ctx.fillStyle = '#2f3a44';
    roundRect(cx - carW * 0.34, topY, carW * 0.68, bodyH * 0.42, 5 * scale);
    ctx.fill();
    // 车体
    const bg = ctx.createLinearGradient(0, topY, 0, y);
    bg.addColorStop(0, colors[0]);
    bg.addColorStop(1, colors[1]);
    ctx.fillStyle = bg;
    roundRect(cx - carW / 2, topY + bodyH * 0.3, carW, bodyH * 0.62, 6 * scale);
    ctx.fill();
    ctx.strokeStyle = '#2b2418';
    ctx.lineWidth = Math.max(1, 1.8 * scale);
    roundRect(cx - carW / 2, topY + bodyH * 0.3, carW, bodyH * 0.62, 6 * scale);
    ctx.stroke();
    // 车灯
    ctx.fillStyle = '#fff6c2';
    ctx.beginPath();
    ctx.arc(cx - carW * 0.33, y - bodyH * 0.24, 3.2 * scale, 0, Math.PI * 2);
    ctx.arc(cx + carW * 0.33, y - bodyH * 0.24, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    // 轮胎
    ctx.fillStyle = '#20242a';
    ctx.beginPath();
    ctx.ellipse(cx - carW * 0.36, y - 2 * scale, 6 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + carW * 0.36, y - 2 * scale, 6 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawObstacles(){
    const sorted = obstacles.slice().sort((a, b) => a.z - b.z);
    for (const o of sorted){
      if (o.z < 0) continue;
      const y = yAt(o.z);
      const scale = 0.22 + o.z * 2.15;
      const cx = laneCenterAt(o.z, o.lane);

      // 阴影
      ctx.fillStyle = 'rgba(0,0,0,.24)';
      ctx.beginPath();
      ctx.ellipse(cx, y + 2 * scale, 68 * scale * 0.55, 6 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      drawCarBody(cx, y, scale, o.type);
    }
  }

  /* 被无敌状态撞飞的车：旋转、抛飞、冒烟、淡出 */
  function drawWrecks(){
    for (const w of wrecks){
      const k = Math.min(1, w.t / 0.9);
      // 烟
      ctx.globalAlpha = (1 - k) * 0.55;
      ctx.fillStyle = '#ded8cb';
      for (let i = 0; i < 3; i++){
        const px = w.x + (i - 1) * 14 * w.scale;
        const py = w.y - 14 * w.scale - k * 34 * ((i % 2) + 0.6);
        ctx.beginPath();
        ctx.arc(px, py, (7 + k * 20) * w.scale * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // 车
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(w.rot);
      drawCarBody(0, 0, w.scale, w.type);
      ctx.restore();
      // +3 金币飘字
      ctx.globalAlpha = Math.max(0, 1 - k * 1.6);
      ctx.fillStyle = '#ffd23f';
      ctx.font = `900 ${Math.round(13 * w.scale)}px "PingFang SC","Microsoft YaHei",sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = Math.max(2, 3 * w.scale);
      ctx.strokeStyle = 'rgba(43,36,24,.85)';
      ctx.strokeText('+3', w.x, w.y - (30 + k * 46) * w.scale);
      ctx.fillText('+3', w.x, w.y - (30 + k * 46) * w.scale);
      ctx.textAlign = 'left';
    }
    ctx.globalAlpha = 1;
  }

  function drawCoins(){
    for (const c of coins){
      if (c.z < 0 || c.got) continue;
      const y = yAt(c.z);
      const scale = 0.2 + c.z * 1.7;
      const cx = laneCenterAt(c.z, c.lane);
      const spin = Math.abs(Math.cos(elapsed * 4 + c.z * 6));
      ctx.save();
      ctx.translate(cx, y - 26 * scale);
      ctx.scale(0.35 + spin * 0.65, 1);
      ctx.beginPath();
      ctx.arc(0, 0, 12 * scale, 0, Math.PI * 2);
      ctx.fillStyle = '#ffcf3f';
      ctx.fill();
      ctx.lineWidth = Math.max(1, 2 * scale);
      ctx.strokeStyle = '#a97b10';
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ---------------- 座驾（商城里买的单车/滑板/飞碟） ---------------- */
  let bike = 'bike_scooter';
  const FEET_RATIO = 0.638;   // 贴图里脚底中心相对宽度的位置（量出来的）

  function setBike(id){
    const next = id || 'bike_scooter';
    if (next === bike) return;
    bike = next;
    if (cv && !running && !paused){ try { draw(); } catch (e) {} }
  }

  /* 座驾涂装：给车那层加滤镜，人不受影响 */
  function setBikeSkin(filter, rainbow){
    const f = filter || 'none';
    const rb = !!rainbow;
    if (f === bikeFilter && rb === bikeRainbow) return;
    bikeFilter = f;
    bikeRainbow = rb;
    if (cv && !running && !paused){ try { draw(); } catch (e) {} }
  }

  /* 换皮肤：只换画布上的滤镜，不重载贴图，随时切随时生效 */
  function setSkin(filter, rainbow){
    const f = filter || 'none';
    const rb = !!rainbow;
    if (f === skinFilter && rb === skinRainbow) return;
    skinFilter = f;
    skinRainbow = rb;
    if (cv && !running && !paused){ try { draw(); } catch (e) {} }
  }

  /* 换装扮：把 SVG 画法转成图片缓存起来，画的时候直接贴 */
  function accImage(id){
    if (accImgs[id]) return accImgs[id];
    if (typeof accSVGString !== 'function') return null;
    const svg = accSVGString(id);
    if (!svg) return null;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    accImgs[id] = img;
    return img;
  }

  function setAcc(id){
    const next = id || null;
    if (next === accId) return;
    accId = next;
    if (next) accImage(next);
    if (cv && !running && !paused){ try { draw(); } catch (e) {} }
  }

  // 轮子：暗色胎 + 高光轮毂
  function wheel(x, y, r, hub){
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#2f363d';
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.34);
    ctx.strokeStyle = '#1b2026';
    ctx.stroke();
    if (hub){
      ctx.beginPath();
      ctx.arc(x, y, r * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = hub;
      ctx.fill();
    }
  }

  /* 在已 translate 到脚底接触点的坐标系里画座驾。
     u = 角色宽度（像素），t = 时间（秒）。返回脚底离地高度（像素）。 */
  function drawVehicle(baseU, t){
    const u = baseU * 1.16;          // 座驾整体比角色略宽，露出两端
    const lw = Math.max(1.4, u * 0.021);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    let ride = u * 0.10;

    if (bike === 'bike_scooter'){
      /* 小黄滑板车：黄踏板 + 两个小轮 */
      ride = u * 0.128;
      wheel(-0.245 * u, -0.050 * u, 0.050 * u, '#ffd23f');
      wheel( 0.245 * u, -0.050 * u, 0.050 * u, '#ffd23f');
      const g = ctx.createLinearGradient(0, -0.13 * u, 0, -0.05 * u);
      g.addColorStop(0, '#ffe27a');
      g.addColorStop(1, '#f2a221');
      ctx.fillStyle = g;
      roundRect(-0.31 * u, -0.128 * u, 0.62 * u, 0.078 * u, 0.038 * u);
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = '#2b2418';
      ctx.stroke();
      // 前端小挡泥板
      ctx.beginPath();
      ctx.arc(0.245 * u, -0.050 * u, 0.088 * u, Math.PI * 1.08, Math.PI * 1.92);
      ctx.lineWidth = lw * 1.6;
      ctx.strokeStyle = '#f2a221';
      ctx.stroke();

    } else if (bike === 'bike_ebike'){
      /* 电驴：蓝色车壳 + 座垫 + 竖直挡板 + 车灯 */
      ride = u * 0.105;
      wheel(-0.255 * u, -0.055 * u, 0.055 * u, '#cfd6dd');
      wheel( 0.255 * u, -0.055 * u, 0.055 * u, '#cfd6dd');
      const g = ctx.createLinearGradient(0, -0.28 * u, 0, -0.03 * u);
      g.addColorStop(0, '#9fe3ff');
      g.addColorStop(1, '#2b9fd8');
      // 车身
      ctx.fillStyle = g;
      roundRect(-0.30 * u, -0.175 * u, 0.60 * u, 0.135 * u, 0.062 * u);
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = '#2b2418';
      ctx.stroke();
      // 座垫
      ctx.fillStyle = '#3a3128';
      roundRect(-0.285 * u, -0.225 * u, 0.27 * u, 0.058 * u, 0.028 * u);
      ctx.fill();
      // 前挡板（竖直圆角板）
      ctx.fillStyle = g;
      roundRect(0.185 * u, -0.285 * u, 0.155 * u, 0.245 * u, 0.07 * u);
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = '#2b2418';
      ctx.stroke();
      // 车灯
      ctx.beginPath();
      ctx.arc(0.30 * u, -0.245 * u, 0.038 * u, 0, Math.PI * 2);
      ctx.fillStyle = '#fff3b0';
      ctx.fill();
      ctx.lineWidth = lw * 0.8;
      ctx.stroke();

    } else if (bike === 'bike_moto'){
      /* 机车：红色车身 + 粗胎 + 排气管 */
      ride = u * 0.115;
      wheel(-0.285 * u, -0.065 * u, 0.065 * u, '#d9dfe6');
      wheel( 0.285 * u, -0.065 * u, 0.065 * u, '#d9dfe6');
      // 排气管
      ctx.beginPath();
      ctx.moveTo(-0.30 * u, -0.135 * u);
      ctx.lineTo(-0.42 * u, -0.115 * u);
      ctx.lineWidth = lw * 2.4;
      ctx.strokeStyle = '#b9c1c9';
      ctx.stroke();
      // 车身
      const g = ctx.createLinearGradient(0, -0.32 * u, 0, -0.05 * u);
      g.addColorStop(0, '#ff9179');
      g.addColorStop(1, '#c93124');
      ctx.fillStyle = g;
      roundRect(-0.33 * u, -0.235 * u, 0.66 * u, 0.17 * u, 0.075 * u);
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = '#2b2418';
      ctx.stroke();
      // 油箱
      ctx.beginPath();
      ctx.ellipse(0.10 * u, -0.255 * u, 0.15 * u, 0.068 * u, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffb8a4';
      ctx.fill();
      ctx.lineWidth = lw * 0.9;
      ctx.stroke();
      // 前灯
      ctx.beginPath();
      ctx.arc(0.325 * u, -0.245 * u, 0.045 * u, 0, Math.PI * 2);
      ctx.fillStyle = '#fff3b0';
      ctx.fill();
      ctx.lineWidth = lw * 0.8;
      ctx.stroke();

    } else if (bike === 'bike_rocket'){
      /* 火箭板：悬浮滑板 + 双推进器火焰 */
      const bob = Math.sin(t * 3.4) * u * 0.012;
      ride = u * 0.145 + bob;
      // 地面热气辉光
      const glow = ctx.createRadialGradient(0, -0.02 * u, 0, 0, -0.02 * u, 0.52 * u);
      glow.addColorStop(0, 'rgba(255,168,60,.5)');
      glow.addColorStop(1, 'rgba(255,168,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, -0.01 * u, 0.55 * u, 0.15 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      // 火焰
      for (const dx of [-0.17, 0.17]){
        const f = 0.13 + Math.abs(Math.sin(t * 15 + dx * 12)) * 0.10;
        ctx.beginPath();
        ctx.moveTo((dx - 0.05) * u, -0.055 * u);
        ctx.lineTo((dx + 0.05) * u, -0.055 * u);
        ctx.lineTo(dx * u, (-0.055 + f) * u);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,150,40,.85)';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo((dx - 0.026) * u, -0.055 * u);
        ctx.lineTo((dx + 0.026) * u, -0.055 * u);
        ctx.lineTo(dx * u, (-0.055 + f * 0.55) * u);
        ctx.closePath();
        ctx.fillStyle = '#fff2b0';
        ctx.fill();
      }
      // 板身
      const g = ctx.createLinearGradient(0, -ride, 0, -0.04 * u);
      g.addColorStop(0, '#7d8bff');
      g.addColorStop(1, '#3b3f7a');
      ctx.fillStyle = g;
      roundRect(-0.32 * u, -ride, 0.64 * u, 0.085 * u, 0.042 * u);
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = '#1d2140';
      ctx.stroke();
      // 板面高光条
      ctx.fillStyle = 'rgba(180,220,255,.55)';
      roundRect(-0.22 * u, -ride + 0.016 * u, 0.44 * u, 0.018 * u, 0.009 * u);
      ctx.fill();

    } else if (bike === 'bike_ufo'){
      /* 小飞碟：悬浮圆盘，脚正好踩在盘顶 */
      const bob = Math.sin(t * 2.5) * u * 0.022;
      ride = u * 0.20 + bob;
      const ry = 0.078 * u;
      const cy = -ride + ry;               // 盘顶 = 脚底
      // 地面光斑
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.46 * u);
      glow.addColorStop(0, 'rgba(110,235,255,.45)');
      glow.addColorStop(1, 'rgba(110,235,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.46 * u, 0.12 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      // 盘身
      const g = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
      g.addColorStop(0, '#eaf8ff');
      g.addColorStop(0.55, '#a9cfe0');
      g.addColorStop(1, '#5f8496');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, cy, 0.40 * u, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = '#2b2418';
      ctx.stroke();
      // 舷灯
      for (const dx of [-0.27, -0.09, 0.09, 0.27]){
        ctx.beginPath();
        ctx.arc(dx * u, cy + ry * 0.42, 0.023 * u, 0, Math.PI * 2);
        ctx.fillStyle = Math.sin(t * 6 + dx * 20) > 0 ? '#7ef0ff' : '#3aa8c4';
        ctx.fill();
      }
      // 盘顶高光
      ctx.beginPath();
      ctx.ellipse(0, cy - ry * 0.15, 0.34 * u, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.42)';
      ctx.fill();
    }

    return ride;
  }

  let leanS = 0, lastFeetX = null;

  /* 狂暴形态用的红色贴图：把原图整张染红，缓存一份（同一张图只做一次） */
  let rageSprite = null, rageSrc = null;
  function getRageSprite(){
    if (!sprite || !sprite.complete || !sprite.naturalWidth) return null;
    if (rageSprite && rageSrc === sprite) return rageSprite;
    const w = sprite.naturalWidth, h = sprite.naturalHeight;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g2 = c.getContext('2d');
    // 先转灰度：保留明暗关系（肚子、阴影、描边都还在），再整体乘红色
    g2.filter = 'grayscale(1) contrast(1.12) brightness(1.06)';
    g2.drawImage(sprite, 0, 0, w, h);
    g2.filter = 'none';
    g2.globalCompositeOperation = 'multiply';
    g2.fillStyle = '#ff2a1c';
    g2.fillRect(0, 0, w, h);
    g2.globalCompositeOperation = 'destination-in';
    g2.drawImage(sprite, 0, 0, w, h);
    // 再补一层暖红，别让整只发闷
    g2.globalCompositeOperation = 'source-atop';
    g2.fillStyle = 'rgba(255,86,52,.16)';
    g2.fillRect(0, 0, w, h);
    g2.globalCompositeOperation = 'source-over';
    rageSprite = c; rageSrc = sprite;
    return c;
  }

  function drawRunner(){
    // 比原来抬一点，给脚下的座驾留出位置
    const baseGY = yAt(0.925);
    const size = Math.min(H * 0.30, W * 0.175);
    // 贴图是 156×180，按真实比例画（以前硬画成正方形，人被拉高 15%，
    // 主页舞台和跑酷画面里的人就会长得不一样，装扮也跟着错位）
    const SPRITE_K = 180 / 156;
    const feetX = laneX;

    /* 狂暴形态：无敌期间体型 1 倍 → 3 倍。车上滑板（=座驾）会跟着长一点，
       但长得比人慢，所以身高预算里要留出车的高度，别让头顶被画布切掉。 */
    const rg = rage;
    // 帽子/王冠会比头顶再高一点，狂暴时留出这部分，别让它顶出画面
    let accUp = 0;
    if (accId && typeof accBox === 'function'){
      const ab = accBox(accId);
      if (ab) accUp = Math.max(0, -(ab.y - ab.h / 2)) + 0.02;
    }
    const maxSc = Math.min(3, (H * 0.86) / (size * (SPRITE_K * (1 + accUp) + 0.148)));
    const sc = 1 + (maxSc - 1) * rg;
    const groundY = baseGY + (H * 0.97 - baseGY) * rg;
    const ds = size * sc;                    // 当前角色宽度
    const imgW = ds, imgH = ds * SPRITE_K;

    // 换道时整体倾斜（地铁跑酷那种侧倾感），按横向速度平滑
    const vx = lastFeetX === null ? 0 : (feetX - lastFeetX);
    lastFeetX = feetX;
    const leanTgt = Math.max(-1, Math.min(1, vx / (size * 0.20))) * 0.13;
    leanS += (leanTgt - leanS) * 0.3;
    const lean = leanS;

    // 弹跳：滑板/飞碟是浮动，轮子是路面颠簸（狂暴时步子更沉）
    const hovering = bike === 'bike_rocket' || bike === 'bike_ufo';
    const bounce = hovering
      ? 0
      : Math.abs(Math.sin(elapsed * (7 + speed / 260))) * 3.4;
    const bob = bounce * sc;

    // 影子（悬浮款影子小一点；狂暴时脚更沉、影子更大）
    const shrink = (hovering ? 0.78 : 1) * (1 + rg * 0.18);
    ctx.fillStyle = `rgba(0,0,0,${0.26 + rg * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(feetX, groundY + 3, ds * 0.36 * shrink, ds * 0.085 * shrink, 0, 0, Math.PI * 2);
    ctx.fill();

    // 无敌护盾光罩（狂暴时从金色变红色，尺寸跟着体型走）
    if (invLeft > 0){
      const cx = feetX, cy = groundY - imgH * 0.5;
      const r = Math.min(imgH * 0.62, Math.max(W, H) * 0.46) * (1 + Math.sin(elapsed * 5) * 0.03);
      const lr = Math.round(255);
      const lg = Math.round(214 - 168 * rg);
      const lb = Math.round(80 - 52 * rg);
      const gg = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, r * 1.08);
      gg.addColorStop(0, `rgba(${lr},${lg},${lb},0)`);
      gg.addColorStop(0.62, `rgba(${lr},${lg},${lb},.16)`);
      gg.addColorStop(0.9, `rgba(${lr},${lg},${lb},.5)`);
      gg.addColorStop(1, `rgba(${lr},${lg},${lb},0)`);
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.08, 0, Math.PI * 2);
      ctx.fill();
      // 外圈
      ctx.strokeStyle = `rgba(255,${Math.round(232 - 130 * rg)},${Math.round(140 - 90 * rg)},.98)`;
      ctx.lineWidth = Math.max(2.2, ds * 0.024);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      // 内圈
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.lineWidth = Math.max(1.2, ds * 0.012);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      // 旋转的能量弧
      for (let i = 0; i < 3; i++){
        const a0 = elapsed * 2.2 + i * Math.PI * 2 / 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r, a0, a0 + 0.55);
        ctx.strokeStyle = 'rgba(255,255,255,.95)';
        ctx.lineWidth = Math.max(2.4, ds * 0.02);
        ctx.stroke();
      }
    }

    ctx.save();
    // 狂暴时整个人带一点高频抖动，看着更"上头"
    const trem = rg > 0.55 ? rg * 1.5 : 0;
    ctx.translate(feetX + Math.sin(elapsed * 47) * trem, groundY + Math.cos(elapsed * 39) * trem * 0.6);
    ctx.rotate(lean);

    // 座驾一直画在脚下：无敌（滑板）时也是它，跟着人体一起放大，保证板比人宽露得出来
    let ride = 0;
    ctx.save();
    ctx.globalAlpha = Math.max(0.7, 1 - rg * 0.3);
    // 座驾涂装：彩虹款让画布上的色相自己转
    if (bikeRainbow) ctx.filter = `grayscale(1) sepia(1) saturate(3) hue-rotate(${Math.round((elapsed * 120) % 360)}deg) brightness(1.06)`;
    else if (bikeFilter && bikeFilter !== 'none') ctx.filter = bikeFilter;
    ride = drawVehicle(size * sc, elapsed);
    ctx.filter = 'none';
    ctx.restore();

    // 狂暴：身后一圈红光
    if (rg > 0.03){
      const rad = imgH * 0.66;
      const cy2 = -imgH * 0.5;
      const rgg = ctx.createRadialGradient(0, cy2, rad * 0.15, 0, cy2, rad);
      rgg.addColorStop(0, `rgba(255,86,40,${(0.34 * rg).toFixed(3)})`);
      rgg.addColorStop(0.55, `rgba(255,52,24,${(0.16 * rg).toFixed(3)})`);
      rgg.addColorStop(1, 'rgba(255,40,10,0)');
      ctx.fillStyle = rgg;
      ctx.beginPath();
      ctx.arc(0, cy2, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    if (sprite && sprite.complete && sprite.naturalWidth){
      // 皮肤滤镜（彩虹款做色相循环，跟主页舞台一个观感）
      if (skinRainbow){
        ctx.filter = `hue-rotate(${Math.round((elapsed * 150) % 360)}deg) saturate(1.7)`;
      } else if (skinFilter && skinFilter !== 'none'){
        ctx.filter = skinFilter;
      }
      // 座驾贴地，人跟着路面小幅起伏
      const bx = -FEET_RATIO * imgW;
      const by = -ride - imgH - bob;
      ctx.drawImage(sprite, bx, by, imgW, imgH);
      ctx.filter = 'none';

      // 红色狂暴态：同一张图染红后叠上去，越接近 3 倍越红
      const red = rg > 0.02 ? getRageSprite() : null;
      if (red){
        ctx.globalAlpha = Math.min(1, rg * 1.15);
        ctx.drawImage(red, bx, by, imgW, imgH);
        ctx.globalAlpha = 1;
      }

      // 狂暴：发光的怒眼 + 一道压下来的怒眉（原图是闭眼大笑，叠上去才凶）
      if (rg > 0.3){
        const a = (rg - 0.3) / 0.7;
        const ex = bx + imgW * (113 / 156);
        const ey = by + imgH * (13 / 180);
        const ew = imgW * (13 / 156);
        const eh = imgH * (6 / 180);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.shadowColor = 'rgba(255,226,130,.95)';
        ctx.shadowBlur = imgW * 0.05;
        ctx.fillStyle = '#fff7d4';
        [-0.55, 0.55].forEach((dx, i) => {
          ctx.save();
          ctx.translate(ex + ew * dx, ey);
          ctx.rotate((i ? -1 : 1) * 0.34);
          ctx.beginPath();
          ctx.ellipse(0, 0, ew * 0.44, eh * 0.32, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        ctx.restore();
        // 怒眉：内端压低
        ctx.save();
        ctx.globalAlpha = a * 0.95;
        ctx.strokeStyle = '#5c0f06';
        ctx.lineWidth = Math.max(2, ew * 0.26);
        ctx.lineCap = 'round';
        [-1, 1].forEach(s => {
          ctx.beginPath();
          ctx.moveTo(ex + s * ew * 1.0,  ey - eh * 1.0);
          ctx.lineTo(ex + s * ew * 0.22, ey - eh * 0.42);
          ctx.stroke();
        });
        ctx.restore();
      }

      // 狂暴：浑身冒火星
      if (rg > 0.45){
        const a = (rg - 0.45) / 0.55;
        for (let i = 0; i < 12; i++){
          const p = (elapsed * (0.55 + (i % 4) * 0.16) + i * 0.31) % 1;
          const px2 = bx + imgW * (0.16 + ((i * 37) % 68) / 100) + Math.sin(elapsed * 5 + i) * imgW * 0.018;
          const py2 = by + imgH * (0.98 - p * 0.9);
          const r2 = imgW * (0.012 + p * 0.016);
          ctx.globalAlpha = a * (1 - p) * 0.8;
          ctx.fillStyle = p < 0.55 ? '#ffd24a' : '#ff5a2a';
          ctx.beginPath();
          ctx.arc(px2, py2, r2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    } else {
      ctx.fillStyle = '#ffc933';
      ctx.beginPath();
      ctx.arc(0, -ride - ds * 0.45 - bob, ds * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2b2418';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // 头上的装扮：跟人一起晃、一起侧倾，但不吃皮肤滤镜（帽子该什么颜色就什么颜色）
    if (accId && sprite && sprite.complete && sprite.naturalWidth){
      const b = (typeof accBox === 'function') ? accBox(accId) : null;
      const im = accImage(accId);
      if (b && im && im.complete && im.naturalWidth){
        const aw = b.w * ds, ah = b.h * ds;
        ctx.save();
        ctx.translate(-FEET_RATIO * ds + b.x * ds, -ride - imgH - bob + b.y * imgH);
        ctx.rotate(b.r * Math.PI / 180);
        ctx.drawImage(im, -aw / 2, -ah / 2, aw, ah);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function roundRect(x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function draw(){
    ctx.save();
    if (shake > 0){
      const s = shake * 9;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    ctx.clearRect(-20, -20, W + 40, H + 40);
    drawSky();
    drawGround();
    drawScenery();
    // 远处物体先画
    drawObstacles();
    drawCoins();
    if (wrecks.length) drawWrecks();
    drawRunner();
    ctx.restore();

    if (hitFlash > 0){
      ctx.fillStyle = `rgba(255,90,60,${hitFlash * 0.3})`;
      ctx.fillRect(0, 0, W, H);
    }
    // 无敌金光闪（狂暴时是红光）
    if (shieldFlash > 0){
      ctx.fillStyle = `rgba(255,${Math.round(214 - 168 * rage)},${Math.round(80 - 52 * rage)},${shieldFlash * 0.22})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 狂暴：四周压一圈红，画面更"上头"
    if (rage > 0.02){
      const vg = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.32, W / 2, H * 0.55, Math.max(W, H) * 0.78);
      vg.addColorStop(0, 'rgba(255,40,10,0)');
      vg.addColorStop(1, `rgba(190,20,6,${(0.4 * rage).toFixed(3)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

    // 速度线
    if (running && speed > 500){
      ctx.strokeStyle = rage > 0.3
        ? `rgba(255,${Math.round(190 - 120 * rage)},${Math.round(150 - 120 * rage)},.5)`
        : 'rgba(255,255,255,.42)';
      for (let i = 0; i < 8; i++){
        const px = (i * 137 + elapsed * 700) % W;
        const py = H * (0.45 + (i % 3) * 0.16);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + 22, py);
        ctx.stroke();
      }
    }
  }

  function loop(t){
    if (!running && !over){ return; }
    if (!lastT) lastT = t;
    const dt = Math.min((t - lastT) / 1000, 0.05);
    lastT = t;
    if (!over) update(dt);
    else {
      // 撞车后仍在跑动画面，制造一点惯性
      if (shake > 0) shake = Math.max(0, shake - dt * 5);
      if (hitFlash > 0) hitFlash = Math.max(0, hitFlash - dt * 2.2);
    }
    draw();
    updateHUD();
    if (running || over) raf = requestAnimationFrame(loop);
  }

  function updateHUD(){
    const s = document.getElementById('runScore');
    if (s) s.textContent = Math.round(dist);
    const c = document.getElementById('runCoins');
    if (c && c.textContent !== String(gotCoins)) c.textContent = gotCoins;
    updateShieldUI();
  }

  /* 无敌按钮：滑板（踩着当前座驾）/ 滑行倒计时 / 滑板用完 三种状态 */
  const BIKE_ICON = {
    bike_scooter: '🛴', bike_ebike: '🛵', bike_moto: '🏍️',
    bike_rocket: '🚀', bike_ufo: '🛸'
  };
  let shieldPaintKey = '';
  function updateShieldUI(){
    const btn = document.getElementById('btnShield');
    if (!btn) return;
    if (!running || over){
      btn.hidden = true;
      shieldPaintKey = '';
      return;
    }
    btn.hidden = false;
    const on = invLeft > 0;
    const empty = !on && boardsLeft <= 0;
    btn.classList.toggle('on', on);
    btn.classList.toggle('rage', on && rage > 0.5);
    btn.classList.toggle('spent', empty);
    btn.disabled = empty;
    const txt = btn.querySelector('.rs-txt');
    const ic = btn.querySelector('.rs-ic');
    const num = btn.querySelector('.rs-num');
    const veh = BIKE_ICON[bike] || '🛴';
    if (on){
      const sec = Math.ceil(invLeft);
      const key = 't' + Math.floor(invLeft * 10);      // 每 0.1 秒刷一次，够顺滑又不费
      if (key !== shieldPaintKey){
        shieldPaintKey = key;
        btn.style.setProperty('--p', (invLeft / INV_TIME * 100).toFixed(1) + '%');
        if (txt && txt.textContent !== sec + 's') txt.textContent = sec + 's';
        const want = rage > 0.5 ? '🔥' : veh;
        if (ic && ic.textContent !== want) ic.textContent = want;
        if (num) num.hidden = true;
      }
    } else if (empty){
      const key = 'e' + boardsLeft;
      if (key !== shieldPaintKey){
        shieldPaintKey = key;
        btn.style.setProperty('--p', '0%');
        if (txt && txt.textContent !== '滑板用完了') txt.textContent = '滑板用完了';
        if (ic && ic.textContent !== '💨') ic.textContent = '💨';
        if (num){ num.hidden = false; num.textContent = '0'; }
      }
    } else {
      const key = 'r' + boardsLeft + bike;
      if (key !== shieldPaintKey){
        shieldPaintKey = key;
        btn.style.setProperty('--p', '100%');
        if (txt && txt.textContent !== '滑板 30s') txt.textContent = '滑板 30s';
        if (ic && ic.textContent !== veh) ic.textContent = veh;
        if (num){ num.hidden = false; num.textContent = String(boardsLeft); }
      }
    }
  }

  function init(){
    cv = document.getElementById('runCanvas');
    ctx = cv.getContext('2d');
    loadSprite();
    resize();
    window.addEventListener('resize', () => { if (cv) { resize(); draw(); } });
  }

  // 静止时的待机画面（街道 + 奶龙站着），持续重绘以便贴图加载完成后自动补上
  function idle(){
    if (!cv) init();
    resize();
    elapsed = 0.6;
    dist = 0;
    lane = 1;
    invLeft = 0;
    wrecks = [];
    shieldFlash = 0;
    rage = 0;
    laneX = laneCenterAt(1, 1);
    obstacles = [];
    coins = [];
    scenery = [];
    for (let i = 0; i < 14; i++){
      const z0 = i / 14;
      const d0 = distOfZ(Math.min(0.999, Math.max(0.03, z0)));
      scenery.push({ z: z0, d: d0, side: i % 2 ? -1 : 1,
        kind: i % 3 === 0 ? 'tree' : (i % 3 === 1 ? 'lamp' : 'block'),
        h: 0.6 + (i % 4) * 0.12 });
    }
    if (idleRaf) cancelAnimationFrame(idleRaf);
    let frames = 0;
    const tick = () => {
      if (running) return;
      elapsed += 0.012;                 // 轻微呼吸/车流滚动感
      roadOffset += 0.0016;
      scenery.forEach(s2 => {
        if (s2.d === undefined) s2.d = distOfZ(Math.min(0.999, Math.max(0.03, s2.z)));
        s2.d -= 0.0016;
        s2.z = zOfDist(s2.d);
        if (s2.z >= Z_NEAR_MAX){
          s2.d = D_FAR * (0.95 + Math.random() * 0.1);
          s2.z = zOfDist(s2.d);
        }
      });
      draw();
      frames++;
      idleRaf = requestAnimationFrame(tick);
    };
    idleRaf = requestAnimationFrame(tick);
  }

  let idleRaf = null;

  return {
    start, stop, move, idle, resize, pause, resume, togglePause, finish, setBike, setSkin, setAcc, setBikeSkin,
    activateInvincible, setBoardsLeft,
    get running(){ return running; },
    get paused(){ return paused; },
    get dist(){ return dist; },
    get invLeft(){ return invLeft; },
    get boardsLeft(){ return boardsLeft; },
    get rage(){ return rage; },
    get coins(){ return gotCoins; }
  };
})();