// Native <dialog> modals, toasts and the context menu.
import { h, $ } from './dom.js';

export function modal(title, ...content) {
  const dialog = h('dialog', { class: 'modal', 'aria-label': title });
  const close = () => dialog.close();
  dialog.append(h('header', {}, h('h2', {}, title), h('button', { type: 'button', class: 'btn', onclick: close }, 'Close')), h('div', { class: 'modal-body' }, content));
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('pointerdown', (e) => { if (e.target === dialog) close(); });
  document.body.append(dialog);
  dialog.showModal();
  return { dialog, close };
}

export function toast(message, level = 'info') {
  const el = h('div', { class: `toast ${level}` }, message);
  const host = $('#toasts');
  host.append(el);
  while (host.children.length > 3) host.firstChild.remove();
  setTimeout(() => el.remove(), 3500);
}

export function closeMenu() {
  const menu = $('.context-menu');
  menu?.remove();
  return !!menu;
}
export function showMenu(x, y, items) {
  closeMenu();
  const menu = h('div', { class: 'context-menu', role: 'menu' }, items.map(([label, action, disabled]) =>
    h('button', { type: 'button', role: 'menuitem', disabled: !!disabled, onclick: () => { closeMenu(); action(); } }, label)));
  menu.addEventListener('keydown', (e) => {
    const all = [...menu.querySelectorAll('button:not(:disabled)')], i = all.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus(); }
    if (e.key === 'Escape' || e.key === 'Tab') closeMenu();
  });
  document.body.append(menu);
  menu.style.left = `${Math.max(4, Math.min(x, innerWidth - menu.offsetWidth - 4))}px`;
  menu.style.top = `${Math.max(4, Math.min(y, innerHeight - menu.offsetHeight - 4))}px`;
  menu.querySelector('button:not(:disabled)')?.focus();
}
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.context-menu')) closeMenu(); });

// Tooltips for anything with data-tip, on hover (mouse) and keyboard focus.
let tip, tipTimer;
const hideTip = () => { clearTimeout(tipTimer); tip?.remove(); };
function showTip(target, delay) {
  hideTip();
  tipTimer = setTimeout(() => {
    if (!target.isConnected) return;
    const r = target.getBoundingClientRect();
    tip = h('div', { id: 'tooltip', role: 'tooltip' }, target.dataset.tip);
    document.body.append(tip);
    tip.style.left = `${Math.max(4, Math.min(r.left, innerWidth - tip.offsetWidth - 4))}px`;
    tip.style.top = `${r.bottom + 6 + tip.offsetHeight > innerHeight ? r.top - tip.offsetHeight - 6 : r.bottom + 6}px`;
  }, delay);
}
document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const t = e.target.closest('[data-tip]');
  if (t) showTip(t, 400); else hideTip();
});
document.addEventListener('focusin', (e) => { if (e.target.matches('[data-tip]:focus-visible')) showTip(e.target, 100); });
for (const type of ['focusout', 'pointerdown', 'keydown', 'wheel']) document.addEventListener(type, hideTip, { passive: true });
