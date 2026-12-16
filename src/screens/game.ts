import { register, h, backButton } from '../router';
register('game', (el) => { el.append(backButton(), h('h2', {}, 'Coming soon')); });
