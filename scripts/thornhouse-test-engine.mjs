import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const base = new URL('../dist/arcade/thornhouse/', import.meta.url);
// Keep the previous playable entry outside the Pages artifact during renewal.
export const gameEntry = readFileSync(new URL('./fixtures/thornhouse.html', import.meta.url), 'utf8');
const scripts = Array.from(gameEntry.matchAll(/<script\s+src="([^"]+)"[^>]*><\/script>/g), match => match[1].split('?')[0]);
const engineIndex = scripts.indexOf('engine.js');
if (engineIndex === -1) throw new Error('The Thornhouse entry point does not load engine.js');

export function loadThornhouse(expression) {
  const context = vm.createContext({});
  for (const filename of scripts.slice(0, engineIndex + 1)) {
    const source = readFileSync(new URL(filename, base), 'utf8');
    vm.runInContext(source, context, {filename});
  }
  return vm.runInContext(expression, context);
}

// Visit a funded forge, then return to the encounter being exercised by the caller.
export function buyTestEngraving(game, smith, id) {
  const {clear, smith: station} = game.room, coins = game.coins;
  game.room.clear = true;
  game.room.smith = {x:game.player.x, y:game.player.y};
  game.phase = 'smith';
  game.coins = 100;
  const purchased = smith.engrave(game, id);
  Object.assign(game.room, {clear, smith:station});
  game.phase = 'play';
  game.coins = coins;
  return purchased;
}
