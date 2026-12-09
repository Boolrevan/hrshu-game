/* Pet the cats. Behaviour brain inspired by oneko.js / k-the-pixel-cat (MIT):
   wander, groom, scratch, yawn, loaf, nap, stretch on waking, chase, eat, hop in a box,
   turn to look at your finger, and walking speed tied to the walk cycle so feet don't slide.
   Cat frames (64x64): 0 sit, 1 happy, 2 loaf, 3 asleep, 4-11 walk, 12 stretch, 13 lick, 14 scratch, 15 back view */
const CAT_HEAD = {
  pillu: [[30.8, 14], [30.8, 14], [42.4, 22], [30.8, 27], [46.8, 17], [46.8, 17], [46.8, 17], [46.8, 17], [46.5, 16], [46.5, 16], [46.5, 16], [46.8, 17], [41.9, 21], [40.5, 9], [43.8, 9], [29.9, 5]],
  aadesh: [[41.8, 5], [42.1, 5], [43.2, 20], [30.5, 20], [47.1, 15], [47.1, 15], [47.2, 15], [47.2, 15], [44.6, 14], [44.6, 14], [45.1, 14], [44.6, 14], [43.4, 23], [42.9, 5], [43.4, 4], [33.2, 4]]
};
const HATS = ["", "hat_bow", "hat_beret", "hat_party", "hat_flowers"];
const PR = (a, b) => a + Math.random() * (b - a);
const ppick = a => a[Math.floor(Math.random() * a.length)];
const PS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };

class Cat {
  constructor(scene, key, x) {
    this.sc = scene; this.key = key; this.s = PET.cats[key].scale;
    this.spr = scene.add.sprite(x, scene.ground, "cat_" + key, 0).setOrigin(.5, 1).setScale(this.s).setDepth(2);
    this.shadow = scene.add.ellipse(x, scene.ground - 2, 34 * this.s, 6 * this.s, 0x2b2230, .22).setDepth(1);
    this.hat = scene.add.image(x, 0, "heart").setOrigin(.5, 1).setScale(this.s * .9).setDepth(3).setVisible(false);
    this.hatI = PS.get("hat_" + key, 0); this.applyHat();
    this.spr.setInteractive({ useHandCursor: true });
    this.state = "sit"; this.t = PR(1, 3); this.dir = 1; this.target = null; this.onArrive = null; this.inBox = false;
    this.zzz = scene.add.text(x, 0, "", { fontFamily: "VT323", fontSize: 30, color: "#fff6fb", stroke: "#7d5a8c", strokeThickness: 4 }).setDepth(4);
  }
  applyHat() { const k = HATS[this.hatI]; this.hat.setVisible(!!k); if (k) this.hat.setTexture(k); PS.set("hat_" + this.key, this.hatI); }
  frame(f) { this.spr.anims.stop(); this.spr.setFrame(f); }
  face(d) { if (d) { this.dir = d > 0 ? 1 : -1; this.spr.setFlipX(this.dir < 0); } }
  walkTo(x, speed = 1, then = null) {
    const p = this.sc.place;
    this.target = Phaser.Math.Clamp(x, p.minX, p.maxX); this.speed = speed; this.onArrive = then;
    this.state = "walk"; this.inBox = false;
    this.spr.play({ key: this.key + "-walk", frameRate: 9 * speed }, true);
  }
  doFor(state, frame, secs) { this.state = state; this.frame(frame); this.t = secs; this.target = null; }
  idle() {
    const night = this.sc.night, both = this.sc.cats.length > 1;
    const other = both ? this.sc.cats.find(c => c !== this) : null;
    const opts = [["sit", 4], ["wander", 4], ["groom", 2], ["scratch", 1], ["loaf", 2], ["yawn", 1], ["nap", night ? 3 : 1]];
    if (night && this.sc.placeKey === "roof") opts.push(["stargaze", 3]);
    if (other && !other.busy()) opts.push(["friend", 3]);
    if (this.sc.box.visible && !this.sc.box.taken) opts.push(["box", 2]);
    let tot = opts.reduce((a, o) => a + o[1], 0), r = Math.random() * tot, choice = "sit";
    for (const [k, w] of opts) { if ((r -= w) < 0) { choice = k; break; } }
    switch (choice) {
      case "sit": return this.doFor("sit", 0, PR(2, 5));
      case "wander": return this.walkTo(this.spr.x + PR(-380, 380), 1);
      case "groom": this.doFor("groom", 13, PR(2, 4)); return this.bob();
      case "scratch": this.doFor("scratch", 14, PR(1.2, 2)); return this.shake();
      case "loaf": return this.doFor("loaf", 2, PR(4, 8));
      case "yawn": this.doFor("yawn", 1, 1.2); return this.say("*yawn*");
      case "nap": return this.doFor("sleep", 3, PR(8, 16));
      case "stargaze": return this.doFor("stargaze", 15, PR(5, 9));
      case "box": return this.goBox();
      case "friend": return this.sc.together(this, other);
    }
  }
  busy() { return ["walk", "eat", "pet", "bump", "cuddle", "box"].includes(this.state) || this.target !== null; }
  bob() { this.sc.tweens.add({ targets: this.spr, scaleY: this.s * .97, duration: 260, yoyo: true, repeat: 5 }); }
  shake() { this.sc.tweens.add({ targets: this.spr, angle: 3, duration: 70, yoyo: true, repeat: 7, onComplete: () => this.spr.setAngle(0) }); }
  say(str) { this.sc.bubble(this, str); }
  goBox() {
    const b = this.sc.box; b.taken = this;
    this.walkTo(b.x, 1, () => {
      this.state = "box"; this.inBox = true; this.frame(2); this.face(-1);
      this.sc.tweens.add({ targets: this.spr, y: this.sc.ground - 8 * this.s, duration: 220, yoyo: true, onComplete: () => this.spr.y = this.sc.ground + 9 * this.s });
      this.t = PR(5, 9);
    });
  }
  leaveBox() { if (this.sc.box.taken === this) this.sc.box.taken = null; this.inBox = false; this.spr.y = this.sc.ground; }
  wake() { if (this.state === "sleep") { this.doFor("stretch", 12, 1.3); this.zzz.setText(""); return true; } return false; }
  pet() {
    if (this.wake()) return;
    if (this.inBox) this.leaveBox();
    this.doFor("pet", 1, 1.4); this.say(ppick(PET.purrs));
    this.sc.hearts(this.spr.x, this.spr.y - 40 * this.s, 3); this.sc.addLove(this);
  }
  update(dt) {
    const s = this.spr, d = dt / 1000;
    if (this.target !== null) {
      const dx = this.target - s.x;
      this.face(dx);
      // stride ~ 2.4 art px per frame -> feet stay planted
      const v = 9 * this.speed * 2.4 * this.s;
      if (Math.abs(dx) <= v * d + 1) {
        s.x = this.target; this.target = null;
        const f = this.onArrive; this.onArrive = null;
        if (f) f(); else this.doFor("sit", 0, PR(1.5, 4));
      } else s.x += Math.sign(dx) * v * d;
    } else {
      this.t -= d;
      if (this.t <= 0) {
        if (this.inBox) this.leaveBox();
        if (this.state === "sleep") { this.zzz.setText(""); this.doFor("stretch", 12, 1.3); }
        else if (this.state === "cuddle") { this.zzz.setText(""); this.doFor("stretch", 12, 1.3); }
        else this.idle();
      }
      // eyes follow your finger: sitting cats turn toward the pointer
      const p = this.sc.pointerX;
      if (p !== null && ["sit", "loaf", "pet"].includes(this.state) && Math.abs(p - s.x) > 30) this.face(p - s.x);
    }
    // zzz
    if (this.state === "sleep" || this.state === "cuddle") {
      const ph = (this.sc.time.now / 600) % 3;
      this.zzz.setText(PET.sleepy.slice(0, 1 + Math.floor(ph))).setPosition(s.x + 10 * this.s * this.dir, s.y - 34 * this.s);
    }
    this.shadow.setPosition(s.x, this.sc.ground - 2).setVisible(!this.inBox);
    // hat follows the head of whatever frame is showing
    if (this.hat.visible) {
      const f = +s.frame.name || 0, [hx, hy] = CAT_HEAD[this.key][f];
      const ox = (hx - 32) * this.s * (s.flipX ? -1 : 1);
      this.hat.setPosition(s.x + ox, s.y - (64 - hy) * this.s * s.scaleY / this.s + 2 * this.s).setFlipX(s.flipX).setAngle(s.angle);
      this.hat.setDepth(this.inBox ? 2.6 : 3);
    }
    s.setDepth(this.inBox ? 2.5 : 2 + s.x / 100000);
  }
}

class Pet extends Phaser.Scene {
  constructor() { super("Pet"); }
  create() {
    current = this; this.key = "pet";
    busy = true; setControls(false); UI.hint(null); UI.hide();
    ["title", "desktop"].forEach(id => $(id).classList.add("hidden"));
    $("pet-ui").classList.remove("hidden"); $("pet-meter").classList.remove("hidden");
    const hr = new Date().getHours();
    this.night = hr < 6 || hr >= 18;
    this.placeKey = PS.get("petPlace", null) || (this.night ? "roof" : "meadow");
    this.who = PS.get("petWho", "pillu");
    this.pointerX = null; this.love = 0;
    this.buildPlace();
    // props
    this.bowl = this.add.image(0, 0, "bowl0").setOrigin(.5, 1).setScale(3).setDepth(1.5);
    this.boxBack = this.add.image(0, 0, "box_back").setOrigin(.5, 1).setScale(3.2).setDepth(2.4).setVisible(false);
    this.boxFront = this.add.image(0, 0, "box_front").setOrigin(.5, 1).setScale(3.2).setDepth(2.7).setVisible(false);
    this.box = { visible: false, x: 0, taken: null };
    this.dot = this.add.circle(0, 0, 7, 0xff3355).setDepth(5).setVisible(false);
    this.dotGlow = this.add.circle(0, 0, 16, 0xff6688, .35).setDepth(5).setVisible(false);
    this.feather = this.add.image(0, 0, "feather").setOrigin(.5, 0).setScale(3.4).setDepth(5).setVisible(false);
    this.brush = this.add.image(0, 0, "brush").setOrigin(.2, .5).setScale(3).setDepth(5).setVisible(false);
    this.tool = null;
    this.placeProps();
    this.spawnCats();
    this.fit = () => {
      const cam = this.cameras.main, w = this.scale.width, h = this.scale.height;
      cam.setZoom(Math.max(w / W, h / H)); cam.setBounds(0, 0, W, H); cam.centerOn(W / 2, H / 2 + (h < 520 ? 120 : h / w > .62 ? 60 : 0));
    };
    this.fit(); this.scale.on("resize", this.fit, this);
    this.events.once("shutdown", () => { this.scale.off("resize", this.fit, this); $("pet-ui").classList.add("hidden"); });
    this.input.on("pointermove", p => this.onMove(p));
    this.input.on("pointerdown", (p, over) => this.onDown(p, over));
    this.input.on("pointerup", () => { this.dragging = false; });
    this.cameras.main.fadeIn(500, 251, 243, 230);
    this.paintBar(); this.paintMeter();
    if (!PS.get("petPicked", false)) this.time.delayedCall(400, () => this.picker());
  }
  buildPlace() {
    if (this.bg) this.bg.destroy();
    (this.ambObjs || []).forEach(o => o.destroy && o.destroy());
    this.place = PET.places[this.placeKey]; this.ground = this.place.ground;
    this.bg = this.add.image(0, 0, this.place.bg).setOrigin(0).setDisplaySize(W, H).setDepth(-1);
    // a little life in the background
    const before = this.children.list.length;
    this.amb = [];
    addAmbient(this, this.placeKey === "roof" ? ["fireflies", "clouds"] : ["petals", "clouds", "motes"], { shimmerY: [0, 0] }, W, H, 1);
    this.ambObjs = this.children.list.slice(before);
    if (this.placeKey === "roof") this.addStars();
  }
  addStars() {
    for (let i = 0; i < 26; i++) {
      const s = this.add.rectangle(PR(20, W - 20), PR(20, H * .45), 4, 4, 0xfff6d8).setDepth(-0.9).setAlpha(PR(.3, 1));
      this.tweens.add({ targets: s, alpha: .15, duration: PR(700, 1800), yoyo: true, repeat: -1, delay: PR(0, 1500) });
      this.ambObjs.push(s);
    }
  }
  placeProps() {
    const g = this.ground;
    this.bowl.setPosition(this.place.minX + 80, g + 6);
    this.box.x = this.place.maxX - 180;
    this.boxBack.setPosition(this.box.x, g + 6); this.boxFront.setPosition(this.box.x, g + 10);
  }
  spawnCats() {
    (this.cats || []).forEach(c => { c.spr.destroy(); c.shadow.destroy(); c.hat.destroy(); c.zzz.destroy(); });
    const keys = this.who === "both" ? ["pillu", "aadesh"] : [this.who];
    this.cats = keys.map((k, i) => new Cat(this, k, W / 2 + (i ? 160 : -60)));
    this.cats.forEach(c => c.spr.on("pointerdown", () => { if (!this.tool || this.tool === "pet") c.pet(); }));
    if (this.box) this.box.taken = null;
  }
  /* ---------- both cats together ---------- */
  together(a, b) {
    const night = this.night;
    const side = a.spr.x < b.spr.x ? -1 : 1;
    const spot = b.spr.x + side * 46 * a.s / 3.2 * 3;
    a.walkTo(spot, 1, () => {
      a.face(b.spr.x - a.spr.x); b.face(a.spr.x - b.spr.x);
      const r = Math.random();
      if (night || r < .3) {               // cuddle nap
        b.target = null; b.leaveBox && b.inBox && b.leaveBox();
        a.doFor("cuddle", 3, 12); b.doFor("cuddle", 3, 12);
        this.hearts((a.spr.x + b.spr.x) / 2, a.spr.y - 90, 2);
        const n = Wardrobe.unlock("cuddle"); if (n) this.toast("new outfit unlocked: " + n);
      } else if (r < .65) {                 // head bump
        a.doFor("bump", 1, 1.4); b.doFor("bump", 1, 1.4);
        this.tweens.add({ targets: a.spr, x: a.spr.x - side * 10, duration: 160, yoyo: true, repeat: 1 });
        this.hearts((a.spr.x + b.spr.x) / 2, a.spr.y - 120, 2);
      } else {                              // grooming each other
        a.doFor("groom", 13, 3); a.bob(); b.doFor("pet", 1, 3);
        this.hearts(b.spr.x, b.spr.y - 120, 1);
      }
    });
  }
  /* ---------- input ---------- */
  world(p) { const v = this.cameras.main.getWorldPoint(p.x, p.y); return v; }
  onMove(p) {
    const v = this.world(p); this.pointerX = v.x;
    if (this.tool === "laser" && (this.dragging || p.isDown)) this.setDot(v.x);
    if (this.tool === "feather") this.moveFeather(v.x, v.y);
    if (this.tool === "brush") { this.brush.setPosition(v.x, v.y).setVisible(true); if (p.isDown) this.brushAt(v.x, v.y); }
  }
  onDown(p, over) {
    const v = this.world(p); this.pointerX = v.x; this.dragging = true;
    if (this.tool === "laser") this.setDot(v.x);
    if (this.tool === "feather") this.moveFeather(v.x, v.y);
    if (this.tool === "brush") this.brushAt(v.x, v.y);
  }
  setDot(x) {
    const y = this.ground - 6;
    this.dot.setPosition(x, y).setVisible(true); this.dotGlow.setPosition(x, y).setVisible(true);
    this.cats.forEach(c => { if (c.state !== "sleep" || Math.random() < .5) { c.wake(); if (c.inBox) c.leaveBox(); c.walkTo(x - 20 * c.dir, 2, () => { c.doFor("pounce", 4, .6); c.say("!"); }); } });
  }
  moveFeather(x, y) {
    this.feather.setPosition(x, Math.min(y, this.ground - 40)).setVisible(true);
    this.cats.forEach(c => {
      if (c.state === "sleep") return;
      if (Math.abs(c.spr.x - x) > 60) { if (c.target === null || Math.abs(c.target - x) > 40) c.walkTo(x, 1.8, () => c.doFor("sit", 0, 1)); }
      else if (y > this.ground - 260 && !c.jumping) {
        c.jumping = true; c.frame(12);
        this.tweens.add({ targets: c.spr, y: this.ground - 70, duration: 240, yoyo: true, ease: "Quad.out", onComplete: () => { c.jumping = false; c.spr.y = this.ground; c.doFor("sit", 1, .8); } });
      }
    });
  }
  brushAt(x, y) {
    const c = this.cats.find(c => Math.abs(c.spr.x - x) < 30 * c.s && y > c.spr.y - 50 * c.s && y < c.spr.y);
    if (!c) return;
    if (c.state !== "pet") { c.wake(); c.doFor("pet", 1, 1.2); }
    c.t = 1.2;
    const sp = this.add.image(x + PR(-20, 20), y + PR(-20, 20), "spark").setDepth(6).setScale(PR(.6, 1.2)).setTint(ppick([0xfff6c0, 0xffffff, 0xffc6dd]));
    this.tweens.add({ targets: sp, y: sp.y - 40, alpha: 0, duration: 700, onComplete: () => sp.destroy() });
    this.brushN = (this.brushN || 0) + 1;
    if (this.brushN % 25 === 0) { this.addLove(c); c.say("shiny ✦"); }
  }
  /* ---------- toolbar actions ---------- */
  setTool(t) {
    this.tool = this.tool === t ? null : t;
    this.dot.setVisible(false); this.dotGlow.setVisible(false); this.feather.setVisible(false); this.brush.setVisible(false);
    if (this.tool === "brush") document.body.classList.add("brushing"); else document.body.classList.remove("brushing");
    this.paintBar();
  }
  food() {
    this.bowl.setTexture("bowl1");
    this.cats.forEach((c, i) => {
      c.wake(); if (c.inBox) c.leaveBox();
      c.walkTo(this.bowl.x + 60 + i * 70, 1.4, () => {
        c.face(-1); c.doFor("eat", 13, 3.5); c.bob(); c.say(PET.fed);
        this.time.delayedCall(3500, () => { this.bowl.setTexture("bowl0"); });
      });
    });
    const n = PS.get("fedN", 0) + 1; PS.set("fedN", n);
    if (n >= 3) { const u = Wardrobe.unlock("fed3"); if (u) this.toast("new outfit unlocked: " + u); }
  }
  toggleBox() {
    this.box.visible = !this.box.visible;
    this.boxBack.setVisible(this.box.visible); this.boxFront.setVisible(this.box.visible);
    this.cats.forEach(c => { if (c.inBox) { c.leaveBox(); c.doFor("sit", 0, 2); } });
    if (this.box.visible) { const c = ppick(this.cats); c.wake(); c.goBox(); }
    this.paintBar();
  }
  cycleHat() {
    const c = this.cats.length > 1 ? this.cats[this.hatTurn = ((this.hatTurn || 0) + 1) % 2] : this.cats[0];
    c.hatI = (c.hatI + 1) % HATS.length; c.applyHat(); c.say(c.hatI ? "✿" : "...");
  }
  photo() {
    UI.fade(false);
    const flash = this.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0xffffff).setDepth(50).setAlpha(0);
    $("pet-ui").classList.add("snap");
    this.game.renderer.snapshot(img => {
      $("pet-ui").classList.remove("snap");
      const c = document.createElement("canvas"); c.width = 300; c.height = 330;
      const x = c.getContext("2d");
      x.fillStyle = "#fffaf3"; x.fillRect(0, 0, 300, 330);
      const sw = img.width, sh = img.height, side = Math.min(sw, sh * 1.1);
      x.drawImage(img, (sw - side) / 2, Math.max(0, sh - side / 1.1) / 2, side, side / 1.1, 14, 14, 272, 247);
      x.fillStyle = "#7d4a5c"; x.font = "22px VT323"; x.textAlign = "center";
      const d = new Date().toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
      x.fillText(PET.photoCaption, 150, 290); x.font = "18px VT323"; x.fillText(d, 150, 312);
      const list = PS.get("polaroids", []); list.unshift(c.toDataURL("image/jpeg", .82));
      try { PS.set("polaroids", list.slice(0, 12)); } catch (e) { PS.set("polaroids", list.slice(0, 4)); }
      this.tweens.add({ targets: flash, alpha: .9, duration: 80, yoyo: true, onComplete: () => flash.destroy() });
      this.toast(PET.photoSaved);
      const u = Wardrobe.unlock("photo"); if (u) setTimeout(() => this.toast("new outfit unlocked: " + u), 1600);
    });
  }
  switchPlace() {
    this.placeKey = this.placeKey === "meadow" ? "roof" : "meadow";
    this.night = this.placeKey === "roof";
    PS.set("petPlace", this.placeKey);
    this.buildPlace(); this.placeProps();
    this.cats.forEach(c => { c.spr.y = this.ground; c.leaveBox(); c.doFor("sit", 0, 2); });
  }
  async picker() {
    const v = await petPicker();
    PS.set("petPicked", true);
    if (v && v !== this.who) { this.who = v; PS.set("petWho", v); this.spawnCats(); this.paintMeter(); }
  }
  addLove(c) {
    this.love = Math.min(10, this.love + 1); this.paintMeter();
    const n = PS.get("petN", 0) + 1; PS.set("petN", n);
    if (n >= 10) { const u = Wardrobe.unlock("pet10"); if (u) this.toast("new outfit unlocked: " + u); }
  }
  /* ---------- little effects ---------- */
  hearts(x, y, n) {
    for (let i = 0; i < n; i++) {
      const h = this.add.image(x + PR(-30, 30), y, "heart").setScale(3).setDepth(6);
      this.tweens.add({ targets: h, y: y - PR(70, 120), alpha: 0, duration: PR(900, 1300), delay: i * 140, onComplete: () => h.destroy() });
    }
  }
  bubble(c, str) {
    if (c.bub) c.bub.destroy();
    const b = this.add.text(c.spr.x, c.spr.y - 62 * c.s, str, { fontFamily: "VT323", fontSize: 30, color: "#7d4a5c", backgroundColor: "#fffaf3", padding: { x: 10, y: 2 } })
      .setOrigin(.5, 1).setDepth(7);
    c.bub = b;
    this.tweens.add({ targets: b, y: b.y - 14, duration: 300 });
    this.time.delayedCall(1500, () => { if (c.bub === b) c.bub = null; this.tweens.add({ targets: b, alpha: 0, duration: 300, onComplete: () => b.destroy() }); });
  }
  toast(str) {
    const t = $("pet-toast"); t.textContent = str; t.classList.add("show");
    clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove("show"), 2200);
  }
  paintMeter() {
    const name = this.who === "both" ? "us two" : PET.cats[this.who].name;
    $("pet-meter-title").textContent = (this.who === "both" ? "cats" : this.who) + ".exe";
    $("pet-meter-name").textContent = name + " ♡";
    $("pet-meter-hearts").innerHTML = "♥".repeat(this.love) + "<i>" + "♡".repeat(10 - this.love) + "</i>";
  }
  paintBar() {
    document.querySelectorAll("#pet-bar button").forEach(b => b.classList.toggle("on", b.dataset.t === this.tool || (b.dataset.t === "box" && this.box.visible)));
  }
  update(t, dt) {
    (this.amb || []).forEach(f => f(dt));
    this.cats.forEach(c => c.update(dt));
    if (this.dot.visible) { const j = Math.sin(t / 60) * 2; this.dotGlow.setScale(1 + Math.sin(t / 90) * .15); this.dot.x += j * .3; }
  }
}

/* "who do you wanna pet?" window */
function petPicker() {
  const el = $("pet-pick");
  return new Promise(res => {
    el.querySelectorAll("[data-who]").forEach(b => b.onclick = () => { el.classList.add("hidden"); res(b.dataset.who); });
    $("pet-pick-x").onclick = () => { el.classList.add("hidden"); res(null); };
    $("pet-pick-q").textContent = PET.picker;
    el.querySelectorAll("canvas[data-cat]").forEach(cv => {
      const img = current.textures.get("cat_" + cv.dataset.cat).getSourceImage(), x = cv.getContext("2d");
      x.imageSmoothingEnabled = false; x.clearRect(0, 0, 64, 64); x.drawImage(img, 0, 0, 64, 64, 0, 0, 64, 64);
    });
    el.classList.remove("hidden");
  });
}

/* toolbar */
document.querySelectorAll("#pet-bar button").forEach(b => b.addEventListener("click", e => {
  e.stopPropagation();
  const s = current; if (!s || s.key !== "pet") return;
  const t = b.dataset.t;
  if (["laser", "feather", "brush", "pet"].includes(t)) return s.setTool(t);
  if (t === "food") return s.food();
  if (t === "box") return s.toggleBox();
  if (t === "hat") return s.cycleHat();
  if (t === "photo") return s.photo();
  if (t === "place") return s.switchPlace();
  if (t === "cat") return s.picker();
  if (t === "back") { s.setTool(null); return goTitle(); }
}));

async function openPet() {
  menuToken++; UI.hide(); UI.setMode("win");
  busy = true; setControls(false);
  await UI.fade(true);
  current.scene.start("Pet");
  setTimeout(() => UI.fade(false), 150);
}

/* memories folder: our places (MEMORIES in story.js) + polaroids from the cat room. Tap any to see it big. */
function showMemories() {
  const list = PS.get("polaroids", []);
  const el = $("memories"), grid = $("mem-grid");
  grid.innerHTML = "";
  const head = t => { const h = document.createElement("h4"); h.className = "mem-head"; h.textContent = t; grid.appendChild(h); };
  const card = (src, title, sub) => {
    const f = document.createElement("figure"); f.className = "mem-card";
    const i = document.createElement("img"); i.src = src; i.loading = "lazy"; f.appendChild(i);
    if (title) { const c = document.createElement("figcaption"); c.textContent = title; f.appendChild(c); }
    f.onclick = e => { e.stopPropagation(); memBig(src, title, sub); };
    grid.appendChild(f);
  };
  if (typeof MEMORIES !== "undefined" && MEMORIES.length) { head("our places \u2661"); MEMORIES.forEach(m => card(m.img, m.title, m.sub)); }
  head("cat room polaroids");
  if (!list.length) { const p = document.createElement("p"); p.className = "mem-empty"; p.textContent = "no photos yet. take one in the cat room \u2661"; grid.appendChild(p); }
  list.forEach(src => card(src, "", ""));
  el.classList.remove("hidden");
  return new Promise(res => { $("mem-x").onclick = () => { $("mem-big").classList.add("hidden"); el.classList.add("hidden"); res(); }; });
}
function memBig(src, title, sub) {
  $("mem-big-img").src = src; $("mem-big-t").textContent = title || "polaroid"; $("mem-big-s").textContent = sub || "";
  $("mem-big-title").textContent = "photo.png";
  $("mem-big").classList.remove("hidden");
}
document.getElementById("mem-big-x").onclick = e => { e.stopPropagation(); document.getElementById("mem-big").classList.add("hidden"); };
document.getElementById("mem-big").addEventListener("click", e => { if (e.target.id === "mem-big") e.target.classList.add("hidden"); });
