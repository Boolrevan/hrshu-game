/* Retro-window UI: typewriter dialogue + choices. Plain DOM, no engine. */
const UI = (() => {
  const $ = id => document.getElementById(id);
  const win = $("win"), title = $("win-title"), speaker = $("win-speaker"),
        text = $("win-text"), buttons = $("win-buttons"), next = $("win-next");
  let typing = null, advance = null, mode = "win", nav = null;
  /* "rpg" = start-screen menu style (outside the game), "win" = retro window (in game) */
  function setMode(m) { mode = m; }

  function show(pos = "bottom", t = "pilluu.exe") {
    win.classList.remove("hidden", "top", "bottom", "rpg", "choice");
    win.classList.add(pos);
    if (mode === "rpg") win.classList.add("rpg");
    title.textContent = t;
  }
  function hide() { win.classList.add("hidden"); buttons.innerHTML = ""; nav = null; }
  function isOpen() { return !win.classList.contains("hidden"); }

  function type(str, done) {
    clearInterval(typing);
    text.textContent = ""; let i = 0;
    const chars = Array.from(str);
    typing = setInterval(() => {
      text.textContent += chars[i++] || "";
      if (i >= chars.length) { clearInterval(typing); typing = null; done && done(); }
    }, 28);
    return () => { clearInterval(typing); typing = null; text.textContent = str; done && done(); };
  }

  /* one line of speech; resolves when the player taps / presses Space */
  function say(who, str, t) {
    return new Promise(res => {
      show("top", t || "pilluu.exe");
      speaker.textContent = who ? who + ":" : "";
      buttons.innerHTML = ""; buttons.className = "";
      next.classList.add("hidden");
      let finish = type(str, () => next.classList.remove("hidden"));
      advance = () => {
        if (typing) { finish(); return; }
        advance = null; res();
      };
    });
  }

  /* question with buttons; resolves with the chosen option */
  function ask(question, options, { pos = "bottom", t = "pilluu.exe", who = "", compact = false } = {}) {
    return new Promise(res => {
      show(pos, t);
      if (compact) win.classList.add("choice");
      speaker.textContent = who;
      next.classList.add("hidden");
      buttons.innerHTML = "";
      const rpg = mode === "rpg";
      buttons.className = rpg ? (options.length === 2 ? "rpg-list row" : "rpg-list") : (options.length === 2 ? "two" : "");
      type(question);
      const btns = options.map((o, i) => {
        const b = document.createElement("button");
        b.className = rpg ? "mopt" : "rbtn" + (i === 0 && options.length === 2 ? " yes" : "");
        b.textContent = o.label;
        b.onclick = e => { e.stopPropagation(); advance = null; nav = null; if (o.onPick) o.onPick(); res(o); };
        if (rpg) b.onpointerenter = () => sel(i);
        buttons.appendChild(b); return b;
      });
      let cur = 0;
      const sel = i => { cur = (i + btns.length) % btns.length; btns.forEach((b, j) => b.classList.toggle("sel", j === cur)); };
      if (rpg) { sel(0); nav = { prev: () => sel(cur - 1), next: () => sel(cur + 1), pick: () => btns[cur].click() }; }
      advance = null;
    });
  }

  /* little form (for booking a date); resolves with {id: value} */
  function form(question, fields, btnLabel, { t = "date.exe" } = {}) {
    return new Promise(res => {
      show(mode === "rpg" ? "bottom" : "top", t);
      clearInterval(typing); typing = null;
      speaker.textContent = ""; next.classList.add("hidden");
      text.textContent = question;
      buttons.innerHTML = ""; buttons.className = "form";
      const inputs = {};
      fields.forEach(f => {
        const row = document.createElement("label"); row.className = "frow";
        row.innerHTML = `<span>${f.label}</span>`;
        const inp = document.createElement("input");
        inp.type = f.type || "text"; inp.placeholder = f.placeholder || "";
        inp.addEventListener("pointerdown", e => e.stopPropagation());
        inp.addEventListener("keydown", e => e.stopPropagation());
        row.appendChild(inp); buttons.appendChild(row); inputs[f.id] = inp;
      });
      const b = document.createElement("button");
      b.className = mode === "rpg" ? "mopt sel" : "rbtn yes"; b.textContent = btnLabel;
      b.onclick = e => {
        e.stopPropagation();
        if (!inputs[fields[0].id].value.trim()) { inputs[fields[0].id].focus(); return; }
        const v = {}; for (const k in inputs) v[k] = inputs[k].value.trim();
        res(v);
      };
      buttons.appendChild(b);
      advance = null;
    });
  }

  win.addEventListener("pointerdown", () => advance && advance());
  window.addEventListener("keydown", e => {
    if (e.target && e.target.tagName === "INPUT") return;
    if ((e.code === "Space" || e.code === "Enter") && advance) { e.preventDefault(); advance(); return; }
    if (!nav) return;
    if (["ArrowUp", "ArrowLeft", "KeyW", "KeyA"].includes(e.code)) { e.preventDefault(); nav.prev(); }
    else if (["ArrowDown", "ArrowRight", "KeyS", "KeyD"].includes(e.code)) { e.preventDefault(); nav.next(); }
    else if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); nav.pick(); }
  });

  /* × on the dialogue window: a line → next line, a single button → press it; returns false when there's a real choice */
  function close() {
    if (advance) { advance(); return true; }
    const bs = buttons.querySelectorAll("button");
    if (bs.length === 1) { bs[0].click(); return true; }
    return false;
  }
  function hint(str) { const h = $("hint"); if (!str) h.classList.add("hidden"); else { h.textContent = str; h.classList.remove("hidden"); } }
  function fade(on) { $("fade").classList.toggle("on", on); return new Promise(r => setTimeout(r, 650)); }

  return { say, ask, form, setMode, hide, isOpen, hint, fade, isTalking: () => !!advance, close };
})();
