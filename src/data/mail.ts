/** The phishing mail on the CaseFile AI page. [phrase, weight]: positive pushes toward "phishing". Text and weights are invented for this site. */
type Part = readonly [string, number];
export const subject: readonly Part[] = [['URGENT:', 1.5], ['your account', .4], ['will be suspended', 1.7]];
export const body: readonly (readonly Part[])[] = [
  [['Dear customer,', .7], ['we noticed', 0], ['unusual activity', .9], ['on your mailbox.', 0]],
  [['Verify your password', 1.8], ['within 24 hours', 1.3], ['at the link below', .9], ['or you will lose access!!!', 1.2]],
  [['Minutes from Tuesday’s meeting', -1.1], ['are attached', -.4], ['as you asked.', -.7]],
  [['Thanks,', -.4], ['the IT desk', -.3]],
];
/** The part that tries to scare you, as plain text. */
export const bait = [subject, ...body.slice(0, 2)].map(l => l.map(p => p[0]).join(' '));
