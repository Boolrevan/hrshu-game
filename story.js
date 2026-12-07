/* =====================================================================
   STORY FILE — edit this to change scenes, dialogue and choices.
   No coding needed: just change the text between the quotes.

   Scene fields
     bg        : background image in /assets
     groundY   : y (in the 1376x768 picture) where feet touch the floor
     player    : "me" (only the start scene) or "her" (default: she plays)
     walk      : [left, right] limits the player can walk between
     him / her : { x, scale, frame, face, follow }
                  him frame: 0 = standing, 1 = scratching head, 2 = smiling
                  her frame: 0 = arms crossed, 1 = neutral, 2 = smiling
                  follow: true = walks along behind the player
     intro     : dialogue that plays when the scene opens (optional)
     hint      : small helper text at the top
     spots     : things to walk up to and press ♡ / Space on
                  { x, range, label, script }

   Dialogue lines
     { who: "hrshuu", text: "..." }       speech
     { who: "me", text: "..." }
     { her: 2 }  /  { me: 1 }             change her / his pose
     { follow: true }                     he starts walking behind her
     { choice: "question", options: [ { label, goto } ] }
     { goto: "sceneName" }                jump to a scene
     { end: true }                        show the ending card
   ===================================================================== */

const NAMES = { me: "aadesh", her: "hrshuu" };

const SCENES = {

  /* ---------- start: lily lake + the door ---------- */
  lake: {
    bg: "bg_lake", groundY: 655, walk: [600, 1010], player: "me",
    him: { x: 880, scale: 0.95, face: "left" },
    hint: "walk to the door ◀",
    spots: [
      { x: 690, range: 110, label: "open the door",
        script: [ { goto: "street" } ] }
    ]
  },

  /* ---------- scene 2: street corner, she's pissed ---------- */
  street: {
    bg: "bg_street", groundY: 540, walk: [120, 760],
    her: { x: 200, frame: 0, scale: 0.95 },
    him: { x: 840, frame: 1, scale: 0.95, face: "left" },
    hint: "go see what he wants ▶",
    spots: [
      { x: 840, range: 150, label: "talk to him",
        script: [
          { who: "me", text: "hiii... 👉👈" },
          { who: "her", text: "hmph." },
          { who: "me", text: "okay okay. let me make it up to you." },
          { her: 1 }, { me: 0 },
          { choice: "So... where do you want to go?", options: [
              { label: "To my place",  goto: "myplace" },
              { label: "Arcade",       goto: "arcade" },
              { label: "Marine Lines", goto: "marinelines" },
              { label: "Museum",       goto: "museum" }
          ] }
        ] }
    ]
  },

  /* ---------- the four places (placeholder lines — rewrite!) ---------- */
  myplace: {
    bg: "bg_myplace", groundY: 700, walk: [100, 1280],
    her: { x: 420, frame: 1, scale: 1.25 }, him: { x: 330, scale: 1.25, follow: true },
    intro: [ { who: "her", text: "your room is still messy." }, { who: "me", text: "i cleaned it... a little." } ],
    hint: "look around ◀ ▶",
    spots: [
      { x: 1100, range: 130, label: "look out the window", script: [
          { who: "me", text: "(placeholder) the city looks nice tonight." },
          { her: 2 }, { who: "her", text: "(placeholder) ...it does." },
          { end: true } ] }
    ]
  },

  arcade: {
    bg: "bg_arcade", groundY: 705, walk: [100, 1280],
    her: { x: 330, frame: 1, scale: 1.2 }, him: { x: 240, scale: 1.2, follow: true },
    intro: [ { who: "her", text: "you're going to lose." } ],
    hint: "find the claw machine ▶",
    spots: [
      { x: 1000, range: 140, label: "try the claw machine", script: [
          { who: "me", text: "(placeholder) one try. for you." },
          { who: "me", text: "...got it! a little black cat." },
          { her: 2 }, { who: "her", text: "(placeholder) okay that's cute." },
          { end: true } ] }
    ]
  },

  marinelines: {
    bg: "bg_marinelines", groundY: 700, walk: [80, 1300],
    her: { x: 300, frame: 1, scale: 1.2 }, him: { x: 210, scale: 1.2, follow: true },
    intro: [ { who: "her", text: "the sea's pretty today." } ],
    hint: "walk along the sea ▶",
    spots: [
      { x: 1100, range: 140, label: "sit on the wall", script: [
          { who: "me", text: "(placeholder) i'm sorry, hrshuu." },
          { her: 2 }, { who: "her", text: "(placeholder) ...i know, pillu." },
          { end: true } ] }
    ]
  },

  museum: {
    bg: "bg_museum", groundY: 690, walk: [80, 1300],
    her: { x: 300, frame: 1, scale: 1.2 }, him: { x: 210, scale: 1.2, follow: true },
    intro: [ { who: "her", text: "shh. museum voice." } ],
    hint: "look at the paintings ▶",
    spots: [
      { x: 830, range: 120, label: "look at the lily painting", script: [
          { who: "me", text: "(placeholder) reminds me of you." },
          { her: 2 }, { who: "her", text: "(placeholder) stoppp." },
          { end: true } ] }
    ]
  }
};

/* ---------- landing question ---------- */
const LANDING = {
  title: "hrshuu.exe",
  question: "Are you still mad at me?",
  yes: "Yes", no: "No",
  noScript: [
    { who: "me", text: "(placeholder) wait really?? 🥺" },
    { who: "me", text: "(placeholder) okay... come walk with me anyway?" }
  ]
};

const ENDING = { title: "pilluu.exe", text: "to be continued... ♡" };

/* desktop icons / taskbar popups */
const POPUPS = {
  cat: { title: "pilluu.exe", text: "meow. (this is you)" },
  memories: { title: "memories", text: "(photos coming soon)" },
  lily: { title: "lily.png", text: "your flower ✿" },
  letter: { title: "letter.txt", text: "(write your letter here)" }
};
