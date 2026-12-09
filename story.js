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
              { label: "somewhere we haven't been", goto: "@notyet" },
              { label: "somewhere we've been",      goto: "@been" },
              { label: "surprise me",               goto: "@surprise" }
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
  },
  /* ---------- new places (Aadesh writes the lines) ---------- */
  momos: {
    bg: "p_momos", bgScale: 1.3, groundY: 668, walk: [100, 1480], ambient: ["motes"],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
    hint: "look around ◀ ▶",
    spots: [ { x: 1420, range: 120, label: "head back", script: [ { end: true } ] } ]
  },

  college: {
    bg: "p_college", bgScale: 1.3, groundY: 668, walk: [100, 1480], ambient: ["petals", "birds"],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
    hint: "look around ◀ ▶",
    spots: [ { x: 1420, range: 120, label: "head back", script: [ { end: true } ] } ]
  },

  arcade2: {
    bg: "p_arcade", bgScale: 1.3, groundY: 656, walk: [100, 1480], ambient: ["sparkles", "motes"],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
    hint: "look around ◀ ▶",
    spots: [ { x: 1420, range: 120, label: "head back", script: [ { end: true } ] } ]
  },

  cst: {
    bg: "p_cst", bgScale: 1.3, groundY: 668, walk: [100, 1480], ambient: ["birds", "clouds"],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
    hint: "look around ◀ ▶",
    spots: [ { x: 1420, range: 120, label: "head back", script: [ { end: true } ] } ]
  },

  inox: {
    bg: "p_inox", bgScale: 1.3, groundY: 656, walk: [100, 1480], ambient: ["motes"],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
    hint: "look around ◀ ▶",
    spots: [ { x: 1420, range: 120, label: "head back", script: [ { end: true } ] } ]
  },

  colaba: {
    bg: "p_colaba", bgScale: 1.3, groundY: 679, walk: [100, 1480], ambient: ["birds", "motes"],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
    hint: "look around ◀ ▶",
    spots: [ { x: 1420, range: 120, label: "head back", script: [ { end: true } ] } ]
  },

  siddhi: {
    bg: "p_siddhi", bgScale: 1.3, groundY: 673, walk: [100, 1480], ambient: ["petals", "motes"],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
    hint: "look around ◀ ▶",
    spots: [ { x: 1420, range: 120, label: "head back", script: [ { end: true } ] } ]
  },

  park: {
    bg: "p_park", bgScale: 1.3, groundY: 690, walk: [100, 1480], ambient: ["birds", "fireflies"],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
    hint: "look around ◀ ▶",
    spots: [ { x: 1420, range: 120, label: "head back", script: [ { end: true } ] } ]
  },

  bandra: {
    bg: "p_bandra", bgScale: 1.3, groundY: 673, walk: [100, 1480], ambient: ["birds", "shimmer"],
    her: { x: 300, frame: 1 }, him: { x: 210, follow: true },
    hint: "look around ◀ ▶",
    spots: [ { x: 1420, range: 120, label: "head back", script: [ { end: true } ] } ]
  }
};

/* the place picker after 'where do you want to go?' */
const PLACE_GROUPS = {
  notyet: { q: "somewhere new... where?", places: ["momos", "college", "arcade2", "cst", "inox", "colaba"] },
  been:   { q: "one of our places... which?", places: ["siddhi", "park", "bandra"] }
};
const PLACE_LABELS = {"momos": "momos", "college": "college", "arcade2": "arcade", "cst": "cst", "inox": "inox", "colaba": "colaba", "siddhi": "siddhivinayak", "park": "national park", "bandra": "pick-up point: bandra"};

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
  pet: "pet the cats ♡",          // opens the cat room (set to "" to hide)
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

/* ---------------- pet the cats ----------------
   Opens from the black cat icon on the desktop, or "pet the cats" in mood off.
   Day (6am-6pm on her clock) = meadow, night = rooftop. */
const PET = {
  cats: {
    pillu:  { name: "pillu",  sub: "(that's you)",     scale: 3.2 },
    aadesh: { name: "aadesh", sub: "(that's me)", scale: 3.2 }
  },
  places: {
    meadow: { bg: "bg_meadow", ground: 655, minX: 120, maxX: 1250 },
    roof:   { bg: "bg_roof",   ground: 650, minX: 90,  maxX: 1290 }
  },
  picker: "who do you wanna pet?",
  purrs: ["prrr ♡", "mrrp!", "more pls", "thank u ♡", "*happy blink*", "prrrrrr"],
  sleepy: "zzz",
  fed: "nom nom ♡",
  photoSaved: "saved to memories ♡",
  photoCaption: "pillu & aadesh ♡"
};

/* ---------------- her wardrobe ----------------
   wardrobe.exe on the desktop. The first item in each list is what she wears now.
   Glasses, hair and skin never change. `unlock` items open up by playing:
     pet10 = pet the cats 10 times, photo = take a polaroid,
     fed3 = feed them 3 times, cuddle = both cats nap together.
   Colours are hex. length = how far a kurta goes past the waist (0 = top).
   sleeves: 0 none, 8 short, 22 three-quarter, 34 full.
   pattern: "" plain, "stripes", "print" (little motifs), "embroidery", "ribbed", "frills" */
const WARDROBE = {
  top: [
    { name: "butter top",       color: "" },
    { name: "printed kurta",    color: "#f1e3c0", accent: "#d9a630", pattern: "print",      length: 30, sleeves: 22 },
    { name: "navy kurta",       color: "#23345c", accent: "#d8b04a", pattern: "embroidery", length: 34, sleeves: 34, unlock: "pet10", hint: "pet the cats 10 times" },
    { name: "mint kurta",       color: "#e6efd6", accent: "#e8a0b4", pattern: "embroidery", length: 30, sleeves: 0 },
    { name: "white tank",       color: "#f4f1ea" },
    { name: "striped tee",      color: "#f5f3f7", accent: "#9f97c9", pattern: "stripes", sleeves: 8 },
    { name: "vanilla knit",     color: "#f3e5a8", pattern: "ribbed", sleeves: 34, unlock: "photo", hint: "take a polaroid of the cats" },
    { name: "pink kurti",       color: "#f2d9d4", accent: "#c98a9c", pattern: "embroidery", length: 14, sleeves: 22 },
    { name: "frilly blouse",    color: "#fbf8f4", pattern: "frills", sleeves: 22, unlock: "fed3", hint: "feed the cats 3 times" },
    { name: "black top",        color: "#232026", sleeves: 8, unlock: "cuddle", hint: "watch both cats nap together" }
  ],
  bottom: [
    { name: "light jeans",      color: "" },
    { name: "grey jeans",       color: "#7d8696" },
    { name: "taupe trousers",   color: "#a89886" },
    { name: "white pants",      color: "#efebe3" },
    { name: "black pants",      color: "#2a2830" },
    { name: "white palazzo",    color: "#f3efe6", style: "palazzo" },
    { name: "mustard palazzo",  color: "#d9a630", style: "palazzo" },
    { name: "printed palazzo",  color: "#f2d9d4", accent: "#c95d86", pattern: "print", style: "palazzo" },
    { name: "white churidar",   color: "#f4f1ea", style: "churidar" },
    { name: "pink churidar",    color: "#efb1c4", style: "churidar" },
    { name: "beige cigarette",  color: "#d8c7a8", style: "cigarette" },
    { name: "navy cigarette",   color: "#2b3a63", style: "cigarette" },
    { name: "gold sharara",     color: "#e7c873", accent: "#b8862b", style: "sharara", unlock: "pet10", hint: "pet the cats 10 times" },
    { name: "white maxi skirt", color: "#f3efe6", style: "skirt" },
    { name: "sage maxi skirt",  color: "#a9bf9a", style: "skirt" },
    { name: "pink lehenga",     color: "#e98aa8", accent: "#e2b545", style: "lehenga" },
    { name: "red lehenga",      color: "#b8283c", accent: "#e2b545", style: "lehenga" },
    { name: "pink patiala",     color: "#f39ab8", style: "patiala" },
    { name: "rust dhoti pants", color: "#b5583a", style: "dhoti", unlock: "fed3", hint: "feed the cats 3 times" }
  ],
  shoes: [
    { name: "white sneakers",   color: "" },
    { name: "tan kolhapuris",   color: "#b07a45" },
    { name: "black flats",      color: "#2a2428" },
    { name: "pink sneakers",    color: "#f0a6bf" }
  ],
  extra: [
    { name: "just the hoops" },
    { name: "gold necklace" },
    { name: "dupatta" },
    { name: "glass bangles" },
    { name: "gold kadas" },
    { name: "little watch" },
    { name: "potli bag" },
    { name: "jhola bag" },
    { name: "sling bag" },
    { name: "pink tote" }
  ]
};

/* ---------------- memories: our places ----------------
   Shown first in the memories folder. Tap one to see it big. */
const MEMORIES = [
  { img: "assets/mem/siddhi.jpg",  title: "platform 5, dadar → bappa", sub: "nov 26 · you in the white floral kurta, me there an hour early" },
  { img: "assets/mem/park.jpg",    title: "the fine i still owe you", sub: "national park, borivali · next time i'm paying" },
  { img: "assets/mem/bandra.jpg",  title: "pick-up point: bandra", sub: "hill road shopping date, then the sea at carter road" },
  { img: "assets/mem/momos.jpg",   title: "momos khane ka mann", sub: "by the station · every. single. time." },
  { img: "assets/mem/college.jpg", title: "show me your college", sub: "me, waiting outside the gate for you" },
  { img: "assets/mem/ganv.jpg",    title: "your ganv, at night", sub: "the terrace, the fairy lights, the marigold door" },
  { img: "assets/mem/arcade.jpg",  title: "the arcade (it was closed 😭)", sub: "someday · i'm winning you the plushie" },
  { img: "assets/mem/cst.jpg",     title: "thrifting at cst", sub: "someday · or a pottery class, you pick" },
  { img: "assets/mem/inox.jpg",    title: "inox, then the park", sub: "someday · you choose the movie" },
  { img: "assets/mem/colaba.jpg",  title: "colaba before your trip", sub: "someday · jacket, sweater, jhumkas" }
];
