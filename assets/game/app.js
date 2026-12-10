/* ================= 奶娃快跑 · 本地单机版 ================= */
'use strict';

/* ---------- 存档 ---------- */
const SAVE_KEY = 'naiwa_run_save_v1';

/* ---------- 静态数据 ---------- */
/* 皮肤 = 座驾：整套外观就是下面这 5 辆车。
   以前那套「同一张奶娃图换颜色滤镜」的颜色皮肤已经下架，
   盲盒、收藏册、对局里的换皮肤面板，全都换成这 5 辆车。 */
const RAR_NAME = {N:'普通', R:'稀有', S:'史诗', SS:'传说'};
const RAR_ODDS = {
  normal:{N:60, R:30, S:9,  SS:1},
  pro:   {N:20, R:45, S:28, SS:7}
};

// 装扮
const ACCS = [
  {id:'acc_cap',    name:'小黄帽',  emoji:'🧢', desc:'跑起来帽子会飞的那种', price:260},
  {id:'acc_glasses',name:'墨镜',    emoji:'🕶️', desc:'跑步也要有型',         price:320},
  {id:'acc_scarf',  name:'红围巾',  emoji:'🧣', desc:'冬天跑不冷',           price:280},
  {id:'acc_phone',  name:'运动耳机',emoji:'🎧', desc:'边跑边听歌',           price:360},
  {id:'acc_crown',  name:'小王冠',  emoji:'👑', desc:'奶娃之王',             price:680}
];

/* 座驾 = 滑板（消耗品）：画布上按 id 画真车，同时也是无敌道具。
   只能拿金币按「块」买，买几块就有几次 30 秒无敌，用完要再买；
   抽奖、盲盒都开不出座驾（那是涂装的事，见下面的 PAINTS）。 */
const BIKES = [
  {id:'bike_scooter', name:'小黄滑板车', emoji:'🛴', desc:'入门款，腿短的福音', price:60,   rar:'N'},
  {id:'bike_ebike',   name:'电驴',       emoji:'🛵', desc:'通勤神器，一拧就走', price:150,  rar:'R'},
  {id:'bike_moto',    name:'机车',       emoji:'🏍️', desc:'限定的轰鸣声',       price:340,  rar:'S'},
  {id:'bike_rocket',  name:'火箭板',     emoji:'🚀', desc:'起飞，今天不做人',   price:680,  rar:'SS'},
  {id:'bike_ufo',     name:'小飞碟',     emoji:'🛸', desc:'悬浮款，不沾灰',     price:1100, rar:'SS'}
];
const BIKE_PACK = 5;            // 一次买几块（按 8 折）
function packPrice(b){ return Math.round(b.price * BIKE_PACK * 0.8); }

/* 形象 = 奶娃自己的款式（照地铁跑酷的「皮肤收藏册」做的）：
   还是同一只奶娃，靠一层滤镜换色，卡片按稀有度排，没解锁的先锁成「？？？」。
   filter 同时用在网页贴图和跑酷画布上；rainbow 走色相循环，画布那边有单独的开关。 */
const LOOKS = [
  {id:'look_plain', name:'原味奶娃', rar:'N',  price:0,    free:true,
   desc:'最经典的黄油色，笑起来一脸欠揍', filter:''},
  {id:'look_matcha',name:'抹茶奶娃', rar:'N',  price:400,
   desc:'一身茶绿，像刚喝完一杯抹茶', filter:'hue-rotate(72deg) saturate(.94)'},
  {id:'look_mint',  name:'薄荷奶娃', rar:'R',  price:700,
   desc:'凉丝丝的水绿色，夏天跑最合适', filter:'hue-rotate(116deg) saturate(1.02) brightness(1.05)'},
  {id:'look_berry', name:'草莓奶娃', rar:'R',  price:900,
   desc:'粉粉嫩嫩，跑两步就甜一嘴', filter:'hue-rotate(292deg) saturate(1.12) brightness(1.04)'},
  {id:'look_salt',  name:'海盐奶娃', rar:'R',  price:1100,
   desc:'淡淡的冰蓝色，咸得刚刚好', filter:'hue-rotate(156deg) saturate(.86) brightness(1.12)'},
  {id:'look_ghost', name:'幽灵奶娃', rar:'R',  price:1300,
   desc:'一身惨白，晚上跑容易吓到人', filter:'grayscale(1) brightness(1.2) contrast(.94)'},
  {id:'look_peach', name:'蜜桃奶娃', rar:'S',  price:1800,
   desc:'蜜桃色果肉，捏一下会出水', filter:'hue-rotate(-16deg) saturate(1.14) brightness(1.07)'},
  {id:'look_bolt',  name:'闪电奶娃', rar:'S',  price:2200,
   desc:'亮到发光的电光黄，眼睛疼', filter:'saturate(2.2) contrast(1.08) brightness(1.1)'},
  {id:'look_rainbow',name:'彩虹奶娃', rar:'SS', price:3200,
   desc:'颜色一直在变，看久了会晕', filter:'', rainbow:true}
];

/* 座驾涂装（= 座驾皮肤）：只能靠钥匙开盲盒出，同一种不会重复开出来。
   拿到后在商城「座驾」给车染色，画布上的车也跟着变色（rainbow 走色相循环）。 */
const PAINTS = [
  {id:'paint_stock',  name:'原厂漆', rar:'N',  desc:'出厂什么样就什么样', filter:''},
  {id:'paint_neon',   name:'薄荷绿', rar:'R',  desc:'凉丝丝的薄荷色，夜里最扎眼', filter:'grayscale(1) sepia(1) saturate(4.2) hue-rotate(80deg) brightness(1.03)'},
  {id:'paint_lava',   name:'珊瑚红', rar:'R',  desc:'像刚从炉子里推出来',         filter:'grayscale(1) sepia(1) saturate(5) hue-rotate(315deg) brightness(1.02)'},
  {id:'paint_ice',    name:'冰蓝',   rar:'R',  desc:'跑起来带冷风',               filter:'grayscale(1) sepia(1) saturate(3.6) hue-rotate(175deg) brightness(1.06)'},
  {id:'paint_void',   name:'碳黑',   rar:'S',  desc:'哑光黑，低调但贵',           filter:'grayscale(1) brightness(.5) contrast(1.6)'},
  {id:'paint_cyber',  name:'樱花粉', rar:'S',  desc:'一整辆都是粉的，很嚣张',     filter:'grayscale(1) sepia(1) saturate(4.2) hue-rotate(240deg) brightness(1.04)'},
  {id:'paint_gold',   name:'鎏金',   rar:'SS', desc:'整辆车都是钱的味道',         filter:'grayscale(1) sepia(1) saturate(4) hue-rotate(8deg) brightness(1.1)'},
  {id:'paint_rainbow',name:'彩虹',   rar:'SS', desc:'颜色一直在转',               filter:'grayscale(1) sepia(1) saturate(3) hue-rotate(200deg) brightness(1.06)', rainbow:true}
];
function findPaint(id){ return PAINTS.find(p => p.id === id); }
function paintFilter(id){ const p = findPaint(id) || PAINTS[0]; return p.filter || 'none'; }
function paintRainbow(id){ const p = findPaint(id) || PAINTS[0]; return !!p.rainbow; }
function paintName(id){ const p = findPaint(id); return p ? p.name : PAINTS[0].name; }
/* 给一个图标（emoji）套上涂装：网页这边用 CSS filter，彩虹款走色相循环 */
function paintVehHTML(emoji, paint, cls){
  const p = paint || findPaint(state.currentPaint) || PAINTS[0];
  const c = ['veh-paint', cls || '', p.rainbow ? 'rainbow-paint' : ''].filter(Boolean).join(' ');
  const st = (!p.rainbow && p.filter) ? ` style="filter:${p.filter}"` : '';
  return `<span class="${c}"${st}>${emoji}</span>`;
}

// 抽奖池
const PRIZES = [
  {id:'p_coin30',  label:'30 🪙',  weight:24, type:'coin', val:30},
  {id:'p_coin60',  label:'60 🪙',  weight:18, type:'coin', val:60},
  {id:'p_coin120', label:'120 🪙', weight:10, type:'coin', val:120},
  {id:'p_key1',    label:'1 🔑',   weight:24, type:'key',  val:1},
  {id:'p_key2',    label:'2 🔑',   weight:10, type:'key',  val:2},
  {id:'p_key3',    label:'3 🔑',   weight:7,  type:'key',  val:3},
  {id:'p_big',     label:'大礼包', weight:4, type:'big', val:0}
];
const LOTTERY_COST = 80;

const KEY_PACKS = [
  {id:'k1',  name:'1 把钥匙',  keys:1,  price:100, desc:'开一次普通盲盒'},
  {id:'k5',  name:'5 把钥匙',  keys:5,  price:450, desc:'比单买省 50 🪙', hot:true},
  {id:'k10', name:'10 把钥匙', keys:10, price:850, desc:'比单买省 150 🪙'},
  {id:'k30', name:'30 把钥匙', keys:30, price:2400, desc:'开箱开到手软'}
];

/* ================= 每日 / 每周任务 =================
   照地铁跑酷那套做的：系统派任务，进度自动统计，
   做完点「领取」拿金币和经验，没做完点「前往」直接跳过去做。
   ev = 统计口径（跑了几局、跑了多少米、捡了多少金币、开箱几次…）
   go = 点「前往」跳哪个页（home 主页 / shop:bike 商城单车 / box 盲盒）。 */
const DAY_MISSIONS = [
  {id:'d_login',  name:'登录游戏 1 次',      ev:'login',   target:1,   coin:120, exp:10, act:10, go:'home'},
  {id:'d_run',    name:'跑 1 局',            ev:'run',     target:1,   coin:100, exp:10, act:10, go:'home'},
  {id:'d_dist',   name:'累计跑 800 米',       ev:'dist',    target:800, coin:160, exp:15, act:15, go:'home'},
  {id:'d_coin',   name:'累计捡 60 枚金币',    ev:'coin',    target:60,  coin:100, exp:10, act:15, go:'home'},
  {id:'d_box',    name:'开 1 次盲盒',         ev:'box',     target:1,   coin:80,  exp:10, act:15, go:'box'},
  {id:'d_draw',   name:'商城抽奖 1 次',       ev:'lottery', target:1,   coin:80,  exp:10, act:15, go:'shop:lottery'},
  {id:'d_bike',   name:'换 1 次座驾',         ev:'bike',    target:1,   coin:60,  exp:10, act:10, go:'shop:bike'}
];
const WEEK_MISSIONS = [
  {id:'w_login',  name:'累计登录 5 天',       ev:'loginDay', target:5,    coin:600,  exp:40, act:20, go:'home'},
  {id:'w_run',    name:'累计跑 15 局',        ev:'run',      target:15,   coin:800,  exp:60, act:20, go:'home'},
  {id:'w_dist',   name:'累计跑 6000 米',      ev:'dist',     target:6000, coin:900,  exp:70, act:20, go:'home'},
  {id:'w_coin',   name:'累计捡 400 枚金币',   ev:'coin',     target:400,  coin:1000, exp:80, act:20, go:'home'},
  {id:'w_box',    name:'累计开箱 10 次',      ev:'box',      target:10,   coin:700,  exp:50, act:20, go:'box'},
  {id:'w_draw',   name:'累计抽奖 10 次',      ev:'lottery',  target:10,   coin:700,  exp:50, act:20, go:'shop:lottery'},
  {id:'w_exp',    name:'累计获得 1500 经验',   ev:'exp',      target:1500, coin:800,  exp:50, act:20, go:'home'}
];
// 活跃度里程碑：攒够活跃度就能领宝箱
const DAY_GIFTS  = [
  {at:20,  coin:300},
  {at:40,  keys:1, rides:3},
  {at:70,  coin:800},
  {at:90,  coin:1500, keys:2}
];
const WEEK_GIFTS = [
  {at:40,  coin:800},
  {at:80,  keys:2, rides:5},
  {at:110, coin:1600},
  {at:140, keys:3, coin:2000}
];

const DEFAULT_STATE = () => ({
  coins: 120,
  keys: 2,
  exp: 0,
  accs: [],
  currentAcc: null,
  looks: ['look_plain'],
  currentLook: 'look_plain',
  bikes: ['bike_scooter'],
  currentBike: 'bike_scooter',
  rides: { bike_scooter: 5 },   // 每款座驾还剩几块（一块 = 一次 30 秒无敌）
  paints: ['paint_stock'],      // 座驾涂装，盲盒限定
  currentPaint: 'paint_stock',  // 现在染的颜色
  miss: null,                 // 每日/每周任务进度，见 ensurePeriods()
  memos: [],
  stats: {done:0, earned:0, streak:0, lastDay:null},
  run: {best:0, today:0, day:null, plays:0},
  sfx: true,
  dateKey: todayKey(),
  seq: 1
});

/* ---------- 工具 ---------- */
function todayKey(d){ d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function yesterdayKey(){ const d = new Date(); d.setDate(d.getDate()-1); return todayKey(d); }
function uid(){ state.seq++; return 'id' + Date.now().toString(36) + '_' + state.seq; }
function findAcc(id){ return ACCS.find(a => a.id === id); }
function findBike(id){ return BIKES.find(b => b.id === id); }
function findLook(id){ return LOOKS.find(l => l.id === id); }
/* 形象的滤镜：普通款没有滤镜，彩虹款交给 CSS / 画布的色相循环 */
function lookFilter(id){
  const l = findLook(id) || LOOKS[0];
  return l.filter || 'none';
}
function lookRainbow(id){
  const l = findLook(id) || LOOKS[0];
  return !!l.rainbow;
}
function calcLevel(exp){ return Math.floor(exp / 200) + 1; }
function levelProgress(exp){ return Math.round((exp % 200) / 200 * 100); }
function weightedPick(map){
  let total = 0; for (const k in map) total += map[k];
  let r = Math.random() * total;
  for (const k in map){ r -= map[k]; if (r <= 0) return k; }
  return Object.keys(map)[0];
}
/* 车辆图标（emoji）：皮肤现在是车，不再用贴图滤镜 */
function vehHTML(bike, cls){
  return `<span class="veh-ic ${cls || ''}" aria-hidden="true">${bike.emoji}</span>`;
}

/* ---------- 座驾库存：一块 = 一次无敌 ----------
   座驾只能在商城用金币按「块」买，买几块就有几次 30 秒无敌；
   抽奖、盲盒都开不出座驾，盲盒只出涂装。 */
const RIDE_START = 5;           // 开局那辆免费滑板车带几块
const RIDE_GIFT  = 3;           // 老存档迁移时，其它已拥有的车补几块

function ridesOf(id){
  const map = state.rides || {};
  return Math.max(0, Math.floor(Number(map[id]) || 0));
}
function currentRides(){ return ridesOf(state.currentBike); }
function totalRides(){
  const map = state.rides || {};
  return Object.keys(map).reduce((s, id) => s + ridesOf(id), 0);
}
function addRides(id, n){
  if (!state.rides || typeof state.rides !== 'object') state.rides = {};
  state.rides[id] = Math.max(0, ridesOf(id) + Math.floor(Number(n) || 0));
}
/* 把库存同步给跑酷画布上的按钮（数字角标） */
function syncRides(){
  try { RunGame.setBoardsLeft(currentRides()); } catch(e){}
}

/* ---------- 每日 / 每周任务的统计底座 ---------- */
/* 本周 = 从周一算起，返回周一的日期串，跨周就换 key */
function weekKey(){
  const d = new Date();
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  return todayKey(t);
}
function blankPeriod(key){
  return {key, c:{}, claimed:[], act:0, actClaimed:[], loginDays:[]};
}
/* 存档里的进度结构可能残缺（老版本 / 手改过），补齐再算 */
function fixPeriod(p, key){
  if (!p || p.key !== key) return blankPeriod(key);
  if (!p.c || typeof p.c !== 'object') p.c = {};
  if (!Array.isArray(p.claimed)) p.claimed = [];
  if (!Array.isArray(p.actClaimed)) p.actClaimed = [];
  if (!Array.isArray(p.loginDays)) p.loginDays = [];
  p.act = Number(p.act) || 0;
  return p;
}
/* 跨天 / 跨周就在这里滚一遍，render 和 track 都会先调它 */
function ensurePeriods(){
  if (!state.miss || typeof state.miss !== 'object') state.miss = {};
  const m = state.miss;
  const dk = todayKey(), wk = weekKey();
  m.day = fixPeriod(m.day, dk);
  m.week = fixPeriod(m.week, wk);
  if (!Array.isArray(m.week.loginDays)) m.week.loginDays = [];
  if (!m.week.loginDays.includes(dk)) m.week.loginDays.push(dk);
  m.week.c.loginDay = m.week.loginDays.length;
  m.day.c.login = 1;              // 打开游戏就算登录
  // 连续登录天数：跨天第一次进来才 +1
  if (state.stats.lastDay !== dk){
    state.stats.streak = (state.stats.lastDay === yesterdayKey()) ? (state.stats.streak || 0) + 1 : 1;
    state.stats.lastDay = dk;
  }
}
/* 记一次行为：跑完一局、捡到金币、开箱、抽奖…每日和每周两边一起加 */
function track(ev, n){
  const o = {}; o[ev] = n;
  trackAll(o);
}
function trackAll(obj){
  const keys = Object.keys(obj || {}).filter(k => Number(obj[k]) > 0);
  if (!keys.length) return;
  ensurePeriods();
  [state.miss.day, state.miss.week].forEach(p => {
    keys.forEach(k => { p.c[k] = (p.c[k] || 0) + Number(obj[k]); });
  });
  save();
  const page = document.getElementById('page-task');
  if (page && page.classList.contains('on')) renderTask();
  renderHome();
}
function missVal(scope, ms){
  const p = state.miss[scope];
  if (!p) return 0;
  if (ms.ev === 'loginDay') return (p.loginDays || []).length;
  return p.c[ms.ev] || 0;
}
function missClaimed(scope, ms){ return (state.miss[scope].claimed || []).includes(ms.id); }
function missDone(scope, ms){ return missVal(scope, ms) >= ms.target; }
function missListOf(scope){ return scope === 'day' ? DAY_MISSIONS : WEEK_MISSIONS; }
function missGiftsOf(scope){ return scope === 'day' ? DAY_GIFTS : WEEK_GIFTS; }
function actMax(scope){ return missListOf(scope).reduce((s, m) => s + m.act, 0); }
function claimableCount(scope){
  return missListOf(scope).filter(m => missDone(scope, m) && !missClaimed(scope, m)).length;
}

/* 奶娃本体（按当前形象上色）+ 头上戴的装扮（acc.js 里画的 SVG）
   accId 传 null = 不戴装扮；lookId 不传 = 用存档里正在用的形象 */
function naiwaHTML(accId, cls, lookId){
  const acc = accId === undefined ? state.currentAcc : accId;
  const lid = lookId === undefined ? state.currentLook : lookId;
  const look = findLook(lid) || LOOKS[0];
  const rainbow = !!look.rainbow;
  const style = (!rainbow && look.filter) ? ` style="filter:${look.filter}"` : '';
  const klass = [(cls || ''), rainbow ? 'look-rainbow' : ''].filter(Boolean).join(' ');
  return `<img src="naiwa-cut.png" alt="奶娃" class="${klass}"${style}>` + (acc ? accHTML(acc) : '');
}

/* 形象小图：商城卡片里那张缩略的奶娃（按款式上色） */
function lookThumbHTML(look){
  if (!look) return '';
  const rb = !!look.rainbow;
  const style = (!rb && look.filter) ? ` style="filter:${look.filter}"` : '';
  return `<img class="look-thumb${rb ? ' look-rainbow' : ''}" src="naiwa-cut.png" alt=""${style}>`;
}

/* ---------- 存档读写 ---------- */
let state = null;

function load(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw){ state = DEFAULT_STATE(); save(); return; }
    const data = JSON.parse(raw);
    state = Object.assign(DEFAULT_STATE(), data);
    state.stats = Object.assign({done:0, earned:0, streak:0, lastDay:null}, data.stats || {});
    state.run = Object.assign({best:0, today:0, day:null, plays:0}, data.run || {});
    state.bikes = (Array.isArray(data.bikes) ? data.bikes : []).filter(id => findBike(id));
    if (!state.bikes.length) state.bikes = ['bike_scooter'];
    if (!state.bikes.includes('bike_scooter')) state.bikes.unshift('bike_scooter');
    if (!findBike(state.currentBike) || !state.bikes.includes(state.currentBike)) state.currentBike = state.bikes[0];
    // 老存档里的颜色皮肤已下架，清掉免得越存越大
    delete state.skins; delete state.currentSkin;
    // 形象：老存档没这个字段，补一只原味奶娃
    state.looks = (Array.isArray(data.looks) ? data.looks : []).filter(id => findLook(id));
    if (!state.looks.includes('look_plain')) state.looks.unshift('look_plain');
    if (!findLook(state.currentLook) || !state.looks.includes(state.currentLook)) state.currentLook = 'look_plain';
    state.accs = Array.isArray(data.accs) ? data.accs : [];
    // 座驾库存：老存档里的滑板库存（boards）原样搬过来，没库存的按已拥有的车补
    if (!state.rides || typeof state.rides !== 'object' || Array.isArray(state.rides)) state.rides = {};
    if (!data.rides) state.rides = {};          // 老存档没有 rides，先按老的 boards 搬
    if (data.boards && typeof data.boards === 'object' && !Array.isArray(data.boards)){
      Object.keys(data.boards).forEach(id => {
        if (state.rides[id] === undefined) state.rides[id] = Math.max(0, Math.floor(Number(data.boards[id]) || 0));
      });
    }
    state.bikes.forEach((id, i) => {
      if (state.rides[id] === undefined) state.rides[id] = (i === 0 ? RIDE_START : RIDE_GIFT);
    });
    Object.keys(state.rides).forEach(id => {
      if (!findBike(id)) delete state.rides[id];
      else state.rides[id] = Math.max(0, Math.floor(Number(state.rides[id]) || 0));
    });
    if (state.rides.bike_scooter === undefined) state.rides.bike_scooter = RIDE_START;
    delete state.boards;
    // 座驾涂装：盲盒限定，老存档补一块原厂漆
    state.paints = (Array.isArray(data.paints) ? data.paints : []).filter(id => findPaint(id));
    if (!state.paints.includes('paint_stock')) state.paints.unshift('paint_stock');
    if (!findPaint(state.currentPaint) || !state.paints.includes(state.currentPaint)) state.currentPaint = 'paint_stock';
    state.memos = Array.isArray(data.memos) ? data.memos : [];
    // 手写的「今日计划 / 本周待办」已经下线，老存档里的字段顺手清掉
    delete state.tasks; delete state.week;
    // 音效开关：老存档没有这个字段，默认开着
    state.sfx = data.sfx !== false;
    // 跨天 / 跨周：任务进度在这里滚一遍
    ensurePeriods();
    save();
  }catch(e){
    console.warn('存档读取失败，已重建', e);
    state = DEFAULT_STATE(); save();
    setTimeout(()=>toast('存档读不出来，已经给你开了一份新的','bad'), 1200);
  }
}
function save(){
  try{ localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
  catch(e){ toast('保存失败，浏览器可能满了','bad'); }
}

/* ---------- 提示 ---------- */
function toast(msg, type){
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast' + (type ? ' ' + type : '');
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(()=>el.remove(), 2100);
}

/* ---------- 弹窗 ---------- */
function openModal(html){
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modal').hidden = false;
}
function closeModal(){ document.getElementById('modal').hidden = true; }

/* ---------- 页面切换 ---------- */
let currentTab = 'home';
function switchTab(tab){
  // 换皮肤面板开着时切页，先收起来
  try { closeSkinPicker(true); } catch(e){}
  // 离开主页时自动暂停，回来还能接着跑
  if (currentTab === 'home' && tab !== 'home' && RunGame.running && !RunGame.paused){
    try { togglePause(); } catch(e){}
  }
  currentTab = tab;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('on'));
  const page = document.getElementById('page-' + tab);
  if (page) page.classList.add('on');
  document.querySelectorAll('.tabbtn').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  window.scrollTo({top:0, behavior:'smooth'});
  render();
  // 回到主页时重绘跑酷场景
  if (tab === 'home' && !RunGame.running){
    try { RunGame.idle(); } catch(e){}
  }
}

/* ================= 渲染 ================= */
function render(){
  renderHUD();
  renderHome();
  renderTask();
  renderShop();
  renderBox();
  syncRides();                 // 滑板数量角标跟着存档走
}

/* --- 顶部 --- */
function renderHUD(){
  const av = document.getElementById('hudAvatar');
  av.innerHTML = naiwaHTML(null);
  document.getElementById('hudLevel').textContent = 'Lv.' + calcLevel(state.exp);
  document.getElementById('hudExp').style.width = levelProgress(state.exp) + '%';
  document.getElementById('hudCoins').textContent = state.coins;
  document.getElementById('hudKeys').textContent = state.keys;
}

/* --- 主页 --- */
function renderHome(){
  renderRunHUD();
  ensurePeriods();
  const mClaimed = state.miss.day.claimed.length;
  const mCan = claimableCount('day');

  // 舞台：奶娃本体（当前形象）+ 当前座驾
  const bike = findBike(state.currentBike) || BIKES[0];
  const look = findLook(state.currentLook) || LOOKS[0];
  const paint = findPaint(state.currentPaint) || PAINTS[0];
  document.getElementById('skinName').textContent = look.name;
  document.getElementById('stageNaiwa').innerHTML = naiwaHTML();
  const bikeEl = document.getElementById('stageBike');
  bikeEl.innerHTML = paintVehHTML(bike.emoji, paint);
  bikeEl.style.opacity = '1';
  // 跑酷场景里的座驾跟着换
  try { RunGame.setBike(bike.id); } catch(e){}
  // 座驾涂装：画布上那辆车也染色
  try { RunGame.setBikeSkin(paintFilter(paint.id), paintRainbow(paint.id)); } catch(e){}
  // 跑酷画布上的奶娃也换成当前形象的颜色（彩虹款走色相循环）
  try { RunGame.setSkin(lookFilter(look.id), lookRainbow(look.id)); } catch(e){}
  // 装扮（帽子/王冠这些）也一起戴上
  try { RunGame.setAcc(state.currentAcc); } catch(e){}
  syncSkinButton();

  const tags = [];
  tags.push(`<span class="tag skin">${RAR_NAME[look.rar]} · ${look.name}</span>`);
  tags.push(`<span class="tag skin">${bike.emoji} ${bike.name} · ${RAR_NAME[bike.rar]}</span>`);
  if (paint.id !== 'paint_stock') tags.push(`<span class="tag acc">🎨 ${paint.name}</span>`);
  const acc = findAcc(state.currentAcc);
  if (acc) tags.push(`<span class="tag acc">${acc.emoji} ${acc.name}</span>`);
  document.getElementById('stageTags').innerHTML = tags.join('');

  // 摘要
  document.getElementById('sumTaskTxt').textContent =
    mCan ? `${mCan} 个任务可领奖`
    : mClaimed >= DAY_MISSIONS.length ? '今天的任务清完了'
    : `活跃度 ${state.miss.day.act} / ${actMax('day')}`;
  const affordable = countAffordable();
  document.getElementById('sumShopTxt').textContent =
    affordable > 0 ? `有 ${affordable} 件买得起` : `${state.coins} 🪙 · 再攒攒`;
  document.getElementById('sumBoxTxt').textContent =
    state.keys >= 3 ? `钥匙够开高级 ${Math.floor(state.keys/3)} 次`
    : state.keys >= 1 ? `钥匙 ${state.keys} 把 · 能开普通`
    : '钥匙不够，先去商城';
}

/* --- 跑酷成绩显示 --- */
function renderRunHUD(){
  const today = todayKey();
  if (state.run.day !== today){ state.run.day = today; state.run.today = 0; }
  const el1 = document.getElementById('runBest');
  const el2 = document.getElementById('runToday');
  const el3 = document.getElementById('runScore');
  if (el1) el1.textContent = state.run.best;
  if (el2) el2.textContent = state.run.today;
  if (el3 && !RunGame.running) el3.textContent = '0';
}

/* --- 一局结束：算金币、写存档 --- */
function finishRun(res){
  const today = todayKey();
  if (state.run.day !== today){ state.run.day = today; state.run.today = 0; }

  state.run.today += 1;
  state.run.plays += 1;
  if (res.dist > state.run.best) state.run.best = res.dist;

  const gain = Math.max(0, res.gain);
  const expGain = Math.round(res.dist / 6);
  state.coins += gain;
  // 金币改成按捡到的数量结算后，经验改按距离算，免得跑很远经验却几乎不涨
  state.exp += expGain;
  state.stats.earned += gain;
  save();
  // 每日 / 每周任务：局数、里程、金币、经验一起记
  trackAll({run:1, dist: Math.round(res.dist), coin: gain, exp: expGain});

  setPausedUI(false);
  closeSkinPicker(true);
  document.getElementById('btnPause').hidden = true;
  document.getElementById('btnShield').hidden = true;
  document.getElementById('btnSfx').hidden = true;
  document.getElementById('btnSkin').hidden = true;
  document.getElementById('runResult').hidden = false;
  document.getElementById('rrDist').textContent = res.dist + ' 米';
  document.getElementById('rrCoin').textContent = '+' + gain;
  const isBest = res.dist >= state.run.best && res.dist > 0;
  document.getElementById('rrTitle').textContent = isBest ? '新纪录！' : '跑完了';
  const center = document.getElementById('runCenter');
  if (center) center.classList.add('hide');

  renderRunHUD();
  renderHUD();
  toast('本局 +' + gain + ' 🪙', 'good');
}

/* --- 开始一局 --- */
function beginRun(){
  closeSkinPicker(true);
  setPausedUI(false);
  document.getElementById('runResult').hidden = true;
  document.getElementById('runCenter').classList.add('hide');
  document.getElementById('runHint').textContent = '↑ ↓ 换道躲车 · 开跑后右上角 ⏸ 暂停';
  document.getElementById('btnPause').hidden = false;
  document.getElementById('btnSfx').hidden = false;
  document.getElementById('btnSkin').hidden = false;
  Sfx.unlock();                 // 在点击手势里解锁音频
  const bike = findBike(state.currentBike) || BIKES[0];
  try { RunGame.setBike(bike.id); } catch(e){}
  try { RunGame.setBikeSkin(paintFilter(state.currentPaint), paintRainbow(state.currentPaint)); } catch(e){}
  try { RunGame.setSkin(lookFilter(state.currentLook), lookRainbow(state.currentLook)); } catch(e){}
  try { RunGame.setAcc(state.currentAcc); } catch(e){}
  syncSkinButton();
  syncRides();                 // 开局先把这块板还剩几块告诉按钮
  RunGame.start(finishRun);
}

/* --- 暂停 / 继续（地铁跑酷式） --- */
function setPausedUI(on){
  const panel = document.getElementById('runPaused');
  if (panel) panel.hidden = !on;
  const btn = document.getElementById('btnPause');
  if (btn) btn.hidden = !!on;
}

function togglePause(){
  if (!RunGame.running) return;
  if (RunGame.paused){
    if (RunGame.resume()){
      setPausedUI(false);
      document.getElementById('btnPause').hidden = false;
    }
  } else {
    if (RunGame.pause()){
      document.getElementById('rpDist').textContent = Math.round(RunGame.dist);
      setPausedUI(true);
    }
  }
}

/* --- 无敌：一块座驾滑 30 秒，用一块少一块，用完去商城买 --- */
function useInvincible(){
  if (!RunGame.running || RunGame.paused) return;
  if (RunGame.invLeft > 0) return;                    // 正在滑，别叠加
  const bike = findBike(state.currentBike) || BIKES[0];
  const left = ridesOf(bike.id);
  if (left <= 0){
    Sfx.ui && Sfx.ui();
    return toast(`${bike.name} 用完了，去商城「座驾」再买几块`, 'bad');
  }
  addRides(bike.id, -1);
  save();
  RunGame.setBoardsLeft(ridesOf(bike.id));
  if (!RunGame.activateInvincible()){
    addRides(bike.id, 1); save();                 // 没开起来就把那块还回去
    RunGame.setBoardsLeft(ridesOf(bike.id));
    return;
  }
  const rest = ridesOf(bike.id);
  toast(`踩上 ${bike.name} · 30 秒无敌，还剩 ${rest} 块${rest ? '' : '（用完了）'}`, 'good');
  renderHUD();
}

/* ================= 皮肤（= 座驾）：随时换 =================
   地铁跑酷那种，跑到一半也能换一辆。
   主页舞台、对局画布、收藏册三处一起换，并写进存档。
================================================= */
let skinPickerMode = null;   // 'run' = 开面板时自动暂停，关面板自动继续；'pause' = 从暂停面板进来

/* 把当前座驾同步到右下角小图标 */
function syncSkinButton(){
  const bike = findBike(state.currentBike) || BIKES[0];
  const face = document.getElementById('btnSkinFace');
  if (face) face.innerHTML = paintVehHTML(bike.emoji, findPaint(state.currentPaint) || PAINTS[0]);
}

/* 换上一辆车（id 必须是已拥有的） */
function wearSkin(id, opts){
  const bike = findBike(id);
  if (!bike || !state.bikes.includes(bike.id)) return false;
  const changed = state.currentBike !== bike.id;
  state.currentBike = bike.id;
  save();
  render();                     // 舞台 / 收藏册"骑着"标记一起刷新
  try { RunGame.setBike(bike.id); } catch(e){}
  syncSkinButton();
  renderSkinPicker();
  // 每辆车各有各的滑板库存，换车后按钮上的数字跟着换
  syncRides();
  if (changed && !(opts && opts.silent)) Sfx.skin();
  if (!(opts && opts.silent)) toast(`${bike.name} 骑上了 · 库存 ${ridesOf(bike.id)} 块`, 'good');
  return true;
}

/* 面板内容：当前座驾预览 + 全部 5 辆车（没买的显示价格，点一下就买） */
function renderSkinPicker(){
  const grid = document.getElementById('rskGrid');
  if (!grid) return;
  const cur = findBike(state.currentBike) || BIKES[0];
  const paint = findPaint(state.currentPaint) || PAINTS[0];
  const pv = document.getElementById('rskPreview');
  if (pv) pv.innerHTML = paintVehHTML(cur.emoji, paint, 'xl');
  const nameEl = document.getElementById('rskName');
  if (nameEl) nameEl.textContent = cur.name;
  const subEl = document.getElementById('rskSub');
  if (subEl) subEl.textContent = `${RAR_NAME[cur.rar]} · 库存 ${currentRides()} 块 · 单价 ${cur.price}🪙`;
  grid.innerHTML = BIKES.map(b => {
    const qty = ridesOf(b.id);
    const owned = qty > 0 || state.bikes.includes(b.id);
    const on = b.id === state.currentBike;
    return `
    <button class="rsk-cell ${on ? 'on' : ''} ${owned ? '' : 'locked'}" data-rsk="${b.id}" title="${b.name}">
      ${owned ? paintVehHTML(b.emoji, paint) : '<span class="veh-ic">🔒</span>'}
      <span class="rsk-cn">${b.name}</span>
      <span class="rsk-rar r-${b.rar}">${owned ? '×' + qty : b.price + '🪙'}</span>
    </button>`;
  }).join('');
}

/* 打开面板：mode='run' 从对局按钮进（自动暂停），'pause' 从暂停面板进 */
function openSkinPicker(mode){
  if (!RunGame.running) return;
  const panel = document.getElementById('runSkins');
  if (!panel) return;
  skinPickerMode = mode || 'run';
  document.getElementById('runPaused').hidden = true;
  document.getElementById('btnSkin').hidden = true;
  if (skinPickerMode === 'run'){
    if (!RunGame.paused) RunGame.pause();
  }
  renderSkinPicker();
  panel.hidden = false;
  Sfx.ui();
}

/* 关闭面板：从对局进来的接着跑，从暂停面板进来的退回暂停面板 */
function closeSkinPicker(force){
  const panel = document.getElementById('runSkins');
  if (!panel || panel.hidden){ skinPickerMode = null; return; }
  panel.hidden = true;
  const mode = skinPickerMode;
  skinPickerMode = null;
  if (mode === 'run'){
    document.getElementById('btnSkin').hidden = false;
    document.getElementById('btnPause').hidden = false;
    if (!force && RunGame.running) RunGame.resume();
  } else if (mode === 'pause'){
    if (!force && RunGame.running){
      document.getElementById('rpDist').textContent = Math.round(RunGame.dist);
      setPausedUI(true);
    }
  }
}

/* --- 音效开关（对局右上角按钮 + 暂停面板里那个） --- */
function applySfxUI(){
  const on = !Sfx.muted;
  const btn = document.getElementById('btnSfx');
  if (btn){
    btn.classList.toggle('muted', !on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.title = on ? '音效开（M 键切换）' : '音效已关（M 键打开）';
  }
  const rp = document.getElementById('rpSfx');
  if (rp){
    rp.classList.toggle('off', !on);
    rp.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  const ic = document.getElementById('rpSfxIc');
  if (ic) ic.textContent = on ? '🔊' : '🔇';
  const tx = document.getElementById('rpSfxTxt');
  if (tx) tx.textContent = on ? '音效：开' : '音效：关';
}

function setSfx(on){
  on = !!on;
  Sfx.setMuted(!on);
  state.sfx = on;
  save();
  applySfxUI();
  if (on){
    Sfx.unlock();
    Sfx.coin();               // 打开时给个“叮”，确认有声音了
    toast('音效已打开 🔊', 'good');
  } else {
    toast('音效已关闭 🔇', '');
  }
}

function toggleSfx(){ setSfx(Sfx.muted); }

/* --- 暂停中结束本局：保留成绩直接结算 --- */
function endRunFromPause(){
  const res = RunGame.finish();
  if (!res) return;
  finishRun(res);
}

function countAffordable(){
  let n = 0;
  KEY_PACKS.forEach(p => { if (state.coins >= p.price) n++; });
  LOOKS.forEach(l => { if (!state.looks.includes(l.id) && state.coins >= l.price) n++; });
  ACCS.forEach(a => { if (!state.accs.includes(a.id) && state.coins >= a.price) n++; });
  const minRide = Math.min.apply(null, BIKES.map(b => b.price));
  if (state.coins >= minRide) n++;                     // 座驾是消耗品，钱够就随时能买
  if (state.coins >= LOTTERY_COST) n++;
  return n;
}

function escapeHTML(str){
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

/* --- 任务页：每日 / 每周（地铁跑酷那套） --- */
let missSeg = 'day';

function renderTask(){
  ensurePeriods();
  const scope = missSeg;
  const list = missListOf(scope);
  const p = state.miss[scope];
  const claimed = p.claimed.length;
  const can = claimableCount(scope);

  document.getElementById('missTitle').textContent = scope === 'day' ? '每日任务' : '每周任务';
  document.getElementById('missBadge').textContent = `${claimed} / ${list.length}`;
  document.getElementById('missSub').textContent = scope === 'day'
    ? '每天 0 点刷新 · 跑图的时候顺手就做完了'
    : '每周一 0 点刷新 · 一周内累计完成';
  document.querySelectorAll('#missSeg button').forEach(b => b.classList.toggle('on', b.dataset.mseg === scope));

  // ---- 活跃度 ----
  const max = actMax(scope);
  const gifts = missGiftsOf(scope);
  document.getElementById('actNum').textContent = p.act;
  document.getElementById('actMax').textContent = '/ ' + max;
  document.getElementById('actFill').style.width = (max ? Math.min(100, p.act / max * 100) : 0) + '%';
  const nextGift = gifts.find(g => !p.actClaimed.includes(g.at));
  document.getElementById('actClaim').textContent = can
    ? `${can} 个任务可领奖`
    : nextGift ? `再攒 ${Math.max(0, nextGift.at - p.act)} 领宝箱`
    : (scope === 'day' ? '今天的全领完了' : '这周的全领完了');
  document.getElementById('actGifts').innerHTML = gifts.map(g => {
    const got = p.actClaimed.includes(g.at);
    const reach = p.act >= g.at;
    const ic = g.rides ? '🛹' : g.keys ? '🔑' : '🪙';
    const num = g.rides ? g.rides : g.keys ? g.keys : g.coin;
    const extra = (g.rides && g.keys) ? '🔑' : '';
    return `<button class="act-gift ${got ? 'got' : reach ? 'reach' : 'lock'}" data-act="${g.at}" data-scope="${scope}" ${got ? 'disabled' : ''}>
      <span class="ag-ic">${got ? '✓' : ic}</span>
      <b>${got ? '已领' : num}${extra}</b>
      <span class="ag-need">活跃 ${g.at}</span>
    </button>`;
  }).join('');

  // ---- 任务列表 ----
  document.getElementById('missList').innerHTML = list.map(m => {
    const val = missVal(scope, m);
    const done = val >= m.target;
    const got = missClaimed(scope, m);
    const w = Math.min(100, Math.round(val / m.target * 100));
    const btn = got
      ? `<button class="mr-btn got" disabled>已领</button>`
      : done
        ? `<button class="mr-btn claim" data-claim="${m.id}" data-scope="${scope}">领取</button>`
        : `<button class="mr-btn go" data-jump="${m.go}">前往</button>`;
    return `<li class="miss-row ${done ? 'done' : ''} ${got ? 'claimed' : ''}" data-mid="${m.id}">
      <div class="mr-rew">
        <span class="rw"><i>🪙</i><b>${m.coin}</b></span>
        <span class="rw xp"><i>⭐</i><b>${m.exp}</b></span>
      </div>
      <div class="mr-mid">
        <div class="mr-name">${m.name}</div>
        <div class="mr-bar"><i style="width:${w}%"></i><span>${Math.min(val, m.target)} / ${m.target}</span></div>
      </div>
      ${btn}
    </li>`;
  }).join('');

  document.getElementById('stStreak').textContent = state.stats.streak;
  document.getElementById('stDone').textContent = state.stats.done;
  document.getElementById('stCoins').textContent = state.stats.earned;
}

/* 领任务奖励 */
function claimMission(scope, id){
  ensurePeriods();
  const ms = missListOf(scope).find(x => x.id === id);
  if (!ms || missClaimed(scope, ms)) return;
  if (!missDone(scope, ms)) return toast('还没做完呢', 'bad');
  const p = state.miss[scope];
  const beforeLevel = calcLevel(state.exp);
  p.claimed.push(ms.id);
  p.act += ms.act;
  state.coins += ms.coin;
  state.exp += ms.exp;
  state.stats.earned += ms.coin;
  state.stats.done += 1;
  save(); render();
  Sfx.coin();
  toast(`+${ms.coin} 🪙 · +${ms.exp} 经验`, 'good');
  if (calcLevel(state.exp) > beforeLevel) setTimeout(() => toast(`升级！Lv.${calcLevel(state.exp)}`, 'good'), 500);
}

/* 领活跃度宝箱 */
function claimGift(scope, at){
  ensurePeriods();
  const g = missGiftsOf(scope).find(x => x.at === at);
  const p = state.miss[scope];
  if (!g || p.actClaimed.includes(g.at)) return;
  if (p.act < g.at) return toast(`活跃度还差 ${g.at - p.act}`, 'bad');
  p.actClaimed.push(g.at);
  if (g.coin) state.coins += g.coin;
  if (g.keys) state.keys += g.keys;
  if (g.rides) addRides(state.currentBike, g.rides);   // 座驾补给当前这辆
  save(); render();
  Sfx.coin();
  const bits = [];
  if (g.coin) bits.push(`${g.coin} 🪙`);
  if (g.keys) bits.push(`${g.keys} 🔑`);
  if (g.rides) bits.push(`座驾 ×${g.rides}`);
  toast(`宝箱开出 ${bits.join(' · ')}`, 'good');
}

/* 「前往」：跳到对应页面，顺手把商城分段切好 */
function jumpTo(go){
  const parts = String(go || 'home').split(':');
  if (parts[0] === 'shop' && parts[1]) shopSeg = parts[1];
  switchTab(parts[0]);
}

/* --- 商城：照着地铁跑酷「角色 / 滑板 / 背饰」做的外观选择页 ---
   上半屏是一大块预览（装扮 / 座驾 / 钥匙 / 转盘），点下面的卡片换预览，
   确认后按预览下方的按钮穿上或买下；下半屏是卡片抽屉，最底下一排是分类标签。 */
let shopSeg = 'look';
let shopFocus = null;        // 当前预览的物件 id
let shopFold = false;        // 抽屉收起
let shopSort = 'rar';        // 'rar' 按稀有度 / 'price' 按价格

const SHOP_TABS = [
  {id:'look',    label:'形象'},
  {id:'keys',    label:'钥匙'},
  {id:'acc',     label:'装扮'},
  {id:'bike',    label:'座驾'},
  {id:'lottery', label:'抽奖'}
];
const RAR_ORDER = {N:0, R:1, S:2, SS:3};

/* 装扮没有稀有度字段，按价格折算一个，卡片底色才有层次 */
function accRar(a){ return a.price >= 600 ? 'S' : a.price >= 350 ? 'R' : 'N'; }

function shopCards(){
  if (shopSeg === 'look'){
    return LOOKS.map(l => ({id:l.id, name:l.name, look:l, price:l.price, desc:l.desc, free:!!l.free,
      owned:state.looks.includes(l.id), on:state.currentLook === l.id, rar:l.rar}));
  }
  if (shopSeg === 'keys'){
    return KEY_PACKS.map(p => ({id:p.id, name:p.name, emoji:'🔑', price:p.price,
      owned:true, rar:'K', desc:p.desc, badge:'×' + p.keys}));
  }
  if (shopSeg === 'acc'){
    return ACCS.map(a => ({id:a.id, name:a.name, emoji:a.emoji, price:a.price, desc:a.desc,
      owned:state.accs.includes(a.id), on:state.currentAcc === a.id, rar:accRar(a)}));
  }
  if (shopSeg === 'bike'){
    return BIKES.map(b => ({id:b.id, name:b.name, emoji:b.emoji, price:b.price, desc:b.desc,
      qty:ridesOf(b.id), owned:ridesOf(b.id) > 0 || state.bikes.includes(b.id),
      on:state.currentBike === b.id, rar:b.rar}));
  }
  return [];
}

function sortedCards(list){
  if (shopSeg === 'keys') return list;
  const arr = list.slice();
  if (shopSort === 'price') arr.sort((a,b) => (a.price||0) - (b.price||0));
  else arr.sort((a,b) => (RAR_ORDER[a.rar] - RAR_ORDER[b.rar]) || ((a.price||0) - (b.price||0)));
  return arr;
}

/* 上半屏：名字 + 副标题 + 预览图形 + 操作按钮 */
function shopHero(){
  const coins = state.coins;
  const poor = n => `<button class="cl-act buy" disabled>还差 ${n} 🪙</button>`;

  if (shopSeg === 'look'){
    const l = findLook(shopFocus) || findLook(state.currentLook) || LOOKS[0];
    const owned = state.looks.includes(l.id);
    const on = state.currentLook === l.id;
    let act;
    if (on) act = `<div class="cl-state on">✓ 正在用这个形象</div>`;
    else if (owned) act = `<button class="cl-act" data-wear-look="${l.id}">换成这个形象</button>`;
    else if (coins >= l.price) act = `<button class="cl-act buy" data-buy-look="${l.id}">花 ${l.price} 🪙 解锁</button>`;
    else act = poor(l.price - coins);
    return {
      name: owned ? l.name : '？？？',
      sub: owned
        ? `${RAR_NAME[l.rar]} · 已收集 ${state.looks.length} / ${LOOKS.length}`
        : `${RAR_NAME[l.rar]} · 还没解锁，开出来才知道什么样`,
      fig: owned
        ? `<div class="cl-fig">${naiwaHTML(state.currentAcc, '', l.id)}</div>`
        : `<div class="cl-fig myst"><img src="naiwa-cut.png" alt=""><b>?</b></div>`,
      act
    };
  }

  if (shopSeg === 'keys'){
    const p = KEY_PACKS.find(x => x.id === shopFocus) || KEY_PACKS[0];
    return {
      name: p.name,
      sub: p.desc,
      fig: `<div class="cl-big">🔑<b>×${p.keys}</b></div>`,
      act: coins < p.price ? poor(p.price - coins)
        : `<button class="cl-act buy" data-buy-key="${p.id}">花 ${p.price} 🪙 买下</button>`
    };
  }

  if (shopSeg === 'acc' && shopFocus === '__off'){
    return {
      name: '不戴装扮',
      sub: '头上什么也不戴',
      fig: `<div class="cl-fig">${naiwaHTML(null)}</div>`,
      act: state.currentAcc
        ? `<button class="cl-act" data-wear-acc="">摘掉它</button>`
        : `<div class="cl-state on">✓ 已经摘掉了</div>`
    };
  }

  if (shopSeg === 'acc'){
    const a = findAcc(shopFocus) || findAcc(state.currentAcc) || ACCS[0];
    const owned = state.accs.includes(a.id);
    const on = state.currentAcc === a.id;
    let act;
    if (on) act = `<div class="cl-state on">✓ 已穿上</div>`;
    else if (owned) act = `<button class="cl-act" data-wear-acc="${a.id}">穿上它</button>`;
    else if (coins >= a.price) act = `<button class="cl-act buy" data-buy-acc="${a.id}">花 ${a.price} 🪙 买下</button>`;
    else act = poor(a.price - coins);
    return {
      name: a.name,
      sub: owned ? (on ? '现在戴在奶娃头上' : '已在衣柜里，点下面穿上') : '试戴中 · 还没买',
      fig: `<div class="cl-fig">${naiwaHTML(a.id)}</div>`,
      act
    };
  }

  if (shopSeg === 'bike'){
    const b = findBike(shopFocus) || findBike(state.currentBike) || BIKES[0];
    const left = ridesOf(b.id);
    const owned = left > 0 || state.bikes.includes(b.id);
    const on = state.currentBike === b.id;
    const p5 = packPrice(b);
    const paint = findPaint(state.currentPaint) || PAINTS[0];
    const btns = [];
    if (coins >= b.price) btns.push(`<button class="cl-act buy" data-buy-bike="${b.id}">买 1 块 · ${b.price} 🪙</button>`);
    else btns.push(`<button class="cl-act buy" disabled>买 1 块 · 还差 ${b.price - coins} 🪙</button>`);
    if (coins >= p5) btns.push(`<button class="cl-act" data-buy-bike5="${b.id}">买 ${BIKE_PACK} 块 · ${p5} 🪙</button>`);
    if (owned && !on) btns.push(`<button class="cl-act" data-ride-bike="${b.id}">骑上它</button>`);
    return {
      name: b.name,
      sub: owned
        ? `库存 ${left} 块${on ? ' · 正在骑' : ''} · 一块滑 30 秒${paint.id !== 'paint_stock' ? ' · 涂装「' + paint.name + '」' : ''}`
        : `还没买过 · 一块 ${b.price} 🪙 · 买几块就有几次无敌`,
      fig: `<div class="cl-fig">${naiwaHTML()}${paintVehHTML(b.emoji, paint, 'cl-ride')}<span class="cl-board">🛹 ${left}</span></div>`,
      act: `<div class="cl-bar2">${btns.join('')}</div>`
    };
  }

  const wheel = state.coins >= LOTTERY_COST
    ? `<button class="cl-act" id="spinBtn">转一次 ${LOTTERY_COST} 🪙</button>`
    : poor(LOTTERY_COST - state.coins);
  // 扇区数按奖池实际条数画，指针打到哪格就是哪格
  const slice = 360 / PRIZES.length;
  const cols = ['#ffd23f', '#fffdf2', '#ffb347'];
  const stops = PRIZES.map((p, i) =>
    `${cols[i % cols.length]} ${(i * slice).toFixed(2)}deg ${((i + 1) * slice).toFixed(2)}deg`).join(',');
  return {
    name: '金币抽奖',
    sub: `${LOTTERY_COST} 🪙 一次 · 主要出金币和钥匙，钥匙再去开涂装`,
    fig: `<div class="cl-wheel"><div class="wheel-face" id="wheel" style="background:conic-gradient(${stops})">🎡</div></div>`,
    act: wheel
  };
}

/* 下半屏：卡片 */
function shopGridHTML(){
  if (shopSeg === 'lottery'){
    const totalW = PRIZES.reduce((s,p) => s + p.weight, 0);
    return PRIZES.map(p => {
      const ic = p.type === 'coin' ? '🪙' : p.type === 'key' ? '🔑' : '🎁';
      return `<div class="cl-card l">
        <span class="art">${ic}</span>
        <span class="cn">${p.label}</span>
        <span class="cl-pct">${(p.weight / totalW * 100).toFixed(0)}%</span>
      </div>`;
    }).join('');
  }

  let html = sortedCards(shopCards()).map(it => {
    const isLook = shopSeg === 'look';
    const sel = it.id === shopFocus;
    const cls = ['cl-card', isLook ? 'look' : '', 'r-' + it.rar, sel ? 'on' : '', it.owned ? '' : 'lock']
      .filter(Boolean).join(' ');
    const chip = it.owned
      ? (shopSeg === 'keys' ? `<i class="cl-price">${it.price}🪙</i>`
        : shopSeg === 'bike' ? `<i class="cl-price">×${ridesOf(it.id)}</i>` : '')
      : `${isLook ? '' : `<i class="cl-lock">🔒</i>`}<i class="cl-price">${it.free ? '免费' : it.price + '🪙'}</i>`;
    const art = isLook ? (it.owned ? lookThumbHTML(it.look) : `<i class="cl-myst">🔒</i>`)
      : shopSeg === 'bike' ? paintVehHTML(it.emoji, findPaint(state.currentPaint) || PAINTS[0]) : it.emoji;
    const name = (isLook && !it.owned) ? '？？？' : it.name;
    // 形象 / 装扮 / 座驾在名字下面再挂一行稀有度，收藏册的味道就出来了
    const cr = (isLook || shopSeg === 'acc' || shopSeg === 'bike')
      ? `<span class="cr r-${it.rar}">${RAR_NAME[it.rar]}</span>` : '';
    const title = (isLook && !it.owned) ? '还没解锁的形象' : `${it.name} · ${it.desc || ''}`;
    return `<button class="${cls}" data-look="${it.id}" title="${title}">
      <span class="art">${art}${it.badge ? `<i class="cl-badge">${it.badge}</i>` : ''}${chip}${it.on ? `<i class="cl-on">✓</i>` : ''}</span>
      <span class="cn">${name}</span>${cr}
    </button>`;
  }).join('');

  // 装扮栏最前面放一格「不戴」，等于以前的「都脱了」
  if (shopSeg === 'acc'){
    const sel = shopFocus === '__off';
    html = `<button class="cl-card r-off ${sel ? 'on' : ''}" data-look="__off" title="什么都不戴">
      <span class="art">🚫${state.currentAcc ? '' : `<i class="cl-on">✓</i>`}</span><span class="cn">不戴</span>
    </button>` + html;
  }
  return html;
}

function renderShop(){
  const body = document.getElementById('shopBody');
  if (!body) return;

  // 预览项兜底：当前预览不在这一栏就回到「现在穿的那件」
  const cards = shopCards();
  if (shopSeg === 'acc') cards.unshift({id:'__off'});
  if (shopSeg !== 'lottery' && !cards.some(c => c.id === shopFocus)){
    const cur = shopSeg === 'acc' ? state.currentAcc
              : shopSeg === 'bike' ? state.currentBike
              : shopSeg === 'look' ? state.currentLook
              : (KEY_PACKS[0] && KEY_PACKS[0].id);
    shopFocus = cards.some(c => c.id === cur) ? cur : (cards[0] && cards[0].id);
  }

  const hero = shopHero();
  const count = shopSeg === 'look'    ? `形象 ${state.looks.length} / ${LOOKS.length}`
              : shopSeg === 'keys'    ? `钥匙 ${state.keys} 把`
              : shopSeg === 'acc'     ? `装扮 ${state.accs.length} / ${ACCS.length}`
              : shopSeg === 'bike'    ? `座驾 ${state.bikes.length} / ${BIKES.length} · 库存 ${totalRides()} 块`
              : `奖池 ${PRIZES.length} 格`;
  const tip = shopSeg === 'look'    ? '没解锁的锁着，开出来才知道长什么样'
            : shopSeg === 'keys'    ? '钥匙只能开盲盒，盲盒出的是座驾涂装'
            : shopSeg === 'acc'     ? '点卡片先试戴，再决定买不买'
            : shopSeg === 'bike'    ? '按块买，一块滑 30 秒；涂装只能开盲盒'
            : '金币换钥匙，钥匙再去开涂装';
  const showSort = shopSeg === 'acc' || shopSeg === 'bike' || shopSeg === 'look';
  const warm = shopSeg === 'look' ? ' warm' : '';

  // 座驾栏多一条涂装色卡：点一下就给当前预览的这辆车染色
  const focusBike = findBike(shopFocus) || findBike(state.currentBike) || BIKES[0];
  const paintBar = shopSeg === 'bike' ? `
      <div class="cl-paints">
        <span class="cp-lbl">涂装 ${state.paints.length}/${PAINTS.length} · 点一下给这辆车染色</span>
        <div class="cp-row">${PAINTS.map(p => {
          const own = state.paints.includes(p.id);
          const on = state.currentPaint === p.id;
          return `<button class="cp ${on ? 'on' : ''} ${own ? '' : 'lock'}" data-paint="${p.id}"
            title="${own ? p.name + ' · ' + p.desc : RAR_NAME[p.rar] + ' · 只能开盲盒出'}">
            ${own ? paintVehHTML(focusBike.emoji, p) : '<i class="cp-lock">🔒</i>'}</button>`;
        }).join('')}</div>
      </div>` : '';

  body.innerHTML = `
  <div class="closet${warm}">
    <div class="cl-hero">
      <div class="cl-name">${hero.name}</div>
      <div class="cl-sub">${hero.sub || ''}</div>
      <div class="cl-side">
        <button data-box title="去开盲盒">🎁</button>
        ${showSort ? `<button data-shuffle title="随机换一个">✨</button>` : ''}
      </div>
      <div class="cl-stage">
        <div class="cl-plat"></div>
        ${hero.fig}
      </div>
      <div class="cl-bar">${hero.act}</div>
    </div>

    <div class="cl-sheet">
      <div class="cl-sheet-head">
        <span class="cl-count">${count}</span>
        <span class="cl-tip">${tip}</span>
        ${showSort ? `<button class="cl-mini" data-sort>${shopSort === 'rar' ? '按稀有度' : '按价格'}</button>` : ''}
        <button class="cl-mini fold" data-fold title="${shopFold ? '展开' : '收起'}">${shopFold ? '⌃' : '⌄'}</button>
      </div>
      ${paintBar}
      <div class="cl-grid ${shopFold ? 'fold' : ''}">${shopGridHTML()}</div>
      <div class="cl-tabs">
        <button class="cl-back" data-back title="回主页">←</button>
        ${SHOP_TABS.map(t => `<button class="cl-tab ${t.id === shopSeg ? 'on' : ''}" data-seg="${t.id}">${t.label}</button>`).join('')}
      </div>
    </div>
  </div>`;
}

/* 随机换一个已拥有的（预览区那个 ✨ 按钮） */
function shuffleLook(){
  if (shopSeg === 'look'){
    if (state.looks.length < 2) return toast('先去解锁几个形象','bad');
    let pick = state.looks[Math.floor(Math.random() * state.looks.length)];
    if (pick === state.currentLook){
      const i = state.looks.indexOf(pick);
      pick = state.looks[(i + 1) % state.looks.length];
    }
    shopFocus = pick;
    return wearLook(pick);
  }
  if (shopSeg === 'acc'){
    if (!state.accs.length) return toast('还没买过装扮','bad');
    const pick = state.accs[Math.floor(Math.random() * state.accs.length)];
    shopFocus = pick; wearAcc(pick);
    return;
  }
  if (shopSeg === 'bike'){
    if (state.bikes.length < 2) return toast('先去盲盒抽辆车','bad');
    let pick = state.bikes[Math.floor(Math.random() * state.bikes.length)];
    if (pick === state.currentBike){
      const i = state.bikes.indexOf(pick);
      pick = state.bikes[(i + 1) % state.bikes.length];
    }
    shopFocus = pick; rideBike(pick);
  }
}

/* --- 盲盒 --- */
function renderBox(){
  document.getElementById('skinCount').textContent = `${state.paints.length} / ${PAINTS.length}`;
  const grid = document.getElementById('skinGrid');
  const bike = findBike(state.currentBike) || BIKES[0];
  grid.innerHTML = PAINTS.map(p => {
    const owned = state.paints.includes(p.id);
    const on = state.currentPaint === p.id;
    if (!owned){
      return `<div class="skin-cell locked">
        <div class="ph">🔒</div>
        <div class="s-name">？？？</div>
        <div class="s-rar r-${p.rar}">${RAR_NAME[p.rar]} · 盲盒限定</div>
      </div>`;
    }
    return `<div class="skin-cell" data-wear-paint="${p.id}">
      ${on ? `<span class="chosen">在用</span>` : ''}
      <div class="ph">${paintVehHTML(bike.emoji, p)}</div>
      <div class="s-name">${p.name}</div>
      <div class="s-rar r-${p.rar}">${RAR_NAME[p.rar]}</div>
    </div>`;
  }).join('');
}

/* ================= 商城操作 ================= */
function buyKeyPack(id){
  const p = KEY_PACKS.find(x => x.id === id);
  if (!p) return;
  if (state.coins < p.price) return toast('金币不够','bad');
  state.coins -= p.price;
  state.keys += p.keys;
  save(); render();
  toast(`买到 ${p.keys} 把钥匙`,'good');
}

/* 形象：解锁 / 换上 */
function buyLook(id){
  const l = findLook(id);
  if (!l) return false;
  if (state.looks.includes(id)){ toast('已经拥有了','bad'); return false; }
  if (state.coins < l.price){ toast('金币不够，去做任务吧','bad'); return false; }
  state.coins -= l.price;
  state.looks.push(id);
  state.currentLook = id;
  save(); render();
  openModal(`<div class="reward-face">
      <div class="r-emoji">${l.rainbow ? '🌈' : '✨'}</div>
      <div class="r-title">${l.name}</div>
      <div class="ribbon">${RAR_NAME[l.rar]} · 新形象</div>
      <p class="hint">${l.desc}</p>
    </div>
    <div class="row"><button class="btn wide" id="modalOk">收下</button></div>`);
  toast(`解锁「${l.name}」`,'good');
  return true;
}

function wearLook(id, opts){  if (!state.looks.includes(id)) return false;
  const changed = state.currentLook !== id;
  state.currentLook = id;
  save(); render();
  if (changed && !(opts && opts.silent)) toast(`换成 ${findLook(id).name}`, 'good');
  return true;
}

function buyAcc(id){
  const a = findAcc(id);
  if (!a) return;
  if (state.accs.includes(id)) return toast('已经拥有了','bad');
  if (state.coins < a.price) return toast('金币不够，去做任务吧','bad');
  state.coins -= a.price;
  state.accs.push(id);
  state.currentAcc = id;
  save(); render();
  toast(`${a.name} 已穿上`,'good');
}

function wearAcc(id){
  state.currentAcc = id || null;
  save(); render();
  toast(id ? `${findAcc(id).name} 换上了` : '全部脱掉了');
}

/* 座驾按块买：n=1 是单买，n=BIKE_PACK 打 8 折；买完自动骑上 */
function buyBike(id, n){
  const b = findBike(id);
  if (!b) return false;
  const qty = Math.max(1, Math.floor(Number(n) || 1));
  const cost = qty === 1 ? b.price : Math.round(b.price * qty * 0.8);
  if (state.coins < cost){
    toast(`还差 ${cost - state.coins} 金币，去做任务吧`, 'bad');
    return false;
  }
  const first = !state.bikes.includes(id);
  state.coins -= cost;
  if (first) state.bikes.push(id);
  addRides(id, qty);
  state.currentBike = id;
  save(); render();
  try { RunGame.setBike(id); } catch(e){}
  syncSkinButton(); syncRides();
  track('bike', 1);
  toast(`${first ? '解锁并买下' : '又买了'} ${b.name} ×${qty} · 现在 ${ridesOf(id)} 块`, 'good');
  return true;
}

/* 给当前座驾补货（对局里提示去商城也走这里） */
function buyBoards(){
  const b = findBike(state.currentBike) || BIKES[0];
  return buyBike(b.id, BIKE_PACK);
}

function rideBike(id){
  if (!state.bikes.includes(id)) return false;
  const changed = state.currentBike !== id;
  state.currentBike = id;
  save(); render();
  try { RunGame.setBike(id); } catch(e){}
  syncSkinButton();
  syncRides();                            // 按钮上的库存跟着换车走
  if (changed) track('bike', 1);
  toast(`换成 ${findBike(id).name} · 库存 ${ridesOf(id)} 块`);
  return true;
}

/* 染色：只认已经开出来的涂装 */
function wearPaint(id){
  if (!findPaint(id)) return false;
  if (!state.paints.includes(id)) return toast('这个涂装还没开出来，只能开盲盒拿', 'bad');
  state.currentPaint = id;
  save(); render();
  try { RunGame.setBikeSkin(paintFilter(id), paintRainbow(id)); } catch(e){}
  toast(`座驾染成「${paintName(id)}」`, 'good');
  return true;
}

/* ================= 抽奖 ================= */
let spinning = false;
function spinWheel(){
  if (spinning) return;
  if (state.coins < LOTTERY_COST) return toast('金币不够','bad');
  spinning = true;
  state.coins -= LOTTERY_COST;
  save();
  track('lottery', 1);

  const totalW = PRIZES.reduce((s,p)=>s+p.weight, 0);
  let r = Math.random() * totalW, idx = 0;
  for (let i=0;i<PRIZES.length;i++){ r -= PRIZES[i].weight; if (r <= 0){ idx = i; break; } }

  const wheel = document.getElementById('wheel');
  const base = 360 * 5;
  const slice = 360 / PRIZES.length;
  const target = base + (360 - idx * slice - slice / 2);
  wheel.style.transform = `rotate(${target}deg)`;
  const btn = document.getElementById('spinBtn');
  if (btn) btn.disabled = true;

  setTimeout(()=>{
    const prize = PRIZES[idx];
    let msg = '';
    if (prize.type === 'coin'){ state.coins += prize.val; msg = `${prize.val} 金币`; }
    else if (prize.type === 'key'){ state.keys += prize.val; msg = `${prize.val} 把钥匙`; }
    else if (prize.type === 'big'){ state.coins += 200; state.keys += 1; msg = '大礼包：200 金币 + 1 钥匙'; }
    save(); render(); spinning = false;
    toast('抽到 ' + msg, 'good');
  }, 2500);
}

/* ================= 盲盒 ================= */
function openBox(type){
  const cost = type === 'pro' ? 3 : 1;
  if (state.keys < cost) return toast('钥匙不够，先去商城买几把','bad');
  state.keys -= cost;
  save(); renderHUD();
  track('box', 1);

  const box = document.getElementById('box3d');
  box.classList.add('shake');
  setTimeout(()=>{
    box.classList.remove('shake');
    box.classList.add('burst');
    setTimeout(()=>{
      box.classList.remove('burst');
      const rar = weightedPick(RAR_ODDS[type]);
      let pool = PAINTS.filter(p => !state.paints.includes(p.id));
      let cand = pool.filter(p => p.rar === rar);
      if (!cand.length) cand = pool;            // 这个稀有度开完了，就从剩下的里挑
      if (!cand.length){
        // 涂装集齐了：返金币，不白开
        const back = type === 'pro' ? 240 : 100;
        state.coins += back;
        save(); render();
        openModal(`<div class="reward-face">
          <div class="r-emoji">🏁</div>
          <div class="r-title">涂装全齐了</div>
          <div class="ribbon">已收集 ${PAINTS.length} / ${PAINTS.length}</div>
          <p class="hint">没有新涂装可开了，返还 ${back} 🪙</p>
        </div>
        <div class="row"><button class="btn wide" id="modalOk">收下</button></div>`);
        return;
      }
      const paint = cand[Math.floor(Math.random() * cand.length)];
      state.paints.push(paint.id);
      state.currentPaint = paint.id;            // 开到就当场染上
      state.exp += 30;
      track('exp', 30);
      save(); render();
      const curBike = findBike(state.currentBike) || BIKES[0];
      openModal(`<div class="reward-face">
        <div class="r-emoji">${paintVehHTML(curBike.emoji, paint)}</div>
        <div class="r-title">${paint.name}</div>
        <div class="ribbon">${RAR_NAME[paint.rar]} · 新涂装</div>
        <p class="hint">${paint.desc}。已经给 ${curBike.name} 染上了，商城「座驾」里能随时换</p>
      </div>
      <div class="row">
        <button class="btn wide" id="modalOk">收下</button>
        <button class="btn ghost wide" id="openAgain">再开一个</button>
      </div>`);
      const again = document.getElementById('openAgain');
      if (again) again.onclick = () => { closeModal(); openBox(type); };
    }, 620);
  }, 780);
}

/* ================= 备份 ================= */
function exportBackup(){
  const data = JSON.stringify(state, null, 2);
  const blob = new Blob([data], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `奶娃快跑-备份-${todayKey()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1500);
  toast('备份文件已导出','good');
}

function importBackup(file){
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const data = JSON.parse(reader.result);
      if (!data || typeof data !== 'object' || !('coins' in data)) throw new Error('格式不对');
      state = Object.assign(DEFAULT_STATE(), data);
      state.stats = Object.assign({done:0,earned:0,streak:0,lastDay:null}, data.stats||{});
      state.run = Object.assign({best:0,today:0,day:null,plays:0}, data.run||{});
      state.bikes = (Array.isArray(data.bikes) ? data.bikes : []).filter(id => findBike(id));
      if (!state.bikes.length) state.bikes = ['bike_scooter'];
      if (!state.bikes.includes('bike_scooter')) state.bikes.unshift('bike_scooter');
      if (!findBike(state.currentBike) || !state.bikes.includes(state.currentBike)) state.currentBike = state.bikes[0];
      delete state.skins; delete state.currentSkin;
      state.looks = (Array.isArray(data.looks) ? data.looks : []).filter(id => findLook(id));
      if (!state.looks.includes('look_plain')) state.looks.unshift('look_plain');
      if (!findLook(state.currentLook) || !state.looks.includes(state.currentLook)) state.currentLook = 'look_plain';
      state.accs = Array.isArray(data.accs) ? data.accs : [];
      if (!state.rides || typeof state.rides !== 'object' || Array.isArray(state.rides)) state.rides = {};
      if (!data.rides) state.rides = {};
      if (data.boards && typeof data.boards === 'object' && !Array.isArray(data.boards)){
        Object.keys(data.boards).forEach(id => {
          if (state.rides[id] === undefined) state.rides[id] = Math.max(0, Math.floor(Number(data.boards[id]) || 0));
        });
      }
      state.bikes.forEach((id, i) => {
        if (state.rides[id] === undefined) state.rides[id] = (i === 0 ? RIDE_START : RIDE_GIFT);
      });
      delete state.boards;
      state.paints = (Array.isArray(data.paints) ? data.paints : []).filter(id => findPaint(id));
      if (!state.paints.includes('paint_stock')) state.paints.unshift('paint_stock');
      if (!findPaint(state.currentPaint) || !state.paints.includes(state.currentPaint)) state.currentPaint = 'paint_stock';
      state.memos = Array.isArray(data.memos) ? data.memos : [];
      delete state.tasks; delete state.week;
      state.sfx = data.sfx !== false;
      ensurePeriods();
      save(); render(); closeModal();
      toast('备份已恢复','good');
    }catch(e){
      toast('这个文件读不进去，换一个试试','bad');
    }
  };
  reader.readAsText(file);
}

/* ================= 设置弹窗 ================= */
function openMenu(){
  openModal(`<h3>设置</h3>
    <p>所有数据都只存在这台电脑的浏览器里，不上传、不联网。</p>
    <div class="row">
      <button class="btn wide" id="btnExport">导出备份文件</button>
      <button class="btn ghost wide" id="btnImport">从备份恢复</button>
    </div>
    <div class="row">
      <button class="btn ghost wide" id="btnReset" style="border-color:#c0392b;color:#c0392b">清空所有数据</button>
    </div>
    <p class="hint" style="margin-top:14px">奶娃快跑 · 本地单机版 v1.0　只给自己用</p>`);
  document.getElementById('btnExport').onclick = exportBackup;
  document.getElementById('btnImport').onclick = () => document.getElementById('importFile').click();
  document.getElementById('btnReset').onclick = () => {
    openModal(`<h3>确定清空？</h3>
      <p>金币、钥匙、座驾、任务、备忘会全部归零，删掉就找不回来了。建议先导一份备份。</p>
      <div class="row">
        <button class="btn ghost wide" id="resetNo">算了</button>
        <button class="btn wide" id="resetYes" style="background:linear-gradient(#ff8a6b,#e8541a);color:#fff">确认清空</button>
      </div>`);
    document.getElementById('resetNo').onclick = () => closeModal();
    document.getElementById('resetYes').onclick = () => {
      localStorage.removeItem(SAVE_KEY);
      state = DEFAULT_STATE();
      save(); render(); closeModal();
      toast('已清空，重新开始','good');
    };
  };
}

/* ================= 事件绑定 ================= */
function bindEvents(){
  // 底部导航
  document.querySelectorAll('.tabbtn').forEach(b => {
    b.onclick = () => switchTab(b.dataset.tab);
  });

  // ===== 主页跑酷 =====
  document.getElementById('btnRun').onclick = beginRun;
  document.getElementById('rrAgain').onclick = () => { beginRun(); };
  document.getElementById('rrClose').onclick = () => {
    closeSkinPicker(true);
    document.getElementById('runResult').hidden = true;
    document.getElementById('runCenter').classList.remove('hide');
    document.getElementById('btnPause').hidden = true;
    document.getElementById('btnShield').hidden = true;
    document.getElementById('btnSfx').hidden = true;
    document.getElementById('btnSkin').hidden = true;
    setPausedUI(false);
    RunGame.idle();
  };

  // ===== 换皮肤（= 换座驾，对局中随时换） =====
  document.getElementById('btnSkin').onclick = e => { e.stopPropagation(); openSkinPicker('run'); };
  document.getElementById('rpSkin').onclick = e => { e.stopPropagation(); openSkinPicker('pause'); };
  document.getElementById('rskClose').onclick = e => { e.stopPropagation(); closeSkinPicker(); };
  document.getElementById('rskGo').onclick = e => { e.stopPropagation(); closeSkinPicker(); };
  document.getElementById('rskGrid').onclick = e => {
    const cell = e.target.closest('[data-rsk]');
    if (!cell) return;
    e.stopPropagation();
    const id = cell.dataset.rsk;
    if (state.bikes.includes(id)) wearSkin(id);
    else if (buyBike(id)) renderSkinPicker();   // 没买的车，点一下直接买 + 骑上
  };

  // ===== 无敌滑板 =====
  document.getElementById('btnShield').onclick = e => { e.stopPropagation(); useInvincible(); };
  document.addEventListener('naiwa:inv', e => {
    if (!e.detail) return;
    if (e.detail.state === 'end'){
      const rest = currentRides();
      toast(rest > 0 ? `滑板滑完了 · 还剩 ${rest} 块` : '滑板滑完了 · 这块板没库存了', rest > 0 ? '' : 'bad');
    }
  });

  // ===== 音效开关 =====
  document.getElementById('btnSfx').onclick = e => { e.stopPropagation(); toggleSfx(); };
  document.getElementById('rpSfx').onclick = e => { e.stopPropagation(); toggleSfx(); };

  // ===== 暂停键 =====
  document.getElementById('btnPause').onclick = e => { e.stopPropagation(); togglePause(); };
  document.getElementById('rpResume').onclick = e => { e.stopPropagation(); togglePause(); };
  document.getElementById('rpRestart').onclick = e => { e.stopPropagation(); beginRun(); };
  document.getElementById('rpEnd').onclick = e => { e.stopPropagation(); endRunFromPause(); };
  // 切到别的标签页时自动暂停，避免后台一直跑
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && RunGame.running && !RunGame.paused) togglePause();
  });
  // 点场景也可换道（点上半部分=上/左，下半部分=下/右）
  document.getElementById('runHero').addEventListener('click', e => {
    if (!RunGame.running || RunGame.paused) return;
    if (e.target.closest('button')) return;
    const box = document.getElementById('runHero').getBoundingClientRect();
    const rel = (e.clientX - box.left) / box.width;
    RunGame.move(rel < 0.5 ? -1 : 1);
  });
  // 键盘：上下/左右都能换道，空格开始，空格/P 暂停，C 换皮肤
  document.addEventListener('keydown', e => {
    if (currentTab !== 'home') return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    // 皮肤面板开着时，先处理面板
    const picker = document.getElementById('runSkins');
    if (picker && !picker.hidden){
      if (['Escape', 'c', 'C', ' ', 'Enter'].includes(e.key)){
        e.preventDefault();
        closeSkinPicker();
      }
      return;
    }
    if (['ArrowUp','ArrowLeft','w','W','a','A'].includes(e.key)){
      e.preventDefault();
      if (RunGame.running && !RunGame.paused) RunGame.move(-1);
    } else if (['ArrowDown','ArrowRight','s','S','d','D'].includes(e.key)){
      e.preventDefault();
      if (RunGame.running && !RunGame.paused) RunGame.move(1);
    } else if (e.key === 'c' || e.key === 'C'){
      if (RunGame.running){ e.preventDefault(); openSkinPicker(RunGame.paused ? 'pause' : 'run'); }
    } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P'){
      const modalOpen = !document.getElementById('modal').hidden;
      if (RunGame.running && !modalOpen){ e.preventDefault(); togglePause(); }
    } else if (e.key === 'e' || e.key === 'E'){
      if (RunGame.running && !RunGame.paused){ e.preventDefault(); useInvincible(); }
    } else if (e.key === 'm' || e.key === 'M'){
      e.preventDefault();
      toggleSfx();
    } else if ((e.key === ' ' || e.key === 'Enter') && !RunGame.running){
      e.preventDefault();
      beginRun();
    } else if (e.key === ' ' && RunGame.running){
      e.preventDefault();
      togglePause();
    }
  });
  // 主页摘要跳转
  document.querySelectorAll('[data-go]').forEach(b => {
    b.onclick = () => switchTab(b.dataset.go);
  });
  // 设置
  document.getElementById('btnMenu').onclick = openMenu;
  document.getElementById('modalX').onclick = closeModal;
  document.getElementById('modal').onclick = e => {
    if (e.target.id === 'modal') closeModal();
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  // 任务页：每日 / 每周切换
  document.getElementById('missSeg').onclick = e => {
    const b = e.target.closest('[data-mseg]');
    if (!b) return;
    missSeg = b.dataset.mseg;
    Sfx.ui();
    renderTask();
  };
  // 领任务奖励 / 前往
  document.getElementById('missList').onclick = e => {
    const c = e.target.closest('[data-claim]');
    if (c) return claimMission(c.dataset.scope || missSeg, c.dataset.claim);
    const j = e.target.closest('[data-jump]');
    if (j) return jumpTo(j.dataset.jump);
  };
  // 领活跃度宝箱
  document.getElementById('actGifts').onclick = e => {
    const g = e.target.closest('[data-act]');
    if (g) claimGift(g.dataset.scope || missSeg, Number(g.dataset.act));
  };

  // 商城：换栏 / 点卡片预览 / 收起抽屉 / 排序 / 返回
  document.getElementById('shopBody').onclick = e => {
    const tab = e.target.closest('[data-seg]');
    if (tab){
      shopSeg = tab.dataset.seg;
      shopFocus = null;
      Sfx.ui();
      renderShop();
      return;
    }
    const look = e.target.closest('[data-look]');
    if (look){
      shopFocus = look.dataset.look;
      Sfx.ui();
      renderShop();
      return;
    }
    if (e.target.closest('[data-off]')) return wearAcc('');
    if (e.target.closest('[data-fold]')){ shopFold = !shopFold; renderShop(); return; }
    if (e.target.closest('[data-sort]')){ shopSort = shopSort === 'rar' ? 'price' : 'rar'; renderShop(); return; }
    if (e.target.closest('[data-back]')){ Sfx.ui(); switchTab('home'); return; }
    if (e.target.closest('[data-box]')){ Sfx.ui(); switchTab('box'); return; }
    if (e.target.closest('[data-shuffle]')) return shuffleLook();

    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.buyKey) return buyKeyPack(t.dataset.buyKey);
    if (t.dataset.buyLook) return buyLook(t.dataset.buyLook);
    if (t.hasAttribute('data-wear-look')) return wearLook(t.getAttribute('data-wear-look'));
    if (t.dataset.buyAcc) return buyAcc(t.dataset.buyAcc);
    if (t.hasAttribute('data-wear-acc')) return wearAcc(t.getAttribute('data-wear-acc'));
    if (t.dataset.buyBike) return buyBike(t.dataset.buyBike, 1);
    if (t.dataset.buyBike5) return buyBike(t.dataset.buyBike5, BIKE_PACK);
    if (t.dataset.rideBike) return rideBike(t.dataset.rideBike);
    if (t.dataset.paint) return wearPaint(t.dataset.paint);
    if (t.id === 'spinBtn') return spinWheel();
  };

  // 盲盒
  document.getElementById('openNormal').onclick = () => openBox('normal');
  document.getElementById('openPro').onclick = () => openBox('pro');
  document.getElementById('skinGrid').onclick = e => {
    const cell = e.target.closest('[data-wear-paint]');
    if (!cell) return;
    wearPaint(cell.dataset.wearPaint);
  };

  // 弹窗内的确认按钮
  document.getElementById('modalBody').addEventListener('click', e => {
    if (e.target.id === 'modalOk') closeModal();
  });

  // 导入
  document.getElementById('importFile').onchange = e => {
    const f = e.target.files && e.target.files[0];
    if (f) importBackup(f);
    e.target.value = '';
  };
}

/* ================= 启动 ================= */
function boot(){
  load();
  bindEvents();
  render();
  Sfx.setMuted(!state.sfx);      // 按存档恢复音效开关
  applySfxUI();
  // 主页跑酷待机画面
  try { RunGame.idle(); } catch(e){ console.warn('跑酷场景初始化失败', e); }
  setTimeout(()=>{
    const sp = document.getElementById('splash');
    if (sp) sp.classList.add('gone');
    setTimeout(()=>{ if (sp) sp.remove(); }, 600);
  }, 1150);
}

document.addEventListener('DOMContentLoaded', boot);