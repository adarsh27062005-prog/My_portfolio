import type { projects } from './projects';
/** The six machines: which room each stands in, the name on its wall, and the labels that hold on to its parts.
 *  A label: text, where on the stop's timeline it shows (0 to 1), which pin it holds, and where it sits from there (in hundredths of the screen's height). */
export type Tag = [text: string, from: number, to: number, pin: number, dx: number, dy: number];
export type Stop = { k: keyof typeof projects; room: 'ink' | 'paper' | 'blue' | 'red'; words: string[]; tags: Tag[]; alt: string };

export const stops: Stop[] = [
  { k: 'retino', room: 'ink', words: ['RetinoXAI'], alt: 'A glass eye taken apart: cornea, iris, lens and, at the back, a photograph of a retina with a heat map over it.',
    tags: [['A photo of the retina goes in.', .3, .56, 0, -20, 15], ['Grad-CAM++ colours the areas the network looked at.', .36, .56, 1, 16, -14], ['A rule engine counts these lesions and checks the grade.', .74, 1.1, 2, 34, -2]] },
  { k: 'ifdcs', room: 'paper', words: ['IFDCS'], alt: 'A model of a steel plant on a thick glass tile. A satellite passes over it, blue columns show its usual heat and one red column stands where it should be cold.',
    tags: [['INSAT-3DR and 3DS read the site’s heat on every pass.', .2, .5, 0, -46, 4], ['A furnace is hot every day. The model learns that as normal.', .42, .74, 1, 20, -12], ['This store should be cold, so this one is a fire.', .7, 1.1, 2, -13, -21]] },
  { k: 'anomaly', room: 'ink', words: ['Anomaly', 'Intelligence'], alt: 'A workbook built from about a thousand glass cells. One cell glows red and stands out from its sheet.',
    tags: [['Nine checks read every cell, sheet by sheet.', .26, .5, 2, 7, -6], ['F47 is blank, but this order is posted. A posted order needs a business unit.', .74, 1.1, 0, 14, 6]] },
  { k: 'curio', room: 'blue', words: ['Curio'], alt: 'A see-through handheld game console taken apart into its shell, screen, board and speaker.',
    tags: [['One MCP tool call turns a topic into the whole game.', .36, .62, 1, -8, -24], ['The browser makes every sound. There are no audio files.', .4, .62, 2, 16, 14]] },
  { k: 'rail', room: 'paper', words: ['SignalFailure'], alt: 'A glass model railway with a station. Behind it stands the planning chart, one line for each train.',
    tags: [['12658 holds platform 3, and the trains behind it queue.', .3, .46, 0, 22, -14], ['The replay changes one decision: send 12658 to platform 6.', .57, .76, 1, -30, -22], ['Same morning, no pileup.', .84, 1.1, 2, -20, -17]] },
  { k: 'casefile', room: 'red', words: ['CaseFile AI'], alt: 'A fishing hook holding an envelope, cast in a block of crystal. Beside it a letter whose suspicious phrases stand up from the page.',
    tags: [['Red phrases push the score up.', .66, 1.1, 0, 19, -5], ['Blue ones pull it down.', .74, 1.1, 1, 19, 3]] },
];
