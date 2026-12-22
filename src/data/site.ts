/** Every fact on the site lives here. Change it here and the pages follow. */
export const me = {
  name: 'Adarsh S', email: 'adarsh27062005@gmail.com', linkedin: 'https://www.linkedin.com/in/adarsh5744', github: 'https://github.com/adarsh27062005-prog', resume: '/Adarsh_S_Resume.pdf', page: '/resume/',
  description: 'Adarsh S studies data science at Amrita Vishwa Vidyapeetham in Coimbatore and builds AI that shows its evidence: retina screening, satellite fire detection, workbook checks and railway agents.',
};
export const nav = [['Work', '#work'], ['Experience', '#experience'], ['Hackathons', '#hackathons'], ['Skills', '#tools'], ['Certificates', '#certificates'], ['Ask', '#ask'], ['Contact', '#contact']] as const;
export const hero = {
  about: 'I’m a fourth-year data science student in Coimbatore. The models and agents I build show the evidence behind an answer, so the person using it can check it.',
};
export const bio = {
  text: [
    'Five of the six projects below began at a hackathon. The sixth came out of my internship at Connected Value Health Solutions in the summer of 2026.',
    'On campus I’m on the Innovation Council. In October I helped organise Genesis’26, a 24-hour ideathon with 140+ teams.',
  ],
  facts: [
    ['Studying', 'Integrated MSc in Data Science, Amrita Vishwa Vidyapeetham, 2023 to 2028'],
    ['Based in', 'Coimbatore, Tamil Nadu'],
    ['Open to', 'Internships now, full-time work from 2028'],
  ],
};

/** For set:html. Words with a hyphen (24-hour, Runner-Up) stay on one line. */
export const keep = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/[\w’]+(?:-[\w’+]+)+/g, '<span class="nb">$&</span>');
