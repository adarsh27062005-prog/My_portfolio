---
name: Adarsh S portfolio
description: Six models and a glass trophy on cool paper, everything around them flat and quiet.
colors:
  paper: "#E9ECF1"
  white: "#F8F9FC"
  sheet: "#FFFFFF"
  ink: "#14123C"
  soft: "#474570"
  mist: "#BFC2DB"
  red: "#FF0051"
  red-on-white-text: "#D90045"
  blue: "#008BFB"
  google-blue: "#4285F4"
  google-red: "#EA4335"
  google-yellow: "#FBBC05"
  google-green: "#34A853"
  google-text: "#202124"
  google-text-2: "#3C4043"
  google-text-3: "#5F6368"
  google-line: "#DADCE0"
  google-dot: "#D3D6DB"
  google-button: "#0B57D0"
  google-button-hover: "#0842A0"
  game-red-light: "#FF6A95"
  game-red-dark: "#A80038"
  game-blue-side: "#0069C9"
  game-blue-dark: "#0057A8"
  game-hill: "#E1E6EF"
  game-hill-light: "#EEF1F6"
  key-red-top: "#F20F58"
  key-red-bottom: "#B80039"
  key-blue-top: "#4DB2FF"
  menu-focus: "#FF4D85"
  menu-plate-ink: "#2A2766"
  menu-plate-sheet: "#D3D8E6"
  mask: "#000000"
  portrait-light: "#FBFCFE"
typography:
  title:
    fontFamily: "Portfolio Sans"
    fontSize: "clamp(2.55rem, 5.5vw, 6.8rem)"
    fontWeight: 610
    lineHeight: 0.98
    letterSpacing: "-0.042em"
  title-second-line:
    fontFamily: "Playfair"
    fontSize: "1.1em"
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: "-0.028em"
  lede:
    fontFamily: "Portfolio Sans"
    fontSize: "clamp(1.18rem, 1.42vw, 1.6rem)"
    lineHeight: 1.42
  body:
    fontFamily: "Portfolio Sans"
    fontSize: "clamp(16px, .36vw + 12.4px, 20px)"
    fontWeight: 400
    lineHeight: 1.5
  body-step:
    fontFamily: "Portfolio Sans"
    fontSize: "1rem"
    lineHeight: 1.5
  cell:
    fontFamily: "Portfolio Sans"
    fontSize: ".82rem"
    fontWeight: 400
    lineHeight: 1.4
  note:
    fontFamily: "Portfolio Sans"
    fontSize: ".875rem"
    fontWeight: 400
    lineHeight: 1.45
  ui:
    fontFamily: "Portfolio Sans"
    fontSize: ".95rem"
    fontWeight: 520
    lineHeight: 1.5
  sub:
    fontFamily: "Portfolio Sans"
    fontSize: "1.12rem"
    fontWeight: 560
    lineHeight: 1.25
  entry:
    fontFamily: "Portfolio Sans"
    fontSize: "clamp(1.2rem, 1.1rem + .4vw, 1.32rem)"
    fontWeight: 560
    lineHeight: 1.25
  say:
    fontFamily: "Portfolio Sans"
    fontSize: "clamp(1.05rem, 1.35vw, 1.45rem)"
    fontWeight: 400
    lineHeight: 1.5
  tell:
    fontFamily: "Playfair"
    fontSize: "clamp(1.3rem, 1.85vw, 2.1rem)"
    fontWeight: 400
    lineHeight: 1.14
  line:
    fontFamily: "Playfair"
    fontSize: "clamp(1.75rem, 2.6vw, 3rem)"
    fontWeight: 400
    lineHeight: 1.06
  num:
    fontFamily: "Playfair"
    fontSize: "clamp(2rem, 2.9vw, 3.4rem)"
    fontWeight: 400
    lineHeight: 1
  head:
    fontFamily: "Portfolio Sans"
    fontSize: "clamp(2.55rem, 4.9vw, 6rem)"
    fontWeight: 610
    lineHeight: 1.02
  big:
    fontFamily: "Playfair"
    fontSize: "clamp(3rem, 5.8vw, 6.8rem)"
    fontWeight: 400
    lineHeight: 1
  google:
    fontFamily: "Google Sans Flex"
    fontWeight: 500
rounded:
  none: "0"
  focus: "2px"
  google-pill: "99px"
  dot: "50%"
spacing:
  margin: "clamp(1.15rem, 3vw, 3.6rem)"
  gutter: "clamp(1rem, 1.7vw, 2rem)"
  section: "clamp(6rem, 17vh, 12rem)"
components:
  button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    height: "3.25rem"
  button-on-ink:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    height: "3.25rem"
---

# Design System

## Overview

The work is shown as objects: six 3D machines on the front page, one for each project, a globe with the day's fires, a glass stack for the skills and the glass trophy from NitroStack. One camera flies through the machines without a cut. They get the full screen, and everything around them is quiet and flat: the name in plain ink letters, small drawings, cool paper, a lot of room. A project page opens on its model and is calm from there on, so it can be read.

Large things are 3D, small things are flat drawings. The two are never mixed in one row.

## Colors

- **Paper #E9ECF1** is the default ground, **ink #14123C** the text and the dark sections. **White #F8F9FC** is text on ink.
- **Soft #474570** is the second voice on paper (7.4:1). **Mist #BFC2DB** is the second voice on ink (9.6:1).
- **Red #FF0051** is the signature, the marker in lists and one project's room. **Blue #008BFB** is one project's room and the focus ring. Text on both is ink. White text on red needs **#D90045**.
- **Google's four colours** appear in the Google DeepMind section only, with Google's greys and Google's button blue.
- The `game-` and `key-` colours are the lit and shaded sides of the red and blue shapes inside two project figures.

## Typography

Two voices. **Portfolio Sans** says what a thing is. It is a renamed copy of Hubot Sans (SIL Open Font License) with a plain zero, and it also sets all body text and labels. **Playfair**, light and high in contrast, says the second line of a title:

> Eleven
> *certificates*

A title is one line in each voice, without a full stop. The size makes the contrast; the weight stays at 610 or below, and nothing is set in a black weight. **Google Sans Flex** is used in the Google section and nowhere else. The signature is the only handwriting. Its outline is traced from the ink of the real one (`tools/signature.py`); it is never redrawn, tilted or laid over a photo.

Figures in a column use tabular numerals (`.num`).

All sizes come from one scale, the `--f-…` tokens in `global.css`:

| Token | Used for |
| :-- | :-- |
| `cell`, `note`, `ui` | cells and labels in figures, small print, the menu |
| 1rem | body text |
| `sub`, `entry` | small heads, entries in the timeline and the certificates |
| `say`, `tell` | what a figure says, and its question or verdict |
| `lede`, `line` | first paragraphs, what a project does |
| `num`, `big` | numbers beside text, the one large number of a figure |
| `head`, `title` | titles beside a figure, titles of a section |

Only lines that must fill a width or fit a height leave the scale: the six project names, the opening title, the trophy line, the year, the email address and the full-screen menu. A new size needs a token, or it isn't needed.

## Layout

One margin, full-width sections, and one idea on a screen. Text sits left, the figure right; the opening, the trophy and the end are centred on their object. The project rooms share one pinned stage. The camera holds in each room and then flies on into the next (`src/data/legs.ts`). Below 820px everything is one column, and the figures come right after the words they belong to.

- A phone shows less than its spec sheet says: Safari on a 390 × 844 iPhone leaves about 390 × 664 with its bars. Check phone scenes at 390 × 664, 360 × 612 and 320 × 568, and again with the bars slid away: pinned grounds reach to `100lvh`, their words stay inside `100svh`.
- Pictures of a fixed height in `auto` columns overlap when room gets short. Give the columns `fr` in the ratio of the pictures (`.prints` in `Win.astro`).
- The menu lies over the page, so once the page has moved it gets two cut plates (`Nav.astro`): white on paper and on colour, paper on white, a lighter ink on ink. A scene that changes its ground reports it with `data-on`.
- The strip that watches what is under the menu (`navColour` in `main.ts`) has both margins in per cent. Mixed with pixels it turns negative on short screens, and Safari then never reports.

## Elevation

Glass, slanted edges and layers make the depth. Only things that are physically on top have a shadow: the certificate prints and the small tag in the Google section.

## Shapes

One cut: two opposite corners are taken off at 45 degrees (`--facet`, `--cut`). Buttons, prints, frames, panels and the glass slabs all use it. Round shapes appear where the subject is round (the retina, Google's own buttons).

## Motion

- Scroll moves the big scenes: the opening shrinks to a print and gets signed, the camera flies through the rooms, the models open and turn, the trophy spins, the team photos pull back from one person to everybody, 4,000 dots become a G, the glass stack opens.
- Every flight goes through something that is there: past the eye's lesions onto the fires of the Earth, down to the plant, through the red wall of heat into the workbook, out of a screen, into the envelope. No cross-fades between unrelated pictures.
- The words of a room come once the camera holds, and leave before it moves on. Letting go of the wheel always ends in a hold (`flight.rest`).
- The film plays the same page: it moves the scroll, nothing else. Any key, wheel or touch hands the page back at that place.
- Sound starts only after a button, follows the camera, and stays quiet enough to talk over (about -25 dB on average).
- Hands: two pinches pull the page forward, one pinch drags it, a short pinch presses. Each gesture is taught once, by drawn hands.
- Sections arrive on a slanted edge that flattens as they land (`data-edge`).
- A title comes in behind one slanted sweep of light, once.
- A print flies out of its place when it opens, and straightens.
- Everything else answers the pointer. Nothing fades up just because the page scrolled.
- With reduced motion each scene shows its finished state, unpinned.

Easing: `cubic-bezier(.16,1,.3,1)` out, `cubic-bezier(.77,0,.18,1)` in and out.

## Speed rules

These came out of measurements and are easy to break:

- Gradients keep four stops or fewer. The fifth makes the GPU build a heavier program, about 200 ms in the middle of a scroll. Soft glows are tiny pictures (`tools/glow.py`).
- No CSS filter on a large photo. The portrait's black and white is in the file.
- Turning objects are single frames, decoded a few ahead (`win.ts`), never one huge strip.
- The 3D rooms are built in small steps while the page rests, and their programs compile in the background (`src/world/director.ts`). The film waits until all of them are built.
- During a flight only one of the two rooms is drawn fresh in each frame, the other keeps its last picture.
- The hand tracking runs in a worker on the graphics chip. It gets the next camera picture only when it has read the last one. A label stays unseen until its part is there.
- Shaders compile in the background before their figure is on screen, and `warm.ts` draws a tiny sample of every costly effect while the page rests, so nothing is built in the middle of a scroll.
- Large tables are in the page at build time; the script changes only the cells that differ (`data/sheet.ts`, `figures/sheet.ts`).
- Thousands of dots are drawn 500 at a time, and a canvas gets one tiny drawing before it is needed.
- A typeface is loaded before a section switches to it.
- Figures that play by themselves stop when they are out of view (`inView` in `stage.ts`) and read no layout while they run.
- Pictures are decoded from a blob (`createImageBitmap(blob)`), never from an `<img>`, which blocks the page.
- Scenes switch on and off with the CSS that pins them (`whenPinned` in `stage.ts`), so turning a phone never leaves a scene half done.

## Do

- Put the denominator beside a number: 45 of 46, 250 of 4,000.
- Write "illustration" on a figure that is one.
- Write the way a person talks: first person, plain verbs, a name or a number where one exists.
- Credit the team.

## Don't

- Cover the face with anything, or lay the signature over the photo.
- Put pictures behind the letters of the name. They stay plain.
- Labels in capitals above headings, arrows on links, dots between meta items, numbered sections.
- A black font weight, gradient text, rounded cards.
- Explain red and blue. They are the light in the glass and carry no meaning alone.
- Em dashes, and claims without a source.
