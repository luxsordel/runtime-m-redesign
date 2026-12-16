// Illustrative exploded view, independent of any customer's production drawings.
const iso = 'matrix(.96 .38 -.84 .44 0 0)';
const project = (x, y) => [x * .96 - y * .84, x * .38 + y * .44];
const corners = [[-176, -101], [176, -101], [-176, 101], [176, 101]];
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const group = (x, y, content) => `<g transform="translate(${x} ${y})">${content}</g>`;
const face = (z, content) => group(0, z, `<g transform="${iso}">${content}</g>`);
const ring = (radius, fill = 'none') => `<circle r="${radius}" fill="${fill}"/>`;
const plate = (x, y, r, color) =>
  `<rect x="-${x}" y="-${y}" width="${x * 2}" height="${y * 2}" rx="${r}" fill="${color}"/>`;
const boltPattern = content => corners.map(([u, v]) => group(...project(u, v), content)).join('');

// Trace the visible half of the rounded rectangle to join the two projected faces.
function perimeter() {
  const radius = 24;
  const points = [];
  for (const [x, y, angle, end] of [[-181, 106, 140, 90], [181, 106, 90, 0], [181, -106, 0, -40]]) {
    for (let a = angle; a >= end; a -= 10) {
      const t = a * Math.PI / 180;
      points.push(project(x + radius * Math.cos(t), y + radius * Math.sin(t)));
    }
  }
  return points;
}

function housing(depth) {
  const points = perimeter();
  const projected = (path, z) => path.map(([x, y]) => `${x.toFixed(1)} ${(y + z).toFixed(1)}`).join(' ');
  const edge = projected(points, 0);
  return `<polygon points="${edge} ${projected(points.reverse(), depth)}" fill="#143eaa"/>
    <g fill="none" stroke-opacity=".6" stroke-width=".8">
      ${group(0, depth - 4, `<polyline points="${edge}"/>`)}
      ${group(0, 4, `<polyline points="${edge}"/>`)}
      ${[[-181, 130], [181, 130], [205, 106], [205, -106]].map(([x, y]) =>
        group(...project(x, y), `<path d="M0 0v${depth}"/>`)).join('')}
    </g>
    ${face(0, plate(205, 130, 24, 'url(#bp-surface)') + plate(201, 126, 20, 'none'))}`;
}

function flange(radius, height) {
  const w = radius * Math.hypot(.96, .84);
  return `${face(0, ring(radius, '#1a4aba'))}
    <path d="M${-w} 0v${-height}H${w}V0" fill="#1a4aba"/>
    ${face(-height, ring(radius, '#3566cf') + ring(radius - 4))}`;
}

function mountingHoles() {
  return boltPattern(face(0, ring(15) + ring(11, '#0f3aa0') + ring(7)));
}

function base() {
  const port = `${ring(23, '#2253be')}${ring(20)}${ring(15, '#0a318f')}${ring(12)}
    <path d="M-27 0h54M0 -27v54" stroke-width=".7" stroke-dasharray="8 3 2 3"/>`;
  const front = `<g transform="matrix(.96 .38 0 1 -109.2 89)">
    ${[-136, -72, -8].map(x => group(x, 0, port)).join('')}
    ${repeat(9, i => group(45 + i * 13, 0, plate(3, 17, 3, '#103a9d')))}
  </g>`;
  const end = `<g transform="matrix(-.84 .44 0 1 196.8 110)">
    ${[-76, 76].map(x => group(x, 0, ring(11) + ring(8, '#092f8a'))).join('')}
    ${plate(47, 19, 9, '#1c4cb5')}${plate(43, 15, 6, '#103a9d')}
    ${[-28, 0, 28].map(x => group(x, 0, ring(8) + ring(5))).join('')}
  </g>`;
  const pocket = plate(156, 95, 29, '#1946ad');
  return `${housing(64)}${front}${end}
    ${face(0, plate(164, 103, 37, 'none') + pocket)}
    <g clip-path="url(#bp-well)">
      ${face(32, plate(156, 95, 29, '#285ac4') + plate(151, 90, 24, 'none'))}
      ${[-118, 118].map(x => group(...project(x, 0),
        face(32, plate(18, 55, 18, '#143da0') + plate(14, 51, 14, 'none')))).join('')}
      ${group(0, 32, flange(76, 25) + face(-25, ring(56) + ring(52, '#113aa2') + ring(41)))}
    </g>
    ${mountingHoles()}`;
}

function cover() {
  const grooves = [-1, 1].map(side => group(132 * side, 0, `
    ${plate(29, 72, 18, '#1c4db3')}${plate(25, 68, 15, 'none')}
    ${repeat(4, i => group(0, -42 + i * 28, plate(15, 6, 6, '#113aa2')))}`)).join('');
  const drillings = repeat(8, i => `<g transform="rotate(${i * 45 + 22.5}) translate(75 0)">
    ${ring(8)}${ring(5, '#0b3398')}</g>`);
  return `${housing(21)}${mountingHoles()}${face(0, grooves + ring(97))}
    ${flange(90, 12)}
    ${face(-12, drillings + ring(64) + ring(60))}
    ${group(0, -12, flange(57, 14))}
    ${face(-26, ring(43) + ring(39, '#103aa4'))}
    <g clip-path="url(#bp-bore)">${face(-11, ring(39) + ring(35))}${face(-5, ring(35))}</g>`;
}

function screws() {
  return boltPattern(`<g clip-path="url(#bp-thread)">
    <g class="fasteners">
      <path d="M-6 0v37l2 3h8l2-3V0" fill="#1b49af"/>
      ${repeat(9, j => `<path d="M-6 ${11 + 3 * j}q4 4 12 1" stroke-width=".85"/>`)}
      ${flange(11, 13)}
      ${face(-13, '<path d="M-6 0l3-5h6l3 5-3 5h-6Z" fill="#092f91"/>')}
    </g>
  </g>`);
}

export function blueprint() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" fill="none"
    stroke="#effaff" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round"
    role="img" aria-label="Схематичный чертёж фрезерованного корпуса, крышки и крепежа">
    <defs>
      <linearGradient id="bp-surface" x1="0" x2="1" y1="0" y2="1">
        <stop stop-color="#2855bc"/><stop offset="1" stop-color="#4377da"/>
      </linearGradient>
      <clipPath id="bp-well"><rect transform="${iso}" x="-156" y="-95" width="312" height="190" rx="29"/></clipPath>
      <clipPath id="bp-bore"><circle transform="translate(0 -26) ${iso}" r="39"/></clipPath>
      <clipPath id="bp-thread"><rect x="-20" y="-35" width="40" height="111"/></clipPath>
      <marker id="bp-arrow" viewBox="0 0 12 6" refX="12" refY="3" markerWidth="12" markerHeight="6"
        orient="auto-start-reverse"><path d="M0 0L12 3 0 6Z" fill="#effaff" stroke="none"/></marker>
    </defs>
    <g transform="translate(400 212) scale(.97)">
      <g class="assembly">
        <g class="guides" stroke-width=".95" stroke-opacity=".72">
          <path d="M-377 -55L328 224M-347 182L300 -157M-367 65L361 353M-365 405L369 21"
            stroke-dasharray="25 6 3 6"/>
          <path d="M-293 192l-68 -27M-293 256l-68 -27M-350 159v87
            M-292 -30l63-51h-124M273 11l69 -29h42M280 262l61 26h41"/>
          <path d="M-353 -81h51M342 -18h42M341 288h41" stroke-width="2.6"/>
          <path d="M-283 -32l-88 46M88 135l-69 36M87 413l59 23M294 305l70 28"/>
          <g marker-start="url(#bp-arrow)" marker-end="url(#bp-arrow)">
            <path d="M-350 169v64"/><path d="M-366 11L27 167"/><path d="M131 430l219-103"/>
          </g>
        </g>
        ${group(0, 214, base())}
        <g class="guides" stroke-width="1.05" stroke-dasharray="16 5 2 5" stroke-opacity=".85">
          ${boltPattern('<path d="M0 -94V220"/>')}
          <path d="M0 -183V252"/>
        </g>
        <g class="lid">
          ${cover()}
          <path d="M-152 -86L152 34M-130 42L130 -94M0 -99V52"
            stroke-width=".95" stroke-opacity=".85" stroke-dasharray="22 5 2 5"/>
          ${group(0, -70, screws())}
        </g>
      </g>
    </g>
  </svg>`;
}
