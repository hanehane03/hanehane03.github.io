'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const records = localRecords();
  const audio = makeAudio(records);
  const rules = QuizRules;
  const controls = [$('left'),$('right')];
  const dialog = $('dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const names = {s:'ひつじ',g:'やぎ'};
  const photoUrl = id => embeddedPhotos?.[id] || 'assets/photos/'+id+'.webp';
  const cache = new Map();
  let scene, round, startTime, pausedAt, raf, displayed, lastSeconds;

  function screen(id) {
    scene = id;
    for (const panel of document.querySelectorAll('main > section')) panel.hidden = panel.id !== id;
    $('hold').hidden = id !== 'game';
    $('utilities').hidden = id === 'ready';
    $('high').textContent = records.best;
    $('effects').replaceChildren();
    for (const note of document.querySelectorAll('.save-warning')) note.hidden = records.persistent;
  }
  function modal(id,title) {
    $('modalTitle').textContent = title;
    for(const panel of dialog.querySelectorAll('section')) panel.hidden = panel.id !== id;
    dialog.showModal();
    dialog.scrollTop = 0;
    $(id).scrollTop = 0;
    if (id === 'paused') $('resume').focus();
  }
  function action(id, fn, sound=true) {
    $(id).addEventListener('click',() => {
      audio.unlock();
      if (sound) audio.play('tap');
      fn();
    });
  }
  function el(tag, text) {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    return e;
  }
  function updateSound(){
    $('sound').setAttribute('aria-pressed',String(records.sound));
    $('sound').title = records.sound ? '効果音をオフ' : '効果音をオン';
  }
  function showRanking() {
    const list = $('entries');
    list.replaceChildren();
    if (!records.rows.length) list.append(el('p','まだ記録がないよ。遊んでみよう！'));
    records.rows.forEach((row,i) => {
      const li = el('li');
      const date = new Date(row.time).toLocaleDateString('ja-JP');
      li.append(el('b',(i+1)+'位'),el('small',date),el('strong',row.score+'匹'),el('small',row.combo+'コンボ'));
      list.append(li);
    });
    modal('ranking','ランキング');
  }
  function link(label,url) {
    const a = el('a',label);
    if (url.startsWith('https://')) {
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    return a;
  }
  function thumbnail(card) {
    const img = el('img');
    img.alt = names[card.kind];
    img.loading = 'lazy';
    img.src = photoUrl(card.id);
    return img;
  }
  function credits() {
    const list = $('authors');
    if (!list.childElementCount) {
      $('license').textContent = fontLicense;
      for(const p of photos.filter(x=>x.page)) {
        const line = el('div');
        line.append(thumbnail(p),link(p.title,p.page),el('br'),p.artist,' ／ ',
          p.link ? link(p.license,p.link) : p.license);
        list.append(line);
      }
    }
    modal('sources','クレジット');
  }
  function review() {
    const gallery = document.querySelector('.gallery');
    gallery.replaceChildren();
    round.cards.forEach((card,i)=>{
      const choice = round.answers[i];
      if (choice === card.kind) return;
      const block = el('div');
      const detail = choice ? '回答　'+names[choice] : '時間切れ';
      block.append(thumbnail(card),el('b','第'+(i+1)+'問　'+names[card.kind]),el('p',detail));
      gallery.append(block);
    });
    modal('missed','おさらい');
  }

  function preload(card) {
    if (cache.has(card.id)) return cache.get(card.id);
    const img = el('img');
    img.alt = 'この動物はひつじ？ やぎ？';
    img.draggable = false;
    img.src = photoUrl(card.id);
    const task = img.decode().then(()=>img).catch(error=>{
      cache.delete(card.id);
      throw error;
    });
    cache.set(card.id,task);
    return task;
  }
  async function loadRound(cards) {
    // Keep the offline version instant. On mobile networks show progress and retry
    // a dropped request once, before starting the timed part of the game.
    if (embeddedPhotos) return Promise.all(cards.map(preload));
    let completed = 0;
    let active = true;
    try {
      return await Promise.all(cards.map(async card => {
        const image = await preload(card).catch(() => preload(card));
        if (active) $('count').textContent = '準備中… '+(++completed)+' / '+cards.length;
        return image;
      }));
    } finally {
      active = false;
    }
  }
  async function begin() {
    if (scene === 'ready') return;
    if (dialog.open) dialog.close();
    audio.play('sheep');
    screen('ready');
    $('count').className = 'loading';
    $('count').textContent = '準備中…';
    try {
      const cards = rules.deck(photos);
      const images = await loadRound(cards);
      round = new rules.Round(cards);
      round.images = images;
    } catch {
      screen('home');
      modal('failure','読み込みエラー');
      return;
    }
    displayed = -1;
    lastSeconds = -1;
    $('game').classList.remove('final-stretch');
    $('count').className = '';
    $('count').textContent = '';
    countdown(performance.now());
  }
  function countdown(since) {
    if (document.hidden) since = performance.now();
    const value = Math.ceil(3 - (performance.now()-since)/1000);
    if (value <= 0) {
      screen('game');
      startTime = performance.now();
      pausedAt = null;
      render();
      return;
    }
    if (String(value)!==$('count').textContent) {
      $('count').textContent = value;
      if (!reduced.matches) $('count').animate([{scale:1.24,opacity:0},{scale:1,opacity:1,offset:.18},{scale:.86,opacity:.98}],900);
      if(value<3) audio.play('count');
    }
    raf = requestAnimationFrame(()=>countdown(since));
  }
  function pause() {
    if(scene !== 'game' || dialog.open) return;
    pausedAt = performance.now();
    cancelAnimationFrame(raf);
    modal('paused','ひとやすみ');
  }
  function resume() {
    if (document.hidden) return;
    startTime += performance.now()-pausedAt;
    pausedAt = null;
    dialog.close();
    render();
  }
  function close() {
    if (dialog.open && !$('paused').hidden) resume();
    else dialog.close();
  }
  function finish() {
    const isBest = round.score > records.best;
    records.record(round);
    $('resultTitle').textContent = round.score === rules.total ? '全問正解！' : isBest ? 'ベスト更新！' : 'タイムアップ！';
    $('final').textContent = round.score;
    $('accuracy').textContent = round.score * 100 / rules.total + '%';
    $('longest').textContent = round.longest;
    $('review').hidden = round.score === rules.total;
    screen('result');
    audio.play('finish');
    if (isBest || round.score === rules.total) particles(70,true);
    $('result').querySelector('.panel').scrollTop = 0;
    round.images = [];
    $('photo').replaceChildren();
    cache.clear();
  }
  function syncScore() {
    $('score').textContent = round.score;
    $('combo').textContent = round.combo;
  }
  function next() {
    const i = round.index, stage = round.slot.stage;
    const missed = i>0 && round.answers[i-1] === null;
    displayed = i;
    $('photo').replaceChildren(round.images[i]);
    $('stamp').hidden = $('bonus').hidden = true;
    $('progress').textContent = '第'+(i+1)+'問 / '+rules.total+'問';
    $('speed').textContent = stage===5 ? 'ラストスパート！' : 'スピード '+(stage+1)+' / 6';
    $('game').classList.toggle('final-stretch',stage===5);
    for (const btn of controls) {
      btn.classList.remove('correct');
      btn.setAttribute('aria-disabled','false');
    }
    syncScore();
    $('reaction').textContent = missed ? '時間切れ！ 前の答えは「'+names[round.cards[i-1].kind]+'」' : '';
    if (missed) audio.play('tap');
  }
  function render() {
    round.advance(performance.now()-startTime);
    if (round.finished) { finish(); return; }
    if (round.index !== displayed) next();
    const seconds = Math.ceil((rules.duration-round.elapsed)/1000);
    if (seconds!==lastSeconds) {
      $('time').textContent = lastSeconds = seconds;
    }
    const {end,start} = round.slot;
    const ratio = (end-round.elapsed)/(end-start);
    $('meter').style.transform = 'scaleX('+ratio+')';
    $('meter').style.setProperty('--meter',ratio>.42?'#7dde35':ratio>.2?'#ffcc25':'#ff593a');
    raf = requestAnimationFrame(render);
  }
  function choose(kind, eventTime) {
    if (scene!=='game' || dialog.open || round.index!==displayed || round.locked) return;
    if (eventTime < startTime+round.slot.start) return;
    const correct = round.choose(kind,performance.now()-startTime);
    if (correct === null) return;
    for(const btn of controls) {
      btn.setAttribute('aria-disabled','true');
      btn.classList.toggle('correct',btn.dataset.kind===round.card.kind);
    }
    syncScore();
    const chain = round.combo;
    $('stamp').hidden = false;
    $('stamp').classList.toggle('wrong',!correct);
    $('reaction').textContent = correct ? '正解！ ＋1匹' : '正解は「'+names[round.card.kind]+'」';
    audio.play(correct?'hit':'miss');
    if (chain>=3) {
      $('bonus').hidden = false;
      $('bonus').textContent = chain+' コンボ！';
      particles(chain>=20 ? 34 : chain>=15 ? 22 : chain>=5 ? 13 : 7);
      if (chain === 10 || chain === 20) rainbow();
    }
  }
  function particles(count,celebrate=false) {
    if (reduced.matches) return;
    const colors = ['#ffec58','#ff7973','#fff7bb','#44e5ce','#f7a6ff'];
    for(let i=0;i<count;i++) {
      const bit = el('i');
      const r = Math.random;
      const across = celebrate || round.combo>=20;
      const petal = !celebrate && round.combo>=5 && round.combo<15;
      bit.className = celebrate?'':petal?'petal':'sparkle';
      bit.style.setProperty('--color',petal ? ['#ffd0de','#ff95b1','#fff8df'][i%3] :
        !across ? ['#ffed49','#fff4b2'][i%2] : colors[i%colors.length]);
      bit.style.setProperty('--size', (celebrate?7+r()*9:12+r()*16)+'px');
      bit.style.setProperty('--x',(across ? r()*100 : 50+(i%2?-1:1)*(10+r()*30))+'%');
      bit.style.setProperty('--y',across?'-5%':(32+r()*28)+'%');
      $('effects').append(bit);
      const x = (r()-.5)*240, y=across?115:20;
      const motion = bit.animate([{transform:'translate(0,0) rotate(0)',opacity:1},
        {transform:'translate('+x*.55+'px,'+(across?47:-11)+'vh) rotate(170deg)',opacity:.95,offset:.46},
        {transform:'translate('+x+'px,'+y+'vh) rotate(390deg)',opacity:0}],
        {duration:celebrate?1800+r()*1500:750+r()*470,delay:r()*(celebrate?590:130),fill:'both'});
      motion.onfinish=()=>bit.remove();
    }
  }
  function rainbow(){
    if(reduced.matches) return;
    const arc = el('div');
    arc.className='arc';
    $('world').append(arc);
    arc.animate([{opacity:0},{opacity:.89,offset:.18},{opacity:.88,offset:.73},{opacity:0}],1900).onfinish=()=>arc.remove();
  }

  action('how',()=>modal('instructions','あそびかた'));
  action('best',showRanking);
  action('records',showRanking);
  action('credits',credits);
  action('review',review);
  action('dismiss',close);
  action('sound',()=>{audio.toggle();updateSound();},false);
  for(const id of ['start','begin','retry']) action(id,begin,false);
  action('hold',pause);
  action('resume',resume);
  action('quit',()=>{
    dialog.close();
    round = null;
    cache.clear();
    $('photo').replaceChildren();
    screen('home');
  });
  action('toHome',()=>screen('home'));
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  for (const btn of controls) {
    btn.addEventListener('click',e=>choose(btn.dataset.kind,e.timeStamp));
  }
  document.addEventListener('keydown',event=>{
    if (event.repeat || dialog.open || scene!=='game' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      pause();
    }
    else if (['ArrowLeft','ArrowRight'].includes(event.key)) {
      event.preventDefault();
      choose(event.key==='ArrowLeft'?'s':'g',event.timeStamp);
    }
  });
  document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();});
  window.addEventListener('pagehide',pause);
  screen('home');
  updateSound();
})();
