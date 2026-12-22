/** The one-page résumé at /resume/. The facts are those of the PDF in shorter words. Phone number and CGPA stay in the PDF. */
export type Row = { pic: string; t: string; at: string; when: string; text: string; tools: string; num: string; of: string; links?: [string, string][]; page?: string };

export const intro = 'The models and agents I build show the evidence behind an answer. I’m in the fourth year of an integrated MSc, open to internships now and to full-time work from 2028.';

export const jobs: Row[] = [
  { pic: 'posters/apps-s.webp', t: 'Data analyst intern', at: 'Connected Value Health Solutions', when: 'May to June 2026',
    text: 'Built three AI apps in Python on Groq’s models, with multi-agent workflows, RAG and document analysis. One of them, Anomaly Intelligence, runs nine checks on 1,000+ Excel records for the Henry Schein support team and names the exact cell.',
    tools: 'Next.js, TypeScript, Supabase, Hugging Face embeddings', page: 'anomaly-intelligence', num: '80%', of: 'less checking by hand for that client', links: [['App', 'https://hs-assit-ai2.vercel.app/'], ['Code', 'https://github.com/adarsh27062005-prog/HS-Assit-AI']] },
  { pic: 'posters/cit-s.webp', t: 'Data science intern', at: 'Coimbatore Institute of Technology', when: 'June to July 2024',
    text: 'Took three industrial data sets from raw files to findings, and designed interactive dashboards for their key figures and trends.',
    tools: 'Python, SQL, Tableau', num: '30%', of: 'more efficient data preparation' },
];

export const projects: Row[] = [
  { pic: 'posters/retino-s.webp', t: 'RetinoXAI', at: 'Smart India Hackathon, team project', when: 'September 2026',
    text: 'Grades diabetic eye disease from a photo of the retina. The 4:2:1 rule and Grad-CAM++ heatmaps show the doctor why. A simulated camp handles 40 patients an hour.',
    tools: 'MATLAB, Simulink, ResNet-50, EfficientNet-B5, React', page: 'retinoxai', num: '93.1%', of: 'of referable cases caught on 611 held-out images, at 94.3% specificity', links: [['Demo', 'https://frontend-three-gamma-6qdun8scss.vercel.app/'], ['Code', 'https://github.com/SarveshJr/RetinoXAI']] },
  { pic: 'posters/ifdcs-s.webp', t: 'IFDCS', at: 'Smart India Hackathon, team project', when: 'September 2026',
    text: 'Tells industrial fires from wildfires, gas flares, mining and farm burning in satellite data, and lists the reasons with every alert.',
    tools: 'XGBoost on 18 physics features, TreeSHAP, TimescaleDB, React', page: 'ifdcs', num: '45 of 46', of: 'real incidents in the right class, 97.8%', links: [['Demo', 'https://frontend-steel-alpha-73.vercel.app/']] },
  { pic: 'posters/curio-s.webp', t: 'Curio', at: 'NitroStack hackathon, team LLMao', when: 'July 2026',
    text: 'One tool call turns any topic into a narrated platform game with a boss quiz. We wrote the physics engine ourselves, and the browser makes every sound.',
    tools: 'MCP, TypeScript, Web Audio, Web Speech', page: 'curio', num: '2nd Runner-Up', of: 'of 220+ teams, Education and Research track', links: [['Play', 'https://project-curio-lemon.vercel.app'], ['Code', 'https://github.com/rohitsd777-creator/LLMao']] },
  { pic: 'posters/rail-s.webp', t: 'SignalFailure', at: 'Google DeepMind Hackathon, team Congnivista', when: 'July 2026',
    text: 'Five agents run a stretch of railway. After a pileup the system replays the run with one decision changed at a time, and names the one that caused it.',
    tools: 'Gemini, Gemma offline, FastAPI, WebSockets, React', page: 'signalfailure', num: 'Top 250', of: 'of 4,000 applications', links: [['Code', 'https://github.com/aadithya12ctrl/railways']] },
  { pic: 'posters/casefile-s.webp', t: 'CaseFile AI', at: 'CodeCortex 3.0 at VIT Vellore, team project', when: 'September 2026',
    text: 'Scores suspicious emails and Windows files, shows which words or traits moved the score, and maps the attack to MITRE ATT&CK.',
    tools: 'Python, XGBoost, Tree SHAP, Streamlit', page: 'casefile-ai', num: '98.78%', of: 'of 5,000 held-out emails right, and 99.34% of 7,000 held-out files', links: [['Code', 'https://github.com/Harinitech01-sys/caffeine_coders']] },
];

export const more: { t: string; when: string; text: string; links: [string, string][] }[] = [
  { t: 'AI Analytics Platform', when: 'May 2026', text: 'Upload a CSV, ask it questions and get key figures, forecasts and a PDF report. Next.js, PostgreSQL, Prisma, Groq.', links: [['Demo', 'https://ai-analytics-platform-ten.vercel.app/'], ['Code', 'https://github.com/adarsh27062005-prog/ai-analytics-platform']] },
  { t: 'Submission Evaluator', when: 'November 2026', text: 'Checks Docker Hub homework for the faculty and writes the Excel report. FastAPI, Docker, 98 passing tests.', links: [['Demo', 'https://adarsh27062005-prog.github.io/docker-automation-faculty-toolkit/'], ['Code', 'https://github.com/adarsh27062005-prog/docker-automation-faculty-toolkit']] },
  { t: 'Curio 2.0', when: 'December 2026', text: 'The next Curio: a topic becomes a 3D world that you walk through.', links: [['Demo', 'https://curio2-0.vercel.app'], ['Code', 'https://github.com/adarsh27062005-prog/Curio2.0']] },
];

export const skills: [string, string][] = [
  ['Languages', 'Python, SQL, TypeScript, JavaScript, R, C++, MATLAB'],
  ['Machine learning', 'scikit-learn, XGBoost, CNNs, SHAP, Grad-CAM++'],
  ['Language models', 'agents, RAG, vector search, Hugging Face, Groq, Gemini, MCP'],
  ['Analytics', 'Power BI, Tableau, Excel, forecasting, anomaly detection'],
  ['Databases', 'PostgreSQL, MySQL, TimescaleDB, Supabase, Prisma, SQLAlchemy'],
  ['Web', 'React, Next.js, FastAPI, WebSockets, Streamlit, Tailwind CSS, Three.js'],
  ['Shipping', 'Docker, Git, GitHub Actions, pytest, Vercel, Render, Netlify'],
];
export const study = { t: 'Integrated MSc in Data Science', at: 'Amrita Vishwa Vidyapeetham, Coimbatore', when: '2023 to 2028', text: 'Statistics, linear algebra, machine learning, deep learning, databases, algorithms, business analytics, cloud computing.', speak: 'I speak English, Tamil and Malayalam.' };
export const council = { t: 'Innovation Council, Amrita', when: 'Since April 2026', text: 'Student council, R&D cell, Innovation Ambassador, coordinator for the School of Physical Sciences. Helped organise Genesis’26, a 24-hour ideathon with 140+ teams, and Innovation Mela, two days of pitches by 40 teams.' };
export const certs: [string, string][] = [
  ['Innovation Ambassador', 'MoE’s Innovation Cell and AICTE, 2026'],
  ['Innovation Mela, CodeCortex 3.0', 'thingQbator and VIT Vellore, 2026'],
  ['Cloud Computing, Elite', 'NPTEL and IIT Kharagpur, 2025'],
  ['Quantum Computing and Qiskit', 'NPTEL and IIT Madras, 2025'],
  ['Full-stack (MERN), UI/UX, Power BI', 'Maiyyam EdTech, 2025'],
  ['Data Analytics using MS Excel', 'Amrita, 2024'],
];
