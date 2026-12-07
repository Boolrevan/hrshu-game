/* Engine: Phaser 3 (sprites, animation, camera, input). Story lives in story.js */
const W = 1376, H = 768;
const $ = id => document.getElementById(id);
const input = { left: false, right: false, act: false };
let busy = false;          // true while dialogue / transitions run
let current = null;        // current World scene instance
let landingDone = false;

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
   him: 0 idle, 1 scratching head, 2 smile      her: 0 arms crossed, 1 neutral, 2 smile */
const FW = 110, FH = 200, WALK = [3, 4, 5, 6, 7, 8, 9, 10];
class Boot extends Phaser.Scene {
  constructor() { super("Boot"); }
  preload() {
    Object.values(SCENES).forEach(s => this.load.image(s.bg, `assets/${s.bg}.jpg`));
    this.load.spritesheet("him", "assets/him.png", { frameWidth: FW, frameHeight: FH });
    this.load.spritesheet("her", "assets/her.png", { frameWidth: FW, frameHeight: FH });
    const t = this.add.text(W / 2, H / 2, "loading... ✿", { fontFamily: "VT323", fontSize: 40, color: "#9c5368" }).setOrigin(.5);
    this.load.on("progress", p => t.setText(`loading... ${Math.round(p * 100)}% ✿`));
  }
  create() {
    ["him", "her"].forEach(k => this.anims.create({ key: k + "-walk", frames: this.anims.generateFrameNumbers(k, { frames: WALK }), frameRate: 11, repeat: -1 }));
    this.scene.start("World", { key: "lake" });
  }
}

class World extends Phaser.Scene {
  constructor() { super("World"); }
  init(data) { this.key = data.key; this.def = SCENES[data.key]; }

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
    this.add.image(0, 0, d.bg).setOrigin(0).setDisplaySize(W, H).setDepth(-1);
    this.chars = {};
    if (d.him) this.chars.me = this.makeChar("him", d.him, d.groundY);
    if (d.her) this.chars.her = this.makeChar("her", d.her, d.groundY);
    const pk = d.player === "me" ? "me" : "her";
    this.player = this.chars[pk] || this.chars.me;
    this.mate = Object.values(this.chars).find(c => c !== this.player) || null;
    this.player.setDepth(2);

    // hotspot markers (little floating hearts)
    this.markers = (d.spots || []).map(s => {
      const m = this.add.text(s.x, d.groundY - 225 * this.player.sc, "♡", { fontFamily: "VT323", fontSize: 44, color: "#ffffff", stroke: "#9c5368", strokeThickness: 6 }).setOrigin(.5);
      this.tweens.add({ targets: m, y: m.y - 12, yoyo: true, repeat: -1, duration: 700, ease: "Sine.inOut" });
      m.setDepth(3); return m;
    });

    this.keys = this.input.keyboard.addKeys("LEFT,RIGHT,A,D,SPACE,ENTER");
    this.fitCamera();
    this.scale.on("resize", this.fitCamera, this);
    this.cameras.main.startFollow(this.player, true, .08, .08);
    this.cameras.main.fadeIn(500, 251, 243, 230);

    if (this.key === "lake" && !landingDone) { showLanding(); return; }
    this.enterScene();
  }

  fitCamera() {
    const cam = this.cameras.main, w = this.scale.width, h = this.scale.height;
    cam.setZoom(Math.max(w / W, h / H));
    cam.setBounds(0, 0, W, H);
  }

  async enterScene() {
    UI.hint(null);
    if (this.def.intro) await runScript(this.def.intro, this);
    UI.hint(this.def.hint); setControls(true);
  }

  stand(c) { c.anims.stop(); c.setFrame(c.idleFrame); }
  walk(c, dir) { c.setFlipX(dir < 0); c.anims.play(c.texture.key + "-walk", true); }

  update() {
    const d = this.def, p = this.player, m = this.mate;
    Object.values(this.chars).forEach(c => c.shadow.setPosition(c.x, c.y));
    const k = this.keys;
    const L = input.left || k.LEFT.isDown || k.A.isDown;
    const R = input.right || k.RIGHT.isDown || k.D.isDown;
    const act = input.act || Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.ENTER);
    input.act = false;

    let dir = 0;
    if (!busy) { if (L && !R) dir = -1; else if (R && !L) dir = 1; }
    const speed = 3.4 * p.sc;
    if (dir) { p.x = Phaser.Math.Clamp(p.x + dir * speed, d.walk[0], d.walk[1]); this.walk(p, dir); }
    else this.stand(p);

    // the other one walks behind you
    if (m && m.follow) {
      const gap = 85 * Math.max(m.sc, p.sc);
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
      const pick = await UI.ask(l.choice, l.options);
      UI.hide();
      return goTo(pick.goto);
    }
    if (l.goto) { UI.hide(); return goTo(l.goto); }
    if (l.end) {
      await UI.ask(ENDING.text, [{ label: "play again" }], { t: ENDING.title, pos: "top" });
      UI.hide(); landingDone = false; return goTo("lake");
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

/* ---------- landing: retro desktop + question ---------- */
async function showLanding() {
  busy = true; setControls(false); UI.hint(null);
  $("desktop").classList.remove("hidden");
  while (true) {
    const a = await UI.ask(LANDING.question, [{ label: LANDING.yes, v: "yes" }, { label: LANDING.no, v: "no" }], { pos: "top", t: LANDING.title });
    if (a.v === "yes") break;
    for (const l of LANDING.noScript) await UI.say(NAMES[l.who] || l.who, l.text, LANDING.title);
    break;
  }
  UI.hide(); $("desktop").classList.add("hidden");
  landingDone = true; busy = false; setControls(true);
  current.enterScene();
}

/* ---------- desktop icons & taskbar popups ---------- */
document.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", async e => {
  e.stopPropagation();
  const k = b.dataset.open;
  if (k === "play") return;
  if (busy && UI.isOpen()) return;          // don't interrupt dialogue
  const p = POPUPS[k]; if (!p) return;
  const wasBusy = busy; busy = true;
  await UI.ask(p.text, [{ label: "ok" }], { t: p.title, pos: "top" });
  UI.hide(); busy = wasBusy;
  if (!landingDone && current && current.key === "lake") showLanding();
}));

/* clock */
function tick() { $("clock").textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
tick(); setInterval(tick, 20000);

/* ---------- start ---------- */
new Phaser.Game({
  type: Phaser.AUTO, parent: "game", backgroundColor: "#f3c6d3", pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  scene: [Boot, World]
});
