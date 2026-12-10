(() => {
  const gate = document.querySelector('#entrance');
  const main = document.querySelector('#invitation');
  const opening = document.querySelector('#open');
  const openButton = gate.querySelector('.entrance-action');
  const heading = document.querySelector('#heading');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const scrollCue = main.querySelector('.hero-scroll-cue');
  const schedule = main.querySelector('#schedule');
  scrollCue?.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    schedule.querySelector('#schedule-title').focus({preventScroll:true});
    schedule.scrollIntoView({block:'start',behavior:reduce.matches?'auto':'smooth'});
  });
  const music = document.querySelector('#entrance-music');
  const musicControl = document.querySelector('#music-control');
  const musicCue = 1.91; // The audio asset has this much silence before the recording.
  let musicAttempt = 0;
  let visualEpoch = null;
  let musicDeadline;
  function reflectMusic(){
    const on = !music.paused && !music.ended && music.readyState >= 2;
    const te = document.documentElement.lang === 'te';
    const label = on ? (te ? 'సంగీతాన్ని ఆపండి' : 'Pause background music') :
      (te ? 'సంగీతాన్ని వినండి' : 'Play background music');
    musicControl.dataset.playing = String(on);
    musicControl.setAttribute('aria-label',label);
    musicControl.title = label;
  }
  for(const event of ['play','playing','pause','ended','error']) music.addEventListener(event,reflectMusic);
  new MutationObserver(reflectMusic).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  function seekMusic(time){try { music.currentTime=time; } catch {}}
  musicControl.addEventListener('click',()=>{
    musicAttempt++;
    clearTimeout(musicDeadline);
    if (!music.paused && !music.ended) music.pause();
    else {
      if (music.currentTime<musicCue || music.ended) seekMusic(musicCue);
      music.play().catch(reflectMusic);
    }
  });
  reflectMusic();
  if (!location.hash) {
    gate.hidden = false;
    main.inert = true;
    document.body.classList.add('at-entrance');
    if (!navigator.connection?.saveData) music.preload = 'auto';
  } else musicControl.hidden = false;
  let openingTimer;
  let frameId;
  function enter() {
    clearTimeout(openingTimer);
    if (frameId != null) cancelAnimationFrame(frameId);
    gate.hidden = true;
    gate.classList.remove('is-opening');
    gate.removeAttribute('style');
    main.classList.remove('synced-arrival');
    main.removeAttribute('style');
    main.inert = false;
    document.body.classList.remove('at-entrance');
    window.scrollTo({top:0,left:0,behavior:'instant'});
    musicControl.hidden = false;
    reflectMusic();
    heading.focus({preventScroll:true});
  }
  const Audio = window.AudioContext || window.webkitAudioContext;
  let audio;
  function playEntranceTap() {
    if (!Audio) return;
    try {
      audio ||= new Audio();
      const play = () => {
        const t = audio.currentTime;
        const layers = [
          [0,230,128,.067,.108], [0,563,470,.024,.151], [0,937,825,.011,.077],
          [.37,710,710,.016,.8], [.37,1418,1418,.009,.55], [.37,2080,2080,.004,.36],
        ];
        for (const [delay, pitch, end, volume, duration] of layers) {
          const start = t + delay;
          const tone=audio.createOscillator(), env=audio.createGain();
          tone.type='sine';
          tone.frequency.setValueAtTime(pitch,start);
          tone.frequency.exponentialRampToValueAtTime(end,start+duration);
          env.gain.setValueAtTime(.0001,start);
          env.gain.exponentialRampToValueAtTime(volume,start+.006);
          env.gain.exponentialRampToValueAtTime(.0001,start+duration);
          tone.connect(env).connect(audio.destination);
          tone.start(start);
          tone.stop(start+duration+.012);
        }
      };
      if (audio.state === 'running') play();
      else audio.resume().then(() => { if (audio.state === 'running') play(); }).catch(() => {});
    } catch {} // Audio is optional; never block the entrance.
  }
  const smooth = (start, end, t) => {
    const x=Math.min(1, Math.max(0,(t-start)/(end-start)));
    return x*x*(3-2*x);
  };
  const entranceDuration = 4200;
  function paintThreshold(ms) {
    const swing = smooth(300,2650,ms);
    gate.style.setProperty('--hinge-angle', (swing*88).toFixed(2)+'deg');
    gate.style.setProperty('--door-light', (1-swing*.22).toFixed(3));
    gate.style.setProperty('--walk-progress',smooth(980,entranceDuration,ms).toFixed(4));
    gate.style.setProperty('--threshold-opacity',(1-smooth(2400,entranceDuration,ms)).toFixed(4));
    gate.style.setProperty('--aperture-shadow',(1-smooth(780,3020,ms)).toFixed(4));
    main.style.setProperty('--intro-progress',smooth(1970,2870,ms).toFixed(4));
    main.style.setProperty('--name-progress',smooth(2150,3270,ms).toFixed(4));
    main.style.setProperty('--details-progress',smooth(2570,3670,ms).toFixed(4));
  }
  function startVisual() {
    visualEpoch = performance.now();
    paintThreshold(0);
    main.classList.add('synced-arrival');
    gate.classList.add('is-opening');
    function tick(now) {
      const elapsed=now-visualEpoch;
      if (elapsed>=entranceDuration) { enter(); return; }
      paintThreshold(elapsed);
      frameId=requestAnimationFrame(tick);
    }
    frameId=requestAnimationFrame(tick);
    openingTimer=setTimeout(enter,entranceDuration + 400);
  }
  function openInvitation() {
    if (opening.disabled) return;
    opening.disabled = true;
    openButton.disabled = true;
    window.scrollTo({top:0,left:0,behavior:'instant'});
    const noMotion=reduce.matches;
    const attempt=++musicAttempt;
    if(noMotion) seekMusic(musicCue);
    const onPlaying=()=>{
      if (attempt!==musicAttempt) return;
      clearTimeout(musicDeadline);
      if (!gate.hidden && visualEpoch!==null) {
        // If startup buffered, catch the track up to the already-running camera.
        const at=(performance.now()-visualEpoch)/1000;
        if (at < entranceDuration/1000 && Math.abs(at-music.currentTime)>.17) seekMusic(at);
      }
    };
    music.addEventListener('playing',onPlaying,{once:true});
    if (!noMotion) {
      startVisual();
      playEntranceTap();
      // A stalled download may finish after the entrance. Keep that playback opt-in.
      musicDeadline=setTimeout(()=>{
        if (attempt!==musicAttempt) return;
        music.removeEventListener('playing',onPlaying);
        music.pause();
        seekMusic(musicCue);
      },3300);
    }
    // Call play synchronously in the tap handler for phone browsers.
    try {
      music.play().catch(()=>{
        clearTimeout(musicDeadline);
        music.removeEventListener('playing',onPlaying);
        reflectMusic();
      });
    } catch {
      clearTimeout(musicDeadline);
      music.removeEventListener('playing',onPlaying);
    }
    if (noMotion) enter();
  }
  opening.addEventListener('click', openInvitation);
  openButton.addEventListener('click', openInvitation);
  reduce.addEventListener?.('change', event => {
    if (event.matches && !gate.hidden && opening.disabled) {
      if (music.currentTime<musicCue) seekMusic(musicCue);
      enter();
    }
  });
  const hangings = document.querySelectorAll('.timeline-hangings, .timeline-side-trim');
  if (hangings.length && 'IntersectionObserver' in window) {
    const breeze = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        target.classList.toggle('is-in-view', isIntersecting);
      }
    });
    hangings.forEach(element => breeze.observe(element));
  }
  if ('IntersectionObserver' in window && !reduce.matches) {
    const appear = new IntersectionObserver(entries => {
      entries.forEach(({isIntersecting, target}) => {
        if (!isIntersecting) return;
        target.classList.remove('motion-wait');
        target.classList.add('motion-in');
        appear.unobserve(target);
      });
    }, {threshold:.12});
    for (const target of document.querySelectorAll('.schedule-intro, .timeline-still, .countdown > *, footer > :not(.footer-muggulu)')) {
      target.classList.add('motion-wait');
      appear.observe(target);
    }
    // Follow direct links even if a browser waits to report the first intersection.
    if (location.hash) for (const target of document.querySelectorAll('.motion-wait')) {
      if (target.getBoundingClientRect().top < innerHeight) target.classList.remove('motion-wait');
    }
    // Keep card measurements fixed while waiting, including on direct timeline links.
    const cards = [...document.querySelectorAll('.timeline-event')];
    const revealAt = .30;
    const revealCard = new IntersectionObserver(entries => {
      for (const {target, isIntersecting, intersectionRatio} of entries) {
        if (!isIntersecting || intersectionRatio < revealAt) continue;
        target.classList.replace('motion-wait','motion-in');
        revealCard.unobserve(target);
      }
    }, {threshold:revealAt});
    for (const card of cards) {
      card.classList.add('motion-wait');
      revealCard.observe(card);
    }
    reduce.addEventListener?.('change', event => {
      if (!event.matches) return;
      revealCard.disconnect();
      cards.forEach(card => card.classList.remove('motion-wait'));
    });

  }
  const target=Date.parse(schedule.querySelector('[data-event="housewarming"]').dateTime);
  const fields=['days','hrs','mins','secs'].map(id=>document.getElementById(id));
  const countdown=document.querySelector('#count');
  const clock=document.querySelector('#clock');
  const tickBead=clock.querySelector('.clock-unit:last-child .dial-bead');
  const firstTick=Math.floor(Date.now()/1000);
  let lastTick, lastCanRoll=false;
  const unitNames=['day','hour','minute','second'];
  const teluguUnits=['రోజులు','గంటలు','నిమిషాలు','సెకన్లు'];
  const digits=fields.map(field=>({field, slots:[]}));
  function updateDigits(index,number,allowMotion) {
    const unit=digits[index], next=String(number).padStart(2,'0');
    if (unit.value===next) return;
    if (unit.slots.length!==next.length) {
      unit.field.replaceChildren();
      unit.slots=[...next].map(value=>{
        const cell=document.createElement('i');
        cell.className='clock-slot';
        cell.textContent=value;
        unit.field.append(cell);
        return cell;
      });
    } else {
      [...next].forEach((value,i)=>{
        const cell=unit.slots[i];
        const previous=unit.value?.[i];
        if (previous===value) return;
        cell.replaceChildren();
        if (!allowMotion || previous==null){cell.textContent=value;return;}
        const old=document.createElement('b'), current=document.createElement('b');
        old.className='digit-out'; old.textContent=previous;
        current.className='digit-in'; current.textContent=value;
        cell.append(old,current);
        current.addEventListener('animationend',()=>{
          if (current.parentNode===cell) cell.textContent=value;
        },{once:true});
      });
    }
    unit.value=next;
  }
  if (Date.now() < target) {
    countdown.hidden = false;
    const update = () => {
      const left=Math.max(0,Math.ceil((target-Date.now())/1000));
      const units=[Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60];
      const box=countdown.getBoundingClientRect();
      const canRoll=!reduce.matches&&!document.hidden&&box.bottom>0&&box.top<innerHeight;
      units.forEach((value,i)=>updateDigits(i,value,canRoll));
      const tick=Math.floor(Date.now()/1000);
      if (tick!==lastTick){
        tickBead.classList.toggle('roll',canRoll&&lastCanRoll&&tick===lastTick+1);
        tickBead.style.setProperty('--phase',((firstTick%60)+(tick-firstTick))*6+'deg');
        lastTick=tick;
        lastCanRoll=canRoll;
      }
      const telugu=document.documentElement.lang==='te';
      clock.setAttribute('aria-label',units.map((n,i)=>n+' '+(telugu?teluguUnits[i]:unitNames[i]+(n===1?'':'s'))).join(', '));
      if (!left) countdown.hidden = true;
      return left;
    };
    update();
    document.addEventListener('invitationlanguagechange',update);
    const t = setInterval(() => {if (!update()) clearInterval(t)}, 1000);
  }
})();
