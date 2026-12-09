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
    const ctx0 = tex.getContext();
    if (!outfit.top && !outfit.bottom && !outfit.shoes && !outfit.extra) {   // today's outfit = her sheet exactly as drawn
      ctx0.putImageData(new ImageData(new Uint8ClampedArray(src), W, H), 0, 0); tex.refresh(); return;
    }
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
      let neck = 0;   // nothing above her neckline is ever touched (face, glasses, hair, hoops)
      const set = (x, y, rgb, shade) => {
        if (y < neck) return;
        const i = at(x, y);
        out[i] = Math.min(255, rgb[0] * shade); out[i + 1] = Math.min(255, rgb[1] * shade); out[i + 2] = Math.min(255, rgb[2] * shade); out[i + 3] = 255;
      };
      const shadeOf = (x, y, c) => { const i = at(x, y); return Math.max(.55, Math.min(1.15, Math.max(src[i], src[i + 1], src[i + 2]) / mean(c))); };

      // top extents
      let tY0 = H, tY1 = 0;
      const lowTop = new Int16Array(FW).fill(-1);
      for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === TOP) { tY0 = Math.min(tY0, y); tY1 = Math.max(tY1, y); lowTop[x] = y; }
      const hasTop = tY1 > 0;
      neck = hasTop ? tY0 : H;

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

      // kurta length: a flat fabric panel from the waist down, drawn over the jeans
      if (topCol && hasTop && top.length) {
        let a0 = FW, b0 = -1;
        for (let y = Math.max(tY0, tY1 - 6); y <= tY1; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === TOP) { a0 = Math.min(a0, x); b0 = Math.max(b0, x); }
        const outline = [58, 40, 46], L = top.length;
        // erase the old waist seam: the top's hem shading, its outline and the jeans waistband
        for (let y = Math.max(tY0, tY1 - 3); y <= tY1; y++) {
          let ra = FW, rb = -1;
          for (let x = 0; x < FW; x++) { const c = cls[y * FW + x]; if (c === TOP || c === JEANS) { ra = Math.min(ra, x); rb = Math.max(rb, x); } }
          for (let x = ra + 1; x < rb; x++) { const c = cls[y * FW + x]; if (c !== SKIN) { cls[y * FW + x] = TOP; topPixel(x, y, 1); } }
        }
        for (let k = 1; k <= L && tY1 + k < H; k++) {
          const y = tY1 + k, flare = Math.floor(k / 8);
          // cover the whole body width on this row (pants and their outline), never less than the torso
          let ra = FW, rb = -1;
          for (let x = 0; x < FW; x++) if (cls[y * FW + x] === JEANS) { ra = Math.min(ra, x - 1); rb = Math.max(rb, x + 1); }
          const aa = Math.max(a0 - flare - 2, Math.min(a0 - flare, ra)), bb = Math.min(b0 + flare + 2, Math.max(b0 + flare, rb));
          for (let x = Math.max(0, aa); x <= Math.min(FW - 1, bb); x++) {
            const c = cls[y * FW + x];
            if (c === SKIN || c === SHOE) continue;          // hands stay in front
            cls[y * FW + x] = TOP;
            if (x === aa || x === bb || k === L) { set(x, y, outline, 1); continue; }
            let sh = 1;
            if (x <= aa + 2 || x >= bb - 2) sh = .86;         // soft side shadow
            if (k >= L - 2) sh = .82;                          // hem
            if (top.pattern === "embroidery" && acc && k >= L - 4 && k < L - 1 && (x + k) % 2 === 0) { set(x, y, acc, 1); continue; }
            topPixel(x, y, sh);
          }
        }
      }

      // sleeves: near the neckline only the arms outside the body (keeps the neck opening), lower down every bit of arm
      if (topCol && hasTop && top.sleeves) {
        for (let y = tY0; y < Math.min(H, tY0 + top.sleeves); y++) {
          let a = FW, b = -1;
          for (let x = 0; x < FW; x++) { const c = cls[y * FW + x]; if (c === TOP || c === JEANS) { a = Math.min(a, x); b = Math.max(b, x); } }
          for (let x = 0; x < FW; x++) if (cls[y * FW + x] === SKIN && (y >= tY0 + 9 || b < 0 || x < a || x > b)) { cls[y * FW + x] = TOP; topPixel(x, y, .92); }
        }
      }

      /* wide bottoms (palazzo, sharara, patiala, dhoti) are drawn from scratch, leg by leg:
         the jeans are wiped, then each leg is a garment from her hip to her own ankle,
         the back leg first and darker, the front leg over it. Hands stay in front. */
      const drawWide = (st, c, bot) => {
        const isJ = (x, y) => x >= 0 && x < FW && y >= 0 && y < H && cls[y * FW + x] === JEANS;
        const near = (x, y, k) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && xx < FW && yy >= 0 && yy < H && cls[yy * FW + xx] === k) return true; } return false; };
        // shoes: the two biggest blobs
        const seen = new Uint8Array(FW * H), blobs = [];
        for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) {
          if (cls[y * FW + x] !== SHOE || seen[y * FW + x]) continue;
          const st2 = [[x, y]], px = []; seen[y * FW + x] = 1;
          while (st2.length) { const [a, b] = st2.pop(); px.push([a, b]); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = a + dx, yy = b + dy; if (xx < 0 || xx >= FW || yy < 0 || yy >= H) continue; const j = yy * FW + xx; if (!seen[j] && cls[j] === SHOE) { seen[j] = 1; st2.push([xx, yy]); } } }
          if (px.length >= 6) blobs.push(px);
        }
        blobs.sort((a, b) => b.length - a.length);
        const shoes = blobs.slice(0, 2).map(px => {
          const top = Math.min(...px.map(p => p[1]));
          const row = px.filter(p => p[1] <= top + 2), xs = row.map(p => p[0]);
          return { x: Math.round(xs.reduce((s, v) => s + v, 0) / xs.length), y: top, minX: Math.min(...px.map(p => p[0])), maxX: Math.max(...px.map(p => p[0])) };
        });
        if (!shoes.length) return;
        // hips
        let hra = FW, hrb = -1;
        for (let y = legTop; y < legTop + 4; y++) for (let x = 0; x < FW; x++) if (isJ(x, y)) { hra = Math.min(hra, x); hrb = Math.max(hrb, x); }
        const hipY = legTop + 7;
        shoes.sort((a, b) => a.x - b.x);
        const hipX = shoes.length === 1 ? [(hra + hrb) / 2] : [hra + (hrb - hra) * .32, hra + (hrb - hra) * .68];
        // which leg is behind: the darker jeans just above its ankle
        const dark = s => { let sum = 0, n = 0; for (let y = s.y - 12; y < s.y; y++) for (let x = s.x - 3; x <= s.x + 3; x++) if (isJ(x, y)) { const i = at(x, y); sum += src[i] + src[i + 1] + src[i + 2]; n++; } return n ? sum / n : 999; };
        const dk = shoes.map(dark);
        const backIdx = shoes.length === 2 && Math.abs(dk[0] - dk[1]) > 25 ? (dk[0] < dk[1] ? 0 : 1) : -1;
        // wipe the jeans and their outline from the waist down (keep hands, shoes and their outlines)
        const wipe = [];
        for (let y = legTop; y < H; y++) for (let x = 0; x < FW; x++) {
          const k = cls[y * FW + x], i = at(x, y);
          if (k === JEANS || (k === 0 && src[i + 3] > 0 && !near(x, y, SKIN) && (!near(x, y, SHOE) || near(x, y, JEANS)))) wipe.push([x, y]);
        }
        wipe.forEach(([x, y]) => { const i = at(x, y); out[i] = out[i + 1] = out[i + 2] = out[i + 3] = 0; cls[y * FW + x] = 0; });
        // half width of a leg along its length (t: 0 hip, 1 ankle)
        const half = t => {
          if (st === "palazzo") return 6 + t * 3.2;
          if (st === "sharara") return t < .42 ? 6 : 6 + ((t - .42) / .58) * 8;
          if (st === "patiala") return t > .9 ? 4.2 : 6 + Math.sin(Math.min(1, t / .9) * Math.PI) * 3.4 - (t > .75 ? (t - .75) * 10 : 0);
          if (st === "dhoti") return t > .9 ? 4.2 : 6.5 + Math.sin(Math.min(1, t / .9) * Math.PI) * 4 - (t > .75 ? (t - .75) * 12 : 0);
          return 6;
        };
        const ext = (st === "palazzo" || st === "sharara") ? 3 : 1;   // hem rests on the shoe
        const layer = new Uint8Array(FW * H);   // 1 back leg, 2+ front legs / hips
        const legId = new Uint8Array(FW * H);
        const tAt = new Float32Array(FW * H);
        const paintLeg = (s, hx, val, id) => {
          const y0 = hipY, y1 = s.y + ext;
          for (let y = legTop; y <= y1; y++) {
            const t = Math.max(0, (y - y0) / Math.max(1, s.y - y0));
            const cx = y < y0 ? hx : hx + (s.x - hx) * Math.min(1, t);
            const w = half(Math.min(1, t));
            for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) {
              if (x < 0 || x >= FW) continue;
              const j = y * FW + x;
              if (val === 1 && layer[j] === 2) continue;
              layer[j] = val; tAt[j] = t; legId[j] = id;
            }
          }
        };
        const isSkirt = st === "skirt" || st === "lehenga";
        if (isSkirt) {
          // one piece of fabric from the waist to the floor, swinging with her feet
          const lo = Math.min(...shoes.map(s => s.minX)), hi = Math.max(...shoes.map(s => s.maxX));
          const yEnd = Math.max(...shoes.map(s => s.y)) + 3, span = Math.max(1, yEnd - legTop);
          const fl = st === "lehenga" ? 7 : 3;
          for (let y = legTop; y <= yEnd; y++) {
            const t = (y - legTop) / span, e = Math.pow(t, st === "lehenga" ? 1.25 : 1);
            const a = Math.round(hra + (lo - fl - hra) * e), b = Math.round(hrb + (hi + fl - hrb) * e);
            for (let x = Math.max(0, a); x <= Math.min(FW - 1, b); x++) { layer[y * FW + x] = 2; tAt[y * FW + x] = t; }
          }
        }
        if (!isSkirt) shoes.forEach((s, i) => { if (i === backIdx) paintLeg(s, hipX[Math.min(i, hipX.length - 1)], 1, i + 1); });
        // hips across the top
        for (let y = legTop; y <= hipY + 2; y++) for (let x = hra; x <= hrb; x++) { layer[y * FW + x] = 2; tAt[y * FW + x] = 0; }
        if (!isSkirt) shoes.forEach((s, i) => { if (i !== backIdx) paintLeg(s, hipX[Math.min(i, hipX.length - 1)], 2, i + 1); });
        const idAt = (x, y) => x >= 0 && x < FW ? legId[y * FW + x] : 0;
        // ink it
        const lowShoe = Math.min(...shoes.map(s => s.y));
        const inL = (x, y) => x >= 0 && x < FW && y >= 0 && y < H ? layer[y * FW + x] : 0;
        const outline = [44, 34, 40];
        for (let y = legTop; y < H; y++) for (let x = 0; x < FW; x++) {
          const v = inL(x, y); if (!v) continue;
          const k = cls[y * FW + x];
          if (k === SKIN && y < lowShoe - 10) continue;                     // hands in front (ankles go under the hem)
          if (k === SHOE && !(inL(x, y - ext - 1))) continue;                // only the top of the shoe hides under the hem
          if (k === SHOE) cls[y * FW + x] = 0;
          const edge = !inL(x - 1, y) || !inL(x + 1, y) || !inL(x, y + 1) || !inL(x, y - 1);
          if (edge) { set(x, y, outline, 1); continue; }
          // where the front leg lies over the back leg, a soft darker line
          if (v === 2 && (inL(x - 1, y) === 1 || inL(x + 1, y) === 1)) { set(x, y, c, .7); continue; }
          // two front legs side by side (standing): a crease where they meet
          const id = legId[y * FW + x], t0 = tAt[y * FW + x];
          if (v === 2 && id && t0 > .25 && ((idAt(x + 1, y) && idAt(x + 1, y) !== id && inL(x + 1, y) === 2))) { set(x, y, c, st === "sharara" ? .9 : .76); continue; }
          let sh = v === 1 ? .86 : 1;
          if (!inL(x - 2, y) || !inL(x - 3, y)) sh *= .9;                   // shade on the left side
          if (!inL(x + 2, y)) sh *= 1.04;                                   // light on the right edge
          if (!inL(x, y + 2)) sh *= .88;                                    // hem
          const t = tAt[y * FW + x];
          if (isSkirt && t > .15 && (x - hra + Math.round(t * 6)) % 6 === 0) sh *= .9;                  // soft folds fanning out
          if (isSkirt && y < legTop + 3) sh *= .9;                                                          // waistband
          if (isSkirt && bot.accent && (!inL(x, y + 4) || y < legTop + 3)) { set(x, y, hex(bot.accent), sh * (((x + y) % 3) ? 1 : .85)); continue; }  // border
          if ((st === "patiala" || st === "dhoti") && t > .1 && t < .88 && x % 4 === 0) sh *= .9;   // pleats
          if ((st === "patiala" || st === "dhoti") && t >= .88) sh *= (y % 2) ? .86 : 1;             // gathered cuff
          if (bot.accent && st === "sharara" && !inL(x, y + 3)) { set(x, y, hex(bot.accent), sh * ((x % 2) ? 1 : .88)); continue; }
          if (bot.accent && st === "palazzo" && bot.pattern === "print" && (x * 7 + y * 11) % 19 === 0) { set(x, y, hex(bot.accent), sh); continue; }
          set(x, y, c, sh);
        }
        // the jeans waistband between top and pants
        for (let y = tY1 + 1; y < legTop + 2; y++) for (let x = 0; x < FW; x++) {
          const i = at(x, y); if (src[i + 3] === 0) continue;
          const [hh, ss] = hsv(src[i], src[i + 1], src[i + 2]);
          if (hh >= 170 && hh <= 250 && ss > .08) set(x, y, c, .85);
        }
      };

      // bottoms
      let shoeTop = H; for (let y = 0; y < H && shoeTop === H; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === SHOE) { shoeTop = y; break; }
      let legTop = -1; for (let y = tY1 + 1; y < shoeTop && legTop < 0; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === JEANS) { legTop = y; break; }
      if (bot.color) {
        const c = hex(bot.color), st = bot.style || "straight";
        const outline = [44, 34, 40];
        if (st === "straight" || st === "churidar" || st === "cigarette") {
          for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === JEANS) {
            let sh = shadeOf(x, y, JEANS);
            if (st === "churidar" && y > shoeTop - 11 && (y % 3 === 0)) sh *= .88;   // bunching at the ankle
            set(x, y, c, sh);
          }
        } else if (legTop > 0) {
          drawWide(st, c, bot);
        }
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
      // hands: lowest skin on each side of the body, below the top
      const cx0 = hasTop ? Math.round((tY0 + tY1) / 2) : 0;
      let torsoA = FW, torsoB = -1; if (hasTop) for (let x = 0; x < FW; x++) if (cls[tY1 * FW + x] === TOP) { torsoA = Math.min(torsoA, x); torsoB = Math.max(torsoB, x); }
      const mid = (torsoA + torsoB) / 2;
      const hand = side => { let hy2 = -1, hx = -1; for (let y = tY0 + 10; y < shoeTop - 6; y++) for (let x = 0; x < FW; x++) if (cls[y * FW + x] === SKIN && (side < 0 ? x < mid : x >= mid)) { if (y > hy2) { hy2 = y; hx = x; } } return hy2 < 0 ? null : { x: hx, y: hy2 }; };
      const wrist = (h, col1, col2) => { if (!h) return; const y = h.y - 7; for (let x = 0; x < FW; x++) { if (Math.abs(x - h.x) > 4) continue; if (cls[y * FW + x] === SKIN) dot(x, y, col1); if (cls[(y + 1) * FW + x] === SKIN && col2) dot(x, y + 1, col2); } };
      if (ext.name === "glass bangles" && hasTop) { wrist(hand(-1), "#d8436e", "#e9b23d"); wrist(hand(1), "#e9b23d", "#d8436e"); }
      if (ext.name === "gold kadas" && hasTop) { wrist(hand(-1), "#e2b545", "#b8862b"); wrist(hand(1), "#e2b545", "#b8862b"); }
      if (ext.name === "little watch" && hasTop) { const h = hand(-1); wrist(h, "#6b4a32", null); if (h) dot(h.x, h.y - 7, "#f1d27a"); }
      if (ext.name === "dupatta" && hasTop) {
        // a soft pink dupatta over her left shoulder, falling down her back and across to the hip
        const col = "#f4a7bf", edge = "#d9a630";
        for (let y = tY0; y < Math.min(shoeTop - 10, tY0 + 70); y++) for (let x = torsoA - 4; x <= torsoA - 1; x++) dot(x, y, x === torsoA - 4 ? edge : col);
        for (let y = tY0; y <= tY1 + 4; y++) {
          const cx = Math.round(torsoA + (y - tY0) * ((torsoB - torsoA) / Math.max(1, tY1 + 4 - tY0)));
          for (let x = cx - 2; x <= cx + 2; x++) { if (x < 0 || x >= FW || src[at(x, y) + 3] === 0) continue; dot(x, y, Math.abs(x - cx) === 2 ? edge : col); }
        }
      }
      if (ext.name === "potli bag" && hasTop) {
        const h = hand(1); if (h) {
          for (let k = 1; k <= 3; k++) dot(h.x, h.y + k, "#b8862b");
          const by = h.y + 4;
          for (let y = by; y < by + 8; y++) for (let x = h.x - 3 - (y > by + 1 ? 1 : 0); x <= h.x + 3 + (y > by + 1 ? 1 : 0); x++) {
            const e = y === by + 7 || x === h.x - 4 || x === h.x + 4 || (y === by && Math.abs(x - h.x) === 3);
            dot(x, y, e ? "#7a2c47" : y === by + 1 ? "#e2b545" : (x + y) % 3 ? "#b33b64" : "#e9b23d");
          }
        }
      }
      if (ext.name === "jhola bag" && hasTop) {
        const bx = torsoB - 3, by = tY1 - 2;
        for (let y = tY0 + 1; y < by; y++) { dot(bx + 2, y, "#8a5a3c"); }
        for (let y = by; y < by + 18; y++) for (let x = bx; x < bx + 12; x++) {
          const e = y === by + 17 || x === bx || x === bx + 11 || y === by;
          dot(x, y, e ? "#5e3d2a" : (y - by) % 6 < 2 ? "#c9573e" : ((x - bx) % 4 === 1 ? "#e9c46a" : "#f0e2c4"));
        }
      }
      if (ext.name === "sling bag" && hasTop) {
        for (let y = tY0; y <= tY1; y++) { const x = Math.round(torsoB - (y - tY0) * ((torsoB - torsoA) / Math.max(1, tY1 - tY0))); dot(x, y, "#3b2a30"); }
        const bx = torsoA - 3, by = tY1 - 1;
        for (let y = by; y < by + 8; y++) for (let x = bx; x < bx + 8; x++) dot(x, y, y === by || y === by + 7 || x === bx || x === bx + 7 ? "#2b1e23" : y === by + 2 ? "#e2b545" : "#6e3b4e");
      }
      if (ext.name === "pink tote" && hasTop) {
        let b0 = -1; for (let x = 0; x < FW; x++) if (cls[tY1 * FW + x] === TOP) b0 = Math.max(b0, x);
        const bx = b0 - 2, by = tY1 - 4;
        for (let y = tY0 + 2; y < by; y++) dot(bx + 3, y, "#c95d86");                  // strap
        for (let y = by; y < by + 14; y++) for (let x = bx; x < bx + 10; x++) {
          const edge = y === by || y === by + 13 || x === bx || x === bx + 9;
          dot(x, y, edge ? "#9c3f63" : (y - by) % 5 === 2 ? "#f7a9c4" : "#ef86ac");
        }
      }
      if (ext.name === "gold necklace" && hasTop) {
        // a little chain over the skin just above the neckline
        for (let x = 0; x < FW; x++) for (let y = tY0 - 1; y <= tY0 + 3; y++) {
          if (y < 0) continue;
          if (y >= tY0 && cls[y * FW + x] === SKIN && cls[(y + 1) * FW + x] !== SKIN) { dot(x, y, "#e2b545"); break; }
        }
      }
    }
    ctx0.putImageData(new ImageData(out, W, H), 0, 0);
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
      c.drawImage(tex.getSourceImage(), FW * 1, 0, FW, FH, 0, 0, FW, FH);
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

  const _try = o => { outfit = { top: 0, bottom: 0, shoes: 0, extra: 0, ...o }; paint(); return tex.getSourceImage().toDataURL(); };
  return { init, open, unlock, unlocks: () => unlocks, _try };
})();
