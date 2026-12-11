import { venue, googleMapsLink } from './location-config.js';

const section = document.querySelector('#location');
const address = section.querySelector('#venue-address');
const activeLink = section.querySelector('a.venue-maps-button');
const place = section.querySelector('#venue-place-name');
const url = googleMapsLink(venue.mapsUrl);
const ready = Boolean(venue.address.trim() && url);
const preview = ['localhost','127.0.0.1'].includes(location.hostname) &&
  new URLSearchParams(location.search).get('preview-location') === '1';

if (ready || preview) {
  function renderAddress() {
    const te = document.documentElement.lang === 'te';
    place.textContent = venue.sample ? (te ? 'నమూనా స్థలం' : 'Sample location') : (te ? 'మాయా నిలయం' : 'Maya Nilayam');
    address.textContent = ready ? (te && venue.addressTe.trim() ? venue.addressTe : venue.address) :
      (te ? 'చిరునామా ఇంకా నిర్ధారించబడలేదు.' : 'Venue address to be confirmed.');
  }
  if (ready) {
    activeLink.href = url;
    activeLink.hidden = false;
  } else {
    section.querySelector('button.venue-maps-button').hidden = false;
    section.querySelector('.venue-pending').hidden = false;
  }
  new MutationObserver(renderAddress).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  renderAddress();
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
