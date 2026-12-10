/* ================= 人物装扮：真戴在奶娃头上 =================
   商城「人物装扮」里买的东西，以前只是主页一个文字标签。
   这里把每件装扮画成一小段 SVG，按奶娃贴图上的位置贴上去：
     - 主页舞台、换肤面板预览用内联 SVG（accHTML）
     - 跑酷画布把同一段 SVG 转成图片再 drawImage（accSVGString）
   一份画法三处共用，穿什么、在哪儿看都一样。

   位置是逐像素量出来的（naiwa-cut.png，156×180）：
     头顶        y ≈ 7
     眼线        y ≈ 14，眼睛横跨 x 100..126（中心 113）
     嘴          y 18..37
     头最宽处    y 12，x 98..137（宽 39，中心 117.5）
     脖子/肩     y ≈ 42..52，x ≈ 93..139
   所以下面 ACC_POS 里的数字单位是「贴图像素」，注释写了对应的含义，
   换算成占比在 accBox() 里统一做，网页和画布就都不会错位。
============================================================== */
'use strict';

/* ---------- 每件装扮的画 ----------
   viewBox 都是 100 宽，高度各自 vbH，画面尽量填满，
   这样 ACC_POS 里给的宽度就是眼睛看到的宽度，不用再猜留白。
-------------------------------------------------------------- */
const ACC_ART = {
  /* 小黄帽：蓝色鸭舌帽，帽檐朝左（奶娃脸朝左），压得比较低 */
  acc_cap: { vbH: 44, svg: `
    <g stroke="#2b2418" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
      <path d="M20 30 A40 26 0 0 1 100 30 Z" fill="#4f8ce0"/>
      <path d="M18 28 H100 A7 7 0 0 1 100 42 H18 A7 7 0 0 1 18 28 Z" fill="#3f78c9"/>
      <path d="M26 30 Q8 28 2 38 Q16 44 34 38 Z" fill="#2f5f9f"/>
    </g>
    <path d="M44 24 Q48 14 60 10" stroke="#d3e7ff" stroke-width="4" fill="none"
          stroke-linecap="round" opacity=".85"/>` },

  /* 墨镜：两片扁镜片 + 鼻梁
     奶娃是仰头大笑的姿势，脸在贴图上被压得很扁（眼在 y≈13，嘴 18 就开始），
     所以镜片必须画得又宽又扁，否则会像架在头顶上 */
  acc_glasses: { vbH: 23, svg: `
    <g fill="#23262d" stroke="#2b2418" stroke-width="5" stroke-linejoin="round">
      <rect x="2.5" y="2.5" width="42" height="18" rx="8.5"/>
      <rect x="55.5" y="2.5" width="42" height="18" rx="8.5"/>
      <path d="M44 9 Q50 5.5 56 9" fill="none"/>
    </g>
    <path d="M11 8 l9 -3.4" stroke="#9fe0ff" stroke-width="3.4" stroke-linecap="round" opacity=".75"/>
    <path d="M64 8 l9 -3.4" stroke="#9fe0ff" stroke-width="3.4" stroke-linecap="round" opacity=".75"/>` },

  /* 红围巾：围脖一圈 + 一条垂下来的尾巴 */
  acc_scarf: { vbH: 60, svg: `
    <g stroke="#2b2418" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
      <path d="M6 14 Q50 0 94 14 Q94 30 50 30 Q6 30 6 14 Z" fill="#e8443f"/>
      <path d="M56 26 Q74 40 70 56 Q58 60 50 56 Q60 42 46 28 Z" fill="#d63a36"/>
    </g>
    <path d="M18 18 Q50 6 82 18" stroke="#ff8f80" stroke-width="4" fill="none"
          stroke-linecap="round" opacity=".7"/>` },

  /* 运动耳机：头顶一道箍 + 左右两个耳罩 */
  acc_phone: { vbH: 54, svg: `
    <path d="M11 46 V34 A39 30 0 0 1 89 34 V46" fill="none" stroke="#2b2418"
          stroke-width="19" stroke-linecap="round"/>
    <path d="M11 46 V34 A39 30 0 0 1 89 34 V46" fill="none" stroke="#aab3c1"
          stroke-width="11" stroke-linecap="round"/>
    <g stroke="#2b2418" stroke-width="6" stroke-linejoin="round">
      <rect x="1" y="26" width="22" height="26" rx="10" fill="#c8d0dc"/>
      <rect x="77" y="26" width="22" height="26" rx="10" fill="#c8d0dc"/>
    </g>
    <ellipse cx="12" cy="39" rx="4.5" ry="6" fill="#7f8896"/>
    <ellipse cx="88" cy="39" rx="4.5" ry="6" fill="#7f8896"/>` },

  /* 小王冠：三个尖 + 一排宝石，坐在头顶上 */
  acc_crown: { vbH: 52, svg: `
    <g stroke="#2b2418" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
      <path d="M6 42 L6 10 L30 28 L50 4 L70 28 L94 10 L94 42 Z" fill="#ffd23f"/>
      <path d="M4 40 H96 V46 A6 6 0 0 1 90 52 H10 A6 6 0 0 1 4 46 Z" fill="#ffc01f"/>
    </g>
    <circle cx="50" cy="45" r="5" fill="#ef4b63"/>
    <circle cx="26" cy="45" r="4" fill="#4aa8f0"/>
    <circle cx="74" cy="45" r="4" fill="#4aa8f0"/>` }
};

/* ---------- 贴在贴图上的位置（单位：贴图像素，156×180） ----------
   cx / cy：装扮方框的中心落在贴图的哪一点
   w      ：方框宽度（像素）
   r      ：跟着头歪一点（头本身向右歪约 2~4°）
   说明：cy 为负表示装扮会伸到贴图上方，跑酷画布和舞台都留了空间。
------------------------------------------------------------------ */
const ACC_POS = {
  acc_cap:     { cx: 114, cy: 3,  w: 48, r: 4 },   // 帽檐压到眼线上面，帽顶略出头
  acc_glasses: { cx: 113, cy: 14.5, w: 28, r: 3 }, // 正对眼睛（眼线 y≈13，镜片下沿停在嘴上方）
  acc_scarf:   { cx: 116, cy: 56, w: 50, r: 0 },   // 绕在脖子上（下巴下面一圈）
  acc_phone:   { cx: 118, cy: 19, w: 48, r: 2 },   // 箍在头顶，耳罩贴两耳
  acc_crown:   { cx: 118, cy: 3,  w: 39, r: 2 }    // 底边压在头顶 y=10
};

const SPRITE_W = 156, SPRITE_H = 180;

/* 装扮的尺寸：宽 w、高按 SVG 比例算，三处都按这个比例贴，不变形 */
function accBox(id){
  const p = ACC_POS[id], a = ACC_ART[id];
  if (!p || !a) return null;
  const w = p.w / SPRITE_W;                 // 宽度占贴图宽的比例
  return {
    x: p.cx / SPRITE_W,
    y: p.cy / SPRITE_H,
    w: w,
    h: w * a.vbH / 100,                     // 高度占贴图高的比例（和宽同单位，保证不变形）
    r: p.r || 0
  };
}

/* 完整的 SVG 字符串（跑酷画布转图片用） */
function accSVGString(id){
  const a = ACC_ART[id];
  if (!a) return null;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ' + a.vbH +
         '" width="100" height="' + a.vbH + '">' + a.svg + '</svg>';
}

/* 内联 SVG（主页舞台 / 换肤面板用）
   外面那层容器是正方形、图片按 contain 居中：横向有 156/180 的留白要补，
   纵向图片正好顶满，但高度是按贴图宽度算的，同样要乘这个系数才不变形 */
const ACC_IMG_K = SPRITE_W / SPRITE_H;

function accHTML(id){
  const a = ACC_ART[id], b = accBox(id);
  if (!a || !b) return '';
  const left = (0.5 + (b.x - 0.5) * ACC_IMG_K) * 100;
  const width = b.w * ACC_IMG_K * 100;
  return '<span class="acc-worn" style="left:' + left.toFixed(2) + '%;top:' + (b.y * 100).toFixed(2) +
         '%;width:' + width.toFixed(2) + '%;height:' + (b.h * ACC_IMG_K * 100).toFixed(2) +
         '%;transform:translate(-50%,-50%) rotate(' + b.r + 'deg)">' +
         '<svg viewBox="0 0 100 ' + a.vbH + '">' + a.svg + '</svg></span>';
}
