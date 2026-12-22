import type { projects } from './projects';
/** The six projects in the order of the page: the colour of the room, the one result that stands on the front page, and what the picture shows. */
export type Room = 'ink' | 'paper' | 'blue' | 'red';
export const work: { k: keyof typeof projects; room: Room; name?: string[]; best: [string, string]; alt: string }[] = [
  { k: 'retino', room: 'ink', best: ['93.1%', 'of the eyes that need a doctor were caught, on 611 photos it had never seen'], alt: 'A photograph of a retina. White contour lines, like hills on a map, ring the areas with lesions.' },
  { k: 'ifdcs', room: 'paper', best: ['45 of 46', 'real incidents went to the right class'], alt: 'A steel plant seen by a heat sensor, drawn as squares: blue where it is warm, dark where it is hot every day, and one red block with a frame around it.' },
  { k: 'anomaly', room: 'ink', name: ['Anomaly', 'Intelligence'], best: ['80%', 'less checking by hand for the support team'], alt: 'A close look at a workbook. Every cell holds a value except F47, which is empty and red.' },
  { k: 'curio', room: 'blue', best: ['2nd Runner-Up', 'out of 220+ teams at the NitroStack hackathon'], alt: 'A platform game. The letter A, with eyes, jumps over a gap between red shards towards a gate with a question mark on it.' },
  { k: 'rail', room: 'paper', best: ['Ten ticks early', 'it names the cause at tick 20, the pileup shows at tick 30'], alt: 'A train chart with time to the right. One red train waits at a station and five dark ones bunch up behind it. Blue dots show the same morning without the wait.' },
  { k: 'casefile', room: 'red', best: ['98.78%', 'right on 5,000 emails it had never seen'], alt: 'A large fingerprint. Its ridges are made of the words of a phishing email.' },
];
