/** The six featured projects: name, one line, links. Order, colours and results: work.ts. The project pages: cases.ts. */
export type Project = { id: string; name: string; line: string; links: [string, string][] };

export const projects: Record<'retino' | 'ifdcs' | 'anomaly' | 'curio' | 'rail' | 'casefile', Project> = {
  retino: {
    id: 'retinoxai', name: 'RetinoXAI', line: 'Grades diabetic eye disease and marks the lesions behind each grade',
    links: [['Open the demo', 'https://frontend-three-gamma-6qdun8scss.vercel.app/'], ['Read the code', 'https://github.com/SarveshJr/RetinoXAI']],
  },
  ifdcs: {
    id: 'ifdcs', name: 'IFDCS', line: 'Picks out factory fires from satellite heat readings',
    links: [['Open the demo', 'https://frontend-steel-alpha-73.vercel.app/']],
  },
  anomaly: {
    id: 'anomaly-intelligence', name: 'Anomaly Intelligence', line: 'Finds the bad cell in a thousand-row workbook',
    links: [['Open the app', 'https://hs-assit-ai2.vercel.app/'], ['Read the code', 'https://github.com/adarsh27062005-prog/HS-Assit-AI']],
  },
  curio: {
    id: 'curio', name: 'Curio', line: 'Type a topic and get a platform game that teaches it',
    links: [['Play Curio', 'https://project-curio-lemon.vercel.app'], ['Read the code', 'https://github.com/rohitsd777-creator/LLMao']],
  },
  rail: {
    id: 'signalfailure', name: 'SignalFailure', line: 'Traces a railway pileup back to the decision that caused it',
    links: [['Read the code', 'https://github.com/aadithya12ctrl/railways']],
  },
  casefile: {
    id: 'casefile-ai', name: 'CaseFile AI', line: 'Scores a suspicious email or file and writes up the case',
    links: [['Read the code', 'https://github.com/Harinitech01-sys/caffeine_coders']],
  },
};

/** The nine checks in Anomaly Intelligence: tab name, sheet, cell, what it reports, value in the cell. The rows are invented. */
export const checks = [
  ['Blank cells', 'Order_line_item', 'H44', 'H44 is empty, and this column may never be blank.', ''],
  ['Points total', 'Order_line_item', 'J49', 'J49 says 1,240 points. The transaction history adds up to 1,420.', '1240'],
  ['Step code', 'Order_line_item', 'G41', 'G41 reads “shpd”. Only post, cncl and open are valid.', 'shpd'],
  ['Points left', 'Order_line_item', 'K46', 'K46 leaves 300 points to redeem. The ledger says none are left.', '300'],
  ['Business unit', 'Order_line_item', 'F47', 'F47 is blank, but the order is posted. Posted orders need a business unit.', ''],
  ['Dormant accounts', 'Loyalty_Account', 'I43', 'I43 is a non-earning record on an account that is still active.', 'NON_EARN'],
  ['Null dates', 'Order_line_item', 'L50', 'L50 has no transaction date, so it goes into the NULL count.', 'NULL'],
  ['Row counts', 'Transaction_History', 'M42', 'The scheduler sent 1,118 rows. The output holds 1,117.', '1117'],
  ['Run date', 'Order_line_item', 'M45', 'M45 is dated two days ago. The run date should be yesterday.', '2026-06-03'],
];
