import './styles.css';
import { go, mount } from './router';
import { createField } from './draw/field';
import { isMuted, setMuted, audio } from './audio/music';
import './screens/menus';
import './screens/camera';
import './screens/lesson';
import './screens/game';

async function boot() {
  createField(document.getElementById('field') as HTMLCanvasElement);
  mount(document.getElementById('screen')!);

  const sound = document.getElementById('sound') as HTMLButtonElement;
  const paint = () => {
    sound.textContent = isMuted() ? '🔇' : '🔊';
    sound.ariaLabel = isMuted() ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off';
  };
  paint();
  sound.onclick = () => {
    audio();
    setMuted(!isMuted());
    paint();
  };
  // Browsers only allow sound after a tap.
  window.addEventListener('pointerdown', () => audio(), { once: true });

  await document.fonts.ready.catch(() => undefined);
  go('title');
}

void boot();
