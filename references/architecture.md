# 架构说明

## 分层

整套游戏是零构建的静态页面，四层职责清晰：

| 文件 | 职责 | 依赖 |
|---|---|---|
| `index.html` | DOM 骨架：启动画面、HUD、四个 page、tabbar、弹窗容器 | 无 |
| `style.css` | 全部视觉（手绘描边风），`:root` 集中配色 | 无 |
| `acc.js` | 把装扮（帽子/墨镜/围巾/耳机/王冠）生成为内联 SVG 的 data URI，供 `<img>` 和 canvas 共用 | 无 |
| `run.js` | `RunGame` 模块：跑酷引擎，只认 canvas 和一个 canvas 无关的回调 | 无 |
| `app.js` | 存档、页面切换、商城、任务、盲盒、抽奖、弹窗、把 `RunGame` 接进页面 | `acc.js`、`run.js` |

引擎与业务是解耦的：`RunGame` 不认识金币余额和存档，只在结束时回调 `endCb({dist, coins, gain})`，由 `app.js` 的 `finishRun()` 决定怎么结算。

## 加载与启动顺序

```
index.html 末尾依次加载 acc.js → run.js → app.js
app.js 顶层: load() 读存档 → 渲染 HUD → 绑定事件 → RunGame.idle() 画待机画面
点「开始跑酷」: RunGame.start(finishRun)
```

顺序不能颠倒：`app.js` 直接引用 `RunGame` 全局，`run.js` 只定义不执行；`acc.js` 必须先于两者，因为它定义 `Acc` 命名空间。

## 存档 schema

`localStorage['naiwa_run_save_v1']`，单条 JSON。`DEFAULT_STATE()` 是唯一真源，`load()` 用 `Object.assign` 合并旧档并逐字段纠正越界值（旧版本删掉的字段会顺手 `delete`，避免存档越滚越大）。

```jsonc
{
  "coins": 120,              // 金币余额
  "keys": 2,                 // 钥匙（开盲盒/抽奖用）
  "exp": 0,                  // 经验，200/级
  "accs": [],                // 已拥有装扮 id
  "currentAcc": null,
  "looks": ["look_plain"],   // 已拥有形象（同一张贴图 + CSS/canvas filter）
  "currentLook": "look_plain",
  "bikes": ["bike_scooter"], // 已拥有座驾
  "currentBike": "bike_scooter",
  "rides": {"bike_scooter": 5}, // 每款座驾剩几块滑板（1 块 = 1 次 30 秒无敌）
  "paints": ["paint_stock"], // 座驾涂装（盲盒限定）
  "currentPaint": "paint_stock",
  "miss": null,              // 任务进度，ensurePeriods() 按天/周滚动生成
  "memos": [],               // 用户备忘
  "stats": {"done":0,"earned":0,"streak":0,"lastDay":null},
  "run": {"best":0,"today":0,"day":null,"plays":0},
  "sfx": true,
  "dateKey": "2026-12-11",
  "seq": 1                   // uid() 自增序号
}
```

`miss` 的结构由 `blankPeriod(key)` 生成：`{key, v:{任务id:进度}, claimed:[id], gifts:[已领档位]}`，`day` 与 `week` 各一份。跨天/跨周检测在 `ensurePeriods()`：key 变了就重开一份空档，并把「连续登录天数」续上。

## 引擎（run.js）

### 伪透视坐标

没有 3D 引擎，用一层映射伪造纵深：

- 物体记录**到观察者的距离** `d`，屏幕进度 `z = A / (A + d)`，`A = PERS_A = 0.085`
- 屏幕 y：`yAt(z) = H*HORIZON + H*(1-HORIZON)*z`（地平线 34% 高度）
- 车道中心：`laneCenterAt(z, l)`，路面半宽由 `ROAD_TOP_W=0.20` 线性插值到 `ROAD_BOT_W=0.94`
- 物体近大远小：`scale = 0.22 + z*2.15`

因为 `d` 线性减小而 `z` 是非线性的，远处物体在屏幕上爬得很慢、逼近时突然加速——这正是地铁跑酷的观感来源。

### 主循环

`update(dt)` 每帧做五件事：

1. 里程与速度：`speed = min(280 + elapsed*18, 760)`，`dist += speed*dt*0.052`
2. 推进速度爬升：`approachSpeed` 从 0.225 平滑追到 `min(0.225 + min(elapsed,90)*0.0015, 0.345)`
3. 生成：`spawnTimer` 间隔 `max(1.15, 1.7 - elapsed*0.005)` 出一辆车，`coinTimer` 每 1.2–2.7 秒出一组金币
4. 推进：所有物体 `d -= approachSpeed*dt`，再换算 `z`
5. 判定：车 `z > 0.82` 且同车道 → 无敌则 `wreckCar()`（+3 金币、车被撞飞），否则 `crash()`

`crash()` 后等 520ms 播完音效才 `stop()` 并回调结算，金币只按本局实吃枚数算，不按距离折算。

### 无敌与狂暴

`activateInvincible()` 消耗一块滑板，`invLeft = INV_TIME(30)`。表现层用 `rage` 0→1 的进度控制体型放大（最大 3 倍，按画布能放下的上限收）、红色叠加、光环、震动；无敌期间撞车走 `wreckCar()` 分支。库存 0 时按钮置灰。

### 绘制顺序

`draw()`：天空 → 地面/路面 → 路边景物 → 车辆 → 金币 → 撞飞残骸 → 主角 → 受击红闪。相机抖动通过 `ctx.translate` 实现。

性能约定：DPR 上限 2；无敌按钮环每 0.1 秒才刷一次 DOM（`shieldPaintKey` 节流）；驾驶姿态用 `requestAnimationFrame` 单循环，切页面/失焦自动 `pause()`。

## 音效（Sfx 模块）

WebAudio 现场合成，没有音频文件：`tone()` 出音高、`noise()` 出噪声、`hiss()` 出气流。吃金币（连吃音调上飘）、换道风声、撞车、撞飞车、开无敌、暂停、结算各有配方。首次交互后才 `AudioContext.resume()`，静音状态存进存档。

## 事件绑定清单

| 位置 | 事件 |
|---|---|
| `document.keydown` | ↑↓/WS/←→ 换道，E 无敌，C 换座驾，空格/Esc 暂停，M 静音 |
| `#runCanvas` | 点击左/右半边换道；pointer 事件防重复 |
| tabbar | `data-tab` 切四个 page |
| `window.resize` | `resize()` 重设画布 + 重绘 |
| `visibilitychange` / `blur` | 自动暂停 |

## 扩展点

- 新玩法（跳跃、滑铲）：在 `update()` 里加状态机，`drawRunner()` 里加姿态分支
- 新货币：`DEFAULT_STATE` 加字段，HUD 加 pill，`track()` 里加事件
- 新任务类型：`DAY_MISSIONS` 加一条，`track()` 里 `ev` 名字要对上
- 联网排行榜：目前无网络层，需要一个后端并把 `finishRun()` 的结算结果上报
