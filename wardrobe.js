/* Her wardrobe: recolours her sprite sheet (top / bottom / shoes / extra) at runtime.
   Glasses, hair and skin are never touched. Items and colours live in story.js (WARDROBE). */
const Wardrobe = (() => {
  const SLOTS = ["top", "bottom", "shoes", "extra"];
  const LABEL = { top: "top", bottom: "bottom", shoes: "shoes", extra: "extra" };
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  let outfit = load("outfit", { top: 0, bottom: 0, shoes: 0, extra: 0 });
  let unlocks = load("unlocks", {});
  let base = null;            // ImageData of the original her.png
  let tex = null;             // Phaser CanvasTexture "her"

  const isLocked = it => it.unlock && !unlocks[it.unlock];
  function unlock(key) {
    if (unlocks[key]) return null;
    unlocks[key] = true; localStorage.setItem("unlocks", JSON.stringify(unlocks));
    const it = WARDROBE.top.concat(WARDROBE.bottom, WARDROBE.shoes).find(i => i.unlock === key);
    return it ? it.name : null;
  }

  /* ---------- pixel helpers ---------- */
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function hsv(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx / 255];
  }
  const TOP = 1, JEANS = 2, SHOE = 3, SKIN = 4, HAIR = 5;
  function classify(r, g, b, y, footY) {
    const [h, s, v] = hsv(r, g, b);
    if (h >= 46 && h <= 72 && s > .15 && s < .75 && v > .55) return TOP;
    if (h >= 180 && h <= 230 && s > .12 && v > .3) return JEANS;
    if (s < .14 && v > .6 && y > footY - 16) return SHOE;
    if (h >= 8 && h <= 38 && s > .3 && v > .38 && v < .9) return SKIN;
    if (v < .38 && v > .08 && h >= 0 && h <= 40) return HAIR;
    return 0;
  }

  /* ---------- build the recoloured sheet ---------- */
  function paint() {
    if (!base || !tex) return;
    const W = base.width, H = base.height, src = base.data;
    const out = new Uint8ClampedArray(src);
    const top = WARDROBE.top[outfit.top] || WARDROBE.top[0];
    const bot = WARDROBE.bottom[outfit.bottom] || WARDROBE.bottom[0];
    const sho = WARDROBE.shoes[outfit.shoes] || WARDROBE.shoes[0];
    const ext = WARDROBE.extra[outfit.extra] || WARDROBE.extra[0];
    const frames = W / FW;
    for (let f = 0; f < frames; f++) {
      const x0 = f * FW;
      const at = (x, y) => (y * W + x0 + x) * 4;
      // foot line
      let footY = 0;
      for (let y = H - 1; y >= 0 && !footY; y--) for (let x = 0; x < FW; x++) if (src[at(x, y) + 3] > 0) { footY = y; break; }
      const cls = new Uint8Array(FW * H);
      const sums = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
      for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) {
        const i = at(x, y); if (src[i + 3] === 0) continue;
        const c = classify(src[i], src[i + 1], src[i + 2], y, footY);
        cls[y * FW + x] = c;
        if (sums[c]) { sums[c][0] += Math.max(src[i], src[i + 1], src[i + 2]); sums[c][1]++; }
      }
      // ignore stray yellow above the neckline (her gold hoops)
      for (let y = 0; y < H; y++) {
        let n = 0; for (let x = 0; x < FW; x++) if (cls[y * FW + x] === TOP) n++;
        if (n >= 4) break;
        for (let x = 0; x < FW; x++) if (cls[y * FW + x] === TOP) cls[y * FW + x] = 0;
      }
      const mean = c => sums[c][1] ? sums[c][0] / sums[c][1] : 200;
      const set = (x, y, rgb, shade) => {
        const i = at(x, y);
        out[i] = Math.min(255, rgb[0] * shade); out[i + 1] = Math.min(255, rgb[1] * shade); out[i + 2] = Math.min(255, rgb[2] * shade); out[i + 3] = 255;
      };
      const shadeOf = (x, y, c) => { const i = at(x, y); return Math.max(.55, Math.min(1.15, Math.max(src[i], src[i + 1], src[i + 2]) / mean(c))); };

      // top extents
      let tY0 = H, tY1 = 0;
      const lowTop = new Int16Array(FW).fill(-1);
      for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === TOP) { tY0 = Math.min(tY0, y); tY1 = Math.max(tY1, y); lowTop[x] = y; }
      const hasTop = tY1 > 0;

      // the top itself (+ pattern)
      const topCol = top.color ? hex(top.color) : null, acc = top.accent ? hex(top.accent) : null;
      const topPixel = (x, y, shade) => {
        let col = topCol, sh = shade;
        const p = top.pattern;
        if (p === "stripes" && acc && ((y - tY0) % 4) < 2) col = acc;
        if (p === "print" && acc && (x * 7 + y * 13) % 23 === 0) col = acc;
        if (p === "embroidery" && acc && ((y - tY0) < 3 && (x % 2 === 0) || (x * 5 + y * 11) % 29 === 0)) col = acc;
        if (p === "ribbed" && x % 3 === 0) sh *= .9;
        if (p === "frills" && (y - tY0) % 7 === 0) sh *= .85;
        set(x, y, col, sh);
      };
      if (topCol) for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === TOP) topPixel(x, y, shadeOf(x, y, TOP));

      // kurta length: an A-line panel from the waist down, over the jeans
      if (topCol && hasTop && top.length) {
        let a0 = FW, b0 = -1;
        for (let x = 0; x < FW; x++) if (cls[tY1 * FW + x] === TOP) { a0 = Math.min(a0, x); b0 = Math.max(b0, x); }
        const outline = [40, 28, 34];
        for (let k = 1; k <= top.length && tY1 + k < H; k++) {
          const y = tY1 + k, flare = Math.floor(k / 7), aa = a0 - flare, bb = b0 + flare;
          for (let x = Math.max(0, aa); x <= Math.min(FW - 1, bb); x++) {
            const c = cls[y * FW + x];
            if (c === SKIN || c === SHOE) continue;          // hands stay in front
            cls[y * FW + x] = TOP;
            if (x === aa || x === bb || k === top.length) set(x, y, outline, 1);
            else topPixel(x, y, (c === JEANS ? shadeOf(x, y, JEANS) : .9) * .97);
          }
        }
      }

      // sleeves: skin outside the torso span, from the shoulder down
      if (topCol && hasTop && top.sleeves) {
        for (let y = tY0; y < Math.min(H, tY0 + top.sleeves); y++) {
          let a = FW, b = -1;
          for (let x = 0; x < FW; x++) { const c = cls[y * FW + x]; if (c === TOP || c === JEANS) { a = Math.min(a, x); b = Math.max(b, x); } }
          if (b < 0) continue;
          for (let x = 0; x < FW; x++) if (cls[y * FW + x] === SKIN && (x < a || x > b)) topPixel(x, y, .92);
        }
      }

      // bottoms
      if (bot.color) {
        const c = hex(bot.color);
        for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === JEANS) set(x, y, c, shadeOf(x, y, JEANS));
      }
      // shoes
      if (sho.color) {
        const c = hex(sho.color);
        for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === SHOE) set(x, y, c, shadeOf(x, y, SHOE));
      }

      // extras, placed from the hair
      let hy = -1, hx0 = 0, hx1 = 0;
      for (let y = 0; y < H && hy < 0; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === HAIR) { hy = y; break; }
      if (hy >= 0) {
        hx0 = FW; hx1 = 0;
        for (let x = 0; x < FW; x++) for (let y = hy; y < hy + 14; y++) if (cls[y * FW + x] === HAIR) { hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); }
      }
      const dot = (x, y, col) => { if (x >= 0 && x < FW && y >= 0 && y < H) set(x, y, hex(col), 1); };
      if (ext.name === "lily clip" && hy >= 0) {
        const cx = hx0 + 4, cy = hy + 9;
        [[0, -2], [-2, 0], [2, 0], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([dx, dy]) => dot(cx + dx, cy + dy, "#fffaf6"));
        dot(cx, cy, "#f2b33d"); dot(cx + 2, cy + 2, "#e8a0b4");
      }
      if (ext.name === "pink bow" && hy >= 0) {
        const cx = hx0 + 5, cy = hy + 5;
        for (let dx = -3; dx <= 3; dx++) for (let dy = -Math.abs(dx) / 1.5; dy <= Math.abs(dx) / 1.5; dy++) dot(cx + dx, Math.round(cy + dy), Math.abs(dx) < 1 ? "#ffb6cf" : "#ef6f9a");
      }
      if (ext.name === "gold necklace" && hasTop) {
        // a little chain over the skin just above the neckline
        for (let x = 0; x < FW; x++) for (let y = tY0 - 1; y <= tY0 + 3; y++) {
          if (y < 0) continue;
          if (cls[y * FW + x] === SKIN && cls[(y + 1) * FW + x] !== SKIN) { dot(x, y, "#e2b545"); break; }
        }
      }
    }
    const ctx = tex.getContext();
    ctx.putImageData(new ImageData(out, W, H), 0, 0);
    tex.refresh();
  }

  /* called from Boot.create: makes the "her" texture from her.png */
  function init(scene) {
    const img = scene.textures.get("her_base").getSourceImage();
    tex = scene.textures.createCanvas("her", img.width, img.height);
    const ctx = tex.getContext(); ctx.drawImage(img, 0, 0);
    base = ctx.getImageData(0, 0, img.width, img.height);
    for (let i = 0; i < img.width / FW; i++) tex.add(i, 0, i * FW, 0, FW, FH);
    paint();
  }

  /* ---------- wardrobe.exe window ---------- */
  function open() {
    const el = document.getElementById("wardrobe");
    const prev = { ...outfit };
    const view = document.getElementById("wd-view"), rows = document.getElementById("wd-rows");
    const draw = () => {
      paint();
      const c = view.getContext("2d"); c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, view.width, view.height);
      c.drawImage(tex.getSourceImage(), FW * 1, 0, FW, FH, 0, -34, FW * 1.1, FH * 1.1);
      rows.innerHTML = "";
      SLOTS.forEach(s => {
        const list = WARDROBE[s], it = list[outfit[s]];
        const r = document.createElement("div"); r.className = "wd-row";
        const locked = isLocked(it);
        r.innerHTML = `<span class="wd-slot">${LABEL[s]}</span><button class="wd-arrow">◀</button><span class="wd-name${locked ? " locked" : ""}">${locked ? "🔒 " + it.hint : it.name}</span><button class="wd-arrow">▶</button>`;
        const [l, rr] = r.querySelectorAll("button");
        l.onclick = () => { outfit[s] = (outfit[s] - 1 + list.length) % list.length; draw(); };
        rr.onclick = () => { outfit[s] = (outfit[s] + 1) % list.length; draw(); };
        rows.appendChild(r);
      });
      const anyLocked = SLOTS.some(s => isLocked(WARDROBE[s][outfit[s]]));
      document.getElementById("wd-wear").disabled = anyLocked;
    };
    return new Promise(res => {
      document.getElementById("wd-wear").onclick = () => {
        localStorage.setItem("outfit", JSON.stringify(outfit)); el.classList.add("hidden"); res(true);
      };
      document.getElementById("wd-reset").onclick = () => { outfit = { top: 0, bottom: 0, shoes: 0, extra: 0 }; draw(); };
      document.getElementById("wd-x").onclick = () => { outfit = prev; paint(); el.classList.add("hidden"); res(false); };
      el.classList.remove("hidden");
      draw();
    });
  }

  return { init, open, unlock, unlocks: () => unlocks };
})();
