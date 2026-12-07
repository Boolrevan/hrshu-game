/* =====================================================================
   STORY FILE — edit this to change scenes, dialogue and choices.
   No coding needed: just change the text between the quotes.

   Scene fields
     bg        : background image in /assets
     groundY   : y (in the 1376x768 picture) where feet touch the floor
     walk      : [left, right] limits the boy can walk between
     him       : { x, scale }            starting spot of the boy
     her       : { x, frame, scale }     (optional) where she stands
                  frame: 0 = arms crossed, 1 = neutral, 2 = smiling
     intro     : dialogue that plays when the scene opens (optional)
     hint      : small helper text at the top
     spots     : things to walk up to and press ♡ / Space on
                  { x, range, label, script }

   Dialogue lines
     { who: "hrshuu", text: "..." }       speech
     { who: "me", text: "..." }
     { her: 2 }                           change her pose
     { choice: "question", options: [ { label, goto } ] }
     { goto: "sceneName" }                jump to a scene
     { end: true }                        show the ending card
   ===================================================================== */

const NAMES = { me: "aadesh", her: "hrshuu" };

const SCENES = {

  /* ---------- start: lily lake + the door ---------- */
  lake: {
    bg: "bg_lake", groundY: 655, walk: [600, 1010],
    him: { x: 880, scale: 0.95, face: "left" },
    hint: "walk to the door ◀",
    spots: [
      { x: 690, range: 110, label: "open the door",
        script: [ { goto: "street" } ] }
    ]
  },

  /* ---------- scene 2: street corner, she's pissed ---------- */
  street: {
    bg: "bg_street", groundY: 540, walk: [120, 740],
    him: { x: 180, scale: 0.95 },
    her: { x: 830, frame: 0, scale: 0.95 },
    hint: "go talk to her ▶",
    spots: [
      { x: 830, range: 170, label: "talk to her",
        script: [
          { who: "me", text: "hiii... 👉👈" },
          { who: "her", text: "hmph." },
          { who: "me", text: "okay okay. let me make it up to you." },
          { her: 1 },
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
    him: { x: 300, scale: 1.25 }, her: { x: 560, frame: 1, scale: 1.25 },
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
    him: { x: 250, scale: 1.2 }, her: { x: 500, frame: 1, scale: 1.2 },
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
    him: { x: 200, scale: 1.2 }, her: { x: 420, frame: 1, scale: 1.2 },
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
    him: { x: 200, scale: 1.2 }, her: { x: 420, frame: 1, scale: 1.2 },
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
