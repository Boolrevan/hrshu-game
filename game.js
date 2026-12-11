/* Engine: Phaser 3 (sprites, animation, camera, input). Story lives in story.js */
const W = 1376, H = 768;
const $ = id => document.getElementById(id);
const input = { left: false, right: false, act: false };
let busy = false;          // true while dialogue / transitions run
let current = null;        // current World scene instance

/* ---------- touch / mouse controls ---------- */
function hold(btn, key) {
  const on = e => { e.preventDefault(); input[key] = true; };
  const off = e => { e.preventDefault(); input[key] = false; };
  btn.addEventListener("pointerdown", on);
  ["pointerup", "pointerleave", "pointercancel"].forEach(ev => btn.addEventListener(ev, off));
}
hold($("btn-left"), "left"); hold($("btn-right"), "right");
$("btn-act").addEventListener("pointerdown", e => { e.preventDefault(); input.act = true; });

/* ---------- Phaser scenes ---------- */
/* sprite sheets: frames 0 idle, 1 pose, 2 smile, 3-10 walk cycle (8 frames)
   him: 0 idle, 1 scratching head, 2 smile, 11 lilies behind back, 12 giving lilies      her: 0 arms crossed, 1 neutral, 2 smile, 11 holding lilies (pouting) */
const FW = 110, FH = 200, WALK = [3, 4, 5, 6, 7, 8, 9, 10];
class Boot extends Phaser.Scene {
  constructor() { super("Boot"); }
  preload() {
    Object.values(SCENES).forEach(s => this.load.image(s.bg, `assets/${s.bg}.jpg`));
    this.load.image(TITLE.bg, `assets/${TITLE.bg}.jpg`);
    this.load.spritesheet("him", "assets/him.png", { frameWidth: FW, frameHeight: FH });
    this.load.image("her_base", "assets/her.png");
    ["pillu", "aadesh"].forEach(k => this.load.spritesheet("cat_" + k, `assets/cat_${k}.png`, { frameWidth: 64, frameHeight: 64 }));
    Object.values(PET.places).forEach(p => this.load.image(p.bg, `assets/${p.bg}.jpg`));
    ["bowl0", "bowl1", "box_back", "box_front", "feather", "brush", "heart"].concat(HATS.filter(Boolean)).forEach(k => this.load.image(k, `assets/${k}.png`));
    const t = this.add.text(W / 2, H / 2, "loading... ✿", { fontFamily: "VT323", fontSize: 40, color: "#9c5368" }).setOrigin(.5);
    this.load.on("progress", p => t.setText(`loading... ${Math.round(p * 100)}% ✿`));
  }
  create() {
    Wardrobe.init(this);
    ["pillu", "aadesh"].forEach(k => this.anims.create({ key: k + "-walk", frames: this.anims.generateFrameNumbers("cat_" + k, { frames: [4, 5, 6, 7, 8, 9, 10, 11] }), frameRate: 9, repeat: -1 }));
    ["him", "her"].forEach(k => this.anims.create({ key: k + "-walk", frames: this.anims.generateFrameNumbers(k, { frames: WALK }), frameRate: 12, repeat: -1 }));
    makeAmbientTextures(this);
    this.scene.start("Title");
  }
}

class World extends Phaser.Scene {
  constructor() { super("World"); }
  init(data) {
    this.key = data.key;
    const src = SCENES[data.key], k = src.bgScale || 1;
    // positions in story.js are in the picture's own 768-high coordinates; scale them with the picture
    const sx = v => Math.round(v * k);
    this.def = { ...src,
      groundY: sx(src.groundY), walk: src.walk.map(sx),
      spots: (src.spots || []).map(s => ({ ...s, x: sx(s.x), range: s.range * Math.min(k, 1.3) })),
      him: src.him && { ...src.him, x: sx(src.him.x), scale: CHAR_SCALE },
      her: src.her && { ...src.her, x: sx(src.her.x), scale: CHAR_SCALE },
      k };
  }

  makeChar(k, c, gy) {
    const spr = this.add.sprite(c.x, gy, k, c.frame || 0).setOrigin(.5, 1).setScale(c.scale);
    spr.setFlipX(c.face === "left");
    spr.idleFrame = c.frame || 0; spr.sc = c.scale; spr.follow = !!c.follow;
    spr.shadow = this.add.ellipse(spr.x, spr.y, 62 * c.scale, 12 * c.scale, 0x2b2230, .25).setDepth(-0.5);
    spr.setDepth(1);
    return spr;
  }

  create() {
    current = this;
    const d = this.def;
    const tex = this.textures.get(d.bg).getSourceImage();
    this.WH = Math.round(H * d.k); this.WW = Math.round(tex.width / tex.height * this.WH);
    this.add.image(0, 0, d.bg).setOrigin(0).setDisplaySize(this.WW, this.WH).setDepth(-1);
    addAmbient(this, d.ambient || [], d, this.WW, this.WH, d.k);
    this.chars = {};
    if (d.him) this.chars.me = this.makeChar("him", d.him, d.groundY);
    if (d.her) this.chars.her = this.makeChar("her", d.her, d.groundY);
    const pk = d.player === "me" ? "me" : "her";
    this.player = this.chars[pk] || this.chars.me;
    this.mate = Object.values(this.chars).find(c => c !== this.player) || null;
    this.player.setDepth(2);

    // hotspot markers (little floating hearts)
    this.markers = (d.spots || []).map(s => {
      const m = this.add.text(s.x, d.groundY - Math.min(225 * this.player.sc, 320), "♡", { fontFamily: "VT323", fontSize: 44, color: "#ffffff", stroke: "#9c5368", strokeThickness: 6 }).setOrigin(.5);
      this.tweens.add({ targets: m, y: m.y - 12, yoyo: true, repeat: -1, duration: 700, ease: "Sine.inOut" });
      m.setDepth(3); return m;
    });

    this.keys = this.input.keyboard.addKeys("LEFT,RIGHT,A,D,SPACE,ENTER");
    this.fitCamera();
    this.scale.on("resize", this.fitCamera, this);
    this.cameras.main.startFollow(this.player, true, .08, .08);
    this.fitCamera();
    this.cameras.main.fadeIn(500, 251, 243, 230);

    this.enterScene();
  }

  fitCamera() {
    const cam = this.cameras.main, w = this.scale.width, h = this.scale.height;
    const z = Math.max(w / W, h / H, w / this.WW); cam.setZoom(z);
    cam.setBounds(0, 0, this.WW, this.WH);
    // keep their feet low on screen (about 86% down), like a side-scroller
    cam.setFollowOffset(0, (h / z) * 0.36);
  }

  async enterScene() {
    UI.hint(null);
    if (this.def.intro) await runScript(this.def.intro, this);
    UI.hint(this.def.hint); setControls(true);
  }

  stand(c) { c.anims.stop(); c.setFrame(c.idleFrame); }
  walk(c, dir) { c.setFlipX(dir < 0); c.anims.play(c.texture.key + "-walk", true); }

  update(t, dt) {
    (this.amb || []).forEach(f => f(dt));
    const d = this.def, p = this.player, m = this.mate;
    Object.values(this.chars).forEach(c => c.shadow.setPosition(c.x, c.y));
    const k = this.keys;
    const L = input.left || k.LEFT.isDown || k.A.isDown;
    const R = input.right || k.RIGHT.isDown || k.D.isDown;
    const act = input.act || Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.ENTER);
    input.act = false;

    let dir = 0;
    if (!busy) { if (L && !R) dir = -1; else if (R && !L) dir = 1; }
    const speed = 3.9 * Math.min(p.sc, 1.7);
    if (dir) { p.x = Phaser.Math.Clamp(p.x + dir * speed, d.walk[0], d.walk[1]); this.walk(p, dir); }
    else this.stand(p);

    // the other one walks behind you
    if (m && m.follow) {
      const gap = 85 * Math.min(Math.max(m.sc, p.sc), 1.9);
      const target = p.x - (p.flipX ? -gap : gap);
      const dx = target - m.x;
      if (Math.abs(dx) > 6) {
        m.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * (Math.abs(dx) > 120 ? 1.3 : 1));
        this.walk(m, Math.sign(dx));
      } else { this.stand(m); m.setFlipX(p.flipX); }
      m.setDepth(1);
    }
    if (busy) return;

    // nearest hotspot
    const near = (d.spots || []).find(s => Math.abs(s.x - p.x) < s.range);
    UI.hint(near ? `♡ ${near.label}` : d.hint);
    if (near && act) {
      if (m) { p.setFlipX(m.x < p.x); m.setFlipX(p.x < m.x); this.stand(m); }
      this.stand(p);
      runScript(near.script, this);
    }
  }
}

/* ---------- script runner ---------- */
async function runScript(lines, scene) {
  busy = true; setControls(false); UI.hint(null);
  for (const l of lines) {
    if (l.her !== undefined && scene.chars.her) { scene.chars.her.idleFrame = l.her; scene.chars.her.setFrame(l.her); continue; }
    if (l.me !== undefined && scene.chars.me) { scene.chars.me.idleFrame = l.me; scene.chars.me.setFrame(l.me); continue; }
    if (l.follow !== undefined && scene.mate) { scene.mate.follow = l.follow; continue; }
    if (l.text) { await UI.say(NAMES[l.who] || l.who, l.text); continue; }
    if (l.choice) {
      let pick = await UI.ask(l.choice, l.options, { pos: "top", compact: true });
      if (pick.goto === "@surprise") {
        const all = PLACE_GROUPS.notyet.places.concat(PLACE_GROUPS.been.places);
        pick = { goto: all[Math.floor(Math.random() * all.length)] };
      } else if (pick.goto && pick.goto[0] === "@") {
        const g = PLACE_GROUPS[pick.goto.slice(1)];
        pick = await UI.ask(g.q, g.places.map(k => ({ label: PLACE_LABELS[k], goto: k })), { pos: "top", compact: true });
      }
      UI.hide();
      return goTo(pick.goto);
    }
    if (l.goto) { UI.hide(); return goTo(l.goto); }
    if (l.end) {
      await UI.ask(ENDING.text, [{ label: "play again" }], { t: ENDING.title, pos: "top" });
      UI.hide(); return goTitle();
    }
  }
  UI.hide(); busy = false; setControls(true); UI.hint(scene.def.hint);
}

async function goTo(key) {
  busy = true; setControls(false); UI.hint(null);
  await UI.fade(true);
  current.scene.start("World", { key });
  busy = false;
  setTimeout(() => UI.fade(false), 150);
}

function setControls(on) { $("controls").classList.toggle("hidden", !on); }

/* ---------- title screen (RPG style: no walking, just the world breathing) ---------- */
class Title extends Phaser.Scene {
  constructor() { super("Title"); }
  create() {
    current = this; this.key = "title";
    this.add.image(0, 0, TITLE.bg).setOrigin(0).setDisplaySize(W, H).setDepth(-1);
    addAmbient(this, TITLE.ambient || [], TITLE, W, H, 1);
    const fit = () => {
      const cam = this.cameras.main, w = this.scale.width, h = this.scale.height;
      cam.setZoom(Math.max(w / W, h / H)); cam.setBounds(0, 0, W, H); cam.centerOn(690, H / 2);
    };
    fit(); this.scale.on("resize", fit, this);
    this.events.once("shutdown", () => this.scale.off("resize", fit, this));
    this.cameras.main.fadeIn(700, 251, 243, 230);
    busy = true; setControls(false); UI.hint(null); UI.hide();
    $("desktop").classList.remove("hidden");
    $("title").classList.remove("hidden");
    $("t-logo").textContent = TITLE.logo; $("t-sub").textContent = TITLE.sub; $("t-press").textContent = TITLE.press;
    $("t-press").classList.toggle("hidden", started);
    const go = () => {
      if (started) return;
      started = true; $("t-press").classList.add("hidden");
      Music.start(); showMenu();
    };
    this.go = go;
    if (started) showMenu();
  }
  update(t, dt) { (this.amb || []).forEach(f => f(dt)); }
}
let started = false, menuToken = 0;
$("title").addEventListener("pointerdown", () => current && current.go && current.go());
window.addEventListener("keydown", e => {
  if ((e.code === "Space" || e.code === "Enter") && current && current.key === "title" && !started) current.go();
});

function waLink(msg) {
  const txt = encodeURIComponent(msg);
  return WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${txt}` : `https://wa.me/?text=${txt}`;
}
function openLink(url) { const w = window.open(url, "_blank"); if (!w) location.href = url; }
const fill = (tpl, v) => tpl.replace(/\{(\w+)\}/g, (_, k) => v[k] || "-");

async function showMenu() {
  const my = ++menuToken, alive = () => my === menuToken;
  UI.setMode("rpg");
  busy = true; setControls(false);
  const a = await UI.ask(MENU.question, MENU.options, { pos: "bottom", t: MENU.title });
  if (!alive()) return;

  if (a.goto === "mad") {
    const q = await UI.ask(LANDING.question, [{ label: LANDING.yes, v: "yes" }, { label: LANDING.no, v: "no" }], { pos: "bottom", t: LANDING.title });
    if (!alive()) return;
    if (q.v === "no") for (const l of LANDING.noScript) { await UI.say(NAMES[l.who] || l.who, l.text, LANDING.title); if (!alive()) return; }
    return startStory("street");
  }

  if (a.goto === "hungry" || a.goto === "moodoff") {
    if (a.goto === "moodoff" && MOODOFF.pet) {
      // "pet the cats" lives in the mood-off list
    }
    const cfg = a.goto === "hungry" ? HUNGRY : MOODOFF, key = a.goto === "hungry" ? "food" : "need";
    const opts = cfg.options.map(o => ({ label: o, onPick: () => openLink(waLink(fill(cfg.message, { [key]: o }))) }));
    if (cfg.pet) opts.unshift({ label: cfg.pet, pet: true });
    opts.push({ label: "← back", back: true });
    const p = await UI.ask(cfg.question, opts, { pos: "bottom", t: cfg.title });
    if (!alive()) return;
    if (p.pet) return openPet();
    if (!p.back) { await UI.say(NAMES.me, cfg.reply, cfg.title); if (!alive()) return; }
    return showMenu();
  }

  if (a.goto === "meet") {
    const v = await UI.form(MEET.question, MEET.fields, MEET.button, { t: MEET.title });
    if (!alive()) return;
    const nice = { ...v };
    if (v.date) nice.date = new Date(v.date + "T00:00").toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
    const msg = fill(MEET.message.replace(/\\n/g, "\n"), nice);
    const summary = `${MEET.ticket}  📍 ${nice.place}  📅 ${nice.date || "-"}  ⏰ ${nice.time || "-"}`;
    await UI.ask(summary, [{ label: "send it to " + NAMES.me + " ♡", onPick: () => openLink(waLink(msg)) }, { label: "← back" }], { pos: "bottom", t: MEET.title });
    if (!alive()) return;
    return showMenu();
  }
}

async function startStory(key) {
  menuToken++; UI.hide(); UI.setMode("win");
  $("title").classList.add("hidden"); $("desktop").classList.add("hidden");
  return goTo(key);
}
async function goTitle() {
  busy = true; setControls(false); UI.hint(null);
  await UI.fade(true);
  current.scene.start("Title");
  setTimeout(() => UI.fade(false), 150);
}

/* ---------- music (original loop, starts on "press start") ---------- */
const Music = (() => {
  const el = $("music"), btn = $("sound");
  let muted = localStorage.getItem("muted") === "1";
  const paint = () => { btn.textContent = muted ? "♪̸" : "♪"; btn.style.opacity = muted ? .5 : 1; };
  el.volume = 0.5; paint();
  btn.addEventListener("click", e => { e.stopPropagation(); muted = !muted; localStorage.setItem("muted", muted ? "1" : "0"); paint(); muted ? el.pause() : el.play().catch(() => {}); });
  return { start() { if (!muted) el.play().catch(() => {}); } };
})();

/* ---------- ambient motion: every background moves a little ---------- */
function makeAmbientTextures(sc) {
  const g = sc.make.graphics({ add: false });
  g.fillStyle(0xf6b6c8); g.fillRect(1, 0, 4, 1); g.fillRect(0, 1, 6, 2); g.fillRect(1, 3, 4, 1);
  g.fillStyle(0xffe2ea); g.fillRect(1, 1, 2, 1); g.generateTexture("petal", 6, 4); g.clear();
  g.fillStyle(0xffffff); g.fillRect(0, 0, 2, 2); g.generateTexture("dot", 2, 2); g.clear();
  g.fillStyle(0xffffff); g.fillRect(2, 0, 1, 5); g.fillRect(0, 2, 5, 1); g.generateTexture("spark", 5, 5); g.clear();
  g.fillStyle(0x4a3a4a); g.fillRect(0, 0, 2, 1); g.fillRect(2, 1, 2, 1); g.fillRect(4, 0, 2, 1); g.fillRect(6, 0, 1, 1); g.fillRect(-1, 0, 1, 1);
  g.generateTexture("bird", 7, 2); g.clear();
  g.fillStyle(0xffffff); g.fillRect(0, 0, 1, 1); g.generateTexture("px", 1, 1); g.clear();
  // chunky pixel cloud
  const cw = 60, ch = 20, c = sc.make.graphics({ add: false });
  c.fillStyle(0xffffff);
  [[8, 12, 7], [18, 9, 9], [30, 7, 10], [42, 10, 8], [50, 13, 6]].forEach(([x, y, r]) => c.fillCircle(x, y, r));
  c.fillRect(6, 12, 48, 8); c.generateTexture("cloud", cw, ch); c.destroy();
  // soft glow
  const t = sc.textures.createCanvas("glow", 32, 32), x = t.getContext();
  const grd = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(.35, "rgba(255,255,255,.55)"); grd.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = grd; x.fillRect(0, 0, 32, 32); t.refresh();
  g.destroy();
}
const R = Phaser.Math.Between, RF = Phaser.Math.FloatBetween;
function addAmbient(sc, list, d, W, H, k) {
  sc.amb = [];
  const has = k => list.includes(k);
  if (has("clouds")) {
    for (let i = 0; i < 6; i++) {
      const s = sc.add.image(R(0, W), R(30, 230 * k), "cloud").setScale(RF(2.5, 5)).setAlpha(RF(.18, .32)).setDepth(-0.9);
      s.v = RF(4, 10);
      sc.amb.push(dt => { s.x += s.v * dt / 1000; if (s.x > W + 200) { s.x = -200; s.y = R(30, 230 * k); } });
    }
  }
  if (has("petals")) sc.add.particles(0, 0, "petal", {
    x: { min: -100, max: W }, y: -10, lifespan: 18000, frequency: 650, quantity: 1,
    speedY: { min: 22, max: 48 }, speedX: { min: 5, max: 35 }, scale: { min: 1.6, max: 3 },
    rotate: { start: 0, end: 540 }, alpha: { min: .7, max: 1 }
  }).setDepth(5);
  if (has("motes")) sc.add.particles(0, 0, "dot", {
    x: { min: 0, max: W }, y: { min: 60, max: H - 40 }, lifespan: 7000, frequency: 260,
    speed: { min: 3, max: 12 }, angle: { min: 0, max: 360 }, scale: { min: 1, max: 2 },
    alpha: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * .6 }, tint: 0xffe3b0, blendMode: "ADD"
  }).setDepth(4);
  if (has("fireflies")) sc.add.particles(0, 0, "glow", {
    x: { min: 0, max: W }, y: { min: 470, max: 740 }, lifespan: 5000, frequency: 380,
    speed: { min: 4, max: 14 }, angle: { min: 200, max: 340 }, scale: { min: .18, max: .35 },
    tint: 0xfff0a8, blendMode: "ADD", alpha: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * .9 }
  }).setDepth(4);
  if (has("sparkles")) sc.add.particles(0, 0, "spark", {
    x: { min: 0, max: W }, y: { min: 40, max: 600 }, lifespan: 1400, frequency: 120,
    scale: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * 2.2 }, tint: [0xff8fd0, 0x8ff3ff, 0xfff28f, 0xc9a0ff], blendMode: "ADD"
  }).setDepth(4);
  if (has("birds")) {
    for (let i = 0; i < 4; i++) {
      const b = sc.add.image(R(0, W), R(60, 220), "bird").setScale(RF(2, 3)).setDepth(-0.8);
      b.v = RF(18, 34); b.ph = RF(0, 6);
      sc.amb.push(dt => { b.x += b.v * dt / 1000; b.ph += dt / 260; b.scaleY = (Math.sin(b.ph) > 0 ? 1 : .35) * b.scaleX; if (b.x > W + 40) { b.x = -40; b.y = R(60, 220); } });
    }
  }
  if (has("shimmer")) {
    const [y0, y1] = (d.shimmerY || [500, 760]).map(v => v * k), [x0, x1] = (d.shimmerX || [0, W / k]).map(v => v * k);
    for (let i = 0; i < 40; i++) {
      const s = sc.add.image(R(x0, x1), R(y0, y1), "px").setDisplaySize(R(8, 34), 1.5).setTint(0xfff1e6).setAlpha(0).setDepth(-0.95).setBlendMode("ADD");
      sc.tweens.add({ targets: s, alpha: RF(.18, .4), duration: R(900, 2000), yoyo: true, repeat: -1, delay: R(0, 3000), hold: R(200, 900),
        onRepeat: () => { s.x = R(x0, x1); s.y = R(y0, y1); } });
      s.v = RF(-6, 6); sc.amb.push(dt => { s.x += s.v * dt / 1000; });
    }
  }
  if (has("rain")) sc.add.particles(0, 0, "px", {
    x: { min: 0, max: W + 200 }, y: -10, lifespan: 1600, frequency: 12, speedY: { min: 520, max: 700 }, speedX: -120,
    scaleX: 1, scaleY: 9, alpha: .35, tint: 0xd8e4ff
  }).setDepth(5);
  if (has("fairylights")) {
    (d.lights || []).forEach(([x0, y0]) => {
      const x = x0 * k, y = y0 * k;
      const gl = sc.add.image(x, y, "glow").setScale(.9).setTint(0xffd27a).setBlendMode("ADD").setAlpha(.5).setDepth(-0.9);
      sc.tweens.add({ targets: gl, alpha: RF(.1, .25), scale: .6, duration: R(700, 1600), yoyo: true, repeat: -1, delay: R(0, 1500), ease: "Sine.inOut" });
    });
    (d.glows || []).forEach(([x0, y0, s]) => {
      const lamp = sc.add.image(x0 * k, y0 * k, "glow").setScale(s * k).setTint(0xffc070).setBlendMode("ADD").setAlpha(.22).setDepth(-0.9);
      sc.tweens.add({ targets: lamp, alpha: .1, duration: R(1800, 2800), yoyo: true, repeat: -1, ease: "Sine.inOut" });
    });
    if (false) { const lamp = sc.add.image(180, 345, "glow").setScale(5).setTint(0xffc070).setBlendMode("ADD").setAlpha(.22).setDepth(-0.9);
    sc.tweens.add({ targets: lamp, alpha: .12, duration: 2400, yoyo: true, repeat: -1, ease: "Sine.inOut" }); }
  }
}

/* ---------- desktop icons & taskbar popups ---------- */
document.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", async e => {
  e.stopPropagation();
  const k = b.dataset.open;
  if (k === "play") return goHome();
  if (current && current.key === "pet" && !["memories", "letter"].includes(k)) return;
  if (k === "cat" || k === "wardrobe") {
    if (busy && UI.isOpen() && current && current.key !== "title") return;
    if (k === "cat") return openPet();
    menuToken++; UI.hide();
    const changed = await Wardrobe.open();
    if (current && current.key === "title" && started) showMenu();
    return;
  }
  if (k === "memories") { await showMemories(); return; }
  const onTitle = current && current.key === "title";
  if (busy && UI.isOpen() && !onTitle) return;          // don't interrupt dialogue
  if (onTitle) menuToken++;
  const p = POPUPS[k]; if (!p) return;
  const wasBusy = busy; busy = true; UI.setMode("win");
  await UI.ask(p.text, [{ label: "ok" }], { t: p.title, pos: "top" });
  UI.hide(); busy = wasBusy;
  if (current && current.key === "title" && started) showMenu();
}));

/* ---------- Start menu: a way out from anywhere ---------- */
const SM = $("startmenu"), SB = $("start");
const smShow = on => { SM.classList.toggle("hidden", !on); SB.classList.toggle("on", on); };
SB.addEventListener("click", e => { e.stopPropagation(); smShow(SM.classList.contains("hidden")); });
document.addEventListener("pointerdown", e => { if (!SM.contains(e.target) && e.target !== SB && !SB.contains(e.target)) smShow(false); });
async function goHome() {
  if (!current) return;
  menuToken++; UI.hide(); UI.setMode("rpg");
  ["wardrobe", "memories", "pet-pick"].forEach(id => $(id) && $(id).classList.add("hidden"));
  if (current.key === "pet") current.setTool && current.setTool(null);
  if (current.key === "title") { if (!started) return current.go(); busy = false; return showMenu(); }
  return goTitle();
}
SM.querySelectorAll("[data-sm]").forEach(b => b.addEventListener("click", async e => {
  e.stopPropagation(); smShow(false);
  const k = b.dataset.sm;
  if (k === "close") return;
  if (k === "home") return goHome();
  if (k === "cat") { if (current && current.key === "pet") return; menuToken++; UI.hide(); return openPet(); }
  if (k === "memories") return showMemories();
  if (k === "wardrobe") {
    menuToken++; UI.hide();
    await Wardrobe.open();
    if (current && current.key === "title" && started) showMenu();
    return;
  }
  if (k === "letter") {
    const p = POPUPS.letter, wasBusy = busy, mode = current && current.key === "title";
    if (mode) menuToken++;
    busy = true; UI.setMode("win");
    await UI.ask(p.text, [{ label: "ok" }], { t: p.title, pos: "top" });
    UI.hide(); busy = wasBusy;
    if (current && current.key === "title" && started) showMenu();
  }
}));

/* title-bar buttons: × closes, _ does the same, □ is just for looks */
document.addEventListener("click", e => {
  const i = e.target.closest && e.target.closest(".tb-btns i"); if (!i) return;
  const all = [...i.parentNode.children], x = all[all.length - 1];
  if (i === all[0] && x !== i) x.click();
}, true);
$("win-x").addEventListener("click", e => {
  e.stopPropagation();
  if (UI.close()) return;
  if (current && current.key === "title") { menuToken++; UI.hide(); if (started) showMenu(); return; }
  goHome();
});
$("pet-meter-x").addEventListener("click", e => { e.stopPropagation(); $("pet-meter").classList.add("hidden"); });

/* clock */
function tick() { $("clock").textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
tick(); setInterval(tick, 20000);

/* ---------- start ---------- */
new Phaser.Game({
  type: Phaser.AUTO, parent: "game", backgroundColor: "#f3c6d3", pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  scene: [Boot, Title, World, Pet]
});
