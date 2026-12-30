'use strict'

const $ = selector => document.querySelector(selector)
const game = $('#game')
const field = $('#field')
const dialog = $('dialog')
const duration = 30
// Each pair approaches from both sides. Shorter gaps and synchronized pairs
// alternate with staggered arrivals, with at most one target per side.
function pairedArrivals(pairs, firstGap, lastGap, delays) {
  const arrivals = []
  let time = 1
  for (let i = 0; i < pairs; i++) {
    arrivals.push(time, time + delays[i % delays.length])
    time += firstGap + (lastGap - firstGap) * i / (pairs - 2)
  }
  return arrivals
}

// Timings are in seconds. Each round speeds up from firstTravel to lastTravel.
const levels = [
  { name: '簡単', firstTravel: 4.3, lastTravel: 3.1,
    arrivals: [1.5, 5.9, 10, 13.9, 17.6, 21.1, 24.5] },
  { name: '普通', firstTravel: 3.5, lastTravel: 2.02,
    arrivals: [1, 4.2, 7, 9.5, 11.8, 13.6, 15.9, 17.5, 19.5, 21.4, 22.5, 24.3, 25.8, 27.5] },
  { name: '難しい', firstTravel: 2.4, lastTravel: 1.45,
    arrivals: [1, 3, 4.8, 6.5, 7.3, 9.2, 10.5, 12, 13.1, 14.5, 15.3, 16.9, 18, 19.4, 20.3, 21.7, 22.3, 23.8, 24.8, 26, 27.1, 28.1] },
  { name: '鬼むず', firstTravel: 1.75, lastTravel: 1.08, paired: true,
    arrivals: pairedArrivals(16, 2.18, 1.46, [.81, .54, .27, 0]) },
  { name: '超鬼むず', firstTravel: 1.28, lastTravel: .75, paired: true,
    arrivals: pairedArrivals(24, 1.49, .94, [.26, .13, 0, 0]) }
]
let level = levels[1]
const active = new Set()
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
let elapsed = 0
let rescued = 0
let wave = 0
let lastSide = 0
let lastTime = 0
let frame
let audio
let soundOn = true

for (const option of levels) {
  const button = document.createElement('button')
  button.textContent = option.name
  button.title = option.name + '（' + option.arrivals.length + '匹）'
  button.setAttribute('aria-pressed', option === level)
  button.onclick = () => {
    level = option
    for (const item of $('#levels').children) item.setAttribute('aria-pressed', item === button)
    enableAudio()
    tune([523 + 90 * levels.indexOf(level)], .08)
  }
  $('#levels').append(button)
}

$('.left').append(hamster())
$('.right').append(hamster('gray'))
$('.twinkles').innerHTML = spark().repeat(5)
$('#pot').innerHTML = machine()
$('#mini').append(hamster())
shapeMochi(1)
for (let i = 0; i < 10; i++) {
  const petal = document.createElement('i')
  petal.className = 'petal'
  petal.style.left = (i * 11 - 12) + '%'
  petal.style.animationDuration = (10 + i % 4 * 2) + 's'
  petal.style.animationDelay = -(i * 3.7) + 's'
  $('#petals').append(petal)
}

function enableAudio() {
  if (!soundOn || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume().catch(() => {})
}

function tune(notes, length = .1, volume = .08) {
  if (!soundOn || !audio) return
  notes.forEach((pitch,i) => {
    const t = audio.currentTime + i * length
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.value = pitch
    osc.type = 'sine'
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.exponentialRampToValueAtTime(volume,t + .012)
    gain.gain.exponentialRampToValueAtTime(.0001,t + length * 2)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + length * 2)
  })
}

function scene(name) {
  game.dataset.scene = name
  $('#results').hidden = name !== 'results'
  if (name === 'home') shapeMochi(1)
  $('#intro').hidden = name !== 'home'
  $('#hud').hidden = name === 'home'
  $('#help').hidden = name !== 'home'
  $('#pause').hidden = name === 'home'
}

function updateHud() {
  const percent = Math.floor(elapsed / duration * 100) + '%'
  if ($('#percent').textContent === percent) return
  shapeMochi(elapsed / duration)
  $('#percent').textContent = percent
  $('#fill').style.width = percent
  $('#count').textContent = rescued
}

function rescue(guest) {
  if (game.dataset.scene !== 'play' || !active.delete(guest)) return
  rescued++
  guest.el.className = 'visitor saved'
  $('#count').textContent = rescued
  guest.el.disabled = true
  guest.el.addEventListener('animationend', e => {
    if (e.animationName === 'rescue') guest.el.remove()
  })
  tune([784,1175], .09)
}

function arrive() {
  // Keep simultaneous visitors on different sides, including in portrait mode.
  const { arrivals, firstTravel, lastTravel } = level
  const opposite = active.size > 0 || (level.paired && wave % 2 === 1)
  const side = opposite ? -lastSide : (Math.random() < .5 ? -1 : 1)
  lastSide = side
  const el = document.createElement('button')
  const coat = ['gold','gray','cream'][wave % 3]
  const guest = {
    el, side, start: arrivals[wave],
    travel: firstTravel + (lastTravel - firstTravel) * wave / (arrivals.length - 1),
    lane: Math.random()
  }
  wave++
  el.className = 'visitor'
  el.setAttribute('aria-label', (side < 0 ? '左' : '右') + 'のハムスターを救出')
  el.append(hamster(coat,side))
  el.addEventListener('pointerdown', e => {
    if (e.button === 0) {
      e.preventDefault()
      rescue(guest)
    }
  })
  el.addEventListener('click', () => rescue(guest))
  active.add(guest)
  field.append(el)
  tune([880,1047], .07, .05)
}

function move(guest, progress, target) {
  const { el, side, lane } = guest
  const narrow = innerWidth / innerHeight <= .75
  const half = el.offsetWidth / 2
  const startX = innerWidth / 2 - half
  const startY = innerHeight * (narrow ? .88 - .16 * lane : .58 + .25 * lane)
  const edgeX = target.width * .41 + half * .62
  const edgeY = target.top + target.height * .53
  const goalY = target.top + target.height * .30
  const run = Math.min(1, progress / .66)
  const leap = Math.max(0, (progress - .66) / .34)
  const x = startX + (edgeX - startX) * run - (edgeX - target.width * .19) * leap
  const y = startY + (edgeY - startY) * run + (goalY - edgeY) * leap
    - Math.sin(leap * Math.PI) * target.height * .14
  el.style.left = (innerWidth / 2 + side * x) + 'px'
  el.style.top = y + 'px'
  const step = reduceMotion.matches ? 0 : Math.sin(progress * Math.PI * 8)
  el.style.setProperty('--tilt', (-side * (2 + 3 * step)) + 'deg')
  el.style.setProperty('--hop', (-3 * Math.abs(step)) + '%')
  if (progress > .63 && !el.classList.contains('danger')) {
    el.classList.add('danger')
    tune([622,622], .105)
  }
}

function loop(now) {
  if (game.dataset.scene !== 'play') return
  const dt = Math.max(0, Math.min(.1,(now - lastTime)/1000))
  lastTime = now
  elapsed = Math.min(duration, elapsed + dt)
  while (elapsed >= level.arrivals[wave]) arrive()
  const target = $('#maker').getBoundingClientRect()
  for (const guest of active) {
    const progress = (elapsed - guest.start) / guest.travel
    move(guest, Math.min(1,progress), target)
    if (progress >= 1) {
      guest.el.className = 'visitor caught'
      finish('loss')
      return
    }
  }
  updateHud()
  if (elapsed >= duration) finish('win')
  else frame = requestAnimationFrame(loop)
}

function resume() {
  enableAudio()
  scene('play')
  lastTime = performance.now()
  frame = requestAnimationFrame(loop)
}

function start() {
  active.clear()
  field.replaceChildren()
  elapsed = rescued = wave = 0
  $('#level').textContent = level.name
  $('#percent').textContent = ''
  updateHud()
  resume()
  tune([523,659,784,1047])
}

function finish(mode) {
  scene(mode)
  $('#pause').hidden = true
  if (mode === 'loss') tune([440,370,293,220],.15)
  if (mode === 'win') tune([523,659,784,1047,784,1047,1318],.13)
  setTimeout(() => showResults(mode), mode === 'win' ? 1600 : 610)
}

function showResults(mode) {
  const won = mode === 'win'
  const next = levels[levels.indexOf(level) + 1]
  active.clear()
  field.replaceChildren()
  scene('results')
  $('#result-title').textContent = won ? 'ゲームクリア！' : 'ゲームオーバー'
  $('#summary').textContent = won ? 'つきたてのおもちができました！' : 'ハムスターがおもちに巻き込まれちゃった！'
  $('#played').textContent = level.name
  $('#saved').textContent = rescued + ' / ' + level.arrivals.length + '匹'
  $('#progress').textContent = Math.floor(elapsed / duration * 100) + '%'
  $('#tip-title').textContent = won ? (next ? '次の難易度に挑戦' : '超鬼むずを完全クリア！') : '救出のコツ'
  $('#tip').textContent = won
    ? (next ? '「' + next.name + '」では30秒で' + next.arrivals.length + '匹がやってきます。タイトルに戻って難易度を選んでみよう。' : '左右からやってくる48匹をすべて救出。最後の2匹は、わずか0.75秒ほどでおもちに到着します。')
    : level.paired ? '左右からペアでやってきます。スマホなら両手の親指を画面の左右に構えて、2匹同時にタップしてみよう。'
    : 'ハムスターはテーブルの端に現れた瞬間から救出できます。「！」が出る前にタップしよう。パソコンでは左右の矢印キーも使えます。'
  if (won) {
    $('#reward').innerHTML = `<svg viewBox="58 -37 304 230" aria-label="完成した丸もち">
      <ellipse cx="210" cy="148" rx="145" ry="36" fill="#df4b30" stroke="#68341c" stroke-width="7"/>
      <ellipse cx="210" cy="144" rx="127" ry="26" fill="#ab2c1c"/>
      <use href="#mochi" stroke="#653821" stroke-linecap="round" fill="none"/>
    </svg>`
  } else {
    $('#reward').replaceChildren(hamster('gold'))
  }
  $('#results').scrollTop = 0
  $('#result-title').focus({preventScroll:true})
}

function showSheet(mode) {
  cancelAnimationFrame(frame)
  const help = mode === 'help'
  if (!help) scene('pause')
  $('#portrait').replaceChildren(hamster(help ? 'gold' : 'gray'))
  $('#heading').textContent = help ? 'あそびかた' : 'ひとやすみ'
  if (help) {
    $('#message').innerHTML = '餅つき機は自動で動きます。<br>近づくハムスターを<strong>タップ</strong>して救出！<br>おもちに巻き込まれたら終了です。<br><strong>30秒</strong>守りきって、おもちを完成させよう！<br><small>クリックや左右の矢印キーでも遊べます。</small><br><a href="../privacy.html">プライバシーポリシー</a>'
  } else {
    $('#message').textContent = level.name + '　救出 ' + rescued + ' / ' + level.arrivals.length + '匹'
  }
  $('#next').textContent = help ? 'とじる' : 'つづける'
  $('#back').hidden = help
  $('#next').onclick = () => {
    dialog.close()
    if (!help) resume()
  }
  dialog.showModal()
}

function pause() {
  if (game.dataset.scene === 'play') showSheet('pause')
}

$('#start').onclick = start
$('#retry').onclick = start
$('#home').onclick = () => {
  scene('home')
  $('#start').focus({preventScroll:true})
}
$('#pause').onclick = pause
$('#help').onclick = () => showSheet('help')
$('#back').onclick = () => {
  dialog.close()
  active.clear()
  field.replaceChildren()
  scene('home')
}
$('#audio').onclick = () => {
  soundOn = !soundOn
  $('#audio').setAttribute('aria-pressed', soundOn)
  enableAudio()
  tune([660,880])
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
dialog.addEventListener('cancel', e => {
  e.preventDefault()
  if (['pause','home'].includes(game.dataset.scene)) $('#next').click()
  else $('#back').click()
})
document.addEventListener('keydown', e => {
  if (dialog.open || e.repeat) return
  if (e.key === 'Escape') {
    if (game.dataset.scene === 'results') $('#home').click()
    else pause()
  }
  if (game.dataset.scene !== 'play') return
  const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
  if (side) {
    e.preventDefault()
    const guest = [...active].find(g => g.side === side)
    if (guest) rescue(guest)
  }
})
