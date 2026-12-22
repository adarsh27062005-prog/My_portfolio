/** The two internships, as the résumé and the certificates state them. `pic` is drawn in covers/more.ts, `cert` is the scan in public/certs. */
export const jobs = [
  { y: '2026', pic: 'apps', when: '11 May to 12 June 2026', role: 'Data analyst intern', at: 'Connected Value Health Solutions, Coimbatore',
    text: 'I built three AI apps in Python on Groq’s models: agents that work together, search over the company’s own documents, and document analysis. One of them, Anomaly Intelligence, checks the daily workbook of the Henry Schein support team.',
    nums: [['3', 'AI apps'], ['80%', 'less checking by hand for that client']], link: ['See Anomaly Intelligence', '#anomaly-intelligence'], cert: 'valuehealth' },
  { y: '2024', pic: 'cit', when: '28 June to 13 July 2024', role: 'Data science intern', at: 'Coimbatore Institute of Technology',
    text: 'I took three industrial data sets from raw files to findings with Python and SQL, then built Tableau dashboards that track their key figures and trends.',
    nums: [['3', 'industrial data sets'], ['30%', 'more efficient data preparation']], cert: 'cit' },
] as const;
