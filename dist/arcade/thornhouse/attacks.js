'use strict';
const ThornAttacks = (() => {
  const Passives=typeof module==='undefined'?ThornPassives:require('./combat-passives.js');
  const Books=typeof module==='undefined'?ThornBooks:require('./spellbooks.js');
  const Temper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  function volley(melee = false, sequence = 0, reach = 39) {
    return {first: null, melee, sequence, reach, arcs: new Set()};
  }
  function refresh(enemy, melee, clone=false, duration=3) {
    if (!enemy.burn) enemy.burn = {age: 0, nextTick: .5, left: duration, melee};
    else { enemy.burn.left = duration; enemy.burn.melee = melee; }
    if(!clone)enemy.burn.strongLeft=duration;
  }
  function hit(game, enemy, power, attack, source='primary') {
    if (!game.canBasicAttack(enemy) || power <= 0) return 0;
    const first=attack.first===null;
    if (first) {
      attack.first = enemy.id;
      if (game.inventory.ember) refresh(enemy, attack.melee,attack.clone,Passives.burnDuration(game,3));
    }
    const dealt=game.damage(enemy,power,attack.melee,source==='fork'?(attack.clone?.5:1):0,source);
    if(first&&dealt>0)Books.firstHit(game,enemy,attack);
    return dealt;
  }
  function updateBurns(game, dt) {
    // Snapshot the active targets so simultaneous ticks are independent of array order.
    const burning = game.enemies.filter(e => e.hp > 0 && e.burn);
    const crowd = burning.length > 1 ? .75 : 1;
    for (const e of burning) {
      const burn = e.burn;
      const fullUntil=burn.age+(burn.strongLeft||0);
      const elapsed = Math.min(dt, burn.left);
      burn.left -= elapsed;
      burn.age += elapsed;
      while (burn.nextTick <= burn.age + 1e-8 && e.hp > 0) {
        // Use the tier for the elapsed half second, including at 1.5 s boundaries.
        const tier = Math.min(3, Math.floor((burn.nextTick - .25) / 1.5));
        const casterScale=burn.nextTick<=fullUntil+1e-8?1:Temper.value(game,'perfume')/100*.5;
        const damage=game.attackPower * casterScale * (Temper.value(game,'ember')/600) * (1 + tier * .20) * crowd;
        game.damage(e,Passives.burnDamage(game,damage));
        burn.nextTick += .5;
      }
      burn.strongLeft=Math.max(0,(burn.strongLeft||0)-elapsed);
      if (burn.left < 1e-8 || e.hp <= 0) e.burn = null;
    }
  }
  function style(bag, options = {}) {
    if (options.lance) return 'lens';
    if (options.burst) return 'echo';
    for (const key of ['crescent','moon','ember','coil','prism','mirror','compass','split','bloom','thorn']) {
      if (bag[key]) return key;
    }
    return 'seed';
  }
  return {volley, refresh, hit, updateBurns, style};
})();
if (typeof module !== 'undefined') module.exports = ThornAttacks;
