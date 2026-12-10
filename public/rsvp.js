import { rsvpLink } from './rsvp-link.js';

(() => {
  const section=document.querySelector('#rsvp');
  const form=section.querySelector('form'), status=section.querySelector('#rsvp-status');
  const party=section.querySelector('#rsvp-party'), count=form.elements.partySize;
  const shownCount=party.querySelector('output'), steps=[...party.querySelectorAll('[data-party-step]')];
  const minGuests=1,maxGuests=20;
  function setCount(value){
    const next=Math.max(minGuests,Math.min(maxGuests,value));
    count.value=String(next);
    if(shownCount.value!==count.value) shownCount.value=count.value;
    for(const step of steps){
      const atLimit=Number(step.dataset.partyStep)<0?next===minGuests:next===maxGuests;
      step.setAttribute('aria-disabled',String(atLimit));
    }
  }
  for(const step of steps) step.addEventListener('click',()=>{
    if (!party.disabled && step.getAttribute('aria-disabled')!=='true'){
      setCount(Number(count.value)+Number(step.dataset.partyStep));
    }
  });
  const deadline = Date.parse(form.dataset.closesAt);
  let deadlineTimer;
  function refreshDeadline() {
    clearTimeout(deadlineTimer);
    const remaining = deadline - Date.now();
    form.hidden = remaining <= 0;
    if (form.hidden) {
      status.textContent = document.documentElement.lang === 'te'
        ? 'సమాధానాలు పంపే గడువు ముగిసింది.' : 'RSVPs are now closed.';
    } else {
      // Browser timeouts use a signed 32-bit delay.
      deadlineTimer = setTimeout(refreshDeadline, Math.min(remaining, 2147483647));
    }
  }
  function updateValidity() {
    const te = document.documentElement.lang === 'te';
    const { name, attendance } = form.elements;
    name.setCustomValidity(name.value.trim() ? '' : (te ? 'మీ పేరు నమోదు చేయండి.' : 'Enter your name.'));
    for (const radio of attendance) {
      radio.setCustomValidity(attendance.value ? '' : (te ? 'మీరు వస్తున్నారో లేదో ఎంచుకోండి.' : 'Choose whether you’re attending.'));
    }
  }
  function render() {
    const te = document.documentElement.lang === 'te';
    form.elements.name.placeholder = te ? 'మీ పేరు నమోదు చేయండి' : 'Enter your name';
    form.elements.message.placeholder = te ? 'మీ సందేశాన్ని రాయండి…' : 'Leave us a note…';
    updateValidity();
    refreshDeadline();
  }
  function updateParty(){
    const visible=form.elements.attendance.value==='yes';
    party.hidden=!visible;
    party.disabled=!visible;
  }
  form.addEventListener('change',updateParty);
  form.addEventListener('input',updateValidity);
  window.addEventListener('pageshow',refreshDeadline);
  document.addEventListener('visibilitychange',() => {
    if (!document.hidden) refreshDeadline();
  });
  document.addEventListener('invitationlanguagechange',render);
  form.addEventListener('submit', event => {
    event.preventDefault();
    render();
    if (form.hidden || !form.reportValidity()) return;
    const fields = form.elements;
    const telugu = document.documentElement.lang === 'te';
    const link = rsvpLink({
      name: fields.name.value,
      attendance: fields.attendance.value,
      partySize: Number(count.value),
      message: fields.message.value,
    }, telugu);
    if (link) window.location.assign(link.href);
    else {
      status.textContent = telugu ? 'అతిథుల సంఖ్య 1 నుండి 20 మధ్య ఎంచుకోండి.' : 'Choose a guest count between 1 and 20.';
      steps[0].focus();
    }
  });
  updateParty();
  render();
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        if(!entry.target.matches(':focus-within')) entry.target.classList.add('is-rsvp-revealed');
        observer.unobserve(entry.target);
      }
    },{threshold:.14});
    section.querySelectorAll('[data-rsvp-reveal]').forEach(element=>observer.observe(element));
  }
})();
