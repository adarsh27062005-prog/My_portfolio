/** The six project pages. Every fact comes from the résumé or from the project's own public README. Illustrations say so. */
export type Units = { total: number; off: number; text: string };
/** `phone` is the window a narrow screen gets, in a picture 1200 wide: left, top, right, bottom. */
export type Shot = { src: string; alt: string; note?: string; h?: number; phone?: [number, number, number, number] };
export type Case = {
  k: 'retino' | 'ifdcs' | 'anomaly' | 'curio' | 'rail' | 'casefile';
  facts: [label: string, value: string][];
  /** What Adarsh did in the team. Only Adarsh can write this line. As soon as it is here, the page shows it as "My part". */
  part?: string;
  problem: [big: string, text: string]; source?: [string, string];
  screen?: Shot;
  way: [string, string]; steps: [title: string, text: string][];
  figure: [title: [string, string], say: string, note?: string];
  proof: { title: [string, string]; nums: [string, string][]; units?: Units[]; share?: [string, number][]; ticks?: [number, string, string?][]; table?: string[][]; note?: string };
  open: { title: string; text: string; link?: [string, string]; screen?: Shot };
  about: string;
};

export const cases: Case[] = [
  {
    k: 'retino', about: 'How RetinoXAI grades diabetic eye disease, checks itself with the 4:2:1 rule and shows the doctor what it saw.',
    facts: [['Built for', 'Smart India Hackathon 2026, problem SIH26038'], ['When', 'September 2026'], ['Who', 'A team project'], ['Built with', 'MATLAB, Simulink SimEvents, React and TypeScript']],
    problem: ['Diabetic eye disease shows in a photo of the retina before the patient notices anything.', 'Someone still has to grade every photo. A network can do it in a moment, but a doctor can’t sign off a grade they have no way to check. We built a screening tool that puts its reasons next to every grade.'],
    screen: { src: 'retino', h: 1500, phone: [222, 58, 803, 690], alt: 'The case review in the RetinoXAI demo. Left, a retina with a heat map over the lesions. Right, the referral confidence and the 4:2:1 rule engine with its count for each quarter.', note: 'The case review in the demo, with the heat map switched on. The patient is invented.' },
    way: ['From a photo', 'to a grade'],
    steps: [
      ['Two networks grade the photo', 'A ResNet-50 and an EfficientNet-B5 read the same retina. Together they place it on the five-level ICDR scale.'],
      ['A rule engine checks the grade', 'It counts the lesions and applies the 4:2:1 rule, which is how eye doctors call a case severe.'],
      ['Grad-CAM++ maps the evidence', 'A heat map marks the areas behind the grade, so the doctor can look at the same spots.'],
      ['A simulated camp tests the pace', 'A SimEvents model runs a whole screening camp: 40 patients an hour for eight hours.'],
    ],
    figure: [['The 4:2:1 rule,', 'by hand'], 'The rule calls an eye severe when all four quarters bleed, when two have beaded veins, or when small vessels tangle in one. Pick a sign and tap a quarter.', 'The eye is a drawing.'],
    proof: { title: ['611 retinas', 'it had never seen'], nums: [['93.1%', 'of the cases that need a doctor were caught'], ['94.3%', 'of the others were cleared correctly'], ['0.89', 'quadratic weighted kappa against the true grades']], units: [{ total: 611, off: 114, text: 'One square is one photo. 81.3% got the exact grade out of five. The open ones were a grade or more off.' }], note: 'Held-out images from IDRiD and APTOS 2019.' },
    open: { title: 'The doctor decides', text: 'The tool grades, counts and marks. It stops there, and a doctor signs off every case.' },
  },
  {
    k: 'ifdcs', about: 'How IFDCS learns the usual heat of every plant from satellite passes and picks out the fire that doesn’t belong.',
    facts: [['Built for', 'Smart India Hackathon 2026, problem SIH26162'], ['When', 'September 2026'], ['Who', 'A team project'], ['Built with', 'TimescaleDB, XGBoost and data from ISRO, NASA FIRMS and Bhuvan']],
    problem: ['Seen from orbit, a steel plant is on fire every day.', 'Heat sensors flag furnaces, gas flares and burning fields along with real fires, and an alarm that rings daily gets ignored. We taught the system what is normal for each site, so only the odd heat is left.'],
    way: ['From orbit', 'to an alarm'],
    steps: [
      ['Collect the heat', 'Readings come from ISRO’s INSAT-3DR and 3DS and from NASA FIRMS. Bhuvan’s land cover says what stands on the ground.'],
      ['Learn each site', 'TimescaleDB keeps a thermal baseline for every facility. A furnace that is always hot stops raising alarms.'],
      ['Sort what is left', 'XGBoost weighs 18 physics features and picks one of five classes: industrial fire, wildfire, gas flare, mining or farm burning.'],
      ['Give the reasons', 'TreeSHAP lists the features that pushed the decision, with every alert.'],
    ],
    figure: [['One plant,', 'one normal'], 'The blue band is the heat this plant always has. Move along the chart to pass a satellite over it.', 'The curve is an illustration.'],
    proof: { title: ['46 real', 'incidents'], nums: [['45 of 46', 'went to the right class'], ['18', 'physics features for every reading'], ['5', 'classes to choose from']], units: [{ total: 46, off: 1, text: 'One square is one incident. The open one is the one the model got wrong.' }] },
    open: { title: 'A small test', text: '46 incidents are not many. The share of right answers, 97.8%, rests on them, and one of them went to the wrong class.' },
  },
  {
    k: 'anomaly', about: 'How Anomaly Intelligence reads a daily loyalty workbook, names the exact bad cell and explains what went wrong.',
    facts: [['Built for', 'Connected Value Health Solutions and its client Henry Schein'], ['When', 'May to June 2026'], ['Who', 'Me, as a data analyst intern'], ['Built with', 'Next.js, TypeScript, Groq, Supabase and all-MiniLM-L6-v2']],
    problem: ['A workbook arrived every day, and people checked it by hand.', 'I worked with the Henry Schein support team. Their loyalty points travel in a daily Excel file, and one wrong cell can throw off a customer’s balance. I built a checker that reads the file and names the cell.'],
    screen: { src: 'anomaly', h: 1500, phone: [104, 84, 1096, 750], alt: 'The start page of the app: Catch every loyalty data anomaly, down to the cell. Below it the upload and the list of nine checks.', note: 'The start page of the app, with the nine checks listed under the upload.' },
    way: ['From a file', 'to one cell'],
    steps: [
      ['Read the file', 'The app takes the .xlsx apart and keeps the address of every cell.'],
      ['Run nine checks', 'They compare points with the transaction history and catch blank fields, unknown step codes and wrong run dates.'],
      ['Point at the cell', 'Each finding names the sheet, the column and the cell, such as Order_line_item!F47, and quotes the value.'],
      ['Explain it', 'An Explainer Agent looks up the matching rule and writes down the cause and the fix. The embeddings run locally and Groq writes the text.'],
    ],
    figure: [['Nine checks,', 'one workbook'], 'Pick a check and the sheet shows the cell it caught.', 'The nine checks are real and the rows are made up.'],
    proof: { title: ['A fifth of the', 'checking is left'], nums: [['80%', 'less manual checking for the team'], ['9', 'checks on every file'], ['3', 'AI apps I built in that internship']], share: [['Before', 100], ['After', 20]] },
    open: { title: 'Still up to people', text: 'Two of the nine checks only report counts: empty dates, and rows sent against rows received. What those mean is for the team to decide.' },
  },
  {
    k: 'curio', about: 'How Curio turns any topic into a three-level platform game with a narrator, puzzles and a boss quiz.',
    facts: [['Built for', 'NitroStack hackathon at Amrita, 2nd Runner-Up'], ['When', 'July 2026'], ['Who', 'Team LLMao'], ['Built with', 'MCP, TypeScript, React, Web Audio and Web Speech']],
    problem: ['You can skim a page. You can’t skim a gate that stays shut.', 'Curio turns any topic into a platform game. A barrier blocks the way until you solve the puzzle about what the narrator just told you, and a wrong answer sends you back to read it again.'],
    way: ['From a topic', 'to a game'],
    steps: [
      ['Ask for a topic', 'Any AI agent that speaks MCP can call one tool, publish_2d_platformer. A schema checks the whole game before it reaches the player.'],
      ['Lay out three levels', 'Each one has three to five checkpoints. You put steps in order, collect the right items or match terms to their meaning.'],
      ['Tell it aloud', 'The narrator splits the text at commas and full stops and changes pitch and speed from part to part.'],
      ['Make every sound', 'Jumps, steps and fanfares are oscillators in the browser. The game ships without an audio file.'],
    ],
    figure: [['A level', 'about me'], 'Collect the nine shards. Each one holds a line from my résumé.'],
    proof: { title: ['2nd Runner-Up', 'out of 220+ teams'], nums: [['60 fps', 'from a physics engine we wrote by hand'], ['1', 'tool call builds the whole game'], ['0', 'audio files']], units: [{ total: 220, off: -3, text: 'One square is one team. We are the red one, in third place.' }] },
    open: { title: 'What comes next', text: 'I’m now building Curio 2.0. It turns three CBSE Class 10 chapters into games you walk through in 3D. The English story is a detective case, linear equations are a heist, and for electricity you repair a fair at night. It is in private testing.', link: ['Read the code of Curio 2.0', 'https://github.com/adarsh27062005-prog/My_edtech_Project'], screen: { src: 'curio2', phone: [160, 105, 860, 670], alt: 'The Footprints Case in Curio 2.0. The detective stands in a snowy village street at dusk, in front of an inn with lit windows, and a girl in a yellow scarf stands to the left.' } },
  },
  {
    k: 'rail', about: 'How SignalFailure replays a railway morning to find the one decision that caused the pileup.',
    facts: [['Built for', 'Google DeepMind Hackathon, Bangalore'], ['When', 'July 2026'], ['Who', 'Team Congnivista'], ['Built with', 'Gemini, with an offline Gemma fallback']],
    problem: ['The agent that looks wrong is almost never the one that went wrong.', 'Five AI agents run a stretch of railway. When trains pile up, the last one in the chain takes the blame, though the real mistake came earlier and looked sensible at the time. In a 2025 study the best method found the right step 14.2% of the time.'],
    source: ['Zhang et al., Which Agent Causes Task Failures and When?, ICML 2025', 'https://arxiv.org/abs/2505.00212'],
    way: ['From a pileup', 'to its cause'],
    steps: [
      ['Record every handoff', 'The system saves the state of the railway before and after each agent’s turn.'],
      ['Run a clean twin', 'The simulator always gives the same result for the same input, so it can replay the morning with the fault left out.'],
      ['Measure the damage', 'At each handoff it asks how far the railway has drifted, and how much of that drift this agent added.'],
      ['Name it early', 'The first handoff over the limit of 0.30 is the origin. Platform allocation added 0.45, and the agents after it about nothing.'],
    ],
    figure: [['Take back', 'one decision'], 'Replay the morning without it and see whether the pileup still forms.'],
    proof: { title: ['Named ten ticks', 'before it shows'], nums: [['Ten ticks', 'of warning before anyone can see the pileup'], ['Turn 1', 'is where it puts the blame: platform allocation'], ['5', 'tests, all of them offline']], ticks: [[0, 'Idle'], [10, 'Watching'], [20, 'Attention', 'Cause named'], [30, 'Problem', 'Pileup visible'], [45, 'Review']] },
    open: { title: 'A model railway', text: 'The run is a scripted scenario. The simulator, the replay and the maths are real. Messages to passengers are written and shown, but nobody receives them yet.' },
  },
  {
    k: 'casefile', about: 'How CaseFile AI scores suspicious emails and files, shows which traits moved the score and remembers earlier attacks.',
    facts: [['Built for', 'CodeCortex 3.0, VIT Vellore'], ['When', 'September 2026'], ['Who', 'A team project'], ['Built with', 'Python, XGBoost, SHAP and Streamlit']],
    problem: ['A spam filter bins the mail and tells you nothing.', 'You never learn why, and the same trick is new to it the next time. We built an investigator that opens a file on every case, with the reasons in it and a memory of earlier ones.'],
    way: ['From a mail', 'to a verdict'],
    steps: [
      ['Read the evidence', 'From an email it takes the words and the style of writing. From a Windows program it takes 54 traits of its structure.'],
      ['Score it', 'XGBoost gives the score. Tree SHAP shows how much each trait added or took away.'],
      ['Compare it', 'Every case becomes a short fingerprint. The known ones fall into seven families, and the closest match shows whether this attack has been here before.'],
      ['Write it up', 'The report lists MITRE ATT&CK techniques that fit and marks them as candidates.'],
    ],
    figure: [['Why it says', 'phishing'], 'Red phrases push the score up and blue ones pull it down. Strike one out and the score moves.', 'The weights are made up for this page.'],
    proof: { title: ['12,000 cases', 'it had never seen'], nums: [['98.78%', 'of 5,000 emails went the right way'], ['99.34%', 'of 7,000 files did']], units: [{ total: 5000, off: 61, text: '5,000 emails. The 61 it got wrong are red.' }, { total: 7000, off: 46, text: '7,000 files. The 46 it got wrong are red.' }], table: [['', 'Precision', 'Recall'], ['Emails', '98.64%', '99.18%'], ['Files', '99.51%', '99.55%']], note: 'Trained on 20,000 emails and 28,000 files, tested on the rest.' },
    open: { title: 'One claim it won’t make', text: 'The emails and the files come from separate collections. So it never says that a mail and a program belong to the same attacker.' },
  },
];
