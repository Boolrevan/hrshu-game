/* =====================================================================
   STORY FILE — edit this to change scenes, dialogue and choices.
   No coding needed: just change the text between the quotes.

   TITLE / MENU / HUNGRY / MOODOFF / MEET (bottom of this file)
     control the start screen and the four "what's going on?" choices.
     WHATSAPP: put your number (with country code, no +) to send her
     messages straight to you, e.g. "919876543210". Leave "" and
     WhatsApp lets her pick your chat.

   Scene fields
     ambient   : moving things on the background, any of
                 "petals" "clouds" "motes" "fireflies" "sparkles"
                 "birds" "shimmer" "rain"
     bg        : background image in /assets (any width; wider = more to walk)
     bgScale   : how big the picture is drawn (1 = fills the screen height).
                 Bigger = furniture looks bigger next to you. All x / groundY / walk
                 numbers are in the picture's own 768-high coordinates.
     groundY   : y (in the 1376x768 picture) where feet touch the floor
     player    : "her" (default: she plays) or "me"
     walk      : [left, right] limits the player can walk between
     him / her : { x, scale, frame, face, follow }
                  (scale is ignored now: CHAR_SCALE above sets both)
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

/* you two are the same size in every place. To make a place's things
   bigger or smaller next to you, change that scene's bgScale instead. */
const CHAR_SCALE = 1.6;

const SCENES = {

  /* ---------- scene 2: street corner, she's pissed ---------- */
  street: {
    bg: "bg_street", bgScale: 1.6, groundY: 540, walk: [120, 760], ambient: ["petals", "clouds"],
    her: { x: 200, frame: 0 },
    him: { x: 840, frame: 1, face: "left" },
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
    bg: "bg_myplace", bgScale: 1, groundY: 738, walk: [190, 1250],
    ambient: ["motes", "fairylights"],
    lights: [[952,553],[980,567],[1008,567],[1036,567],[1064,560],[1092,567],[1120,567],[1148,567],[1176,553],[1204,567],[1232,581],[1260,581],[1288,581]],
    glows: [[277, 565, 3], [362, 548, 2.5]],
    her: { x: 330, frame: 1 }, him: { x: 220, follow: true },
    intro: [ { who: "her", text: "your room is still messy." }, { who: "me", text: "i cleaned it... a little." } ],
    hint: "look around ◀ ▶",
    spots: [
      { x: 530, range: 120, label: "look out the window", script: [
          { who: "me", text: "(placeholder) the city looks nice tonight." },
          { her: 2 }, { who: "her", text: "(placeholder) ...it does." },
          { end: true } ] }
    ]
  },

  arcade: {
    bg: "bg_arcade", bgScale: 1.26, groundY: 668, walk: [100, 1760], ambient: ["sparkles", "motes"],
    her: { x: 330, frame: 1 }, him: { x: 240, follow: true },
    intro: [ { who: "her", text: "you're going to lose." } ],
    hint: "find the claw machine ▶",
    spots: [
      { x: 1380, range: 120, label: "try the claw machine", script: [
          { who: "me", text: "(placeholder) one try. for you." },
          { who: "me", text: "...got it! a little black cat." },
          { her: 2 }, { who: "her", text: "(placeholder) okay that's cute." },
          { end: true } ] }
    ]
  },

  marinelines: {
    bg: "bg_marinelines", bgScale: 1.4, groundY: 700, walk: [80, 1300], ambient: ["birds", "clouds", "shimmer"], shimmerY: [430, 640],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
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
    bg: "bg_museum", bgScale: 1.6, groundY: 650, walk: [80, 1770], ambient: ["motes"],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
    intro: [ { who: "her", text: "shh. museum voice." } ],
    hint: "look at the paintings ▶",
    spots: [
      { x: 1730, range: 110, label: "look at the lily painting", script: [
          { who: "me", text: "(placeholder) reminds me of you." },
          { her: 2 }, { who: "her", text: "(placeholder) stoppp." },
          { end: true } ] }
    ]
  }
};

/* ---------- start screen (like an RPG title screen) ---------- */
const TITLE = {
  bg: "bg_lake", ambient: ["clouds", "petals", "fireflies", "shimmer"], shimmerY: [560, 760], shimmerX: [0, 1020],
  logo: "pilluu's world",
  sub: "a little game for hrshuu ♡",
  press: "♡ press start ♡"
};

/* the first question after "press start". goto: mad / hungry / moodoff / meet */
const MENU = {
  title: "hrshuu.exe",
  question: "hi pilluu ♡ how are you feeling today?",
  options: [
    { label: "i'm mad at you",  goto: "mad" },
    { label: "i'm hungry",      goto: "hungry" },
    { label: "my mood is off",  goto: "moodoff" },
    { label: "i wanna see you", goto: "meet" }
  ]
};

const WHATSAPP = "";   // your number, e.g. "919876543210"

const HUNGRY = {
  title: "hungry.exe",
  question: "what's my baby craving?",
  options: ["vada pav", "momos", "pizza", "maggi", "pani puri", "something sweet"],
  reply: "okay okay, on its way ♡",
  message: "pilluu is hungry 🍜 she wants: {food}. feed her pls."
};

const MOODOFF = {
  title: "cloudy.exe",
  question: "aww. what would help right now?",
  options: ["call me", "send me memes", "come over", "just a hug"],
  reply: "telling him right now ♡",
  message: "pilluu's mood is off 🌧 she needs: {need}."
};

const MEET = {
  title: "date.exe",
  question: "book a date with me ♡",
  fields: [
    { id: "place", label: "where?", type: "text", placeholder: "marine drive, that cafe..." },
    { id: "date",  label: "when?",  type: "date" },
    { id: "time",  label: "time?",  type: "time" },
    { id: "note",  label: "anything else?", type: "text", placeholder: "wear the grey sweatshirt" }
  ],
  button: "book it",
  ticket: "date booked ✿",
  message: "💌 date request from pilluu\n📍 {place}\n📅 {date}\n⏰ {time}\n📝 {note}"
};

/* ---------- the "mad" question ---------- */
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
