// Line art is illustrative and carries no manufacturing dimensions.
const path = d => `<path d="${d}"/>`;
const marks = [
  'M1 3h23a11 11 0 0 1 4 21l9 11H25L11 17h13a3 3 0 0 0 0-6H1zM1 15l8 10v10H1z',
  'M0 33 12 4h7L7 33zm11 0L23 4h7L18 33zm11 0L34 4h4L27 33z',
  'M18 0 35 9.5V28L18 37 1 28V9.5zm0 6L7 12l11 6 11-6zm-12 11v8l9 5v-8zm24 0-9 5v8l9-5z',
  'M2 32h5V6H2V4h18c17 0 17 17 2 19l9 9h5v2H25L14 21h4c10 0 11-15 0-15h-4v26h5v2H2z',
  'M1 2h36v34H1zm5 6v22h6V15h12v3h-8v5h5l5 7h7l-6-8 3-3V8z',
  'M1 3h36L23 17H1zm0 18h16L4 35H1zm20 0h9l7 14H11z',
  'M0 18C0-3 34-6 36 15H23a6 6 0 1 0-6 10v11A18 18 0 0 1 0 18zm21 1h15v16H21z',
  'M18 0 36 10v17L18 37 0 27V10zm0 7L6 14v9l12 7 12-7v-9zm0 4 8 5v5l-8 5-8-5v-5z',
  'M0 2h36v34H0zm7 7v20h6v-6h5l4 6h7l-5-7 5-5V9zm6 5h10v4H13z',
  'M0 16h6A13 13 0 0 1 16 6V0h5v6a13 13 0 0 1 10 10h6v5h-6A13 13 0 0 1 21 31v6h-5v-6A13 13 0 0 1 6 21H0zm11 2.5a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0'
];
export const logo = n => `<svg aria-hidden="true" viewBox="0 0 38 38" fill="currentColor" fill-rule="evenodd">${path(marks[n-1])}</svg>`;
const symbols = {
  arrow:'M4 12h16m-6-6 6 6-6 6', up:'M6 17 18 5M6 5h12v12',
  close:'m5 5 14 14m0-14L5 19', menu:'M2 6h20M2 12h20M2 18h20',
  plus:'M4 12h16M12 4v16', zoom:'M14 4h6v6M4 14v6h6M20 4l-6 6m-4 4-6 6',
  back:'M20 12H4m6-6-6 6 6 6', down:'m5 9 7 7 7-7',
  cube:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',
  top:'M12 2a10 10 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0',
  side:'M2 9h20v9H2zM6 9V6h12v3M2 15h20',
  pin:'M19 10q0 4-7 12-7-8-7-12a7 7 0 0 1 14 0M12 7a3 3 0 1 0 .01 0'
};
export const icon = name => `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path(symbols[name])}</svg>`;
const operations = [
  'M15 3h18v6H15zM18 9v8h12V9M21 17v14l6 2V17m-6 3 6 3m-6 2 6 3M5 25h11v12h17V25h10v18H5z',
  'm24 3 19 10v21L24 45 5 34V13zM5 13l19 11 19-11M24 24v21M14 8l19 11v10l-9 5m-10-15 10-6',
  'm6 37 17-17a13 13 0 0 1 15-16L29 13l6 6 9-9a13 13 0 0 1-16 15L11 42a4 4 0 0 1-5-5zM10 38l1-1',
  'M13 3h22v8H13zM16 11l4 9h8l4-9M24 20v16M4 38h16m8 0h16M5 44h38M8 26l9 6m-2-9 4 5m20-2-8 6m1-9-4 5'
];
export const lineArt = i => `<svg aria-hidden="true" class="art" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${path(operations[i])}</svg>`;

export function drawing() {
  const circles = (...radii) => radii.map(r=>`<circle r="${r}"/>`).join('');
  const repeat = (count,shape) => Array.from({length:count},(_,i)=>
    `<g transform="rotate(${i*360/count})">${shape}</g>`).join('');
  return `<svg class="plan" viewBox="-242 -162 484 324" fill="none" stroke="currentColor" stroke-width="1.5" role="img" aria-label="Условный чертёж фланца, вид спереди">
    ${circles(141,137,129,91,84,76,71,63,51,48)}
    <g stroke-width=".75" stroke-dasharray="14 3 2 3">${circles(111)}<path d="M-180 0H180M0-160V160"/></g>
    ${repeat(10,`<g transform="translate(0 -111)">${circles(14,11,7)}<path stroke-width=".7" d="M-18 0h36M0-18v36"/></g>
      <g transform="rotate(18) translate(0 -111)">${circles(5,3)}</g>`)}
    <g stroke-width=".7">${repeat(72,'<path d="M0-141v-4"/>')}
    <path d="M-15-141H-192M-15 141H-192M-182-141v282M97-100l45-45h67M84 84l57 57h68M45-21l112-37h66M-112-100l-36-16h-76"/>
    </g><path stroke-width="3" d="M-186-137l8-8m-8 290 8-8M185-145h24M185 141h24"/>
    <g fill="#e24d18" stroke="none"><circle cx="97" cy="-100" r="4"/><circle cx="84" cy="84" r="4"/><circle cx="45" cy="-21" r="4"/></g>
  </svg>`;
}
