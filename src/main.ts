import './style.css';
import { GameEngine } from './game/engine';
import { GameRenderer } from './game/renderer';
import { AccountMenu } from './ui/accountMenu';
import { GameUI } from './ui/ui';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const renderer = new GameRenderer(canvas);

let ui: GameUI;
let accountMenu: AccountMenu;

const engine = new GameEngine({
  onToast: (msg, tone) => ui?.showToast(msg, tone),
  onUiDirty: () => ui?.refreshModals(),
  onOpenInventory: (tab) => ui?.openInventory(tab),
  onAccountLoaded: () => {
    ui?.buildSkillBar();
    ui?.refreshModals();
  },
  onLoggedOut: () => {
    ui?.closeAllModals();
    accountMenu?.showTitleScreen();
    ui?.showToast('Đã lưu tiến trình và đăng xuất!', 'info');
  },
});

ui = new GameUI(engine, () => accountMenu?.open('saves'));
accountMenu = new AccountMenu(
  engine,
  (msg, tone) => ui.showToast(msg, tone),
  () => ui.openHelp()
);

renderer.resize();
window.addEventListener('resize', () => renderer.resize());

// 100% Keyboard-first controls
window.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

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
  engine.saveNow();
});

window.addEventListener('beforeunload', () => {
  engine.saveNow();
});

let lastTime = performance.now();
function loop(now: number): void {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  engine.update(dt);
  renderer.render(engine);

  if (engine.loggedIn) {
    ui.updateHud();
  }
  accountMenu.tickPreviews(engine.time);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
