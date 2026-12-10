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
  function render() {
    const te = document.documentElement.lang === 'te';
    form.elements.name.placeholder = te ? 'మీ పేరు నమోదు చేయండి' : 'Enter your name';
    form.elements.message.placeholder = te ? 'మీ సందేశాన్ని రాయండి…' : 'Leave us a note…';
    form.hidden = Date.now() >= deadline;
    status.textContent = form.hidden ? (te ? 'సమాధానాలు పంపే గడువు ముగిసింది.' : 'RSVPs are now closed.') : '';
  }
  function updateParty(){
    const visible=form.elements.attendance.value==='yes';
    party.hidden=!visible;
    party.disabled=!visible;
  }
  form.addEventListener('change',updateParty);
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
      status.textContent = telugu ? 'పేరు, అతిథుల సంఖ్య సరిచూడండి.' : 'Check your name and guest count.';
      fields.name.focus();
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
