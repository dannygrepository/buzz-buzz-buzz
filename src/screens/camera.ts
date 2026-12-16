import { register, h, backButton } from '../router';
register('cameraSetup', (el) => { el.append(backButton(), h('h2', {}, 'Coming soon')); });
