/** The drawn pictures of the timeline as files, so the page fetches only the ones it is near. */
import { years } from '../../../covers/years';
export const getStaticPaths = () => Object.keys(years).map(p => ({ params: { p } }));
export const GET = ({ params }: { params: { p: string } }) => new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="800" height="500">${years[params.p]}</svg>`, { headers: { 'Content-Type': 'image/svg+xml' } });
