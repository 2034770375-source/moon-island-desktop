import './styles.css';
import { createGame } from './game/createGame';
import { appStore } from './store';
import { AppUI } from './ui/AppUI';

const gameContainer = document.querySelector<HTMLElement>('#game-container');

if (!gameContainer) {
  throw new Error('Game container is missing.');
}

const ui = new AppUI(appStore);
const { game, scene } = createGame(gameContainer, appStore);

ui.setScene({
  travelTo: (locationId) => scene.travelTo(locationId),
  setTheme: () => scene.setTheme(),
});

ui.showFirstRun();

window.addEventListener('beforeunload', () => {
  game.destroy(true);
});

