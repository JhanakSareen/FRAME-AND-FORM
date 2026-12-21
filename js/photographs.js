/* photographs.js
   The single source of truth for every photograph on the site.
   Every page reads from the `photographs` array below.

   IMAGES: the images are loaded from loremflickr.com, which serves real
   Flickr photographs matching the keywords. To use your own local files,
   put them in assets/images/<category>/ and replace the image/thumbnail
   values with paths such as "assets/images/nature/mountains.jpg". */

const categories = [
  { name: "Nature", page: "nature.html" },
  { name: "Architecture", page: "architecture.html" },
  { name: "Portraits", page: "portraits.html" }
];

// Builds a remote image URL. "lock" keeps the same photo on every visit.
function remoteImage(width, height, tags, lock) {
  return `https://loremflickr.com/${width}/${height}/${tags}?lock=${lock}`;
}

/* SAMPLE metadata (location, camera, settings). Replace these with the real
   details of your own photographs. */
const sampleLocations = {
  Nature: ["Dolomites, Italy", "Black Forest, Germany", "Big Sur, California", "Southern Iceland",
    "Serengeti, Tanzania", "Keukenhof, Netherlands", "Santorini, Greece", "Scottish Highlands"],
  Architecture: ["Frankfurt, Germany", "Milan, Italy", "Istanbul, Turkey", "Singapore",
    "Vienna, Austria", "Rome, Italy", "Berlin, Germany", "Prague, Czechia"],
  Portraits: ["Studio session", "Lisbon street", "Marrakech market", "Tokyo crossing",
    "Paris cafe", "Home studio", "Berlin rooftop", "Window-lit room"]
};
const sampleCameras = ["Canon EOS R6", "Sony A7 III", "Nikon Z6 II", "Fujifilm X-T4"];
const sampleLenses = ["24-70mm f/2.8", "35mm f/1.8", "85mm f/1.8", "16-35mm f/4"];
const sampleSettings = ["f/8 \u00B7 1/250s \u00B7 ISO 100", "f/2.8 \u00B7 1/500s \u00B7 ISO 200",
  "f/11 \u00B7 1/125s \u00B7 ISO 100", "f/1.8 \u00B7 1/320s \u00B7 ISO 400",
  "f/5.6 \u00B7 1/1000s \u00B7 ISO 200", "f/4 \u00B7 1/60s \u00B7 ISO 800"];
const metaCount = { Nature: 0, Architecture: 0, Portraits: 0 };

function makeMeta(category) {
  const n = metaCount[category]++;
  return {
    location: sampleLocations[category][n],
    camera: sampleCameras[n % 4],
    lens: sampleLenses[(n + 1) % 4],
    settings: sampleSettings[(n * 2 + 1) % 6]
  };
}

// Creates one photograph object (full image + smaller thumbnail).
function makePhoto(id, title, category, tags, lock, caption, description, dateAdded, altText, keywords) {
  const isPortrait = category === "Portraits";
  return {
    id,
    title,
    category,
    image: id === "nature01" ? "/FRAME-AND-FORM/glass.jpg" : remoteImage(isPortrait ? 900 : 1200, isPortrait ? 1150 : 800, tags, lock),
    thumbnail: id === "nature01" ? "/FRAME-AND-FORM/glass.jpg" : remoteImage(isPortrait ? 450 : 600, isPortrait ? 575 : 400, tags, lock),
    caption,
    description,
    dateAdded,
    altText,
    keywords,
    meta: makeMeta(category)
  };
}

const photographs = [
  // ---------- NATURE ----------
  makePhoto("nature01", "Where the Mountains Meet the Sky", "Nature", "mountain,landscape", 11,
    "A peaceful mountain landscape.",
    "Layered ridgelines fade into the distance, with the sky taking up most of the frame. The composition relies on atmospheric depth: each ridge is a little paler than the one in front of it.",
    "2026-11-10", "A mountain range under a wide open sky.", ["mountains", "landscape", "sky", "peaks"]),
  makePhoto("nature02", "The Quiet Forest", "Nature", "forest,trees", 12,
    "Light filtering through tall trees.",
    "Tall trunks create a natural rhythm of vertical lines. Soft light breaks through the canopy and lands on the forest floor, giving the scene a calm, almost silent mood.",
    "2026-11-12", "Tall trees in a forest with light coming through the leaves.", ["forest", "trees", "woodland", "light"]),
  makePhoto("nature03", "Salt and Surf", "Nature", "ocean,waves", 13,
    "Waves rolling toward the shore.",
    "A slightly slow shutter speed turns the incoming waves into soft lines of white against a deep blue sea. The horizon sits low so the water becomes the subject.",
    "2026-11-05", "Ocean waves rolling toward a beach.", ["ocean", "waves", "sea", "coast"]),
  makePhoto("nature04", "Falling Light", "Nature", "waterfall", 14,
    "A waterfall in a green valley.",
    "Water drops through dark rock and moss. The photograph balances the movement of the falls with the stillness of the surrounding stone and plants.",
    "2026-10-28", "A waterfall pouring over rocks surrounded by greenery.", ["waterfall", "water", "rocks", "river"]),
  makePhoto("nature05", "Watchful Eyes", "Nature", "deer,wildlife", 15,
    "A wild animal pauses and looks back.",
    "Taken from a respectful distance, this wildlife photograph focuses on the moment the animal notices the camera. A soft background keeps attention on its eyes.",
    "2026-11-15", "A wild animal standing still and looking toward the camera.", ["wildlife", "animal", "deer", "eyes"]),
  makePhoto("nature06", "Petals After Rain", "Nature", "flower,macro", 16,
    "A close view of a flower in bloom.",
    "A close-up that celebrates colour and texture. The shallow depth of field blurs the background so each petal stands out clearly.",
    "2026-10-20", "A close-up of a flower in bloom.", ["flowers", "macro", "petals", "garden"]),
  makePhoto("nature07", "The Last Golden Hour", "Nature", "sunset,sky", 17,
    "The sun sinks below the horizon.",
    "Warm orange light spreads across the sky as the day ends. The silhouetted foreground gives the scene scale and keeps the colours from feeling overwhelming.",
    "2026-11-18", "A sunset with warm orange light across the sky.", ["sunset", "golden hour", "sky", "evening"]),
  makePhoto("nature08", "Open Country", "Nature", "landscape,field", 18,
    "A wide landscape of fields and sky.",
    "A simple, open landscape where the horizon line divides land and sky. The empty space in the frame is deliberate and gives a feeling of freedom.",
    "2026-10-12", "A wide open field stretching to the horizon.", ["landscape", "field", "countryside", "horizon"]),

  // ---------- ARCHITECTURE ----------
  makePhoto("architecture01", "Glass and Geometry", "Architecture", "modern,architecture", 21,
    "A modern building with a glass facade.",
    "Reflections and straight lines combine on a contemporary facade. Shooting upward exaggerates the perspective and makes the building feel taller.",
    "2026-11-17", "A modern glass building seen from below.", ["modern", "glass", "facade", "geometry"]),
  makePhoto("architecture02", "Stone Memory", "Architecture", "cathedral,church", 22,
    "A historic building made of weathered stone.",
    "Centuries of weather are visible in the stonework. The photograph focuses on arches and carved details that show the skill of the original builders.",
    "2026-10-30", "An old stone cathedral with tall arches.", ["historical", "cathedral", "stone", "arches"]),
  makePhoto("architecture03", "Crossing", "Architecture", "bridge", 23,
    "A bridge stretching across the water.",
    "The bridge leads the eye through the frame. Its repeating supports create a pattern, while the water below adds a calm contrast to the steel structure.",
    "2026-11-08", "A long bridge crossing a river.", ["bridge", "river", "steel", "engineering"]),
  makePhoto("architecture04", "City at Dusk", "Architecture", "skyline,city", 24,
    "A skyline as the lights come on.",
    "At dusk the sky and the buildings share the same blue tones, while lit windows add small points of warmth across the skyline.",
    "2026-11-14", "A city skyline at dusk with lit windows.", ["skyline", "city", "dusk", "urban"]),
  makePhoto("architecture05", "Inside the Light", "Architecture", "interior,staircase", 25,
    "An interior space shaped by daylight.",
    "Daylight enters through large openings and draws bright shapes on the walls and floor. The photograph shows how light can define a room as much as its walls do.",
    "2026-10-22", "The inside of a building with daylight on the walls.", ["interior", "light", "room", "staircase"]),
  makePhoto("architecture06", "The Standing Monument", "Architecture", "monument,statue", 26,
    "A monument rising above its surroundings.",
    "Photographed from a low angle, the monument looks strong and permanent. The clear sky keeps the composition simple and lets the shape speak for itself.",
    "2026-11-01", "A tall monument against the sky.", ["monument", "landmark", "history", "sculpture"]),
  makePhoto("architecture07", "Repeating Lines", "Architecture", "geometric,building", 27,
    "A pattern of lines and angles.",
    "Repetition creates a graphic pattern. By cropping tightly, the building becomes an abstract study of line, angle and shadow.",
    "2026-11-19", "A geometric pattern of lines on a building.", ["geometry", "pattern", "lines", "abstract"]),
  makePhoto("architecture08", "Detail in Stone", "Architecture", "architecture,detail", 28,
    "A small architectural detail up close.",
    "Looking closely reveals carving, texture and craftsmanship that are easy to miss from a distance. This frame isolates a single detail.",
    "2026-10-15", "A close view of a carved architectural detail.", ["detail", "texture", "carving", "craft"]),

  // ---------- PORTRAITS ----------
  makePhoto("portraits01", "Steady Gaze", "Portraits", "portrait,face", 31,
    "A calm portrait with direct eye contact.",
    "Soft window light and a plain background keep attention on the subject's face. The direct gaze creates a quiet connection with the viewer.",
    "2026-11-16", "A close portrait of a person looking at the camera.", ["portrait", "eyes", "natural light", "face"]),
  makePhoto("portraits02", "Between Moments", "Portraits", "candid,people", 32,
    "A candid moment caught without posing.",
    "The subject is unaware of the camera, which gives the image an honest, unplanned feeling. Candid photographs depend on patience and timing.",
    "2026-11-11", "A candid photograph of a person in an unposed moment.", ["candid", "people", "natural", "moment"]),
  makePhoto("portraits03", "Street Corner Stories", "Portraits", "street,portrait", 33,
    "A portrait taken on a busy street.",
    "The surroundings tell part of the story. The street scene and the subject together give a sense of place and daily life.",
    "2026-11-03", "A person photographed on a city street.", ["street", "urban", "portrait", "city life"]),
  makePhoto("portraits04", "Shadow and Skin", "Portraits", "portrait,blackandwhite", 34,
    "An artistic portrait built from light and shadow.",
    "Strong contrast shapes the face and hides some of it in shadow. The black and white treatment removes colour so form and expression remain.",
    "2026-10-26", "A dramatic black and white portrait.", ["artistic", "shadow", "black and white", "contrast"]),
  makePhoto("portraits05", "A Quiet Laugh", "Portraits", "smile,laughing", 35,
    "A genuine smile, caught mid-laugh.",
    "Expressions change quickly, so this photograph captures a moment that lasted only a second. The warmth of the smile is the whole story here.",
    "2026-11-13", "A person smiling and laughing.", ["expression", "smile", "joy", "human"]),
  makePhoto("portraits06", "Sunday Light", "Portraits", "lifestyle,people", 36,
    "A relaxed lifestyle photograph at home.",
    "Natural light and a relaxed pose give this lifestyle image an everyday feeling. It values ordinary, comfortable moments.",
    "2026-10-18", "A person relaxing in natural light.", ["lifestyle", "relaxed", "everyday", "home"]),
  makePhoto("portraits07", "The Thinker", "Portraits", "man,portrait", 37,
    "A thoughtful portrait in profile.",
    "Shot from the side, the subject appears lost in thought. The empty space in front of the face gives the portrait room to breathe.",
    "2026-11-07", "A person in profile looking thoughtful.", ["profile", "thoughtful", "portrait", "mood"]),
  makePhoto("portraits08", "Window Seat", "Portraits", "woman,window", 38,
    "A portrait framed by a window.",
    "Light from the window wraps softly around the subject. The window frame forms a second frame inside the photograph.",
    "2026-10-10", "A person sitting by a window in soft light.", ["window", "soft light", "portrait", "frame"])
];

/* ---------- Helper functions shared by all pages ---------- */

function getPhotoById(id) {
  return photographs.find(photo => photo.id === id);
}

function getPhotosByCategory(categoryName) {
  return photographs.filter(photo => photo.category === categoryName);
}

// Newest first. Dates are in YYYY-MM-DD form so they compare correctly as text.
function getNewestPhotos(count) {
  return [...photographs]
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded))
    .slice(0, count);
}

function formatDate(dateString) {
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function getCategoryPage(categoryName) {
  const match = categories.find(category => category.name === categoryName);
  return match ? match.page : "gallery.html";
}

/* ---------- Photo stories (used by stories.html) ---------- */
const stories = [
  {
    id: "golden-hour", title: "Golden Hour",
    intro: "The hour before sunset changes everything it touches. Four photographs, four ways light turns warm.",
    steps: [
      { photo: "nature07", text: "The sky does the work. Warm orange pours across the horizon and the foreground turns to silhouette." },
      { photo: "architecture04", text: "In the city the same light arrives as lit windows and a deep blue sky, a different kind of glow." },
      { photo: "portraits08", text: "Indoors it softens into a window and wraps around a face." },
      { photo: "nature03", text: "By the sea it lingers on moving water and turns the waves into lines of light." }
    ]
  },
  {
    id: "lines-and-light", title: "Lines & Light",
    intro: "Architecture is shape first and light second. These four frames follow how one shapes the other.",
    steps: [
      { photo: "architecture07", text: "Start with repetition: lines and angles become a pattern." },
      { photo: "architecture01", text: "Then glass, where straight lines meet reflection." },
      { photo: "architecture05", text: "Inside, daylight draws its own shapes on the walls." },
      { photo: "architecture08", text: "Finally the detail, small enough to miss and worth stopping for." }
    ]
  },
  {
    id: "faces-and-places", title: "Faces & Places",
    intro: "A person is part of the place they stand in. Four frames that look at both.",
    steps: [
      { photo: "portraits03", text: "A street portrait where the surroundings are half the story." },
      { photo: "portraits02", text: "A candid moment, caught because nobody was posing." },
      { photo: "portraits05", text: "A laugh that lasted a second, kept for good." },
      { photo: "nature05", text: "Even a wild animal has a gaze that meets yours." }
    ]
  }
];

/* ---------- Extra helpers ---------- */

// The photograph of the day changes automatically with the date.
function getPhotoOfTheDay() {
  const today = new Date();
  const startOfYear = new Date(today.getFullYear(), 0, 0);
  const dayNumber = Math.floor((today - startOfYear) / 86400000);
  return photographs[dayNumber % photographs.length];
}
