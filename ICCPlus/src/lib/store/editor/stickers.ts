// Drawings one builds a frame of (pieces.ts): stickers, corner pieces, patterns. Each is 40 x 40 and has no color of its own.
// `body` is the silhouette: painted in the color of the sticker, and once more below it, wider, as its edge. `top` lies over it.
export type Art = { body: string; top?: string; /** Lines, not areas. */ isLine?: boolean; group: 'Cute' | 'Nature' | 'Magic' | 'Hard' | 'Corners' };

const f = (n: number) => +n.toFixed(1);
const star = (points: number, inner: number, turn = -90) => `<path d="M${Array.from({ length: points * 2 }, (_, i) => { const r = i % 2 ? inner : 17, a = (turn + i * 180 / points) * Math.PI / 180; return `${f(20 + r * Math.cos(a))} ${f(20 + r * Math.sin(a))}`; }).join('L')}Z"/>`;
const ring = (n: number, away: number, r: number, turn = -90) => Array.from({ length: n }, (_, i) => { const a = (turn + i * 360 / n) * Math.PI / 180; return `<circle cx="${f(20 + away * Math.cos(a))}" cy="${f(20 + away * Math.sin(a))}" r="${r}"/>`; }).join('');
const HEART = 'M20 35C4 23 2 14 8 8C13 4 18 7 20 12C22 7 27 4 32 8C38 14 36 23 20 35Z';
const SHINE = '<path d="M8 17Q8 11 13 10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/><circle cx="9.500" cy="21.500" r="1.500" fill="#fff" opacity=".85"/>';

export const ARTS: Record<string, Art> = {
    heart: { group: 'Cute', body: `<path d="${HEART}"/>` },
    'shiny heart': { group: 'Cute', body: `<path d="${HEART}"/>`, top: SHINE },
    'leopard heart': { group: 'Cute', body: `<path d="${HEART}"/>`, top: '<g fill="none" stroke="{dark}" stroke-width="2.200" stroke-linecap="round"><path d="M10 13Q12 10 15 12M9 17Q11 19 14 17M25 10Q28 9 30 12M29 16Q26 17 25 14M18 19Q21 17 23 20M17 23Q19 26 22 24M29 21Q27 24 25 25M12 23L14 25"/></g>' },
    'heart line': { group: 'Cute', isLine: true, body: `<path d="${HEART}"/>` },
    bow: { group: 'Cute', body: '<path d="M18 22L10 36L16 33L20 26L24 33L30 36L22 22Z"/><path d="M20 19C14 8 5 6 4 11C3 16 3 21 5 26C8 30 15 27 20 21C25 27 32 30 35 26C37 21 37 16 36 11C35 6 26 8 20 19Z"/>', top: '<path d="M9 13L15 18M9 23L15 21M31 13L25 18M31 23L25 21" stroke="{dark}" stroke-width="1.600" stroke-linecap="round" opacity=".5"/><rect x="16" y="15" width="8" height="10" rx="3.500" fill="{light}"/>' },
    star: { group: 'Cute', body: star(5, 8) },
    'shiny star': { group: 'Cute', body: star(5, 9), top: '<path d="M13 18L18 17L19.500 12" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>' },
    sparkle: { group: 'Cute', body: '<path d="M20 2Q22 18 38 20Q22 22 20 38Q18 22 2 20Q18 18 20 2Z"/>' },
    sparkles: { group: 'Cute', body: '<path d="M15 6Q17 20 30 22Q17 24 15 38Q13 24 1 22Q13 20 15 6ZM31 1Q32 8 39 9Q32 10 31 17Q30 10 23 9Q30 8 31 1ZM33 26Q34 30 38 31Q34 32 33 36Q32 32 28 31Q32 30 33 26Z"/>' },
    pearl: { group: 'Cute', body: '<circle cx="20" cy="20" r="14"/>', top: '<circle cx="15" cy="14" r="4" fill="#fff" opacity=".8"/>' },
    paw: { group: 'Cute', body: '<path d="M20 19C27 19 32 26 30 31C28 35 24 32 20 32C16 32 12 35 10 31C8 26 13 19 20 19Z"/><ellipse cx="7" cy="18" rx="4" ry="5"/><ellipse cx="15" cy="10" rx="4" ry="5.500"/><ellipse cx="25" cy="10" rx="4" ry="5.500"/><ellipse cx="33" cy="18" rx="4" ry="5"/>' },
    cherry: { group: 'Cute', body: '<circle cx="11" cy="29" r="7.500"/><circle cx="28" cy="30" r="7.500"/>', top: '<path d="M12 23Q14 10 27 5M28 23Q30 12 27 5" fill="none" stroke="{dark}" stroke-width="2"/><path d="M27 5Q37 3 38 11Q29 13 27 5Z" fill="{light}"/><circle cx="8.500" cy="26.500" r="2" fill="#fff" opacity=".8"/><circle cx="25.500" cy="27.500" r="2" fill="#fff" opacity=".8"/>' },
    lips: { group: 'Cute', body: '<path d="M3 19C9 12 14 9 17 10L20 12L23 10C26 9 31 12 37 19C31 28 26 31 20 31C14 31 9 28 3 19Z"/>', top: '<path d="M4 19Q12 18 20 20Q28 18 36 19" fill="none" stroke="{dark}" stroke-width="2"/><path d="M14 25Q20 27 26 25" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>' },
    cloud: { group: 'Cute', body: '<path d="M10 31A8 8 0 0 1 9 15A11 11 0 0 1 29 12A9.500 9.500 0 0 1 31 31Z"/>' },
    flower: { group: 'Nature', body: ring(5, 10, 7.5), top: '<circle cx="20" cy="20" r="5.500" fill="{light}"/>' },
    rose: { group: 'Nature', body: '<path d="M20 5C30 4 36 12 34 21C32 31 25 35 20 35C15 35 8 31 6 21C4 12 10 4 20 5Z"/>', top: '<path d="M12 15C16 9 25 9 28 15C30 21 24 26 19 24C15 22 16 16 20 16C23 16 24 19 22 20M8 20C10 28 18 31 26 28M33 18C33 23 31 26 28 28" fill="none" stroke="{dark}" stroke-width="2" stroke-linecap="round"/>' },
    leaf: { group: 'Nature', body: '<path d="M6 34C3 16 15 5 36 4C37 25 25 38 6 34Z"/>', top: '<path d="M8 32Q18 20 29 11M16 23L15 14M22 17L30 18" fill="none" stroke="{dark}" stroke-width="1.800" stroke-linecap="round"/>' },
    butterfly: { group: 'Nature', body: '<path d="M20 15C16 5 5 3 3 9C2 16 8 21 13 21C7 22 7 32 13 34C17 34 19 28 20 24C21 28 23 34 27 34C33 32 33 22 27 21C32 21 38 16 37 9C35 3 24 5 20 15Z"/>', top: '<path d="M20 14V27M20 14L16 8M20 14L24 8" stroke="{dark}" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="11" r="2.500" fill="{light}"/><circle cx="31" cy="11" r="2.500" fill="{light}"/>' },
    snowflake: { group: 'Nature', isLine: true, body: '<path d="M20 3V37M5.300 11.500L34.700 28.500M5.300 28.500L34.700 11.500M15 6L20 11L25 6M15 34L20 29L25 34M5 17L12 15L10 8M35 23L28 25L30 32M5 23L12 25L10 32M35 17L28 15L30 8"/>' },
    drop: { group: 'Nature', body: '<path d="M20 3C28 15 32 20 32 26A12 12 0 0 1 8 26C8 20 12 15 20 3Z"/>', top: '<path d="M13 26Q13 32 19 33" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".7"/>' },
    moon: { group: 'Magic', body: '<path d="M27 5A16 16 0 1 0 36 27A13 13 0 0 1 27 5Z"/>' },
    gem: { group: 'Magic', body: '<path d="M20 2L36 20L20 38L4 20Z"/>', top: '<path d="M20 9L29 20L20 31L11 20Z" fill="{light}"/>' },
    'cut gem': { group: 'Magic', body: '<path d="M10 7H30L38 17L20 36L2 17Z"/>', top: '<path d="M2 17H38M10 7L14 17L20 36L26 17L30 7M14 17L20 7L26 17" fill="none" stroke="{dark}" stroke-width="1.600" stroke-linejoin="round"/>' },
    crown: { group: 'Magic', body: '<path d="M5 33L3 12L13 20L20 6L27 20L37 12L35 33Z"/>', top: '<path d="M6 28H34" stroke="{dark}" stroke-width="2"/><circle cx="20" cy="22" r="2.500" fill="{light}"/>' },
    rune: { group: 'Magic', body: '<circle cx="20" cy="20" r="16"/>', top: '<path d="M20 9V31M20 13L28 20L20 24M20 17L12 11" fill="none" stroke="{light}" stroke-width="3"/>' },
    eye: { group: 'Magic', body: '<path d="M2 20Q20 2 38 20Q20 38 2 20Z"/>', top: '<circle cx="20" cy="20" r="7" fill="{dark}"/><ellipse cx="20" cy="20" rx="2" ry="6" fill="{light}"/>' },
    flame: { group: 'Magic', body: '<path d="M20 2C24 11 33 15 32 25C31 33 26 37 20 37C14 37 8 33 8 25C8 19 13 17 14 11C17 14 18 16 18 20C21 15 21 9 20 2Z"/>', top: '<path d="M20 22C24 27 26 28 25 32C24 35 22 36 20 36C17 36 15 34 15 31C15 28 19 27 20 22Z" fill="{light}"/>' },
    fan: { group: 'Magic', isLine: true, body: '<path d="M20 30A14 14 0 0 1 34 16M20 30A14 14 0 0 0 6 16M20 30V8M20 30L12 11M20 30L28 11"/>' },
    skull: { group: 'Hard', body: '<path d="M20 3C30 3 36 10 35 19C35 24 32 26 30 28V35H10V28C8 26 5 24 5 19C4 10 10 3 20 3Z"/>', top: '<path d="M9 19Q13 14 17 19Q16 25 12 24Q9 23 9 19ZM31 19Q27 14 23 19Q24 25 28 24Q31 23 31 19ZM20 24L17 29H23ZM16 31V35M20 31V35M24 31V35" fill="{dark}" stroke="{dark}" stroke-width="1"/>' },
    bolt: { group: 'Hard', body: '<path d="M24 2L7 23H18L14 38L33 16H22Z"/>' },
    spikes: { group: 'Hard', body: star(4, 5, 0) },
    blade: { group: 'Hard', body: '<path d="M20 1L24 10V25H32V29H22V38H18V29H8V25H16V10Z"/>' },
    cross: { group: 'Hard', body: '<path d="M17 2H23L22 13L33 12V18L22 17L23 38H17L18 17L7 18V12L18 13Z"/>' },
    gear: { group: 'Hard', body: `<path fill-rule="evenodd" d="M17 2H23L24 7L28 9L32 6L36 10L33 14L34 18L39 19V24L34 25L32 29L35 33L31 37L27 34L23 35L22 40H17L16 35L12 33L8 36L4 32L7 28L5 24L1 23V18L6 17L8 13L5 9L9 5L13 8L16 7ZM20 13A8 8 0 1 0 20 29A8 8 0 1 0 20 13Z"/>` },
    chevrons: { group: 'Hard', body: '<path d="M3 6H11L21 20L11 34H3L13 20ZM19 6H27L37 20L27 34H19L29 20Z"/>' },
    // The corner pieces are drawn for the upper left corner, its edges at 6; the others mirror them.
    curl: { group: 'Corners', isLine: true, body: '<path d="M10 12C22 5 36 9 34 19C32 25 24 24 25 19C26 16 29 16 30 18M12 10C5 22 9 36 19 34C25 32 24 24 19 25C16 26 16 29 18 30"/>', top: '<circle cx="11" cy="11" r="3" fill="{light}"/>' },
    thorns: { group: 'Corners', body: '<path d="M38 11Q24 6 14 12Q6 18 12 38Q0 22 6 12Q10 4 20 5Q30 4 38 11ZM8 14L0 8L12 7L10 0L18 6ZM28 7L34 0L34 9ZM7 28L0 34L9 34Z"/>', top: '<path d="M13 13Q26 14 28 27Q15 25 13 13Z" fill="{light}"/>' },
    horns: { group: 'Corners', body: '<path d="M0 0Q14 12 13 38Q18 20 18 18Q20 18 38 13Q12 14 0 0Z"/>' },
    bracket: { group: 'Corners', body: '<path d="M4 4H38V9H9V38H4Z"/>' },
    clamp: { group: 'Corners', body: '<path d="M4 16L16 4H38V10H19L10 19V38H4Z"/>' },
    steps: { group: 'Corners', body: '<path d="M4 4H38V8H26V14H14V26H8V38H4Z"/>' },
    lace: { group: 'Corners', body: '<path d="M4 4H38Q38 12 30 12Q29 20 21 20Q20 29 12 30Q12 38 4 38Z"/>', top: '<circle cx="29" cy="7.500" r="1.800" fill="{dark}"/><circle cx="19" cy="13" r="2" fill="{dark}"/><circle cx="13" cy="19" r="2" fill="{dark}"/><circle cx="7.500" cy="29" r="1.800" fill="{dark}"/><path d="M10 6C6 6 6 10 10 13C14 10 14 6 10 6Z" fill="{light}"/>' },
    'heart bunch': { group: 'Corners', body: '<path d="M14 30C0 20 -1 11 5 7C10 4 13 7 14 11C16 7 20 5 25 8C30 13 27 21 14 30ZM30 13C23 9 23 4 26 2.500C28 2 30 3 30 5C31 3 33 2 35 3C38 5 37 9 30 13ZM10 39C3 35 3 31 6 29.500C8 29 9 30 10 32C11 30 13 29 15 30C17 32 16 36 10 39Z"/>', top: '<path d="M5 14Q5 10 9 9" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".85"/>' },
};
