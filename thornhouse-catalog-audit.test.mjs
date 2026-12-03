import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {loadThornhouse, buyTestEngraving} from './scripts/thornhouse-test-engine.mjs';

const {Run, relics, roster, equipment, grafts, smith, market, books, trinkets, engravings} = loadThornhouse(`({
  Run: ThornGame.Run, relics: ThornGame.RELICS, roster: ThornSurvivors.roster,
  equipment: ThornEquipment, grafts: ThornGrafts, smith: ThornSmith,
  market: ThornMarket, books: ThornBooks, trinkets: ThornTrinkets, engravings: ThornEngravings
})`);

function start(character = 'gardener') {
  const game = new Run(123);
  game.start(character);
  return game;
}

function take(game, id) {
  if (engravings.catalog[id]) return assert.ok(buyTestEngraving(game, smith, id), id);
  game.phase = 'reward';
  game.offers = [id];
  assert.ok(game.choose(id), id);
}

test('every inventory entry has its own visible name, effect and usable artwork', () => {
  const ids = new Set();
  const names = new Set();
  const icons = new Set();
  for (const catalog of [relics, market.catalog, books.catalog, trinkets.catalog]) {
    for (const [id, item] of Object.entries(catalog)) {
      assert.ok(!ids.has(id) && !names.has(item.name), id);
      ids.add(id);
      names.add(item.name);
      const effect = catalog === books.catalog ? books.description(id, 1) : item.description;
      assert.ok(item.name.trim() && effect.trim(), id);
      const icon = item.art ?? id;
      assert.ok(!icons.has(icon), id + ' shares its icon with another item');
      icons.add(icon);
      const png = readFileSync(new URL('./dist/arcade/thornhouse/art/' + icon + '.png', import.meta.url));
      assert.equal(png.toString('ascii', 12, 16), 'IHDR', id);
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [26, 26], id);
    }
  }
  assert.equal(ids.size, 194);
});

test('each obtainable relic reaches its pickup limit and all three quoted smith upgrades', () => {
  for (const [id, relic] of Object.entries(relics)) {
    const base = engravings.catalog[id]?.base || id;
    const owner = Object.entries(roster).find(([, hero]) => hero.exclusive === base);
    const game = start(owner?.[0]);
    if (id === 'seed') {
      assert.equal(game.inventory.seed, 1);
      assert.equal(game.canChoose(id), false);
      continue;
    }
    if (owner) {
      for (const other of Object.keys(roster).filter(name => name !== owner[0])) {
        assert.equal(start(other).canChoose(id), false, id);
      }
    }
    if (base !== id) {
      assert.equal(game.canChoose(id), false);
      take(game, base);
    }
    for (let count = 1; count <= relic.limit; count++) {
      take(game, id);
      assert.equal(game.inventory[base], count, id);
      if (base !== id) assert.equal(game.engraving, id);
    }
    assert.equal(game.canChoose(id), false, id);
    if (relic.category === 'attack') assert.equal(equipment.weapon(game), id);
    game.beds = [];
    game.room.smith = {x: game.player.x, y: game.player.y};
    game.room.clear = true;
    assert.ok(game.tool(), id);
    assert.equal(game.phase, 'smith');
    game.coins = 200;
    const quote = () => smith.options(game, 'relic').find(option => option.id === base);
    if (base === 'honorSword') {
      assert.equal(quote(), undefined);
      continue;
    }
    for (let rank = 0; rank < 3; rank++) {
      const offer = quote();
      assert.equal(offer.name, relic.name, id);
      assert.ok(offer.label && Number.isFinite(offer.before) && Number.isFinite(offer.after), id);
      assert.notEqual(offer.after, offer.before, id);
      const balance = game.coins;
      assert.ok(smith.buy(game, 'relic', base, rank), id);
      assert.equal(game.coins, balance - offer.cost, id);
      assert.equal(quote().before, offer.after, id);
      assert.equal(smith.buy(game, 'relic', base, rank), false, id);
    }
    assert.equal(smith.buy(game, 'relic', base, 3), false, id);
  }
});

test('both pickup orders expose the same effect to both components of every fusion', () => {
  const all = Object.fromEntries(Object.keys(relics).map(id => [id, 1]));
  const recipes = grafts.active(all);
  assert.equal(recipes.length, 31);
  for (const recipe of recipes) {
    for (const [held, added] of [[recipe.a, recipe.b], [recipe.b, recipe.a]]) {
      const game = start();
      take(game, held);
      const preview = grafts.potential(game.inventory, added);
      assert.equal(preview.length, 1, recipe.name);
      assert.equal(preview[0].name, recipe.name);
      take(game, added);
      for (const id of [held, added]) {
        const active = grafts.active(game.inventory, id);
        assert.equal(active.length, 1, id);
        assert.equal(active[0].name, recipe.name);
        assert.equal(grafts.describeCombo(game.inventory, active[0]), recipe.description);
      }
    }
  }
});

test('each jar item is purchased through the displayed offer and deducted exactly once', () => {
  for (const [id, item] of Object.entries(market.catalog)) {
    const game = start();
    game.phase = 'play';
    game.room.clear = true;
    game.room.jar = {x: game.player.x, y: game.player.y, stock: [id]};
    assert.ok(game.tool(), id);
    assert.equal(game.phase, 'shop');
    assert.match(market.change(game, id), /→/, id);
    const price = market.price(game, id);
    game.coins = price - 1;
    assert.equal(market.purchase(game, id), false, id);
    game.coins = price;
    assert.ok(market.purchase(game, id), id);
    assert.equal(game.coins, 0);
    assert.equal((item.kind === 'food' ? game.foods : game.pendants)[id], 1, id);
    assert.equal(market.purchase(game, id), false, id);
  }
});
