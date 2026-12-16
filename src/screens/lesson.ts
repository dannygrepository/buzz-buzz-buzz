import { register, h, backButton } from '../router';
register('lesson', (el) => { el.append(backButton(), h('h2', {}, 'Coming soon')); });
