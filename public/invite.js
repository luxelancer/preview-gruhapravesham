(() => {
  const gate = document.querySelector('#entrance');
  const main = document.querySelector('#invitation');
  const opening = document.querySelector('#open');
  const heading = document.querySelector('#heading');
  const root = document.documentElement;
  const atEntrance = root.classList.contains('at-entrance');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = heading.closest('.welcome');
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
  const mainMusic = music.src;
  let musicDeadline;
  let resumeMusic = false;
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
  function useMainMusic() {
    music.loop = true;
    music.src = mainMusic;
  }
  const pageIsActive = () => !document.hidden && document.hasFocus();
  function playMusic() {
    if (!pageIsActive()) {
      resumeMusic = true;
      return Promise.resolve();
    }
    return music.play().catch(reflectMusic);
  }
  function pauseInactiveMusic() {
    if (music.paused || music.ended) return;
    resumeMusic = true;
    music.pause();
  }
  function syncMusicFocus() {
    if (!pageIsActive()) {
      pauseInactiveMusic();
      return;
    }
    if (!resumeMusic) return;
    resumeMusic = false;
    // The opening bell belongs to the doorway. Skip its remainder after entry.
    if (!music.loop && gate.hidden) useMainMusic();
    playMusic();
  }
  window.addEventListener('blur',pauseInactiveMusic);
  window.addEventListener('pagehide',pauseInactiveMusic);
  window.addEventListener('focus',syncMusicFocus);
  window.addEventListener('pageshow',syncMusicFocus);
  document.addEventListener('visibilitychange',syncMusicFocus);
  music.addEventListener('ended', () => {
    if (music.loop || !music.ended) return;
    // Keep playback on the same element and loop only the standalone track.
    useMainMusic();
    playMusic();
  });
  musicControl.addEventListener('click',()=>{
    clearTimeout(musicDeadline);
    resumeMusic = false;
    if (!music.paused && !music.ended) music.pause();
    else {
      if (!music.loop && (music.currentTime === 0 || music.ended)) useMainMusic();
      playMusic();
    }
  });
  reflectMusic();
  if (atEntrance) {
    main.inert = true;
    const art = gate.querySelector('.gate-art img');
    const portrait = gate.querySelector('.gate-art source');
    const portraitView = matchMedia(portrait.media);
    function selectedDoor() {
      return new URL(portraitView.matches ? portrait.srcset : art.getAttribute('src'), document.baseURI).href;
    }
    async function showDoorArt() {
      const source = selectedDoor();
      if (opening.disabled || !art.complete || !art.naturalWidth || art.currentSrc !== source) return;
      try { await art.decode(); } catch { return; }
      if (!opening.disabled && art.currentSrc === source && selectedDoor() === source) {
        gate.classList.add('has-door-art');
      }
    }
    art.addEventListener('load', showDoorArt);
    portraitView.addEventListener('change', () => {
      if (gate.classList.contains('is-opening')) {
        enter();
        return;
      }
      if (opening.disabled) return;
      gate.classList.remove('has-door-art');
      showDoorArt();
    });
    music.preload = 'auto';
    music.loop = false;
    music.src = music.dataset.doorMix;
    opening.disabled = false;
    showDoorArt();
  } else {
    gate.hidden = true;
    musicControl.hidden = false;
  }
  let openingTimer;
  function enter() {
    clearTimeout(openingTimer);
    gate.hidden = true;
    gate.classList.remove('is-opening');
    main.classList.remove('synced-arrival');
    main.inert = false;
    root.classList.remove('at-entrance');
    window.scrollTo({top:0,left:0,behavior:'instant'});
    history.scrollRestoration = 'auto';
    musicControl.hidden = false;
    reflectMusic();
    heading.focus({preventScroll:true});
  }
  function startVisual() {
    main.classList.add('synced-arrival');
    gate.classList.add('is-opening');
    // Complete the reveal even if the browser cancels the animation.
    openingTimer = setTimeout(enter, 4600);
  }
  gate.addEventListener('animationend', event => {
    if (event.target === gate && event.animationName === 'door-fade') enter();
  });
  function openInvitation() {
    if (opening.disabled) return;
    opening.disabled = true;
    window.scrollTo({top:0,left:0,behavior:'instant'});
    // Keep playback in the gesture handler, including on mobile browsers.
    musicDeadline = setTimeout(() => {
      // If audio is still loading, let the entrance finish without a late bell.
      music.pause();
      useMainMusic();
    }, 850);
    playMusic().finally(() => clearTimeout(musicDeadline));
    if (reduce.matches || !gate.classList.contains('has-door-art')) enter();
    else startVisual();
  }
  opening.addEventListener('click', openInvitation);
  reduce.addEventListener?.('change', event => {
    if (event.matches && !gate.hidden && opening.disabled) {
      enter();
    }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([{isIntersecting}]) => {
      if (!gate.hidden) return;
      const returning = isIntersecting && hero.classList.contains('hero-out-of-view');
      hero.classList.toggle('hero-out-of-view', !isIntersecting);
      hero.classList.toggle('hero-replaying', returning);
    }).observe(heading);
  }
  if ('IntersectionObserver' in window) {
    const appear = new IntersectionObserver(entries => {
      entries.forEach(({isIntersecting, target}) => {
        if (!isIntersecting) return;
        if (!reduce.matches) target.classList.add('motion-in');
        appear.unobserve(target);
      });
    }, {rootMargin:'0px 0px 40px'});
    for (const target of document.querySelectorAll('.schedule-intro, .timeline-event, .countdown > *, #invitation-footer > *')) {
      appear.observe(target);
    }

    const lotuses = document.querySelectorAll('.lotus-reveal');
    const traceLotus = new IntersectionObserver(entries => {
      for (const {target,isIntersecting,intersectionRatio} of entries) {
        // Rearm only after the ornament has left the viewport.
        if (!isIntersecting) target.classList.remove('lotus-drawing');
        else if (intersectionRatio >= .6) target.classList.add('lotus-drawing');
      }
    }, {threshold:[0,.6]});
    for (const lotus of lotuses) {
      lotus.classList.add('lotus-ready');
      traceLotus.observe(lotus);
    }
    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      for (const lotus of lotuses) {
        lotus.classList.remove('lotus-drawing');
        traceLotus.unobserve(lotus);
        traceLotus.observe(lotus);
      }
    });
  }
  const target=Date.parse(schedule.querySelector('[data-event="housewarming"]').dateTime);
  const fields=['days','hrs','mins','secs'].map(id=>document.getElementById(id));
  const countdown=document.querySelector('#count');
  const end=Date.parse(countdown.dataset.eventEnd);
  const stateElements=countdown.querySelectorAll('[data-count-state]');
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
  let countdownState, countdownTimer;
  function updateCountdown() {
    clearTimeout(countdownTimer);
    const now = Date.now();
    const state = now < target ? 'counting' : now < end ? 'started' : 'complete';
    if (state !== countdownState) {
      for (const element of stateElements) element.hidden = element.dataset.countState !== state;
      countdownState = state;
      countdown.hidden = false;
    }
    if (state === 'complete') {
      document.removeEventListener('visibilitychange',updateCountdown);
      document.removeEventListener('invitationlanguagechange',updateCountdown);
      return;
    }
    if (state === 'started') {
      countdownTimer = setTimeout(updateCountdown, Math.min(end - now, 2147483647));
      return;
    }

    const remaining = target - now;
    const left = Math.ceil(remaining / 1000);
    const units=[Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60];
    const box=countdown.getBoundingClientRect();
    const canRoll=!reduce.matches&&!document.hidden&&box.bottom>0&&box.top<innerHeight;
    units.forEach((value,i)=>updateDigits(i,value,canRoll));
    const tick=Math.floor(now/1000);
    if (tick!==lastTick){
      tickBead.classList.toggle('roll',canRoll&&lastCanRoll&&tick===lastTick+1);
      tickBead.style.setProperty('--phase',((firstTick%60)+(tick-firstTick))*6+'deg');
      lastTick=tick;
      lastCanRoll=canRoll;
    }
    const telugu=document.documentElement.lang==='te';
    clock.setAttribute('aria-label',units.map((n,i)=>n+' '+(telugu?teluguUnits[i]:unitNames[i]+(n===1?'':'s'))).join(', '));
    countdownTimer = setTimeout(updateCountdown, remaining % 1000 || 1000);
  }
  document.addEventListener('visibilitychange',updateCountdown);
  document.addEventListener('invitationlanguagechange',updateCountdown);
  updateCountdown();
})();
