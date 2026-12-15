# VYNC FRAME & FORM: The Art of Seeing

A responsive, multi-page photography gallery website built for the
Project 14: Photo Gallery Website assignment.

## Technologies
HTML5, CSS3 and vanilla JavaScript only. No frameworks or libraries.
Fonts (Playfair Display and Inter) are loaded from Google Fonts, with serif/sans-serif fallbacks.

## Folder structure
```
FRAME-AND-FORM/
├── index.html  gallery.html  nature.html  architecture.html
├── portraits.html  details.html  about.html  contact.html
├── css/   style.css  space.css  features.css  gallery.css  category.css  immersive.css  effects.css  responsive.css
├── js/    photographs.js  main.js  fx.js  effects.js  gallery.js  details.js  contact.js  colour.js ...
├── assets/images/  nature/  architecture/  portraits/
└── README.md
```

## Pages
| Page | Purpose |
|------|---------|
| index.html | Hero, featured photograph, categories, recently added, statistics |
| gallery.html | Photograph count for each category, full collection with filters, search and a title/category/date directory |
| nature.html, architecture.html, portraits.html | One page per category, with previous/next category links |
| details.html?id=nature01 | One photograph, loaded from the URL, with previous/next inside its category |
| about.html | Purpose, vision, categories and philosophy |
| contact.html | Enquiry form with JavaScript validation |

## Main functionality
- One central dataset (`js/photographs.js`) feeds every page. Counts, recent photographs, filters, search, the directory table and detail pages are all calculated from it.
- Category filters and live search (title, category, caption, keywords) with an empty-results message.
- Detail page reads `?id=` with `URLSearchParams`; Previous/Next wrap around within the category; invalid IDs show a helpful message.
- Hamburger menu, dropdown, close on outside click or Escape.
- Contact form: required fields, email format, minimum message length, inline errors, success message, form reset. No data is sent anywhere.

## 3D space theme
Every page shares a dark theme (`css/space.css`) and a script (`js/fx.js`) that adds: the
animated background, cards that tilt in 3D towards the pointer, content that rises into view
while scrolling, page-to-page transitions, and two small chips (Exhibition count and FX switch).
The "FX" button switches the animated background and the moving film grain off (also off
automatically when the visitor prefers reduced motion).

## Extra features
| Page | What it does |
|------|--------------|
| gallery.html | Search by colour (colours are read from each image with a canvas) and match a photo chosen from your own device |
| exhibition.html | Collect photographs, name an exhibition, copy a shareable link (saved with localStorage) |
| stories.html | Scroll-driven photo stories using IntersectionObserver |
| compare.html | Two photographs with a draggable divider and a comparison table |
| details.html | Location, camera and settings, dominant colours, related photographs, photograph of the day on the homepage |

The location, camera and settings values in `js/photographs.js` are SAMPLE data. Replace them with the real details of your own photographs.
Colour reading only works for images the browser is allowed to read, which means your own files in `assets/images/`.

## Finishing effects (css/effects.css, js/effects.js)
| Effect | What it does |
|--------|--------------|
| Intro screen | About 2.5 seconds: the name draws in, a counter runs 000 to 100, then the screen splits open. Plays once per browser tab visit (sessionStorage) and has a Skip button (click, Esc or Enter). |
| Custom cursor | A ring follows the mouse. It grows and says "View" over photographs that open, "Drag" over the compare slider, grows slightly over links and buttons, and shrinks over text. Mouse only: not used on touch screens, and the normal cursor stays in form fields. |
| Letter-by-letter headings | Every main heading slides up out of a mask, one letter after another, when it scrolls into view. The full heading is kept for screen readers with aria-label. |
| Film grain and vignette | A faint moving grain and darker corners over every page. |
| Smooth scrolling | The mouse wheel glides to a stop instead of jumping. Written by hand (no library). Touch screens, the keyboard, the scrollbar and the Immersive View keep their normal behaviour. |
| Magnetic buttons | Buttons and the two corner chips lean a little toward the mouse as it approaches, then ease back. |

With "reduce motion" switched on in the visitor's system, the intro, cursor, heading animation,
smooth scrolling and magnetic buttons are skipped completely, and the grain stays as a still texture. A tiny script in each
page's head only paints a black cover early so the page never flashes before the intro.

## Line spiral background
The homepage hero and the About page philosophy section use an animated WebGL2
"LineSpiral" effect. It is a plain-JavaScript port (`js/line-spiral.js`) of the
LineSpiral component from React Bits (reactbits.dev), rewritten without React so the
project stays HTML, CSS and vanilla JS only. Options are set in a `data-spiral`
attribute on the element. Browsers without WebGL2 simply show the plain dark background,
and the effect stops when the visitor prefers reduced motion.

## Immersive View (immersive.html)
A fly-through version of the gallery. Photographs are placed along a tunnel using CSS 3D
transforms (`perspective`, `translate3d`) and `js/immersive.js` moves the camera with the
scroll wheel, arrow keys, buttons or a swipe. It uses the same central dataset, has category
chips, and clicking the photograph in front opens its details page.

## Images
The photographs load from loremflickr.com (real Flickr photos chosen by keyword),
so an internet connection is needed. To use your own local images, copy them
into `assets/images/<category>/` and change the `image` and `thumbnail`
paths in `js/photographs.js`. Nothing else needs to change.
If an image fails to load, a grey placeholder appears instead of a broken icon.

## Running locally
**VS Code + Live Server (recommended)**
1. Open the `FRAME-AND-FORM` folder in VS Code.
2. Install the *Live Server* extension.
3. Right-click `index.html` and choose **Open with Live Server**.

**Alternative:** run `python3 -m http.server 8000` in the folder, then open http://localhost:8000.

- Designed and developed by Jhanak Sareen, VYNC.

## 3D extras (depth.css)
| Feature | Where | Files |
|---------|-------|-------|
| Holographic photo cards: a foil shine that follows the pointer and a deeper tilt. "Cards: flip" (side chip) turns a card over on the first click, the second click opens it | gallery, category pages, exhibition | `css/depth.css`, `js/holo.js` |
| 3D photo ring: photographs on a turning cylinder (drag, arrow keys, buttons or sideways scroll) | gallery.html | `js/ring.js` |
| 3D category cube: drag to spin, click a face to open that category | index.html | `js/cube.js` |
| Hover distortion: a ripple and colour split on the featured photo, the detail photo and the front photo in Immersive View (WebGL) | index, details, immersive | `js/distort.js` |

The hover distortion only works on photographs the browser may read (your own files in `assets/images/`).
If a photograph is blocked it simply stays as it was.

## Mobile (mobile.css, mobile.js)
- Bottom tab bar (Home, Gallery, 3D, Saved, More) and a "More" sheet with the other pages and the display switches
- Gallery and category pages become a staggered photo feed: 3 columns on tablets, 2 on phones
- Filter chips scroll sideways; buttons, chips and inputs have touch-sized targets (16px inputs stop iPhone zoom)
- Heights use `svh` so the browser's address bar does not cut things off; safe-area padding for notched phones
- Swipe a photograph on the detail page for the next or previous one
- The animated background renders at lower quality on phones, and the grain animation is switched off

## Worlds and time (worlds.css)
| Feature | Where | Files |
|---------|-------|-------|
| Walk-through Room: a 3D hall, walk with W A S D, turn with Q E or drag, minimap, on-screen pad on phones | room.html | `js/room.js` |
| Time Tunnel ("4D"): photographs in the order they were added, with a time slider and Play | timeline.html | `js/timetunnel.js` |
| Colour Universe: photographs placed in 3D by their colour (grouped by category if colours cannot be read) | universe.html | `js/universe.js`, `js/colour.js` |
| Photo dissolve: the photograph breaks into 3D tiles and reveals the next one | stories.html | `js/dissolve.js` |
| Background that matches the photograph under the pointer | all pages | `js/mood.js` |
| Time-of-day lighting ("4D"): the light follows the visitor's local time; `?light=night` or the "Light" chip previews it | all pages | `js/daylight.js` |
