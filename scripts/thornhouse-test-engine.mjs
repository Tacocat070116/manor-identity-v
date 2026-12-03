import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const base = new URL('../dist/arcade/thornhouse/', import.meta.url);
const html = readFileSync(new URL('index.html', base), 'utf8');
const scripts = Array.from(html.matchAll(/<script\s+src="([^"]+)"[^>]*><\/script>/g), match => match[1].split('?')[0]);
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
