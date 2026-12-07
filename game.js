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
class Boot extends Phaser.Scene {
  constructor() { super("Boot"); }
  preload() {
    Object.values(SCENES).forEach(s => this.load.image(s.bg, `assets/${s.bg}.jpg`));
    this.load.spritesheet("him", "assets/him.png", { frameWidth: 97, frameHeight: 200 });
    this.load.spritesheet("her", "assets/her.png", { frameWidth: 86, frameHeight: 200 });
    const t = this.add.text(W / 2, H / 2, "loading... ✿", { fontFamily: "VT323", fontSize: 40, color: "#9c5368" }).setOrigin(.5);
    this.load.on("progress", p => t.setText(`loading... ${Math.round(p * 100)}% ✿`));
  }
  create() {
    this.anims.create({ key: "him-walk", frames: this.anims.generateFrameNumbers("him", { frames: [1, 2, 3, 2] }), frameRate: 8, repeat: -1 });
    this.anims.create({ key: "him-idle", frames: [{ key: "him", frame: 0 }] });
    this.scene.start("World", { key: "lake" });
  }
}

class World extends Phaser.Scene {
  constructor() { super("World"); }
  init(data) { this.key = data.key; this.def = SCENES[data.key]; }

  create() {
    current = this;
    const d = this.def;
    this.add.image(0, 0, d.bg).setOrigin(0).setDisplaySize(W, H).setDepth(-1);

    // her
    if (d.her) {
      this.herSpr = this.add.sprite(d.her.x, d.groundY, "her", d.her.frame).setOrigin(.5, 1).setScale(d.her.scale);
      this.addShadow(this.herSpr, d.her.scale);
      this.tweens.add({ targets: this.herSpr, scaleY: d.her.scale * 1.012, yoyo: true, repeat: -1, duration: 1400, ease: "Sine.inOut" });
    }
    // him
    this.him = this.add.sprite(d.him.x, d.groundY, "him", 0).setOrigin(.5, 1).setScale(d.him.scale);
    this.him.setFlipX(d.him.face === "left");
    this.himShadow = this.addShadow(this.him, d.him.scale);

    // hotspot markers (little floating hearts)
    this.markers = (d.spots || []).map(s => {
      const m = this.add.text(s.x, d.groundY - 230 * d.him.scale, "♡", { fontFamily: "VT323", fontSize: 44, color: "#ffffff", stroke: "#9c5368", strokeThickness: 6 }).setOrigin(.5);
      this.tweens.add({ targets: m, y: m.y - 12, yoyo: true, repeat: -1, duration: 700, ease: "Sine.inOut" });
      m.setDepth(2); return m;
    });

    this.keys = this.input.keyboard.addKeys("LEFT,RIGHT,A,D,SPACE,ENTER");
    this.fitCamera();
    this.scale.on("resize", this.fitCamera, this);
    this.cameras.main.startFollow(this.him, true, .08, .08);
    this.cameras.main.fadeIn(500, 251, 243, 230);

    if (this.key === "lake" && !landingDone) { showLanding(); return; }
    this.enterScene();
  }

  addShadow(spr, sc) {
    const sh = this.add.ellipse(spr.x, spr.y, 70 * sc, 14 * sc, 0x2b2230, .25);
    sh.setDepth(-0.5); spr.setDepth(1); sh.follow = spr; return sh;
  }

  fitCamera() {
    const cam = this.cameras.main, w = this.scale.width, h = this.scale.height;
    const zoom = Math.max(w / W, (h) / H);
    cam.setZoom(zoom);
    cam.setBounds(0, 0, W, H);
  }

  async enterScene() {
    UI.hint(null);
    if (this.def.intro) await runScript(this.def.intro, this);
    UI.hint(this.def.hint); setControls(true);
  }

  update() {
    const d = this.def;
    if (this.himShadow) this.himShadow.setPosition(this.him.x, this.him.y);
    const k = this.keys;
    const L = input.left || k.LEFT.isDown || k.A.isDown;
    const R = input.right || k.RIGHT.isDown || k.D.isDown;
    const act = input.act || Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.ENTER);
    input.act = false;
    if (busy) { this.him.anims.play("him-idle", true); return; }

    const speed = 4.2 * d.him.scale;
    if (L && !R) { this.him.x -= speed; this.him.setFlipX(true); this.him.anims.play("him-walk", true); }
    else if (R && !L) { this.him.x += speed; this.him.setFlipX(false); this.him.anims.play("him-walk", true); }
    else this.him.anims.play("him-idle", true);
    this.him.x = Phaser.Math.Clamp(this.him.x, d.walk[0], d.walk[1]);

    // nearest hotspot
    const near = (d.spots || []).find(s => Math.abs(s.x - this.him.x) < s.range);
    UI.hint(near ? `♡ ${near.label}` : d.hint);
    if (near && act) {
      if (this.herSpr) this.him.setFlipX(this.herSpr.x < this.him.x);
      runScript(near.script, this);
    }
  }
}

/* ---------- script runner ---------- */
async function runScript(lines, scene) {
  busy = true; setControls(false); UI.hint(null);
  for (const l of lines) {
    if (l.her !== undefined && scene.herSpr) { scene.herSpr.setFrame(l.her); continue; }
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
