(() => {
  const section=document.querySelector('#rsvp');
  const form=section.querySelector('form'), status=section.querySelector('#rsvp-status');
  const button=form.querySelector('button[type=submit]'), caption=button.firstElementChild;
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
  const messages = {
    sending:['Sending…','పంపుతున్నాం…'],
    saved:['Thank you. We received your RSVP.','ధన్యవాదాలు. మీ సమాధానం అందింది.'],
    closed:['RSVPs are now closed.','సమాధానాలు పంపే గడువు ముగిసింది.'],
    invalid:['Check your name and guest count, then try again.','పేరు, అతిథుల సంఖ్య సరిచూసి మళ్లీ పంపండి.'],
    wait:['Please wait a minute before trying again.','ఒక నిమిషం ఆగి మళ్లీ ప్రయత్నించండి.'],
    failure:['We couldn’t confirm your RSVP. Your answers are still here. Please try again.','మీ సమాధానం అందిందో లేదో నిర్ధారించలేకపోయాం. మీ వివరాలు అలాగే ఉన్నాయి. దయచేసి మళ్లీ ప్రయత్నించండి.']
  };
  let state='',busy=false, attempt=null;
  const receiptKey = 'rsvp-received:' + form.dataset.eventId;
  function hasReceipt() {
    try { return localStorage.getItem(receiptKey) === 'saved'; }
    catch { return false; }
  }
  const closed = Date.now() >= Date.parse(form.dataset.closesAt);
  const locale=()=>document.documentElement.lang==='te'?1:0;
  function render(){
    status.textContent=messages[state]?.[locale()]||'';
    status.dataset.state=state==='saved'?'saved':(['sending','closed',''].includes(state)?'':'error');
    form.elements.name.placeholder=['Enter your name','మీ పేరు నమోదు చేయండి'][locale()];
    form.elements.message.placeholder=['Leave us a note…','మీ సందేశాన్ని రాయండి…'][locale()];
    caption.textContent=busy?messages.sending[locale()]:['Confirm RSVP','హాజరు సమాధానం పంపండి'][locale()];
  }
  function updateParty(){
    const visible=form.elements.attendance.value==='yes';
    party.hidden=!visible;
    party.disabled=!visible;
  }
  form.addEventListener('change',updateParty);
  document.addEventListener('invitationlanguagechange',render);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (busy || state==='saved' || !form.reportValidity()) return;
    const data=new FormData(form), attendance=data.get('attendance');
    const body={name:String(data.get('name')).trim(),attendance,partySize:attendance==='yes'?Number(data.get('partySize')):0,message:String(data.get('message')??'').trim(),website:data.get('website')};
    if (!body.name) {state='invalid';render();form.elements.name.focus();return;}
    if (attendance==='yes' && (!Number.isInteger(body.partySize) || body.partySize<minGuests || body.partySize>maxGuests)){
      state='invalid';render();steps[1].focus();return;
    }
    const fingerprint=JSON.stringify(body);
    if (!attempt || attempt.fingerprint!==fingerprint) attempt={fingerprint,id:crypto.randomUUID()};
    busy=true;state='sending';button.disabled=true;
    form.setAttribute('aria-busy','true');render();
    try {
      const reply=await fetch('/api/rsvp',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,id:attempt.id}),signal:AbortSignal.timeout(12000)});
      const json=await reply.json();
      if (reply.ok && json.status==='saved') {
        try { localStorage.setItem(receiptKey,'saved'); } catch {}
        state='saved';form.reset();form.hidden=true;status.tabIndex=-1;
      }
      else if (reply.status===410) {state='closed';form.hidden=true;}
      else if (reply.status===429) state='wait';
      else if (reply.status===400) state='invalid';
      else state='failure';
    } catch {state='failure';}
    finally {
      busy=false;button.disabled=false;form.removeAttribute('aria-busy');render();
      if(state==='saved') status.focus();
    }
  });
  if (hasReceipt()) {state='saved';render();}
  else if (closed) {state='closed';render();}
  else {form.hidden=false;updateParty();render();}
  window.addEventListener('storage', event => {
    if (event.key === receiptKey && hasReceipt()) {
      state='saved';form.hidden=true;render();
    }
  });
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
