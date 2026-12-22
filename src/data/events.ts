/** Two events, with photos from each. `me` is where Adarsh stands in the team photo, in parts of its width and height: the spot the picture opens on, and the tag. */
export const events = [
  {
    id: 'genesis', t: 'Genesis’26', role: 'Ideathon coordinator', when: 'October 2026',
    text: 'I coordinated a 24-hour ideathon on campus: planning it beforehand, then keeping it running through the day and the night.',
    nums: [['24', 'hours'], ['140+', 'teams']],
    team: { ratio: [1200, 799], big: 1800, full: [1800, 1202], me: [.195, .43], tag: [.195, .545], alt: 'The organising team, eleven people on a stage with a red carpet in front of the Genesis banner' },
    side: { k: 'genesis-frame', ratio: [640, 959], full: [900, 1348], alt: 'Adarsh with two other organisers inside a large cardboard photo frame that says Genesis’26' },
  },
  {
    id: 'mela', cert: 'mela', t: 'Innovation Mela', role: 'Event coordinator', when: '12 and 13 November 2026',
    text: 'I coordinated a two-day idea pitching competition for the university’s top 40 teams, powered by Nasscom Foundation. The certificate is from thingQbator, for volunteering on both days.',
    nums: [['2', 'days'], ['40', 'teams']],
    team: { ratio: [1200, 801], big: 1200, full: [1500, 1001], me: [.462, .27], tag: [.468, .352], alt: 'The volunteers of the Innovation Mela on stage with their certificates' },
    side: { k: 'mela-hand', ratio: [640, 853], full: [1800, 1201], alt: 'Adarsh being handed a certificate on stage at the Innovation Mela' },
  },
] as const;
