import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const base=new URL('./dist/arcade/thornhouse/',import.meta.url);
const ctx=vm.createContext({});
const html=readFileSync(new URL('index.html',base),'utf8');
for(const [,name] of html.matchAll(/<script src="([^"]+)"><\/script>/g)){
 vm.runInContext(readFileSync(new URL(name,base),'utf8'),ctx,{filename:name});
 if(name==='engine.js')break;
}
const {Run,Books}=vm.runInContext('({Run:ThornGame.Run,Books:ThornBooks})',ctx);
const titles=Object.keys(Books.catalog);
function offer(g,id){g.phase='reward';g.offers=[id]}
test('all seven spellbooks stack to three and can replace each other after a second confirmation',()=>{
 for(const held of titles)for(const fresh of titles.filter(id=>id!==held)){
  const g=new Run(201);g.start();
  for(let rank=1;rank<=3;rank++){
   offer(g,held);assert.ok(g.choose(held));assert.equal(g.book.rank,rank);
  }
  assert.equal(g.canChoose(held),false);assert.equal(g.canChoose(fresh),true);
  offer(g,fresh);
  assert.equal(g.choose(fresh),false);
  assert.equal(g.choose(fresh,{replace:[held],heldRank:2}),false);
  assert.equal(g.choose(fresh,{replace:[fresh],heldRank:3}),false);
  assert.equal(g.phase,'reward');assert.equal(g.book.id,held);assert.equal(g.book.rank,3);
  assert.ok(g.choose(fresh,{replace:[held],heldRank:3}));
  assert.equal(g.book.id,fresh);assert.equal(g.book.rank,1);assert.equal(g.canChoose(held),true);
  assert.equal(g.choose(fresh,{replace:[held],heldRank:3}),false);
 }
});
test('a full spellbook still rolls other titles at the normal nine percent slot rate',()=>{
 const g=new Run(503);g.start();
 for(let i=0;i<3;i++){offer(g,titles[0]);assert.ok(g.choose(titles[0]))}
 const found=new Set();let books=0;
 for(let i=0;i<4000;i++){
  const offers=g.drawRewards();assert.equal(new Set(offers).size,3);
  for(const id of offers)if(Books.catalog[id]){found.add(id);books++}
 }
 assert.deepEqual([...found].sort(),titles.slice(1).sort());
 assert.ok(Math.abs(books/12000-.09)<.01);
});
test('confirmed replacement ends lingering book effects and preserves the base weapon',()=>{
 const g=new Run(408);g.start();offer(g,'bookReturn');g.choose('bookReturn');
 const weapon={power:2},enchanted={power:2,leaf:true,bookReturn:.6};
 const natural={returning:true,power:2.64,leaf:true,bookReturn:.6,bookCrescent:true,naturalReturnPower:1.44};
 g.bolts=[weapon,enchanted,natural,{book:true},{returning:true,bookReturn:.6}];
 g.bookQueue=[{at:2}];g.bookMarkCount=2;g.bookMarkTarget=13;g.bookSide=-1;
 g.enemies=[{bookFrostUntil:8,bookSlow:.26}];
 offer(g,'bookEcho');assert.equal(g.choose('bookEcho'),false);assert.equal(g.bookQueue.length,1);
 assert.ok(g.choose('bookEcho',{replace:['bookReturn'],heldRank:1}));
 assert.equal(g.bookQueue.length,0);assert.equal(g.bookMarkTarget,null);assert.equal(g.bookMarkCount,0);assert.equal(g.bookSide,0);
 assert.equal(g.bolts.length,3);assert.ok(g.bolts.includes(weapon));assert.equal(enchanted.leaf,false);
 assert.equal(natural.leaf,true);assert.equal(natural.power,1.44);assert.equal(g.enemies[0].bookSlow,undefined);
 assert.equal(g.inventory.seed,1);
});
