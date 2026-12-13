'use strict';
const ThornFieldRelics=(()=>{
  const {W,H}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const Books=typeof module==='undefined'?ThornBooks:require('./spellbooks.js');
  const base=typeof module==='undefined'?ThornPatterns:require('./attack-patterns.js');
  const expansion=typeof module==='undefined'?ThornAttackExpansion:require('./attack-expansion.js');
  const core=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const tempering=typeof module==='undefined'?ThornFieldTempering:require('./field-tempering.js');
  const rules={...base,...expansion.rules};
  const artIDs=new Map(Object.entries(rules).map(([id,rule])=>[rule,id]));
  const paths=typeof module==='undefined'?ThornPaths:require('./attack-paths.js');
  const relics=Object.fromEntries(Object.entries(rules).map(([id,p])=>[id,{name:p.name,description:p.description,category:'attack',limit:1}]));
  const faucet='field01',fork='field41',tau=Math.PI*2;
  // These weapons determine contact from their own placement, path or timed trigger.
  // A toolbox swing still supplies their frontal sector, but an immediate hit would spend
  // the target's hit record before the blades cross, the mine erupts or the pearls arrive.
  const timedOrPlaced=new Set([
    'field11','field17','field28','field35','field39','field47','field49','field64','field66','field82',
    'atk02','atk04','atk05','atk07','atk08','atk12','atk13','atk14','atk15','atk16','atk17'
  ]);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const keys=bag=>Object.keys(bag).filter(id=>rules[id]).sort();
  const recipes=[
    {a:faucet,b:fork,lead:faucet,name:'수압 작살',description:'물줄기가 피해를 줄 때마다 맞은 적에게 포크를 꽂습니다. 첫 적에게 공격력의 75% 피해를 주고 뒤쪽 적은 관통 순서에 따라 피해가 줄어듭니다. 적마다 실제 입힌 피해의 70%(보스 40%)를 기록하며 처형하면 2초간 공격 속도가 30% 증가합니다.'},
    {a:'field26',b:'field17',lead:'field26',name:'가시 방울',description:'도꼬마리가 적에게 3초간 붙습니다. 붙은 적이 피해를 받으면 그 적을 중심으로 방울 파동이 퍼져 주변 적을 공격합니다. 여러 적에게 붙어도 방울은 1.5초에 한 번만 울립니다.'},
    {a:'field39',b:'field10',lead:'field39',name:'줄톱 덫',description:'겨눈 쪽으로 0.18초 동안 톱줄을 풀어 고정합니다. 처음 팽팽해진 줄을 건드린 적에게 톱날이 걸려 0.2초마다 최대 세 번 갈아냅니다. 적이 줄을 벗어나면 톱날이 풀립니다.'},
    ...expansion.recipes
  ];
  const pairKey=(a,b)=>[a,b].sort().join('+');
  const recipeByPair=new Map(recipes.map(r=>[pairKey(r.a,r.b),r]));
  function pair(a,b){return recipeByPair.get(pairKey(a,b))}
  function preview(bag,id){return recipes.filter(r=>r.a===id&&bag[r.b]||r.b===id&&bag[r.a])}
  function formFor(g){
    const [first,second]=g.fieldSlots;
    const recipe=second?pair(first,second):null;
    return {lead:recipe?.lead||first||'seed',recipe:recipe||null};
  }
  function signalWindup(g,e){
    if(e.wind>0)return e.wind;
    if(!e.cast)return Infinity;
    const event=e.cast.events[0];
    let wait=event&&event.when-e.cast.time<=.65?Math.max(0,event.when-e.cast.time):Infinity;
    for(const h of g.hazards){
      if(h.design&&h.owner===e.id&&h.delay<=0&&h.wait>0)wait=Math.min(wait,h.wait);
    }
    return wait;
  }
  function activeSiphon(g,owner){
    return g.patternStrokes.find(s=>s.weapon==='atk06'&&s.cast.owner===owner&&!s.finished&&
      g.enemies.includes(s.latched)&&g.canBasicAttack(s.latched)&&Ranges.inRange(owner,s.latched,s.reach)&&g.hasTargetSight(owner,s.latched)&&g.clearPath(owner,s.latched,1));
  }
  // A centerline shot can pass a stationary enemy on both sides. Sample the existing
  // lanes once per weapon to turn the cast without changing its travel or hit width.
  const curved=new Set(['field04','field11','field16','field73','atk14']);
  const aimPaths=new Map();
  function curvedHeading(g,lead,origin,e,reach){
    const heading=angle(origin,e);
    if(!curved.has(lead))return heading;
    const key=lead+':'+reach;
    let samples=aimPaths.get(key);
    const rule=rules[lead];
    if(!samples){
      samples=[];
      const stroke={x:0,y:0,angle:0,reach,shape:rule.shape,weapon:lead};
      const add=(x,y)=>samples.push({x,y,r:Math.hypot(x,y),angle:Math.atan2(y,x)});
      for(let i=0;i<=48;i++){
        const segments=expansion.frame(g,stroke,i/48)||paths.frame(stroke,i/48);
        for(const {x,y,tx,ty} of segments){
          add(tx,ty);
          if(tx!==x||ty!==y){add((x+tx)/2,(y+ty)/2);add(x,y)}
        }
      }
      aimPaths.set(key,samples);
    }
    const d=dist(origin,e),margin=(rule.width+e.r)*.75;
    let best;
    for(const p of samples){
      if((p.x-d)**2+p.y*p.y<=margin*margin)return heading;
      if(Math.abs(p.r-d)<=margin*.65&&(!best||Math.abs(p.angle)<Math.abs(best.angle)))best=p;
    }
    return best?heading-best.angle:heading;
  }
  function plan(g,aim,lead=formFor(g).lead,origin=g.player,toolboxPlan=null){
    const manual=!!(aim.x||aim.y),meleeReach=toolboxPlan?.reach??null;
    const range=g.attackRange(lead,meleeReach);
    const previous=origin===g.player?g.attackTarget:origin.attackTarget;
    const profile=manual?{ideal:range.max,max:range.max}:range;
    let targets=g.autoCandidates(origin,profile,previous);
    const heading=manual?toolboxPlan?.angle??Math.atan2(aim.y,aim.x):undefined;
    if(meleeReach!==null)targets=targets.filter(e=>g.reaches(e)&&
      (heading===undefined||paths.inSwing(origin,heading,e,range.max)));
    if(lead==='atk06'){
      // The straw needs a continuously clear physical connection, including breakable cover.
      const target=targets.find(e=>g.clearPath(origin,e,1))||null;
      return {target,angle:target?(meleeReach!==null&&manual?heading:angle(origin,target)):undefined};
    }
    const guided=g.inventory.compass&&!g.inventory.prism;
    if(lead==='field66'){
      const visible=targets.filter(e=>g.clearPath(origin,e,1)&&
        (heading===undefined||Math.cos(angle(origin,e)-heading)>.60));
      const target=visible.find(e=>Number.isFinite(signalWindup(g,e)))||visible[0]||null;
      return {target,angle:target?angle(origin,target):heading};
    }
    const guide=guided ? .58*core.value(g,'compass')/100 : .28;
    const target=targets.find(e=>heading===undefined||meleeReach!==null||
      Math.cos(angle(origin,e)-heading)>Math.cos(guide))||null;
    if(target&&!manual&&meleeReach===null)return {target,angle:curvedHeading(g,lead,origin,target,range.max)};
    return {target,angle:target&&(!manual||guided&&meleeReach===null)?angle(origin,target):heading};
  }
  function stroke(g,cast,p,shape,weight,opts={}){
    const melee=cast.melee,wide=shape==='saw'?2:1;
    const originalReach=opts.reach??(melee?Math.min(cast.reach,p.reach*.28):p.reach);
    const reach=Math.min(cast.range.max,opts.reach??(melee?cast.reach:p.reach));
    const start=opts.origin||cast.origin;
    const s={...start,originalReach,visualId:p.visualId||artIDs.get(p),reach,width:(melee?Math.min(5,p.width):p.width)*wide,angle:cast.angle+(opts.turn||0),
      shape,cast,rangeOrigin:opts.rangeOrigin||cast.origin,power:cast.power*weight,
      scale:cast.scale,duration:shape==='beam'?.09:p.duration*(melee?.79:1),age:-(opts.delay||0),
      color:p.color,glyph:p.glyph,
      hit:new Set(),blocks:new Set(),stopped:new Set(),last:null,
      maxHits:shape==='fork'?1:Infinity,
      pin:opts.pin,sideEffect:!!opts.sideEffect};
    if(melee&&cast.owner===g.player)s.followPlayer=true;
    g.patternStrokes.push(s);
    return s;
  }
  // Memory belongs to the caster, so a perfume double cannot spend the player's feathers or ink.
  function casterMemory(g,owner){
    g.fieldMemory??=new WeakMap();
    if(!g.fieldMemory.has(owner))g.fieldMemory.set(owner,{feathers:0,sequences:{}});
    return g.fieldMemory.get(owner);
  }
  function weaponStroke(g,c,id,shape,weight,opts){
    const p=rules[id],s=stroke(g,c,p,shape,weight,opts);
    s.weapon=id;
    if(expansion.rules[id])expansion.init(g,s,targetable);
    switch(id){
      case 'field10': case 'field26':
        s.maxHits=1;s.power*=c.recipe?.lead==='field26'?.77:id==='field10'?.55:.53;break;
      case 'field11':
        s.bladeLanes=new Map();s.doubleCuts=new Set();break;
      case 'field16':
        s.precise=c.attack.clone||Math.hypot(g.velocity.x,g.velocity.y)<1;break;
      case 'field28': case 'field39': {
        s.followPlayer=false;
        const pathLength=c.melee?c.reach:p.reach;
        const d=Math.min(s.reach,pathLength*(id==='field28'?.53:.89));
        const line={x:s.x,y:s.y,tx:s.x+Math.cos(s.angle)*d,ty:s.y+Math.sin(s.angle)*d};
        const block=nearestBlock(g,line),t=block?Math.max(0,block.u-2/d):1;
        s.anchor={x:s.x+(line.tx-s.x)*t,y:s.y+(line.ty-s.y)*t};
        s.duration=id==='field28'?2:1.2;
        if(id==='field39')s.power*=.81;
        if(c.recipe?.lead==='field39'){s.maxHits=1;s.power*=.78}
        break;
      }
      case 'field47':
        s.winding=true;s.followPlayer=false;break;
      case 'field66': {
        const e=c.target;
        s.signal=e;
        const wait=e?signalWindup(g,e):Infinity;
        s.countering=Number.isFinite(wait);
        if(s.countering&&e.cast){
          s.signalCast=e.cast;s.signalAt=e.cast.time+wait;
        }
        s.signalPower=s.countering?1+.68*c.scale:.78;break;
      }
      case 'field17':
        s.windup=.12;s.followPlayer=false;break;
      case 'field35':
        s.followPlayer=false;s.knotTip={x:s.x,y:s.y};break;
      case 'field49':
        s.shape='quill';s.maxHits=1;break;
      case 'field55':
        c.featherFlights=(c.featherFlights||0)+1;break;
      case 'field64': {
        const dx=Math.cos(s.angle),dy=Math.sin(s.angle);
        const lane=g.enemies.filter(e=>{
          const x=e.x-s.x,y=e.y-s.y,d=x*dx+y*dy;
          return targetable(g,s,s,e)&&d>0&&d<s.reach+e.r&&Math.abs(x*dy-y*dx)<s.width+e.r&&g.clearPath(s,e,1);
        }).sort((a,b)=>dist(b,s)-dist(a,s));
        if(lane.length){
          const from=lane[0],d=Math.min(s.reach,dist(s,from));
          s.x+=dx*d;s.y+=dy*d;s.angle+=Math.PI;s.reach=d;s.followPlayer=false;
        }
        break;
      }
      case 'field82': {
        if(c.sandSet)break;
        c.sandSet=true;
        const last=c.memory.sand;
        if(last?.length>1){
          const replay=stroke(g,c,p,shape,weight*.45*c.scale,{origin:last[0],rangeOrigin:last[0],delay:.16});
          replay.sandTrail=last.slice();replay.followPlayer=false;replay.detail='sandEcho';
        }
        s.followPlayer=false;s.detail='sand';
        // A new cast snapshots only the part already flown, including bends made by the guiding pistil.
        s.sandTrail=[{x:s.x,y:s.y,d:0}];
        c.memory.sand=s.sandTrail;
        break;
      }
    }
    return s;
  }
  function cast(g,origin,heading,clone,attack,hit,target,autoAim=false){
    const {lead,recipe}=formFor(g),p=rules[lead],shape=p.shape;
    const scale=clone?.5:1,melee=!!g.inventory.toolbox&&!clone;
    const range=g.attackRange(lead,melee?attack.reach:null);
    if((lead==='atk06'||lead==='field66')&&target===undefined){
      const aim={x:Math.cos(heading),y:Math.sin(heading)};
      target=plan(g,aim,lead,origin,melee?{reach:attack.reach,angle:heading}:null).target;
    }
    if(lead==='atk06'&&(activeSiphon(g,origin)||!target))return false;
    const memory=casterMemory(g,origin),seq=(memory.sequences[lead]||0)+1;
    memory.sequences[lead]=seq;
    const mainScale=lead===fork?1:tempering.ratio(g,lead,scale);
    const partner=recipe&&(recipe.a===lead ? recipe.b : recipe.a);
    const partnerRatio=partner?tempering.ratio(g,partner,scale):1;
    const c={mainScale,partnerRatio,origin:{x:origin.x,y:origin.y},owner:origin,angle:heading,attack,melee,range,target,autoAim,scale,seq,recipe,
      reach:range.max,power:g.attackPower*(clone?core.value(g,'perfume')/100:1),
      fork:lead===fork||recipe?.b===fork,faucet:lead===faucet,memory,pinned:new Set()};
    attack.bookHeading=heading;attack.clone=clone;attack.scale=scale;attack.origin=c.origin;attack.range=range;
    const s=weaponStroke(g,c,lead,shape,mainScale,{pin:c.fork});
    if(melee)g.swings.push({x:origin.x,y:origin.y,angle:heading,reach:c.reach,arc:paths.toolboxArc,
        kind:'swing',fx:'prism',tint:p.color,life:.19,duration:.19});
    if(lead==='atk06'){
      s.latched=target;s.startHp=target.hp;s.latchAge=0;s.sips=0;s.drained=0;
      s.siphonStage=1;
      s.nextSip=expansion.sipInterval;
      return true;
    }
    if(lead===faucet&&!clone&&!melee){
      stopWater(g);
      s.flowing=true;g.waterStream=s;
    }
    if(melee){
      if(timedOrPlaced.has(lead))return true;
      const victims=g.enemies.filter(e=>targetable(g,s,origin,e)).sort((a,b)=>dist(origin,a)-dist(origin,b));
      for(const e of victims){
        if(s.hit.has(e.id))continue;
        mark(g,s,{x:origin.x,y:origin.y,tx:e.x,ty:e.y},true,.15);
        impact(g,s,e,hit,paths.bodyContact(origin,e));
        if(s.latched||s.hit.size>=s.maxHits)break;
      }
      if(!victims.length||c.faucet)s.finished=true;
    }
    return true;
  }
  const walls=[{x:-1024,y:-1024,w:1039,h:2048},{x:W-15,y:-1024,w:1024,h:2048},
    {x:15,y:-1024,w:W-30,h:1046},{x:15,y:H-17,w:W-30,h:1024}];
  function nearestBlock(g,line){
    let first=null;
    for(const b of [...g.beds,...walls]){
      const contact=paths.box(line,b);
      if(contact&&(!first||contact.u<first.u))first={...contact,b};
    }
    return first;
  }
  function clipLine(line,block){
    const u=block?.u??1;
    return {...line,tx:line.x+(line.tx-line.x)*u,ty:line.y+(line.ty-line.y)*u};
  }
  // Curves, splinters and rings can start outside the disk and cross back into it.
  function clipRange(g,s,line){
    const origin=castOrigin(g,s),radius=s.cast.range.max;
    const ox=line.x-origin.x,oy=line.y-origin.y,dx=line.tx-line.x,dy=line.ty-line.y;
    const startSq=ox*ox+oy*oy,endSq=(ox+dx)**2+(oy+dy)**2,limit=radius*radius;
    if(startSq<=limit+1e-8&&endSq<=limit+1e-8)return line;
    const lengthSq=dx*dx+dy*dy;
    if(!lengthSq)return null;
    const dot=ox*dx+oy*dy,discriminant=dot*dot-lengthSq*(startSq-limit);
    if(discriminant<0)return null;
    const root=Math.sqrt(discriminant);
    const start=Math.max(0,(-dot-root)/lengthSq),end=Math.min(1,(-dot+root)/lengthSq);
    if(start>end)return null;
    return {...line,x:line.x+dx*start,y:line.y+dy*start,tx:line.x+dx*end,ty:line.y+dy*end};
  }
  function mark(g,s,line,head,life=.11,lane=0,detail=''){
    const beam=s.shape==='beam';
    // A lane can emit both a connecting segment and its tip in one frame.
    // The painter keeps their shared tip single while preserving every clipped trail.
    const tips=s.visualTips??=[];
    const tipKey=head?(tips[lane]??={}):null;
    const bounded=detail==='latch'?line:clipRange(g,s,line);
    const m={...(bounded||line),head,tipKey,lane,detail:detail||s.detail||'',shape:s.shape,visualId:s.visualId,glyph:s.glyph,
      harpoon:beam&&s.pin,color:s.color,width:s.width,life,maxLife:life,beam,clone:s.cast.attack.clone,angle:s.angle};
    if(bounded&&(!s.cast.melee||paths.inSwing(g.player,s.cast.angle,{x:m.tx,y:m.ty,r:1},s.cast.reach)))g.patternMarks.push(m);
    return m;
  }
  function fragmentStroke(g,parent,point,material,shape,weight,turn=0,start=point){
    // The new geometry is independent of the swing. Preserve the original volley for damage and on-hit effects.
    const cast={...parent.cast,...Ranges.fragmentBounds(point),melee:false,reach:Ranges.fragmentRange.max};
    const child=stroke(g,cast,material,shape,weight,{origin:start,reach:cast.reach,turn,sideEffect:true});
    if(shape==='ring')child.windup=0;
    return child;
  }
  function branch(g,s,point,shape,ratio,turn=0,skip=null,start=point){
    const material={visualId:s.visualId,glyph:'shard',color:s.color,width:4,duration:s.cast.melee?.27*.79:.27};
    const child=fragmentStroke(g,s,point,material,shape,ratio*s.scale,turn,start);
    if(skip)child.hit.add(skip.id);
    return child;
  }
  function castOrigin(g,s){
    return s.cast.melee?g.player:s.weapon==='atk06'?s.cast.owner:s.rangeOrigin;
  }
  function validRecipient(g,s,e){
    return g.canBasicAttack(e)&&(!s.cast.melee||paths.inSwing(g.player,s.cast.angle,e,s.cast.reach)&&g.reaches(e));
  }
  function reachable(g,s,e){
    return validRecipient(g,s,e)&&Ranges.inRange(castOrigin(g,s),e,s.cast.range.max);
  }
  function targetable(g,s,from,e){
    const origin=castOrigin(g,s);
    return reachable(g,s,e)&&g.hasTargetSight(from,e)&&
      (from.x===origin.x&&from.y===origin.y||g.hasTargetSight(origin,e));
  }
  function onWeaponHit(g,s,e,hit,point){
    const c=s.cast,mem=c.memory;
    switch(s.weapon){
      case 'field26':
        if(c.recipe?.lead==='field26')break;
        s.burrPoint={x:point.x,y:point.y};
        // The uncombined burr latches until it splits or pricks its host.
      case 'field10': case 'field39':
        if(s.weapon==='field39'&&c.recipe?.lead!=='field39')break;
        s.latched=e;s.latchTime=0;s.ticks=0;break;
      case 'field49': {
        if(c.inked)break;
        c.inked=true;
        const old=mem.ink;
        if(old&&old.id!==e.id&&g.hasTargetSight(old,e)&&g.clearPath(old,e,1)){
          const line={x:old.x,y:old.y,tx:e.x,ty:e.y};
          mark(g,s,line,false,.21,0,'ink');
          for(const o of g.enemies){
            if(o!==e&&o.id!==old.id&&paths.intersects(line,o,3)!==null&&targetable(g,s,old,o))
              hit(g,o,s.power*.58*c.scale,c.attack,'pattern');
          }
        }
        mem.ink={x:e.x,y:e.y,id:e.id};break;
      }
      case 'field55':
        if(!c.crownHit){
          c.crownHit=true;
          for(let i=0;i<mem.feathers;i++)branch(g,s,point,'lance',s.power/c.power*.36,(i-(mem.feathers-1)/2)*.31,e);
          mem.feathers=0;
        }
        break;
      case 'field73':
        if(e.hp<=0&&!c.germinated){
          c.germinated=true;
          for(const turn of [-.62,0,.62])branch(g,s,point,'lance',s.power/c.power*.45,turn,e);
        }
        break;
    }
  }
  function impact(g,s,e,hit,point=e){
    if(!reachable(g,s,e))return;
    const c=s.cast,index=s.hit.size;
    const falloff=c.faucet&&s.shape==='beam'?.75*(1-Math.min(5,index)*.15):1;
    const pin=s.pin&&!c.pinned.has(e.id);if(pin)c.pinned.add(e.id);
    let modifier=1;
    if(s.weapon==='field16'&&s.precise&&!g.enemies.some(other=>other!==e&&other.hp>0&&dist(e,other)<52))modifier+=.55*c.scale;
    if(s.weapon==='field17')modifier=.72*(1+Math.min(1,dist(s,e)/s.originalReach)*c.scale);
    if(s.weapon==='field11'&&s.hit.has(e.id)){modifier=.55*c.scale;s.doubleCuts.add(e.id)}
    if(expansion.rules[s.weapon])modifier*=expansion.modifier(g,s,e);
    // Attach before damage so the hit that plants the burr can ring the bell.
    if(s.weapon==='field26'&&c.recipe?.lead==='field26'){
      const prior=e.bellBurr;
      if(!prior||prior.until<=g.clock||!c.attack.clone||prior.stroke.cast.attack.clone)e.bellBurr={stroke:s,until:g.clock+3};
      else prior.until=g.clock+3;
    }
    const dealt=hit(g,e,s.power*falloff*modifier,c.attack,s.burrWave?'bellWave':pin?'fork':'pattern');
    s.hit.add(e.id);
    if(!dealt)return;
    const contact=c.faucet&&s.shape==='beam'?'waterHit':s.weapon==='field39'?'wireHit':s.weapon==='field17'||s.burrWave?'chimeHit':null;
    if(contact){
      const direction=angle(s,e),r=Math.min(e.r,dist(s,e));
      const x=e.x-Math.cos(direction)*r,y=e.y-Math.sin(direction)*r;
      mark(g,s,{x,y,tx:x,ty:y},false,.15,0,contact);
      if(contact==='wireHit')s.pluckedAt=g.clock;
    }
    if(s.sideEffect)return;
    onWeaponHit(g,s,e,hit,point);
    if(expansion.rules[s.weapon])expansion.onHit(g,s,e);
  }
  function sweep(g,s,path,lane,hit,targets=g.enemies){
    const line=clipRange(g,s,path);
    if(!line)return path;
    const c=s.cast,dx=line.tx-line.x,dy=line.ty-line.y;
    const block=nearestBlock(g,line),u=block?.u??1;
    const visible=clipLine(line,block);
    const hits=[];
    for(const e of targets){
      const secondBlade=s.bladeLanes?.has(e.id)&&s.bladeLanes.get(e.id)!==lane&&!s.doubleCuts.has(e.id);
      if(!reachable(g,s,e)||s.hit.has(e.id)&&!secondBlade)continue;
      const progress=paths.intersects(line,e,s.width);
      if(progress!==null&&progress<=u&&g.hasTargetSight(line,e)&&(!block||g.clearPath(line,e,1)))hits.push({progress,e});
    }
    hits.sort((a,b)=>a.progress-b.progress||dist(line,a.e)-dist(line,b.e));
    for(const {e,progress} of hits){
      if(s.hit.size>=s.maxHits)break;
      if(e.hp>0&&(!s.hit.has(e.id)||s.bladeLanes&&!s.doubleCuts.has(e.id))){
        if(s.bladeLanes&&!s.bladeLanes.has(e.id))s.bladeLanes.set(e.id,lane);
        let point=e;
        if(s.weapon==='field55'||s.weapon==='field73'||s.weapon==='field26'){
          const u=paths.circleEntry(line,e.x,e.y,e.r+s.width)??progress;
          point={x:line.x+u*dx,y:line.y+u*dy};
        }
        impact(g,s,e,hit,point);
        if(s.weapon==='atk14'){
          s.stopped.add(lane);
          visible.tx=e.x;visible.ty=e.y;
          if(s.hit.size>=s.maxHits)s.finished=true;
          return visible;
        }
      }
      if(s.finished){visible.tx=e.x;visible.ty=e.y;break}
      if(s.hit.size>=s.maxHits){visible.tx=e.x;visible.ty=e.y;s.finished=!s.latched;break}
    }
    if(block&&!s.finished&&!s.latched){
      if(!s.blocks.has(block.b)){
        s.blocks.add(block.b);
        if(g.beds.includes(block.b)&&(!c.melee||paths.inSwing(g.player,c.angle,{x:visible.tx,y:visible.ty,r:1},c.reach))){
          if(s.weapon==='atk13'&&!s.cast.soil&&Number.isFinite(block.b.hp))c.memory.soil=true;
          g.breakProp(block.b,s.power);
        }
        if(s.weapon==='field04'&&!s.shattered){
          s.shattered=true;
          for(const sign of [-1,1]){
            const along=block.axis==='x'?sign*Math.PI/2:sign<0?Math.PI:0;
            const surface={x:visible.tx,y:visible.ty};
            // Start on the exposed side, but measure the full range from the struck face.
            const start={x:surface.x-Math.sign(dx)*(block.axis==='x'?.01:0),y:surface.y-Math.sign(dy)*(block.axis==='y'?.01:0)};
            branch(g,s,surface,'lance',s.power/c.power*.52,along-c.angle,null,start);
          }
        }
      }
      s.stopped.add(lane);
    }
    return visible;
  }
  function tickLatch(g,s,dt,hit){
    const e=s.latched;
    if(!validRecipient(g,s,e)){s.finished=true;return}
    s.latchTime+=dt;
    mark(g,s,{x:e.x-2,y:e.y,tx:e.x+2,ty:e.y},true,.07,0,'latch');
    if(s.weapon==='field10'||s.weapon==='field39'){
      if(s.weapon==='field39'){
        const line={x:s.x,y:s.y,tx:s.anchor.x,ty:s.anchor.y};
        if(!targetable(g,s,s,e)||paths.intersects(line,e,s.width)===null||!g.clearPath(s,e,1)){s.finished=true;return}
        mark(g,s,line,false,.06,0,'wire');
      }
      while(s.ticks<3&&s.latchTime+1e-8>=(s.ticks+1)*.2){
        const power=s.weapon==='field39'?s.power/s.cast.mainScale*s.cast.partnerRatio:s.power;
        hit(g,e,power*.47*s.scale,s.cast.attack,'pattern');s.ticks++;
      }
      s.finished=s.ticks===3;
      return;
    }
    const radius=s.cast.melee?22:37;
    const neighbor=g.enemies.find(o=>o!==e&&g.canBasicAttack(o)&&dist(o,e)<=radius&&g.hasTargetSight(e,o)&&g.clearPath(e,o,1));
    if(neighbor){
      branch(g,s,s.burrPoint,'ring',s.power/s.cast.power*1.2);
      s.finished=true;
    }else if(s.latchTime>=1){
      hit(g,e,s.power*.95*s.scale,s.cast.attack,'pattern');s.finished=true;
    }
  }
  function tickPlacement(g,s,dt,hit){
    const a=s.anchor,wire=s.weapon==='field39';
    const line={x:s.x,y:s.y,tx:a.x,ty:a.y};
    if(wire){
      const setup=Math.min(1,s.age/.18);
      if(setup<1-1e-8){
        const tip={...line,tx:s.x+(a.x-s.x)*setup,ty:s.y+(a.y-s.y)*setup};
        mark(g,s,clipLine(tip,nearestBlock(g,tip)),true,dt,0,'wireSet');
      }else{
        const visible=sweep(g,s,line,0,hit);
        const thread=mark(g,s,visible,true,dt,0,'wire');
        thread.pluck=Math.max(0,1-(g.clock-(s.pluckedAt??-1))/.15);
      }
    }else{
      mark(g,s,{x:a.x-2,y:a.y,tx:a.x,ty:a.y},true,.065,0,'mine');
      const radius=s.cast.melee?19:34;
      if(s.age>=.12&&s.age<=s.duration+1e-8&&g.enemies.some(e=>targetable(g,s,a,e)&&dist(a,e)<radius+e.r&&g.clearPath(a,e,1))){
        const blast=fragmentStroke(g,s,a,rules.field28,'ring',s.power/s.cast.power*1.18);
        blast.pin=s.pin;blast.duration=.19;s.finished=true;
      }
    }
    if(s.age>=s.duration)s.finished=true;
  }
  // Use the swept radius for contacts even when a slow frame spans the whole wave.
  // Each ring uses its own cast bounds and tests obstacles outward from its centre.
  function expandingRing(g,s,dt,hit){
    const phase=age=>Math.max(0,Math.min(1,(age-s.windup)/(s.duration-s.windup)));
    const inner=s.reach*phase(s.age-dt),outer=s.reach*phase(s.age);
    for(const e of g.enemies){
      const d=dist(s,e),edge=e.r+s.width;
      if(!s.hit.has(e.id)&&d+edge>=inner&&d-edge<=outer&&targetable(g,s,s,e)&&g.clearPath(s,e,1)&&(!s.sideEffect||g.hasTargetSight(s,e,true)))
        impact(g,s,e,hit);
    }
    for(const [i,facet] of paths.frame(s,phase(s.age)).entries()){
      if(!g.clearPath(s,facet,1)||s.sideEffect&&!g.hasTargetSight(s,facet,true))continue;
      const visible=clipLine(facet,nearestBlock(g,facet));
      mark(g,s,visible,false,Math.min(.08,dt*1.45),i);
    }
    // Breakable scenery is struck by the same moving wavefront, once per cast.
    for(const bed of [...g.beds]){
      if(s.blocks.has(bed)||!Number.isFinite(bed.hp))continue;
      const x=Math.max(bed.x,Math.min(s.x,bed.x+bed.w)),y=Math.max(bed.y,Math.min(s.y,bed.y+bed.h));
      const point={x,y,r:0},d=dist(s,point);
      if(d<inner-s.width||d>outer||s.cast.melee&&!paths.inSwing(g.player,s.cast.angle,point,s.cast.reach))continue;
      const block=nearestBlock(g,{x:s.x,y:s.y,tx:x,ty:y});
      if(block?.b===bed){s.blocks.add(bed);g.breakProp(bed,s.power)}
    }
    if(s.age>=s.duration)s.finished=true;
  }
  function rewindSand(g,s,phase,hit){
    const trail=s.sandTrail;
    if(!s.sandTip){
      // A wall placed after the first shot clips the recorded path before the echo starts.
      for(let i=1;i<trail.length;i++){
        const a=trail[i-1],b=trail[i],line={x:a.x,y:a.y,tx:b.x,ty:b.y};
        const block=nearestBlock(g,line);
        if(!block)continue;
        const u=Math.max(0,block.u-.01/(b.d-a.d));
        trail.length=i;
        if(u>0)trail.push({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,d:a.d+(b.d-a.d)*u});
        break;
      }
      s.sandLeg=trail.length-1;s.sandTip=trail[s.sandLeg];
    }
    const until=trail[trail.length-1].d*(1-phase);
    while(s.sandLeg>0&&s.sandTip.d>until){
      const a=trail[s.sandLeg-1],b=trail[s.sandLeg],d=Math.max(until,a.d);
      const u=(d-a.d)/(b.d-a.d),next={x:a.x+u*(b.x-a.x),y:a.y+u*(b.y-a.y),d};
      const line={x:s.sandTip.x,y:s.sandTip.y,tx:next.x,ty:next.y};
      const visible=sweep(g,s,line,0,hit);
      mark(g,s,visible,true,.11);s.sandTip=next;
      if(s.stopped.size){s.finished=true;return}
      if(d===a.d)s.sandLeg--;
    }
    if(!s.sandLeg||phase>=1)s.finished=true;
  }
  function tickWinding(g,s,hit){
    const radius=s.cast.melee?15:29;
    const intruder=g.enemies.filter(e=>targetable(g,s,s,e)&&dist(e,s)<radius+e.r&&g.clearPath(s,e,1))
      .sort((a,b)=>dist(s,a)-dist(s,b))[0];
    const a=s.age*tau/.55;
    mark(g,s,{x:s.x,y:s.y,tx:s.x+Math.cos(a)*6,ty:s.y+Math.sin(a)*6},true,.07);
    if(intruder){
      mark(g,s,{x:s.x,y:s.y,tx:intruder.x,ty:intruder.y},true,.12);
      s.power*=.80;impact(g,s,intruder,hit);s.finished=true;
    }else if(s.age>=.55){
      s.winding=false;s.age=0;s.power*=1+.48*s.scale;
    }
  }
  function tickSignal(g,s,hit){
    const e=s.signal;
    if(!e||!targetable(g,s,s,e)||s.signalCast&&s.signalCast!==e.cast){s.finished=true;return}
    const a=s.age*6;
    mark(g,s,{x:e.x+Math.cos(a)*8,y:e.y-e.r-2+Math.sin(a)*3,tx:e.x,ty:e.y-e.r},true,.075);
    const wait=s.signalCast?s.signalAt-e.cast.time:e.wind;
    if(s.countering?wait<=.075:s.age>=.09){
      if(g.clearPath(s,e,1)){
        mark(g,s,{x:s.x,y:s.y,tx:e.x,ty:e.y},false,.13);
        s.power*=s.signalPower;impact(g,s,e,hit);
      }
      s.finished=true;
    }
  }
  const expansionApi={sweep,mark,reachable,targetable,validRecipient,impact};
  function stopWater(g){
    if(!g.waterStream)return;
    g.waterStream.finished=true;
    g.waterStream=null;
    g.patternMarks=g.patternMarks.filter(m=>m.detail!=='flow');
  }
  function flow(g,s,dt,hit){
    if(!s.flowing){stopWater(g);return}
    s.flowing=false;
    const c=s.cast;
    s.x=c.origin.x=g.player.x;s.y=c.origin.y=g.player.y;
    const line=paths.frame(s,0)[0];
    const due=g.nextWaterTick??g.clock;
    let visible;
    if(g.clock+1e-8>=due){
      // Carry the sub-frame remainder, but never bank hits while the stream is off.
      g.nextWaterTick=(g.clock-due>dt+1e-8?g.clock:due)+.25;
      s.hit.clear();s.stopped.clear();s.blocks.clear();c.pinned.clear();c.attack.first=null;
      s.power=g.attackPower*tempering.ratio(g,faucet,1);
      Books.cast(g,s.angle);
      visible=sweep(g,s,line,0,hit);
    }else{
      visible=clipLine(line,nearestBlock(g,line));
    }
    mark(g,s,visible,true,dt+1,0,'flow');
  }
  function advance(g,s,dt,hit){
    if(s.finished)return;
    if(s===g.waterStream){flow(g,s,dt,hit);return}
    if(s.cast.melee&&g.player.dashTime>0){s.finished=true;return}
    if(s.followPlayer&&!s.sideEffect){s.x=g.player.x;s.y=g.player.y}
    s.age+=dt;if(s.age<0)return;
    if(expansion.rules[s.weapon]&&expansion.tick(g,s,dt,hit,expansionApi))return;
    if(s.latched){tickLatch(g,s,dt,hit);return}
    if(s.anchor){tickPlacement(g,s,dt,hit);return}
    if(s.winding){tickWinding(g,s,hit);return}
    if(s.weapon==='field66'){tickSignal(g,s,hit);return}
    const t=Math.min(1,s.age/s.duration);
    if(s.windup!==undefined){
      if(s.age<s.windup)return;
      expandingRing(g,s,dt,hit);return;
    }
    if(s.detail==='sandEcho'){rewindSand(g,s,t,hit);return}
    if(s.weapon==='field35'&&!s.cast.attack.clone&&Math.hypot(g.velocity.x,g.velocity.y)>1){
      const delta=Math.atan2(g.velocity.y,g.velocity.x)-s.angle;
      s.angle+=Math.max(-2*dt,Math.min(2*dt,Math.atan2(Math.sin(delta),Math.cos(delta))))*s.scale;
    }
    if((g.inventory.compass&&!g.inventory.prism)&&s.shape!=='beam'&&!s.burrWave){
      const first=s.last?.[0],from=first?{x:first.tx,y:first.ty}:s;
      const target=g.enemies.filter(e=>!s.hit.has(e.id)&&targetable(g,s,from,e)).sort((a,b)=>dist(from,a)-dist(from,b))[0];
      if(target){
        const heading=s.cast.autoAim&&!s.cast.melee?curvedHeading(g,s.weapon,s,target,s.reach):angle(s,target);
        const delta=heading-s.angle,turn=1.3*dt*core.value(g,'compass')/100;
        s.angle+=Math.max(-turn,Math.min(turn,Math.atan2(Math.sin(delta),Math.cos(delta))))*s.scale;
      }
    }
    if(s.knotTip){
      const a=s.knotTip,step=s.reach*Math.min(dt,Math.max(0,s.duration-(s.age-dt)))/s.duration;
      const path={x:a.x,y:a.y,tx:a.x+Math.cos(s.angle)*step,ty:a.y+Math.sin(s.angle)*step};
      const visible=sweep(g,s,path,0,hit);
      mark(g,s,visible,true,.13);
      s.knotTip={x:visible.tx,y:visible.ty};
      if(s.stopped.size||t>=1)s.finished=true;
      return;
    }
    const frameAt=t=>(expansion.rules[s.weapon]&&expansion.frame(g,s,t))||paths.frame(s,t);
    const frame=frameAt(t),last=s.last||frameAt(0);
    for(let i=0;i<frame.length&&!s.finished;i++){
      if(s.stopped.has(i))continue;
      const line=frame[i],old=last[i];
      // Moving heads sweep the space between frames; instant beams and annular fronts test their entire segment.
      if(s.shape!=='beam'&&!s.last&&old&&!g.clearPath(s,{x:old.x,y:old.y},1)){s.stopped.add(i);continue}
      if(line.head&&s.shape!=='beam'&&old){
        const link={x:old.tx,y:old.ty,tx:line.tx,ty:line.ty};
        const track=sweep(g,s,link,i,hit);
        mark(g,s,track,true,.11,i);
        if(s.detail==='sand'){
          const before=s.sandTrail[s.sandTrail.length-1],d=Math.hypot(track.tx-before.x,track.ty-before.y);
          if(d>1e-6)s.sandTrail.push({x:track.tx,y:track.ty,d:before.d+d});
        }
        if(s.latched)break;
        if(s.stopped.has(i)||s.finished)continue;
      }
      if(s.shape!=='beam'&&!line.head&&!g.clearPath(s,{x:line.x,y:line.y},1))continue;
      if(s.stopped.has(i)||s.finished)continue;
      if(line.x!==line.tx||line.y!==line.ty||s.shape==='beam'){
        const visible=sweep(g,s,line,i,hit);mark(g,s,visible,line.head||(s.shape==='beam'&&s.stopped.has(i)),s.shape==='beam'?.16:line.head?.09:dt*1.45,i);
        if(s.shape==='beam'&&s.stopped.has(i))break;
      }
    }
    s.last=frame;if(!s.latched&&(s.shape==='beam'||t>=1))s.finished=true;
  }
  function damaged(g,e,source){
    const burr=e.bellBurr;
    if(source==='bellWave'||!burr||burr.until<=g.clock||g.bellReady>g.clock+1e-8)return;
    const carrier=burr.stroke,c=carrier.cast;
    g.bellReady=g.clock+1.5;
    const wave=stroke(g,c,rules.field17,'ring',.85*c.scale*c.partnerRatio,{origin:{x:e.x,y:e.y},
      reach:c.melee?27:56,sideEffect:true});
    wave.followPlayer=false;wave.burrWave=true;wave.duration=.28;wave.hit.add(e.id);
  }
  function update(g,dt,hit){
    g.patternMarks=g.patternMarks.filter(m=>m.detail!=='flow'&&(m.life-=dt)>0);
    for(const enemy of g.enemies){
      const burr=enemy.bellBurr;
      if(!burr)continue;
      if(enemy.hp<=0||burr.until<=g.clock){delete enemy.bellBurr;continue}
      mark(g,burr.stroke,{x:enemy.x-1,y:enemy.y,tx:enemy.x+1,ty:enemy.y},true,.06,0,'latch');
    }
    const n=g.patternStrokes.length;
    for(let i=0;i<n;i++){
      const s=g.patternStrokes[i];advance(g,s,dt,hit);
      if(s.finished&&s.weapon==='field55'){
        if(--s.cast.featherFlights===0&&!s.cast.crownHit){
          const mem=s.cast.memory;mem.feathers=Math.min(3,mem.feathers+1);
        }
      }
    }
    g.patternStrokes=g.patternStrokes.filter(s=>!s.finished);
  }
  // The recorded threshold grows independently of the damage and the slowing debuff.
  function forkRecordScale(g,pinScale){return tempering.ratio(g,fork,pinScale)}
  return {rules,relics,recipes,preview,formFor,plan,activeSiphon,cast,stopWater,update,damaged,pair,keys,forkRecordScale};
})();
if(typeof module!=='undefined')module.exports=ThornFieldRelics;
