# 奶娃快跑 · 三车道跑酷游戏 Skill

> 一个能直接玩的「地铁跑酷」风格网页小游戏，打包成可复用的 Agent Skill。
> 纯前端、零依赖、离线可跑，双击 `index.html` 就开始跑。

**🎮 在线试玩：<https://liuyuhuiai.github.io/naiwa-runner/>**（GitHub Pages，免下载）

![主页](assets/screenshots/shot_home.png)

## 这是什么

`naiwa-runner` 是一条 **Agent Skill**（技能包）：把一套完整的跑酷游戏模板交给 AI，它就能照着给用户生成/改造同类型的小游戏——换主角、换座驾、换配色、调难度、调经济，全都有明确的落点。

同时它本身就是一个**能玩的游戏**：`assets/game/` 里是完整成品，不装任何工具也能双击开跑。

## 游戏里有什么

| | |
|---|---|
| 🏃 **三车道跑酷** | canvas 伪透视路面，↑↓ / WS / ←→ 换道，鼠标点左右半边也能换道，撞车即结束 |
| 🛴 **座驾即无敌** | 5 种座驾（滑板车/电驴/机车/火箭板/小飞碟）既能换皮也是消耗品：按 E 消耗 1 块，变成红色狂暴巨型奶娃 30 秒，撞谁谁飞 |
| 🪙 **完整成长线** | 金币、经验、等级、每日/每周任务、活跃度宝箱、商城、抽奖、盲盒、装扮、涂装 |
| 💾 **本地存档** | localStorage 自动保存，支持导出/导入 JSON 备份 |
| 🔊 **现场合成音效** | WebAudio 合成，零音频文件，可 M 键静音 |
| 📴 **完全离线** | 没有 CDN、没有网络请求、没有构建步骤，file:// 直接跑 |

<table>
<tr>
<td><img src="assets/screenshots/shot_run.png" alt="跑酷"></td>
<td><img src="assets/screenshots/shot_shop2.png" alt="商城"></td>
</tr>
<tr>
<td><img src="assets/screenshots/shot_look.png" alt="形象"></td>
<td><img src="assets/screenshots/shot_lot.png" alt="抽奖"></td>
</tr>
</table>

## 直接玩

```bash
git clone https://github.com/LiuYuHuiAi/naiwa-runner.git
```

双击 `assets/game/index.html` 即可。或起个本地服务：

```bash
cd assets/game && python -m http.server 8080   # 打开 http://localhost:8080
```

键位：`↑↓ / WS / ←→` 换道 · `E` 无敌 · `C` 换座驾 · `空格 / Esc` 暂停 · `M` 静音

## 作为 Skill 安装

仓库根目录就是技能目录（`SKILL.md` + `assets/` + `references/`）。

**WorkBuddy / Claude 等支持 Agent Skills 的客户端**：把整个仓库放进技能目录即可。

```bash
# WorkBuddy 用户级技能
git clone https://github.com/LiuYuHuiAi/naiwa-runner.git ~/.workbuddy/skills/naiwa-runner

# 或项目级
git clone https://github.com/LiuYuHuiAi/naiwa-runner.git .workbuddy/skills/naiwa-runner
```

装好后对 AI 说「帮我做一个三车道跑酷小游戏，主角换成一只猫」，它就会读 `SKILL.md` 并按流程复制模板、换贴图、改配色、调数值、逐条验收。

## 目录结构

```
naiwa-runner/
├── SKILL.md                 # 技能说明：用途、定制工作流、调参速查表、验收清单
├── references/
│   ├── architecture.md      # 模块划分、存档 schema、引擎循环、渲染管线
│   └── customize.md         # 逐项换皮/调参的精确落点
├── assets/
│   ├── game/                # 完整可运行游戏（复制这个目录就能玩）
│   │   ├── index.html
│   │   ├── style.css
│   │   ├── run.js           # 跑酷引擎：伪透视、车流、无敌狂暴、音效
│   │   ├── app.js           # 存档、商城、任务、盲盒、抽奖
│   │   ├── acc.js           # 装扮 SVG 生成
│   │   ├── naiwa-cut.png    # 主角贴图
│   │   └── icon.png
│   └── screenshots/
└── LICENSE
```

## 想改成自己的

| 想换什么 | 改哪里 |
|---|---|
| 主角长相 | 替换 `assets/game/naiwa-cut.png`，再对齐 `run.js` 里 `SPRITE_K`（高宽比）与 `FEET_RATIO`（脚底位置） |
| 座驾 | `app.js` 的 `BIKES` + `run.js` 的 `drawVehicle()` 分支（两处都要改） |
| 障碍车 | `run.js` 的 `spawnObstacle()` 概率 + `drawCarBody()` 绘制 |
| 整体配色 | `style.css` 的 `:root` 六个变量 + `drawSky()` / `drawGround()` |
| 难度 | `run.js` 的 `approachSpeed`、`spawnTimer`、`speed` 公式 |
| 经济数值 | `app.js` 的 `BIKES[].price`、`LOTTERY_COST`、`RAR_ODDS`、任务表 |

细节见 `references/customize.md`。

## 技术说明

- **无构建**：原生 HTML/CSS/ES5+ 脚本，没有任何打包工具
- **伪 3D**：物体按距离 `d` 推进，屏幕进度 `z = A/(A+d)`，远处慢近处快，靠一条公式伪造纵深感
- **存档兼容**：`load()` 用默认值合并旧档并逐字段纠正，升级不炸档
- **性能**：DPR 上限 2，DOM 刷新按 0.1 秒节流，切后台自动暂停

## 已知限制

- 存档在浏览器 localStorage，清浏览数据会丢（游戏内自带导出备份）
- 换成别的浏览器打开是另一份存档，属预期行为
- 没有服务端，改 localStorage 就能改金币，不适合做竞技排行

## License

[MIT](LICENSE) © 2026 LiuYuHuiAi

---

### English

A playable Subway-Surfers-style endless runner (canvas pseudo-3D, three lanes), packaged as an agent skill. Zero dependencies, fully offline, no build step. Clone it, open `assets/game/index.html`, and run. The skill turns an AI agent into a game-template customizer: swap the character sprite, vehicles, palette, difficulty and coin economy with documented anchor points. MIT licensed.
