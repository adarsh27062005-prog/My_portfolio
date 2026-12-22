# Adarsh S: portfolio

The portfolio of Adarsh S, data science student at Amrita Vishwa Vidyapeetham, Coimbatore. Six projects stand on the front page as 3D models a visitor can scroll through, and each has a page with a part to try.

**Live: https://adarsh27062005-prog.github.io/My_portfolio/**

## Run it

```
npm install
npm run dev        # http://localhost:4321
npm run build      # writes dist/
npm run preview    # serves dist/ under /My_portfolio/, the way GitHub does
```

Node 22 or newer.

## Change the content

| What | Where |
| :-- | :-- |
| Name, email, links, first lines, about text | `src/data/site.ts` |
| The six projects: names, lines, links | `src/data/projects.ts` |
| Their pages: problem, how it works, results, your own part (`part`) | `src/data/cases.ts` |
| Labels on the 3D models | `src/data/stops.ts` |
| Internships | `src/data/jobs.ts` |
| Events and their photos | `src/data/events.ts` |
| Skills, and which project used them | `src/data/stack.ts` |
| Timeline and certificates | `src/data/more.ts` |
| The one-page résumé at `/resume/` | `src/data/resume.ts` |
| Answers of "Ask my résumé" | `src/data/answers.json`, then `node tools/ask-test.mjs` |
| Résumé to download | replace `public/Adarsh_S_Resume.pdf` (keep the file name) |
| A certificate | `public/certs/name.webp` (1400 px wide) and `name-s.webp` (640 px), then one line in `more.ts` |

Every push to `main` builds the site again and puts it online.

### Swap the portrait

```
pip install opencv-python scipy pillow playwright
python tools/portrait.py "D:/path/photo.jpg" --out look    # look/proof.jpg shows the result first
python tools/portrait.py "D:/path/photo.jpg"               # puts it on the page
python tools/share.py                                      # redoes the pictures for shared links (needs npm run dev)
```

It cuts the person out, puts the head where the page expects it, completes cropped shoulders and turns the picture black and white, all on your computer. A plain light wall that isn't the colour of your shirt, from the chest up, eyes to the camera and 1500 px or taller works best. `--zoom`, `--right` and `--down` nudge the head. `--plain-strap` takes the lettering off a lanyard.

### Swap the signature

```
python tools/signature.py "D:/path/signature.jpg" proof.png
```

The outline is traced from the ink in the photo, no letter is redrawn. A black marker on white paper works best. For a differently written signature, the `PEN` points in that file have to follow the new strokes: they steer the writing animation.

## Address

`SITE` and `SUB` at the top of `astro.config.mjs` say where the site lives. For an own domain set `SITE` to it, `SUB` to `''`, and change the address in `public/robots.txt` and `public/sitemap.xml`.

## How it is built

Astro (static) and TypeScript. GSAP ScrollTrigger drives the scroll scenes, Lenis smooths the mouse wheel, three.js draws the six models and the glass skill stack. The trophy was modelled and rendered in Blender and plays back frame by frame. Fonts are self-hosted. There is no tracking and no cookie.

| File | What it does |
| :-- | :-- |
| `src/scripts/main.ts` | starts everything, adds the sections one by one, colours the menu, keeps your place when the screen turns |
| `src/scripts/open.ts`, `name.ts` | the opening: the name, the portrait, the signature |
| `src/scripts/world.ts`, `src/world/*` | the six rooms with their models: one stage, one camera, built in small steps while the page rests |
| `src/scripts/case.ts` | the model at the top of a project page |
| `src/scripts/figures/*` | the part to try on each project page, loaded when the reader gets near it |
| `src/scripts/win.ts`, `google.ts`, `campus.ts`, `stack.ts` | trophy, 4,000 dots, event photos, skill stack |
| `src/scripts/search.ts` | "Ask my résumé": finds the closest answer in the browser, nothing is sent anywhere |
| `src/scripts/stage.ts` | what pinned scenes share: on and off with the CSS, and the Tab key |
| `src/scripts/zoom.ts` | the viewer for photos and certificates |
| `tools/rooms.py` | photographs the models for phones without graphics, for reduced motion and for shared links |
| `tools/events.py`, `share.py`, `trophy.py` | crops of the event photos, pictures for shared links, the trophy |

`DESIGN.md` has the colours, the type scale, the layout rules and the speed rules.

The page works without JavaScript, with reduced motion, and by keyboard.

## Credits

Portfolio Sans is a renamed copy of Hubot Sans with a plain zero. Playfair and Google Sans Flex hold only the characters the page needs. All three are under the SIL Open Font License (`public/fonts/OFL.txt`). The word vectors behind "Ask my résumé" are cut down from [potion-base-8M](https://huggingface.co/minishlab/potion-base-8M) by Minish Lab (MIT, see `public/ask/LICENSE.txt`). Skill logos come from Simple Icons. Logos and names belong to their owners; the Google logo marks a Google hackathon. Project screens and team photos belong to their teams.
