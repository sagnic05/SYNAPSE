// Skippable intro: signal → branches → nodes → wordmark. No audio.
import { $ } from './dom.js';
let timers = [];
export function playIntro(motion) {
  const el = $('#intro');
  const done = () => {
    timers.forEach(clearTimeout); timers = [];
    el.classList.add('leaving');
    timers.push(setTimeout(() => { el.hidden = true; el.classList.remove('leaving', 'play'); }, motion ? 350 : 0));
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => { if (e.key === 'Escape') done(); };
  timers.forEach(clearTimeout); timers = [];
  el.hidden = false;
  el.classList.remove('leaving', 'play');
  void el.offsetWidth; // restart CSS animations
  el.classList.add('play');
  $('#intro-skip').onclick = done;
  $('#intro-skip').focus();
  document.addEventListener('keydown', onKey);
  timers.push(setTimeout(done, motion ? 3300 : 900));
}
