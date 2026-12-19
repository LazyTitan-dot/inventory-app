import { astraStyles } from '../components/astraStyles';
export function mountShadowHome(el: HTMLElement) {
  const root = el.shadowRoot ?? el.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = astraStyles;
  const viewport = document.createElement('div');
  viewport.className = 'home-viewport';
  const body = document.createElement('div');
  body.className = 'home-body';
  viewport.append(body);
  root.replaceChildren(style, viewport);
  const resize = () => {
    if (el.clientHeight) {
      el.style.setProperty('--home-height', `${el.clientHeight}px`);
      el.style.setProperty('--home-top', `${el.getBoundingClientRect().top}px`);
    }
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  return { root, body, dispose: () => ro.disconnect() };
}
