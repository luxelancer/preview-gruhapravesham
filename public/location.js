const section = document.querySelector('#location');
const activeLink = section.querySelector('a.venue-maps-button');
const ready = Boolean(activeLink.getAttribute('href'));
const preview = ['localhost','127.0.0.1'].includes(location.hostname) &&
  new URLSearchParams(location.search).get('preview-location') === '1';

if (ready || preview) {
  if (ready) {
    activeLink.hidden = false;
  } else {
    section.querySelector('button.venue-maps-button').hidden = false;
    section.querySelector('.venue-pending').hidden = false;
  }
  section.hidden = false;
  if(preview && location.hash === '#location') section.scrollIntoView({behavior:'instant'});
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const map = section.querySelector('.venue-map-art');
    map.classList.add('venue-map-pending');
    const view = new IntersectionObserver(entries=>{
      for (const {target,isIntersecting,intersectionRatio} of entries) {
        if (target === map) {
          if (!isIntersecting) map.classList.replace('venue-map-arrived','venue-map-pending');
          else if (intersectionRatio >= .48) map.classList.replace('venue-map-pending','venue-map-arrived');
          continue;
        }
        if (!isIntersecting) continue;
        if (!target.matches(':focus-within')) target.classList.add('motion-in');
        view.unobserve(target);
      }
    },{threshold:[0,.15,.48]});
    section.querySelectorAll('[data-venue-reveal]').forEach(element=>view.observe(element));
  }
}
