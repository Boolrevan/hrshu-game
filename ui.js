/* Retro-window UI: typewriter dialogue + choices. Plain DOM, no engine. */
const UI = (() => {
  const $ = id => document.getElementById(id);
  const win = $("win"), title = $("win-title"), speaker = $("win-speaker"),
        text = $("win-text"), buttons = $("win-buttons"), next = $("win-next");
  let typing = null, advance = null;

  function show(pos = "bottom", t = "pilluu.exe") {
    win.classList.remove("hidden", "top", "bottom");
    win.classList.add(pos);
    title.textContent = t;
  }
  function hide() { win.classList.add("hidden"); buttons.innerHTML = ""; }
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
      show("bottom", t || "pilluu.exe");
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
  function ask(question, options, { pos = "bottom", t = "pilluu.exe", who = "" } = {}) {
    return new Promise(res => {
      show(pos, t);
      speaker.textContent = who;
      next.classList.add("hidden");
      buttons.innerHTML = "";
      buttons.className = options.length === 2 ? "two" : "";
      type(question);
      options.forEach((o, i) => {
        const b = document.createElement("button");
        b.className = "rbtn" + (i === 0 && options.length === 2 ? " yes" : "");
        b.textContent = o.label;
        b.onclick = e => { e.stopPropagation(); advance = null; res(o); };
        buttons.appendChild(b);
      });
      advance = null;
    });
  }

  win.addEventListener("pointerdown", () => advance && advance());
  window.addEventListener("keydown", e => {
    if ((e.code === "Space" || e.code === "Enter") && advance) { e.preventDefault(); advance(); }
  });

  function hint(str) { const h = $("hint"); if (!str) h.classList.add("hidden"); else { h.textContent = str; h.classList.remove("hidden"); } }
  function fade(on) { $("fade").classList.toggle("on", on); return new Promise(r => setTimeout(r, 650)); }

  return { say, ask, hide, isOpen, hint, fade, isTalking: () => !!advance };
})();
