# 换皮与调参手册

所有落点都写在「文件 + 函数/常量名」，直接用编辑器搜索名字即可定位，不依赖行号（行号会随改动漂移）。

## 一、换主角

**只换图片**：

1. 把新主角抠成透明底 PNG，替换 `assets/game/naiwa-cut.png`。
2. 建议尺寸 400–800px 宽、人物居中、脚底贴近画面下沿、四周留少量透明边。
3. 打开 `run.js`，核对 `drawRunner()` 里的 `SPRITE_K = 180 / 156`：这是贴图的**高宽比**，换图后要按新图实际比例改（如 800×1000 就是 `1000/800`），否则人会被拉扁或拉长。
4. 核对 `FEET_RATIO`（约 0.638，在绘制角色脚底位置处使用）：贴图里「脚底中心」在图片宽度上的比例。换图后若人陷进车里或浮空，微调这个值。

**皮肤/形象**：`app.js` 的 `LOOKS` 每一项是一张图 + 一组 CSS 滤镜（`filter`）或 `rainbow` 色相循环。canvas 侧由 `RunGame.setSkin(filter, rainbow)` 同步同一套滤镜，所以**换图后所有形象自动生效**，不需要为每个皮肤出图。想加新形象就加一条 `{id,name,rar,price,desc,filter}`。

**装扮**：`acc.js` 里每个装扮是一个手写 SVG 字符串（`Acc.*`），坐标基于 100 宽画布的局部坐标系。加新装扮 = 在 `acc.js` 写 SVG + `app.js` 的 `ACCS` 加一条（`price` 决定售价），并在 `run.js` 的 `accBox()` 里给出包围盒，否则戴上后会错位或顶出画布。

## 二、换座驾

座驾是**两处双改**，缺一处就会出现「商城里有、画面上没有」或者反过来：

1. `app.js` `BIKES` 加一条：`{id:'bike_xxx', name, emoji, desc, price, rar}`。`id` 是唯一键，会进存档 `rides`。
2. `run.js` `drawVehicle()` 里加一个 `else if (bike === 'bike_xxx')` 分支，用相对单位 `u`（角色宽度）画车，示例骨架：

```js
} else if (bike === 'bike_xxx'){
  ride = u * 0.10;                                  // 角色被抬高多少（决定脚离地）
  wheel(-0.25 * u, -0.05 * u, 0.05 * u, '#ccc');    // 左轮（x, y, 半径, 轮毂色）
  wheel( 0.25 * u, -0.05 * u, 0.05 * u, '#ccc');    // 右轮
  const g = ctx.createLinearGradient(0, -0.2 * u, 0, 0);
  g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#f2a221');
  ctx.fillStyle = g;
  roundRect(-0.30 * u, -0.15 * u, 0.60 * u, 0.10 * u, 0.05 * u);
  ctx.fill();
  ctx.lineWidth = Math.max(1.4, u * 0.021);
  ctx.strokeStyle = '#2b2418';
  ctx.stroke();
}
```

3. `run.js` 的 `BIKE_ICON` 映射表加 `bike_xxx: '🚗'`，无敌按钮上的小图标靠它。

涂装（`PAINTS`）是叠在车上的 canvas 滤镜（`setBikeSkin(filter, rainbow)`），新车自动继承，无需额外处理。

## 三、换障碍车

`spawnObstacle()` 里 `type` 由概率决定：

```js
const type = Math.random() < 0.34 ? 'van' : (Math.random() < 0.6 ? 'car' : 'taxi');
```

- 加新车型：这里加分支 + `drawCarBody()` 加对应绘制分支（参数是 `cx, y, scale, type`，`scale` 已按透视算好）。
- 调难度：改概率分布，或改 `spawnTimer` 的间隔公式 `max(1.15, 1.7 - elapsed*0.005)`。
- 生成器内置了「至少留一条空车道」的保护（`free.length <= 1` 直接跳过），别删这段，否则会出现必死局。

## 四、换配色

| 层级 | 位置 | 说明 |
|---|---|---|
| 整套 UI | `style.css` `:root` | `--ink` 描边、`--yellow`/`--yellow-deep` 主题黄、`--cream` 底色、`--card` 卡片、`--line`/`--shadow` 描边与投影 |
| 天空/云 | `run.js` `drawSky()` | 天空渐变、云朵颜色 |
| 地面/路面 | `run.js` `drawGround()` | `BAND` 数组是草地-人行道-路面的分层色，从远到近 |
| 路边景物 | `run.js` `drawScenery()` | 树、路灯、楼房都是代码画的 |
| 角色受击 | `run.js` `draw()` 末尾 | 红闪透明度 |

主题换色的最小改动：改 `:root` 六个颜色变量 + `drawSky()` 渐变两端 + `drawGround()` 的 `BAND`，整体观感就换了一套。

## 五、调难度

| 目标 | 落点 | 现值 |
|---|---|---|
| 整体车速上限 | `update()` 里 `speed = Math.min(280 + elapsed*18, 760)` | 280 起，18/秒爬升，760 封顶 |
| 障碍逼近速度 | `approachSpeed` 初始 0.225，上限 `targetApproach` 封 0.345 | 约 4.5 秒从远处到眼前 |
| 出车间隔 | `update()` 里 `base = Math.max(1.15, 1.7 - elapsed*0.005)` | 起步 1.7 秒，越跑越密 |
| 金币密度 | `coinTimer = 1.2 + Math.random()*1.5` | 每 1.2–2.7 秒一组 |
| 判定窗口 | 撞车 `o.z > 0.82`，吃币 `c.z > 0.80` | 越大越容易撞/吃到 |
| 车道数 | `LANES` | 3（改成 4 要让 `hud` 与 `laneCenterAt` 同步） |

难度曲线是「前 90 秒线性变难、之后封顶」，`elapsed` 是唯一输入。想做成「越跑越难无上限」，就把两处 `Math.min` 的上限拿掉。

## 六、调经济

| 目标 | 落点 | 现值 |
|---|---|---|
| 开局赠币 | `DEFAULT_STATE().coins` | 120 |
| 开局钥匙 | `DEFAULT_STATE().keys` | 2 |
| 座驾单价 | `BIKES[].price` | 60 / 150 / 340 / 680 / 1100 |
| 打包折扣 | `BIKE_PACK = 5`、`packPrice()` 里 `* 0.8` | 5 块 8 折 |
| 开局送几块滑板 | `RIDE_START` | 5 |
| 老档迁移补几块 | `RIDE_GIFT` | 3 |
| 无敌时长 | `run.js` `INV_TIME` | 30 秒 |
| 撞飞一辆车奖励 | `wreckCar()` 里 `gotCoins += 3` | +3 金币 |
| 抽奖花费 | `LOTTERY_COST` | 80 金币 |
| 盲盒概率 | `RAR_ODDS.normal / .pro` | 60/30/9/1 与 20/45/28/7 |
| 升级曲线 | `calcLevel()` | 200 经验/级 |
| 任务条目与奖励 | `DAY_MISSIONS` / `WEEK_MISSIONS` | 每条 `coin/exp/act/go` |
| 活跃宝箱 | `DAY_GIFTS` / `WEEK_GIFTS` | 20/40/70/90 与 40/80/110/140 |

任务的 `ev` 字段必须与 `track()` 里埋点的事件名一致（`login / run / dist / coin / box / lottery / bike / loginDay / exp`），否则进度永远为 0。`go` 是「前往」按钮的跳转目标（`home`、`box`、`shop:lottery`、`shop:bike`）。

改完经济数值，**旧存档仍然可用**：`load()` 只补字段不校验数值，玩家余额不会被重置。

## 七、换文案

- 站点名与标题：`index.html` 的 `<title>`、`.splash-title`、`.splash-sub`
- HUD 标签：`我的奶龙`、`本局/最高/今日跑` 等在 `index.html` 里
- tabbar 四项：`data-tab` 不要动，只改文字
- 引导与弹窗文案：`app.js` 里的 `toast()` 调用与各面板模板字符串
- 使用说明：仓库根的 `README.md`（模板自带一份面向玩家的说明，可直接改成新主题）

## 八、发布

- **本地**：直接双击 `index.html`（file:// 可用，没有 fetch、没有模块化 import）
- **静态托管**：GitHub Pages / 任何静态服务器，上传 `assets/game/` 目录即可，无构建步骤
- **打包送人**：把 `assets/game/` 压成 zip，附一个 `.bat`（`start "" "%~dp0index.html"`）双击即开
- **嵌入已有页面**：`index.html` 里除了游戏没有别的依赖，可整页 iframe

## 九、常见坑

1. **脚本顺序**：`acc.js` → `run.js` → `app.js`，换序会报 `RunGame is not defined`。
2. **贴图路径**：`loadSprite()` 里写死 `'naiwa-cut.png'`，改名要同步。
3. **贴图比例**：`SPRITE_K` 不跟着新图改，人就变形；`FEET_RATIO` 不对，人就浮空/陷地。
4. **加座驾只改一半**：只加 `BIKES` 不加 `drawVehicle` 分支，画面上会画出上一辆车的形状。
5. **撞车判定变必死**：删掉 `spawnObstacle()` 的「留一条空道」保护就会无解。
6. **存档 key**：改 `SAVE_KEY` 等于换新档，玩家进度会「消失」，非必要不改；真要改就写迁移逻辑。
7. **清浏览数据**：localStorage 会一起清空，提醒玩家用齿轮里的导出备份。
8. **移动端**：首次点击前没有声音是浏览器策略，不是 bug。
