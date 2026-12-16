export type ScreenName =
  | 'title'
  | 'cameraSetup'
  | 'noCamera'
  | 'lessons'
  | 'lesson'
  | 'levels'
  | 'game'
  | 'results';

export type Params = Record<string, unknown>;
export type Cleanup = () => void;
export type Screen = (root: HTMLElement, params: Params) => Cleanup | void;

const screens = new Map<ScreenName, Screen>();
let current: Cleanup | void;
let root: HTMLElement;

export function register(name: ScreenName, screen: Screen) {
  screens.set(name, screen);
}

export function mount(el: HTMLElement) {
  root = el;
}

export function go(name: ScreenName, params: Params = {}) {
  current?.();
  current = undefined;
  root.innerHTML = '';
  root.dataset.screen = name;
  const screen = screens.get(name);
  if (!screen) throw new Error(`No screen ${name}`);
  const page = document.createElement('section');
  page.className = `screen screen-${name}`;
  root.append(page);
  current = screen(page, params);
}

/** Tiny HTML helper: h('button.primary', { onclick }, 'Play'). */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K | `${K}.${string}`,
  props: Partial<HTMLElementTagNameMap[K]> & { dataset?: Record<string, string> } = {},
  ...children: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name as K);
  if (classes.length) el.className = classes.join(' ');
  const { dataset, ...rest } = props;
  Object.assign(el, rest);
  if (dataset) Object.assign(el.dataset, dataset);
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

export function backButton(label = 'Back'): HTMLButtonElement {
  return h('button.back', { onclick: () => go('title'), ariaLabel: `${label} to title` }, '‹ ', label);
}
