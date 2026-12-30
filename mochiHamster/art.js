const coats = {gold: 'gold.webp', gray: 'gray.webp', cream: 'cream.webp'}
const photos = {}
for (const [coat, src] of Object.entries(coats)) {
  const photo = new Image()
  photo.className = 'ham ' + coat
  photo.alt = ''
  photo.src = src
  photos[coat] = photo
}

function hamster(coat = 'gold', side = 0) {
  const image = photos[coat].cloneNode()
  const facing = coat === 'gray' ? -1 : 1
  if (side === facing) image.classList.add('flip')
  return image
}

// Uneven rows of individual steamed grains show through until the rice binds.
function riceGrains() {
  let grains = ''
  for (let row = 0; row < 10; row++) {
    for (let column = 0; column < 14; column++) {
      const n = row * 14 + column
      const x = 57 + 23 * column + (row % 2) * 11 + 3 * Math.sin(n * 4)
      const y = 42 + 13 * row + 3 * Math.cos(n * 19)
      const angle = Math.sin(n * 13) * 40
      grains += `<ellipse cx="${x}" cy="${y}" rx="12" ry="7.5" transform="rotate(${angle} ${x} ${y})"/>`
    }
  }
  return grains
}

// Interpolate the actual contour from a low irregular heap to a smooth, round ball.
// The bottom stays inside the pot while the shoulders pull in and the center rises.
function shapeMochi(progress) {
  const t = progress
  const roughness = (1 - t) ** 1.6
  const width = 150 - 43 * t
  const height = 49 + 53 * t
  const wrap = .4 * t
  const center = 125 - height * Math.sin(wrap)
  const points = []
  for (let i = 0; i <= 48; i++) {
    const a = (Math.PI + 2*wrap) * i / 48 - wrap
    const x = 210 - width * Math.cos(a)
    const bumps = 12 * Math.sin(5*a) + 10 * Math.cos(8*a) + 6 * Math.sin(17*a) + 5 * Math.cos(33*a)
    const y = center - height * Math.sin(a) - roughness * bumps * Math.sin(Math.PI * i / 48)
    points.push([x, y])
  }
  let d = 'M' + points[0]
  for (let i = 1; i < points.length; i++) {
    const [x,y] = points[i]
    const [u,v] = points[i-1]
    d += `Q${u} ${v} ${(x+u)/2} ${(y+v)/2}`
  }
  const bottom = 169 + 8*t
  const bend = width * Math.cos(wrap) - 21*t
  d += `Q${points[48]} ${points[48]} C${210+bend} ${bottom} ${210-bend} ${bottom} ${points[0]}Z`
  document.getElementById('doughShape').setAttribute('d',d)
  document.getElementById('grains').style.opacity = Math.max(0,1 - t * 1.65)
  const face = document.querySelector('.mochi-face')
  face.setAttribute('transform',`translate(210 ${123 - 42*t}) scale(${.69+.22*t}) translate(-210 -107)`)
  face.style.opacity = Math.min(1,Math.max(0,(t-.16)*5))
  const shine = document.getElementById('shine')
  shine.setAttribute('transform',`translate(210 ${center-height})`)
  shine.style.opacity = t
}

function spark() {
  return '<svg class="spark" viewBox="0 0 44 58" aria-hidden="true"><path d="M22 3Q24 24 41 29Q24 32 22 55Q19 33 3 29Q19 24 22 3Z" stroke-linejoin="round" stroke="#da8026" stroke-width="4" fill="#ffdf4b"/></svg>'
}

function machine() {
  return `<svg viewBox="0 0 420 340" id="cooker" stroke="#653821" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="shell"><stop stop-color="#ffd29e"/><stop offset=".12" stop-color="#ffefc9"/><stop offset=".32" stop-color="#fff7dd"/><stop offset=".73" stop-color="#fff2d2"/><stop offset="1" stop-color="#ffbd80"/></linearGradient>
      <radialGradient id="dough" cx=".42" cy=".32" r=".68"><stop offset=".16" stop-color="#fffefa"/><stop offset=".7" stop-color="#fff6e7"/><stop offset=".92" stop-color="#ffe3c4"/><stop offset="1" stop-color="#f5c996"/></radialGradient>
      <linearGradient id="red"><stop stop-color="#d94028"/><stop offset=".2" stop-color="#ff7151"/><stop offset=".54" stop-color="#ff6041"/><stop offset="1" stop-color="#d63a26"/></linearGradient>
      <path id="base" d="M34 132L39 252Q40 286 75 296Q198 330 345 296Q380 286 381 252L386 132Z"/>
      <g id="floret" fill="#ff9269" stroke="none">
       <ellipse cy="-10" rx="7" ry="9"/><ellipse cy="-10" rx="7" ry="9" transform="rotate(72)"/><ellipse cy="-10" rx="7" ry="9" transform="rotate(144)"/><ellipse cy="-10" rx="7" ry="9" transform="rotate(216)"/><ellipse cy="-10" rx="7" ry="9" transform="rotate(288)"/><circle r="4" fill="#fff6c5"/>
      </g>
    </defs>
    <path d="M69 275V303Q69 313 79 313L105 316Q115 317 115 307V285M351 275V303Q351 313 341 313L315 316Q305 317 305 307V285" fill="#a96745"/>
    <path d="M43 165H14Q5 165 5 176L7 195Q7 205 18 205H46M377 165H406Q415 165 415 176L413 195Q413 205 402 205H374" fill="url(#red)"/>
    <path d="M14 176H33M390 176H405" stroke="#ffa17a" stroke-width="5"/>
    <use href="#base" fill="url(#shell)"/>
    <path d="M37 155Q43 200 210 205Q375 202 383 153L385 129H35Z" fill="#f3ab63" opacity=".48" stroke="none"/>
    <path d="M39 241Q41 276 209 280Q375 276 381 241L381 261Q377 288 345 296Q198 330 75 296Q40 287 39 254Z" fill="url(#red)" stroke-width="5"/>
    <path d="M76 285Q109 294 143 296M159 298h9" stroke="#ffac81" stroke-width="5"/>
    <use href="#base"/>
    <path d="M57 190v29m0 10v4" stroke="#fffdf0" stroke-width="8"/>
    <use href="#floret" transform="translate(105 234) rotate(-16)"/><use href="#floret" transform="translate(315 234) rotate(16)"/>
    <rect x="142" y="217" width="136" height="49" rx="24" fill="#ffc483" stroke="#e79d5d" stroke-width="4"/>
    <rect x="143" y="211" width="134" height="49" rx="24" fill="#ffdc9b" stroke-width="5"/>
    <circle id="lamp" cx="173" cy="236" r="11" fill="#b5d965" stroke-width="4.5"/>
    <circle cx="170" cy="232" r="3" fill="white" stroke="none"/>
    <rect x="199" y="222" width="61" height="27" rx="13" fill="#df432b" stroke-width="4.5"/>
    <rect x="202" y="224" width="55" height="17" rx="9" fill="#ff7451" stroke="none"/>
    <path d="M214 230h17" stroke="#ffc59d" stroke-width="4"/>
    <path d="M27 118V138C27 211 393 211 393 138V118Z" fill="url(#red)"/>
    <ellipse cx="210" cy="118" rx="183" ry="55" fill="#fff0ca"/>
    <ellipse cx="210" cy="119" rx="158" ry="40" fill="#94624c"/>
    <path d="M55 124C84 80 338 80 365 124" stroke="#714132" stroke-width="7"/>
    <g id="mochi">
      <path id="doughShape" fill="url(#dough)" stroke-width="5.5"/>
      <clipPath id="riceClip"><use href="#doughShape"/></clipPath>
      <g clip-path="url(#riceClip)">
        <g id="grains" stroke="#e8c99d" fill="#fffcf0" stroke-width="2.1">${riceGrains()}</g>
        <path id="shine" d="M-67 53Q-58 30 -35 21M-20 16l3 -1" stroke="white" stroke-width="11"/>
      </g>
      <g class="mochi-face">
        <ellipse cx="145" cy="115" rx="16" ry="8" fill="#ffbaaa" stroke="none"/><ellipse cx="275" cy="115" rx="16" ry="8" fill="#ffbaaa" stroke="none"/>
        <g class="blink" fill="#523021" stroke="none"><ellipse cx="167" cy="101" rx="6.6" ry="9"/><ellipse cx="253" cy="101" rx="6.6" ry="9"/></g>
        <path d="M198 110q12 15 24 0" stroke-width="5"/>
      </g>
    </g>
    <path d="M58 132C91 169 329 169 362 132" stroke-width="6"/>
    <path d="M64 166Q95 177 132 179m14 2h5" stroke="#ffb089" stroke-width="4.5"/>
  </svg>`
}
