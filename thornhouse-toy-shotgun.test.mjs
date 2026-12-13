import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';
const {Run,Grafts,Smith,Shotgun,tile,overlaps}=loadThornhouse('({Run:ThornGame.Run,Grafts:ThornGrafts,Smith:ThornSmith,Shotgun:ThornShotgun,tile:ThornDungeon.TILE_WIDTH,overlaps:ThornGame.overlaps})');
const aim={x:1,y:0};
function take(g,id,replace){
  g.phase='reward';g.offers=[id];assert.ok(g.choose(id,replace?{replace}:undefined));
}
function arena(){
  const g=new Run(735);g.start('gardener');take(g,'toyShotgun');
  g.beds=[];g.enemies=[];g.room.clear=true;g.room.drops=[];
  Object.assign(g.player,{x:150,y:150,shoot:0});return g;
}
function fire(g){Grafts.fire(g,aim)}
function near(a,b){assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)}
function forge(g){
  g.room.smith={x:g.player.x,y:g.player.y};assert.ok(g.tool());assert.equal(g.phase,'smith');
}
function four(g,rate=.75){
  for(let i=0;i<4;i++){g.clock=i/rate;fire(g)}
  assert.equal(g.player.volley,4);assert.equal(g.reloading,true);
}
test('4 independent pellets share one volley and one book trigger; overlapping contacts deal 520%',()=>{
  const g=arena(),e=g.spawn('bud',170,150);Object.assign(e,{hp:50,max:50,r:10,armor:0});
  g.book={id:'bookMark',rank:1};Grafts.aimAndFire(g,{x:0,y:0},false);
  assert.equal(g.bolts.length,4);assert.equal(g.player.volley,1);
  const [a,b,c,d]=g.bolts;
  for(const pellet of g.bolts){near(pellet.speed,364);near(pellet.power,2.6);assert.equal(pellet.attack,a.attack)}
  for(const diff of [b.heading-a.heading,c.heading-b.heading,d.heading-c.heading])near(diff*180/Math.PI,11.25);
  near(a.heading,-d.heading);Grafts.update(g,.18,overlaps);
  near(50-e.hp,10.4);assert.equal(g.bookMarkCount,1);
});
test('3m acquisition, retained lock and projectile endpoint share a hard cap; cover blocks pellets',()=>{
  for(const toolbox of [0,1]){
    const g=arena();if(toolbox)take(g,'toolbox');
    const e=g.spawn('bud',g.player.x+3*tile+4,g.player.y);Object.assign(e,{r:4,hp:100,max:100});
    assert.equal(Grafts.targetPlan(g,{x:0,y:0}).target,e);
    g.attackTarget=e;e.x+=.01;assert.equal(Grafts.targetPlan(g,{x:0,y:0}).target,null);
    fire(g);const pellets=g.bolts.slice();Grafts.update(g,1,overlaps);
    assert.equal(g.bolts.length,0);assert.equal(e.hp,100);
    for(const b of pellets)near(Math.hypot(b.x-g.player.x,b.y-g.player.y),3*tile);
    e.x=g.player.x+30;g.clock+=2;g.beds=[{x:g.player.x+8,y:120,w:4,h:60,hp:Infinity}];
    assert.equal(Grafts.targetPlan(g,{x:0,y:0}).target,null);fire(g);Grafts.update(g,.5,overlaps);assert.equal(e.hp,100);
  }
});
test('the fan stays centered on the selected aim on successive volleys at maximum range',()=>{
  const bearing=.36;
  for(const toolbox of [false,true])for(const manualOffset of [null,0,.019]){
    const g=arena();if(toolbox)take(g,'toolbox');
    const distance=3*tile+4;
    const enemy=g.spawn('bud',g.player.x+distance*Math.cos(bearing),g.player.y+distance*Math.sin(bearing));
    Object.assign(enemy,{hp:100,max:100,r:4});
    for(const [color,degrees] of [['',11.25],['red',11.25],['yellow',4.73],['blue',11.25]]){
      Shotgun.setMagazine(g,color);
      const angle=bearing+(manualOffset??0);
      const input=manualOffset===null?{x:0,y:0}:{x:Math.cos(angle),y:Math.sin(angle)};
      Grafts.aimAndFire(g,input,false);
      assert.equal(g.attackTarget,enemy);near(g.player.lastScatter.angle,angle);
      assert.equal(g.bolts.length,4);
      g.bolts.forEach((bolt,i)=>near(bolt.heading,angle+(i-1.5)*degrees*Math.PI/180));
      g.bolts=[];g.clock+=2;
    }
  }
});
test('a pellet aimed directly at the 3m edge hits on fine or coarse updates; a narrow target between pellets can be missed',()=>{
  for(const frame of [1/120,.033,.5])for(const aligned of [false,true]){
    const g=arena(),distance=3*tile+4,bearing=.36;
    const e=g.spawn('bud',g.player.x+distance*Math.cos(bearing),g.player.y+distance*Math.sin(bearing));
    Object.assign(e,{hp:100,max:100,r:4,armor:0});
    const angle=bearing+(aligned?5.625*Math.PI/180:0);
    Grafts.aimAndFire(g,{x:Math.cos(angle),y:Math.sin(angle)},false);
    assert.equal(g.bolts.length,4);
    for(let elapsed=0;elapsed<.6;elapsed+=frame)Grafts.update(g,frame,overlaps);
    near(100-e.hp,aligned?g.attackPower*1.3:0);
  }
});
test('both inner yellow pellets graze a target at the true range limit regardless of frame rate',()=>{
  for(const frame of [1/120,.033,.5]){
    const g=arena();Shotgun.setMagazine(g,'yellow');
    const e=g.spawn('bud',g.player.x+3*tile+8,g.player.y);
    Object.assign(e,{hp:100,max:100,r:8,armor:0});Grafts.aimAndFire(g,{x:0,y:0},false);
    for(let elapsed=0;elapsed<.6;elapsed+=frame)Grafts.update(g,frame,overlaps);
    near(100-e.hp,2*g.attackPower*1.3);
  }
});
test('fixed firing clock ignores speed bonuses, locks actions while reloading, and advances only in play',()=>{
  const g=arena();g.talents.focus=12;g.foods.food06=3;g.trinkets.junk03=6;g.smithStats.haste=3;
  for(let i=0;i<4;i++){
    g.clock=i/.75;fire(g);g.clock+=1/.75-.001;
    fire(g);assert.equal(g.player.volley,i+1);
  }
  g.clock=4.01;const until=g.player.reloadUntil;near(until,6);
  const x=g.player.x;g.step(.03,{x:1,ax:1,dash:true,tool:true});
  assert.ok(g.player.x>x);assert.equal(g.player.dashTime,0);assert.equal(g.player.toolTime,0);
  g.phase='reward';const clock=g.clock;g.step(2,{ax:1});near(g.clock,clock);g.phase='play';
  g.enter(g.roomId);near(g.player.reloadUntil,until);assert.ok(g.reloading);
  g.clock=until-.001;fire(g);assert.equal(g.player.volley,4);
  g.clock=until;fire(g);assert.equal(g.player.volley,5);assert.equal(g.player.shellsUsed,1);
});
test('15-coin color swaps replace the prior effect, reject duplicates and insufficient funds, and do not refill ammunition',()=>{
  const g=arena();g.coins=45;assert.equal(Smith.buyMagazine(g,'red'),false);
  forge(g);assert.ok(Smith.buyMagazine(g,'red'));assert.equal(Smith.buyMagazine(g,'red'),false);
  assert.equal(g.coins,30);g.phase='play';
  fire(g);g.clock=1/1.21-.001;fire(g);assert.equal(g.player.volley,1);g.clock=1/1.21;fire(g);assert.equal(g.player.volley,2);
  g.clock=5;forge(g);assert.ok(Smith.buyMagazine(g,'yellow'));assert.equal(Shotgun.rate(g),.75);
  g.phase='play';fire(g);const y=g.bolts.slice(-4);near((y[1].heading-y[0].heading)*180/Math.PI,4.73);
  assert.equal(g.player.shellsUsed,3);g.clock=7;forge(g);assert.ok(Smith.buyMagazine(g,'blue'));assert.equal(g.coins,0);
  assert.equal(Smith.buyMagazine(g,'red'),false);g.phase='play';fire(g);
  const b=g.bolts.slice(-4);near((b[1].heading-b[0].heading)*180/Math.PI,11.25);
  assert.equal(g.player.shellsUsed,4);assert.equal(g.reloading,false);
  g.clock+=1/.75;fire(g);near(g.player.reloadUntil-g.clock,1.43);assert.equal(g.reloading,true);
  take(g,'thorn',['toyShotgun']);assert.equal(g.reloading,false);assert.equal(g.shotgunColor,undefined);
  forge(g);g.coins=100;assert.equal(Smith.buyMagazine(g,'blue'),false);
});
test('all active character skills respect the reload; each perfume double uses its own ammunition',()=>{
  for(const id of ['toolbox','perfume','hood','honorSword','brokenMask']){
    const g=arena();g.inventory[id]=1;four(g);
    assert.equal(g.dash(),false);assert.equal(g.player.dashCD,0);assert.equal(g.tool(),false);
  }
  const g=arena();g.inventory.perfume=1;g.spawn('bud',165,150);const image={x:151,y:150,volley:0};
  Grafts.cloneFire(g,image);assert.equal(g.bolts.length,4);near(g.bolts[0].power,1.95);
  assert.equal(image.shellsUsed,1);assert.equal(g.player.shellsUsed,undefined);
});

test('a 20% smaller pellet grazes the target at its new contact radius',()=>{
  for(const offset of [2.39,2.41]){
    const g=arena();fire(g);
    const bolt=g.bolts[0],angle=bolt.heading,r=3,across=r+offset;
    const e=g.spawn('bud',bolt.x+35*Math.cos(angle)-across*Math.sin(angle),bolt.y+35*Math.sin(angle)+across*Math.cos(angle));
    Object.assign(e,{r,hp:100,max:100});g.bolts=[bolt];Grafts.update(g,.16,overlaps);
    assert.equal(e.hp<100,offset<2.4);
  }
});
test('switching away after four blue shots starts a reload, and switching back cannot cancel it',()=>{
  const g=arena();Shotgun.setMagazine(g,'blue');const dummy=g.spawn('bud',168,150);
  dummy.hp=100;const image={x:151,y:150,volley:0};g.images=[image];
  for(let i=0;i<4;i++){g.clock=i/.75;fire(g);Grafts.cloneFire(g,image)}
  assert.equal(g.reloading,false);assert.equal(image.shellsUsed,4);
  Shotgun.setMagazine(g,'yellow');const deadline=g.clock+2;
  Shotgun.setMagazine(g,'blue');fire(g);Grafts.cloneFire(g,image);
  near(g.player.reloadUntil,deadline);near(image.reloadUntil,deadline);
  assert.equal(g.player.volley,4);assert.equal(image.volley,4);
  g.clock=deadline;fire(g);Grafts.cloneFire(g,image);
  assert.equal(g.player.shellsUsed,1);assert.equal(image.shellsUsed,1);
});
