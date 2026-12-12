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

// Input bindings
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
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

canvas.addEventListener('mousemove', (e) => {
  engine.setMouseScreen(e.clientX, e.clientY);
});

canvas.addEventListener('mousedown', (e) => {
  engine.setMouseScreen(e.clientX, e.clientY);
  if (e.button === 0) {
    engine.mouseDown = true;
  } else if (e.button === 2 && !engine.paused) {
    engine.castSkill('SHIFT');
  }
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    engine.mouseDown = false;
  }
});

// Welcome hint
ui.showToast('Chào mừng đến RPG Farm 2D! Di chuyển WASD, đánh Chuột trái, bấm B mở Shop.', 'info');

// Main loop
let lastTime = performance.now();
function loop(now: number): void {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  engine.update(dt, window.innerWidth, window.innerHeight);
  renderer.render(engine);
  ui.updateHud();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
