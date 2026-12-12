import './style.css';
import { GameEngine } from './game/engine';
import { GameRenderer } from './game/renderer';
import { GameUI } from './ui/ui';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const renderer = new GameRenderer(canvas);

let ui: GameUI;

const engine = new GameEngine({
  onToast: (msg, tone) => ui?.showToast(msg, tone),
  onUiDirty: () => ui?.refreshModals(),
  onToggleShop: () => ui?.toggleModal('shop'),
  onToggleStats: () => ui?.toggleModal('stats'),
});

ui = new GameUI(engine);

renderer.resize();
window.addEventListener('resize', () => renderer.resize());

// 100% Keyboard-first controls (NRO style!)
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
    e.preventDefault();
  }
  if (!e.repeat) {
    engine.handleKeyDown(e.code);
  }
});

window.addEventListener('keyup', (e) => {
  engine.handleKeyUp(e.code);
});

window.addEventListener('blur', () => {
  engine.clearInputs();
});

ui.showToast('Chào mừng đến Ngự Kiếm Tu Tiên 2D! A/D chạy · Wx2 ngự kiếm bay · 1-5 (hoặc J/K/L/U/I) đánh · T bật Auto.', 'info');

let lastTime = performance.now();
function loop(now: number): void {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  engine.update(dt);
  renderer.render(engine);
  ui.updateHud();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
