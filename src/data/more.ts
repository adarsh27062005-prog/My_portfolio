/** Years, certificates and the win. Every line here comes from the résumé, the certificates or a project README. */

/** p: the picture beside the year, a path under /img. Files in when/ that end in .svg are drawn in covers/years.ts. posters/ and the two photos in when/ come from tools/posters/shoot.py. `open` is an empty frame. */
export type Entry = { d: string; t: string; n: string; p?: string; l?: [string, string] };
export const years: { y: string; e: Entry[] }[] = [
  { y: '2023', e: [{ d: 'From July', t: 'Integrated MSc in Data Science', p: 'when/msc.svg', n: 'Amrita Vishwa Vidyapeetham, Coimbatore.' }] },
  { y: '2024', e: [
    { d: '28 June to 13 July', t: 'Data science intern', p: 'posters/cit.webp', n: 'Coimbatore Institute of Technology. I analysed three industrial datasets in Python, SQL and Tableau.' },
    { d: 'September to December', t: 'Excel for data analytics', p: 'when/excel.svg', n: 'A certificate course at Amrita.' }] },
  { y: '2025', e: [
    { d: 'January to April', t: 'Cloud computing', p: 'when/cloud.svg', n: 'Twelve weeks on NPTEL with IIT Kharagpur, passed with Elite.' },
    { d: '9 April', t: 'Full-stack development', p: 'when/mern.svg', n: 'The MERN course at Maiyyam EdTech.' },
    { d: '3 June', t: 'UI and UX design', p: 'when/uiux.svg', n: 'A traineeship at Maiyyam EdTech.' },
    { d: '28 June', t: 'Data analytics', p: 'when/powerbi.svg', n: 'A Power BI traineeship at Maiyyam EdTech.' },
    { d: 'July to August', t: 'Quantum computing with Qiskit', p: 'when/quantum.svg', n: 'Four weeks on NPTEL with IIT Madras.' }] },
  { y: '2026', e: [
    { d: 'April to May', t: 'AI Analytics Platform', p: 'posters/analytics.webp', n: 'Upload a CSV and ask it questions.' },
    { d: 'Since April', t: 'Student council and R&D cell', p: 'when/council.svg', n: 'Institution’s Innovation Council, Amrita.' },
    { d: '11 May to 12 June', t: 'Data analyst intern', p: 'posters/apps.webp', n: 'Connected Value Health Solutions. Three AI apps, with Anomaly Intelligence among them.' },
    { d: '11 July', t: 'Google DeepMind Hackathon', p: 'posters/rail.webp', n: 'Bangalore, with SignalFailure. 250 people were picked from 4,000 applications.' },
    { d: '25 and 26 July', t: 'NitroStack hackathon', p: 'when/nitrostack.webp', n: 'Curio came 2nd Runner-Up of 220+ teams.' },
    { d: 'September', t: 'Smart India Hackathon', p: 'when/sih.webp', n: 'RetinoXAI and IFDCS.' },
    { d: '18 and 19 September', t: 'CodeCortex 3.0', p: 'posters/casefile.webp', n: 'VIT Vellore, with CaseFile AI.' },
    { d: 'October', t: 'Genesis’26 ideathon', p: 'when/genesis.webp', n: 'I helped organise 24 hours with 140+ teams.' },
    { d: 'October to December', t: 'Innovation Cell coordinator', p: 'when/council.svg', n: 'The Ministry of Education’s cell at Amrita.' },
    { d: 'November', t: 'Innovation Mela', p: 'when/mela.webp', n: 'I coordinated two days of pitches by the university’s top 40 teams, run with Nasscom Foundation.' },
    { d: 'November', t: 'Submission Evaluator', p: 'posters/evaluator.webp', n: 'It checks Docker Hub homework for the faculty.' },
    { d: 'Since November', t: 'Innovation Ambassador', p: 'when/ambassador.svg', n: 'Foundation level, 30 contact hours, with the MoE’s Innovation Cell and AICTE.' },
    { d: 'Since December', t: 'Physical sciences coordinator', p: 'when/council.svg', n: 'For the School of Physical Sciences in the Innovation Council.' },
    { d: 'Since December', t: 'Curio 2.0', p: 'posters/curio2.webp', n: 'Three CBSE Class 10 chapters as games you walk through in 3D.' }] },
  { y: '2027', e: [{ d: 'Open', t: 'Internship', p: 'open', n: 'In data science or AI engineering.', l: ['Write to me', '#contact'] }] },
  { y: '2028', e: [{ d: 'Expected', t: 'MSc finished', p: 'open', n: 'Ready for full-time work.' }] },
];

/** Newest first: file, name, issuer, date, width / height */
export const certs: [string, string, string, string, number][] = [
  ['ia-foundation', 'Innovation Ambassador, Foundation Level', 'MoE’s Innovation Cell and AICTE, 30 contact hours', 'November 2026', 1.333],
  ['mela', 'Innovation Mela, volunteering', 'thingQbator and the Innovation Council at Amrita', 'November 2026', 1.414],
  ['codecortex', 'CodeCortex 3.0, participation', 'graVITas’26 at VIT Vellore', 'September 2026', 1.415],
  ['valuehealth', 'Data analyst internship', 'Connected Value Health Solutions', 'May to June 2026', .948],
  ['nptel-quantum', 'Quantum Computing and Qiskit', 'NPTEL and IIT Madras, four weeks', 'July to August 2025', 1.396],
  ['analytics', 'Data Analytics Traineeship', 'Maiyyam EdTech', 'June 2025', 1.414],
  ['uiux', 'UI/UX Design Traineeship', 'Maiyyam EdTech', 'June 2025', 1.414],
  ['mern', 'Full-stack Development, MERN', 'Maiyyam EdTech', 'April 2025', 1.414],
  ['nptel-cloud', 'Cloud Computing', 'NPTEL and IIT Kharagpur, twelve weeks, Elite', 'January to April 2025', 1.396],
  ['excel', 'Data Analytics using MS Excel', 'Amrita Vishwa Vidyapeetham', 'September to December 2024', 1.414],
  ['cit', 'Data science internship', 'Coimbatore Institute of Technology', 'June to July 2024', 1.441],
];

export const win = {
  text: 'Team LLMao built Curio in two days at the NitroStack hackathon at Amrita, on 25 and 26 July 2026. It placed 2nd Runner-Up of 220+ teams in the Education and Research track.',
  facts: [['220+', 'teams'], ['1,400+', 'people'], ['177', 'submissions'], ['20+', 'judges']] as const,
};
