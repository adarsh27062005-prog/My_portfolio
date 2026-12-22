import { openScene } from './open';
import { winScene } from './win';
import { googleScene } from './google';
import { campus } from './campus';
import { edges } from './edges';
import { covers } from './covers';
import { world } from './world';
import { stackScene } from './stack';
import { certificates, closing, timeline } from './rest';
import { askScene } from './ask';
import { doors } from './doors';
import { warm } from './warm';
import { $$, keepPlace, navColour, page, reduced, watchHeight } from './shell';

// The opening is set up at once. Everything below it follows in small steps after the first paint: first each section's layout, then each scene.
const late = page.classList.contains('boot') ? $$<HTMLElement>('main > :not(:first-child), body > footer') : [];
openScene(reduced);
const steps = [...late.map(s => () => { s.classList.add('in'); s.offsetHeight; }), () => page.classList.remove('boot'), ...[world, covers, edges, doors, winScene, googleScene, campus, stackScene, timeline, certificates, askScene, closing].map(f => () => f(reduced)), navColour, watchHeight, keepPlace, () => warm(reduced)];
const step = () => { steps.shift()!(); if (steps.length) setTimeout(step); };
if (late.length) requestAnimationFrame(() => setTimeout(step)); else while (steps.length) steps.shift()!();
