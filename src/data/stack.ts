/** The skills, sorted into the layers a project is built from. [name, where it was used, picture]. Picture: a Simple Icons slug, a drawn sign (starts with a dot), or nothing for a plain word. */
export const at: Record<string, [string, string]> = {
  retino: ['RetinoXAI', '#retinoxai'], ifdcs: ['IFDCS', '#ifdcs'], anomaly: ['Anomaly Intelligence', '#anomaly-intelligence'], curio: ['Curio', '#curio'], rail: ['SignalFailure', '#signalfailure'], case: ['CaseFile AI', '#casefile-ai'],
  analytics: ['AI Analytics Platform', '#also'], evaluator: ['Submission Evaluator', '#also'], cit: ['CIT internship', '#experience'],
};
export type Tool = [string, string, string?];
export const layers: { n: string; s: string; tools: Tool[] }[] = [
  { n: 'Interface', s: 'a', tools: [['React', 'retino ifdcs anomaly curio rail analytics', 'react'], ['Next.js', 'anomaly analytics', 'nextdotjs'], ['TypeScript', 'retino anomaly curio analytics', 'typescript'], ['Tailwind', 'anomaly', 'tailwindcss'], ['Three.js', 'anomaly', 'threedotjs'], ['Leaflet', 'ifdcs', 'leaflet'], ['Streamlit', 'case', 'streamlit'], ['Recharts', 'anomaly analytics']] },
  { n: 'Agents', s: 'b', tools: [['Multi-agent', 'rail', '.agents'], ['Gemini', 'rail', 'googlegemini'], ['MCP', 'curio', 'modelcontextprotocol'], ['Hugging Face', 'anomaly', 'huggingface'], ['RAG', 'anomaly', '.rag'], ['Vector search', 'anomaly', '.vector'], ['Groq', 'anomaly analytics'], ['Gemma', 'rail']] },
  { n: 'Models', s: 'c', tools: [['Python', 'rail case evaluator cit', 'python'], ['CNNs', 'retino', '.cnn'], ['XGBoost', 'ifdcs case'], ['MATLAB', 'retino'], ['Simulink', 'retino']] },
  { n: 'Explainability', s: 'd', tools: [['SHAP', 'ifdcs case', '.shap'], ['Grad-CAM++', 'retino', '.cam'], ['Counterfactual replay', 'rail', '.replay'], ['MITRE ATT&CK', 'case', '.grid']] },
  { n: 'Data', s: 'e', tools: [['PostgreSQL', 'analytics', 'postgresql'], ['TimescaleDB', 'ifdcs', 'timescale'], ['Supabase', 'anomaly', 'supabase'], ['Prisma', 'analytics', 'prisma'], ['SQL', 'cit', '.sql'], ['Excel', 'anomaly evaluator'], ['Tableau', 'cit']] },
  { n: 'Operations', s: 'f', tools: [['FastAPI', 'rail evaluator', 'fastapi'], ['Docker', 'evaluator', 'docker'], ['GitHub Actions', 'evaluator', 'githubactions'], ['pytest', 'rail case evaluator', 'pytest'], ['WebSockets', 'rail', '.socket']] },
];
export const spare = 'R, C++, MySQL, SQLAlchemy, scikit-learn and Power BI';
