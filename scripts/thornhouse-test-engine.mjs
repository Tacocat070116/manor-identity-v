import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const base = new URL('../dist/arcade/thornhouse/', import.meta.url);
export const gameEntry = readFileSync(new URL('./fixtures/thornhouse.html', import.meta.url), 'utf8');
const scripts = Array.from(gameEntry.matchAll(/<script\s+src="([^"]+)"[^>]*><\/script>/g), match => match[1].split('?')[0]);
const engineIndex = scripts.indexOf('engine.js');
if (engineIndex === -1) throw new Error('The Thornhouse entry point does not load engine.js');

function loadEngine(expression, fixture) {
  const context = vm.createContext({});
  for (const filename of scripts.slice(0, engineIndex + 1)) {
    const source = readFileSync(new URL(filename, base), 'utf8');
    vm.runInContext(source, context, {filename});
  }
  if (fixture) fixture(context);
  return vm.runInContext(expression, context);
}

export function loadThornhouse(expression) {
  return loadEngine(expression);
}

// This fixture lives only in an isolated test VM. The shipped roster stays empty.
export function loadCombatHarness(expression) {
  return loadEngine(expression, context => {
    vm.runInContext(`
      ThornSurvivors.roster.testActor = {name:'전투 시험체'};
      ThornSurvivors.defaultId = 'testActor';
    `, context);
  });
}
