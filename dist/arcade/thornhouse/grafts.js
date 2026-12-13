'use strict';
const ThornGrafts=(()=>{
  const {points:healthPoints}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const Books=typeof module==='undefined'?ThornBooks:require('./spellbooks.js');
  const Temper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const Attack=typeof module==='undefined'?ThornAttacks:require('./attacks.js');
  const Toolbox=typeof module==='undefined'?ThornToolbox:require('./toolbox.js');
  const Field=typeof module==='undefined'?ThornFieldRelics:require('./field-relics.js');
  const Paths=typeof module==='undefined'?ThornPaths:require('./attack-paths.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const {formatMeters}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Shotgun=typeof module==='undefined'?ThornShotgun:require('./toy-shotgun.js');
  const homingReach=190;
  function compassDescription(bag,rank){
    const {base,step}=Temper.specs.compass,factor=(base+rank*step)/100;
    if(bag.toolbox)return Toolbox.compassDescription(factor,bag.prism);
    if(bag.prism)return '이동 속도 +5%. 수정 파편은 처음 맞힌 지점에서 2m까지 날아가며, 남은 비행 거리 안의 적을 향해 초당 최대 '+Number((5*factor).toFixed(3))+'라디안까지 휘어집니다.';
    const turn=3.6*factor;
    return '이동 속도 +5%. 날아가는 씨앗은 '+formatMeters(homingReach*factor)+' 안의 적을 향해 초당 최대 '+Number(turn.toFixed(3))+'라디안까지 휘어집니다. 추적할 수 있는 적은 남은 비행 거리와 발사 지점 기준 최대 사거리 안에 있어야 합니다.';
  }
  const newRelics={
    toolbox:{name:'공구함...?',description:`다 부숴버려요! 모든 기본 공격이 정면 70도로 공구함을 휘두르는 근접 공격이 됩니다. 적중하면 2초간 이동 속도가 3%씩 오릅니다(최대 3중첩). 적중 시 ${healthPoints(0.25)} HP를 회복하고, 체력이 가득 차 있으면 2초간 피해를 최대 ${healthPoints(0.5)} HP 막는 보호막을 얻습니다. 일반 공격과 긴급 수리는 회복·보호막 재사용 시간 1.5초를 공유하며, 보호막은 중첩되거나 연장되지 않습니다. 데하가 긴급 수리로 바뀝니다. 긴급 수리의 기본 쿨타임은 스킬 종료 후 20초입니다. 무적 상태로 적 뒤로 빠르게 이동해 기본 8회 공격합니다. 한 번 타격할 때마다 공격력의 114%만큼 피해를 줍니다. 공격 횟수는 사용 시점의 공격 속도에 비례해 최대 16회까지 늘어납니다. 표적으로 삼을 수 있는 적이 1기 이상이면 사용할 수 있습니다. 최근 두 번의 공격에서 맞히지 않은 적 중 가장 가까운 적을 우선 공격합니다. 다른 표적이 없어 최근 두 번 안에 맞힌 적을 다시 공격하면 접목 가위의 추가 피해를 포함한 타격 피해가 70%로 줄어듭니다. 공격할 수 있는 적이 없으면 즉시 종료됩니다. 긴급 수리로 처치한 적은 4초간 아군이 되어 적을 공격한 뒤 사라집니다.`},
    compass:{name:'길잡이 꽃술',description:compassDescription({},0)},
    mirror:{name:'거울잎',description:'씨앗이 벽이나 장애물에 두 번까지 튕깁니다.'},
    prism:{name:'갈라진 수정',description:'씨앗이 처음 맞힌 지점에서 적 뒤쪽으로 수정 파편 세 개가 각각 최대 2m 날아갑니다.'},
    ember:{name:'잿불 꽃씨',description:'공격마다 처음 맞힌 적 한 기를 3초간 불태웁니다. 기본 화상 피해는 3초간 공격력의 120%이며, 같은 적이 타는 동안 1.5초마다 20%씩 강해집니다(최대 60%). 다시 맞히면 지속시간이 갱신됩니다. 둘 이상이 불타면 화상 피해가 25% 줄어듭니다.'},
    coil:{name:'뇌전 수술',description:'적에게 명중하면 가까운 다른 적 하나에게 전류가 튑니다.'},
    crescent:{name:'낫잎',description:'씨앗이 낫잎처럼 돌아오며 적을 다시 맞힙니다. 돌아올 때는 피해가 줄어듭니다.'},
    moon:{name:'달무리 덩굴',description:'씨앗이 정원사 주위를 한 바퀴 돌며 적을 베고 날아갑니다.'},
    lens:{name:'서리 렌즈',description:'세 번째 사격마다 씨앗이 적 셋을 관통하는 빠른 빛살로 바뀝니다.'}
  };
  for(const r of Object.values(newRelics))r.limit=1;
  const combos=[
    ['compass','prism','추적 꽃비','씨앗은 곧게 날아가고, 처음 맞힌 지점에서 갈라진 수정 파편 세 개가 다른 적을 향해 휘어지며 각각 최대 2m 날아갑니다.'],
    ['split','crescent','제비꼬리','갈라진 낫잎들이 양옆으로 벌어졌다가 안쪽으로 휘며 돌아옵니다. 같은 적을 돌아오는 길에도 벨 수 있습니다.'],
    ['mirror','coil','반사 전류','전류가 튀는 지점이 반사면으로 옮겨갑니다. 한 번 쏠 때 처음 맞힌 벽이나 장애물에서 가까운 적 한 기로 전류가 흐릅니다.']
  ].map(([a,b,name,description])=>({a,b,name,description}));
  const talents={
    stride:{name:'발놀림',effect:'이동 속도',unit:'%',step:4},
    focus:{name:'집중',effect:'공격 속도',unit:'%',step:5.5},
    aim:{name:'정밀 타격',effect:'공격 피해',unit:'%',step:6},
    breath:{name:'호흡 조절',effect:'데하 재사용 속도',unit:'%',step:7},
    penetration:{name:'방어력 관통',effect:'관통력',unit:'',step:0.3}
  };
  const Utility=typeof module==='undefined'?ThornUtility:require('./utility-relics.js');
  const Survival=typeof module==='undefined'?ThornSurvival:require('./survival-relics.js');
  const recipes=[...combos,...Field.recipes,...Utility.pairs,...Survival.pairs];
  function potential(bag,key){
    return recipes.filter(r=>(r.a===key&&bag[r.b])||(r.b===key&&bag[r.a]));
  }
  function active(bag,key){
    if(key)return bag[key]?potential(bag,key):[];
    return recipes.filter(r=>bag[r.a]&&bag[r.b]);
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const angleTo=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  function castCanReach(attack,e){return Ranges.inRange(attack.origin,e,attack.range.max)}
  function arc(g,source,except,power,attack,checkCover=false){
    let target=null,range=78*(checkCover?Temper.value(g,'mirror')/100:1);
    for(const other of g.enemies){
      if(other===except||!g.canBasicAttack(other)||attack.arcs.has(other.id)||!castCanReach(attack,other)||!g.hasTargetSight(source,other))continue;
      const gap=distance(source,other);
      if(gap<range&&(!checkCover||g.clearPath(source,other,1))){target=other;range=gap}
    }
    if(!target)return;
    attack.arcs.add(target.id);
    g.traces.push({x:source.x,y:source.y,tx:target.x,ty:target.y,fx:'coil',life:.16});
    Attack.hit(g,target,power,attack,'coil');
  }
  function shot(p,a,speed,power,options={}){
    return {x:p.x,y:p.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,speed,power,life:2.8,age:0,travel:0,
      heading:a,hit:new Set(),pierce:0,reflections:0,...options};
  }
  const Dovlin=typeof module==='undefined'?ThornDovlin:require('./dovlin.js');
  function targetPlan(g,aim){
    if(g.inventory.toolbox){
      const plan=Toolbox.plan(g,aim);
      if(g.fieldSlots.length)Object.assign(plan,Field.plan(g,aim,undefined,g.player,plan));
      return plan;
    }
    if(g.fieldSlots.length)return Field.plan(g,aim);
    const profile=g.attackRange(g.basicRangeKey(g.player.volley+1));
    if(!aim.x&&!aim.y)return {target:g.autoCandidates(g.player,profile,g.attackTarget,!!g.inventory.dovlin)[0]||null};
    const len=Math.hypot(aim.x,aim.y),dx=aim.x/len,dy=aim.y/len,p=g.player;
    let best=Infinity,target=null;
    const candidates=g.autoCandidates(p,{ideal:profile.max,max:profile.max},null,!!g.inventory.dovlin);
    for(const e of candidates){
      const x=e.x-p.x,y=e.y-p.y,along=x*dx+y*dy;
      if(along>=0&&along<best&&Math.abs(x*dy-y*dx)<=e.r+3){target=e;best=along}
    }
    // Manually aimed homing shots still select a nearby enemy on launch.
    if(!g.inventory.dovlin&&g.inventory.compass&&!g.inventory.prism)target=candidates.find(e=>distance(p,e)<homingReach*Temper.value(g,'compass')/100)||target;
    return {target};
  }
  function aimAndFire(g,aim,paused){
    if(paused){
      Field.stopWater(g);
      const channel=g.inventory.atk06&&Field.activeSiphon(g,g.player);
      if(channel)channel.finished=true;
      g.attackTarget=null;return;
    }
    const p=g.player;
    if(g.waterStream){
      const current=Field.plan(g,aim,'field01');
      g.attackTarget=current.target;
      if(current.angle===undefined){Field.stopWater(g);return}
      g.waterStream.angle=current.angle;
      g.waterStream.flowing=true;
      if(Math.abs(Math.cos(current.angle))>.05)p.face=Math.sign(Math.cos(current.angle));
      return;
    }
    const siphon=g.inventory.atk06&&Field.activeSiphon(g,p);
    if(siphon){
      if(siphon.cast.melee&&(aim.x||aim.y))siphon.cast.angle=Math.atan2(aim.y,aim.x);
      if(!siphon.cast.melee||Paths.inSwing(p,siphon.cast.angle,siphon.latched,siphon.reach)){
        g.attackTarget=siphon.latched;return;
      }
      siphon.finished=true;
    }
    const plan=targetPlan(g,aim);
    g.attackTarget=plan.target||null;
    if(p.shoot<=0||g.inventory.toyShotgun||(g.inventory.field01&&!g.inventory.toolbox))fire(g,aim,plan);
  }
  function fire(g,aim,plan=targetPlan(g,aim)){
    const before=g.player.volley,offset=g.bolts.length;
    fireWeapon(g,aim,plan);
    if(!g.book||before===g.player.volley||g.waterStream)return;
    const angle=plan.angle??(aim.x||aim.y?Math.atan2(aim.y,aim.x):angleTo(g.player,plan.target));
    Books.cast(g,angle,g.bolts.slice(offset),plan.reach);
  }
  function fireWeapon(g,aim,plan){
    if(g.emotion||g.player.dashTime>0||g.repair||g.reloading||Dovlin.swapping(g))return;
    if(g.inventory.dovlin){
      if(g.player.shoot>0||(!aim.x&&!aim.y&&!plan.target))return;
      const angle=aim.x||aim.y?Math.atan2(aim.y,aim.x):angleTo(g.player,plan.target);
      Dovlin.throwBottle(g,angle,plan.target);return;
    }
    if(g.inventory.toyShotgun){
      if(!aim.x&&!aim.y&&!plan.target)return;
      const p=g.player,angle=plan.angle??(aim.x||aim.y?Math.atan2(aim.y,aim.x):angleTo(p,plan.target));
      if(!fireScatter(g,p,angle,false,plan.reach))return;
      if(Math.abs(Math.cos(angle))>.05)p.face=Math.sign(Math.cos(angle));
      p.volley++;g.event('scatter');return;
    }
    if(g.fieldSlots.length){
      if(plan.angle===undefined||(!aim.x&&!aim.y&&!plan.target))return;
      const p=g.player,melee=!!g.inventory.toolbox;
      const attack=Attack.volley(melee,p.volley+1,plan.reach);
      if(!Field.cast(g,p,plan.angle,false,attack,Attack.hit,plan.target,!aim.x&&!aim.y))return;
      if(Math.abs(Math.cos(plan.angle))>.05)p.face=Math.sign(Math.cos(plan.angle));
      p.shoot=g.attackInterval;p.volley++;g.event(melee?'swing':'shot');return;
    }
    if(g.inventory.toolbox){Toolbox.fire(g,aim,plan);return}
    const p=g.player,manual=!!(aim.x||aim.y),target=plan.target;
    if(!manual&&!target)return;
    const a=manual?Math.atan2(aim.y,aim.x):angleTo(p,target);
    if(Math.abs(Math.cos(a))>.05)p.face=Math.sign(Math.cos(a));
    p.shoot=g.attackInterval;p.volley++;
    discharge(g,p,a,manual,false,g.attackPower);
    g.event('shot');
  }
  function fireScatter(g,owner,angle,clone,reach){
    if(!Shotgun.ready(g,owner))return false;
    const melee=!clone&&!!g.inventory.toolbox;
    const attack=Attack.volley(melee,owner.volley+1,reach);
    attack.clone=clone;attack.scale=clone?.5:1;attack.origin={x:owner.x,y:owner.y};attack.bookHeading=angle;
    attack.range=g.attackRange(Shotgun.id,melee?reach:null);
    Shotgun.blast(g,owner,angle,attack,g.attackPower*(clone?Temper.value(g,'perfume')/100:1),shot);
    return true;
  }
  function cloneFire(g,image){
    const fieldPlan=g.fieldSlots.length?Field.plan(g,{x:0,y:0},undefined,image):null;
    const target=fieldPlan?fieldPlan.target:g.autoCandidates(image,g.attackRange(g.basicRangeKey(image.volley+1)),image.attackTarget)[0];
    image.attackTarget=target||null;
    if(!target)return;
    const angle=fieldPlan?fieldPlan.angle:angleTo(image,target);
    if(g.fieldSlots.length&&!Field.cast(g,image,angle,true,Attack.volley(false,image.volley+1),Attack.hit,target,true))return;
    if(g.inventory.toyShotgun&&!fireScatter(g,image,angle,true))return;
    image.face=Math.cos(angle)<0?-1:1;image.volley++;image.lastShot=g.clock;image.sprayAngle=angle;
    if(!g.fieldSlots.length&&!g.inventory.toyShotgun)discharge(g,image,angle,false,true,g.attackPower*Temper.value(g,'perfume')/100);
  }
  function discharge(g,origin,angle,manual,clone,base){
    const p=g.player,bag=g.inventory,k=clone?.5:1,seq=origin.volley;
    const lance=bag.lens&&seq%3===0;
    const count=p.shots,attack=Attack.volley(false,seq);
    attack.clone=clone;attack.origin={x:origin.x,y:origin.y};attack.scale=k;
    attack.range=g.attackRange(g.basicRangeKey(seq));
    // Split retains its shape. Only the bonus damage from the relic is scaled.
    const budget=base*(1+k*Temper.value(g,'split')/100*(count-1));
    for(let i=0;i<count;i++){
      const heading=angle+(i-(count-1)/2)*.16;
      g.bolts.push(shot(origin,heading,lance?220+136*k:220,budget/count*(lance?1+Temper.value(g,'lens')/100*k:1),{
        manual,lance,attack,fx:Attack.style(bag,{lance,burst:bag.echo&&seq%4===0}),follow:!!bag.compass&&!bag.prism,
        returning:false,leaf:!!bag.crescent,orbit:bag.moon?.78:0,orbitStart:heading+seq*1.4,
        curve:bag.split&&bag.crescent?(i-(count-1)/2)*4*k:0,
        pierce:Math.floor((p.pierce+Temper.rank(g,'bloom')+(lance?2:0))*k+(clone&&seq%2===0?.5:0)),
        reflections:bag.mirror?2*k:0,burst:!!bag.echo&&seq%4===0
      }));
    }
  }
  function fragments(g,b){
    const angle=Math.atan2(b.vy,b.vx),bounds=Ranges.fragmentBounds(b);
    for(const turn of [-.46,0,.46]){
      g.bolts.push(shot(b,angle+turn,174,b.power*Temper.value(g,'prism')/100*(b.attack.scale||1),{
        small:true,attack:b.attack,bounds,fx:'prism',follow:!!g.inventory.compass,life:1.05,hit:new Set(b.hit)
      }));
    }
  }
  function impact(g,b,e){
    if(b.book){b.hit.add(e.id);g.damage(e,b.power,false,0,'book');return}
    const bag=g.inventory;b.hit.add(e.id);Attack.hit(g,e,b.power,b.attack,b.small?b.fx:b.returning?'return':b.banked?'mirror':'primary');
    if(!b.small){
      if(bag.prism&&!b.fractured){b.fractured=true;fragments(g,b)}
      if(bag.coil&&!bag.mirror)arc(g,e,e,b.power*Temper.value(g,'coil')/100*(b.attack.scale||1),b.attack);
      if(b.burst){
        const nearby=Ranges.fragmentTargets(g,b,e);
        for(const other of nearby.slice(0,3)){
          if(Attack.hit(g,other,b.power*Temper.value(g,'echo')/100*(b.attack.scale||1),b.attack,'echo')>0){
            g.traces.push({x:b.x,y:b.y,...Ranges.fragmentTip(b,other),fx:'echo',life:.15});
          }
        }
        g.burst(b.x,b.y,'#79dacd',8);b.burst=false;
      }
    }
  }
  function turnBack(g,b){b.returning=true;const crescent=Temper.value(g,'crescent')/100*(b.attack.scale||1);if(b.bookReturn&&b.bookCrescent)b.naturalReturnPower=b.power*crescent;b.power*=b.bookReturn?b.bookReturn+(b.bookCrescent?crescent:0):crescent;b.hit.clear();b.life=2;b.travel=0;b.remaining=b.attack.range.max}
  function steer(b,a){
    const current=Math.atan2(b.vy,b.vx),diff=Math.atan2(Math.sin(a-current),Math.cos(a-current));
    return {current,diff};
  }
  function setAngle(b,a){b.vx=Math.cos(a)*b.speed;b.vy=Math.sin(a)*b.speed}
  function guideTarget(g,b,reach=Infinity){
    const limit=Math.min(reach,b.remaining),profile={ideal:limit,max:limit};
    return g.autoCandidates(b,profile).find(e=>!b.hit.has(e.id)&&castCanReach(b.bounds,e)&&distance(b,e)<reach);
  }
  // Clip the moving tip as well as the hit test. A reflected or guided path spends the
  // same travel budget, and a returning leaf stays inside its original casting area.
  function flightLength(b,requested){
    const dx=b.x-b.bounds.origin.x,dy=b.y-b.bounds.origin.y,max=b.bounds.range.max;
    const inside=max*max-dx*dx-dy*dy;
    if(inside < -1e-7)return 0;
    const along=(dx*b.vx+dy*b.vy)/b.speed;
    const toEdge=Math.sqrt(along*along+Math.max(0,inside))-along;
    return Math.min(requested,b.remaining,toEdge);
  }
  function boltBarrier(g,line,padding){
    const {x,y,tx,ty}=line,dx=tx-x,dy=ty-y;
    let first=null;
    function keep(u,horizontal,vertical,prop=null){
      if(u<0||u>1||first&&u>first.u)return;
      if(first&&u===first.u){first.horizontal||=horizontal;first.vertical||=vertical;return}
      first={u,horizontal,vertical,prop};
    }
    if(tx<15||tx>497)keep(((tx<15?15:497)-x)/dx,true,false);
    if(ty<22||ty>343)keep(((ty<22?22:343)-y)/dy,false,true);
    for(const prop of g.beds){
      const contact=Paths.box(line,{x:prop.x-padding,y:prop.y-padding,w:prop.w+2*padding,h:prop.h+2*padding});
      if(!contact||first&&contact.u>first.u)continue;
      const hx=x+dx*contact.u,hy=y+dy*contact.u;
      const cornerX=Math.max(prop.x,Math.min(hx,prop.x+prop.w));
      const cornerY=Math.max(prop.y,Math.min(hy,prop.y+prop.h));
      if(hx!==cornerX&&hy!==cornerY){
        const u=Paths.circleEntry(line,cornerX,cornerY,padding);
        if(u!==null){const side=Math.abs(x+dx*u-cornerX)>=Math.abs(y+dy*u-cornerY);keep(u,side,!side,prop)}
      }else keep(contact.u,contact.axis==='x',contact.axis==='y',prop);
    }
    return first;
  }
  function updateBolt(g,b,dt){
    dt=Math.min(dt,b.life);
    const p=b.attack.clone?b.attack.origin:g.player;b.age+=dt;b.life-=dt;
    b.bounds??=b.attack;
    b.remaining??=b.bounds.range.max;
    if(b.orbit>0){
      b.orbit-=dt;const a=b.orbitStart+(1-b.orbit/.78)*Math.PI*2;
      const x=p.x+Math.cos(a)*27,y=p.y+Math.sin(a)*27;
      // Keep the orbit on the player's side of nearby cover.
      const blocked=x<15||x>497||y<22||y>343||!g.hasTargetSight(p,{x,y})||!g.clearPath(p,{x,y},2);
      b.x=blocked?p.x:x;b.y=blocked?p.y:y;
      if(!blocked)for(const e of g.enemies)if(g.canBasicAttack(e)&&!b.hit.has(e.id)&&castCanReach(b.attack,e)&&g.hasTargetSight(b,e)&&distance(b,e)<e.r+4){b.hit.add(e.id);Attack.hit(g,e,b.power*Temper.value(g,'moon')/100*(b.attack.scale||1),b.attack,'moon')}
      if(b.orbit>0)return;
      const target=!b.manual&&guideTarget(g,b);setAngle(b,target?angleTo(b,target):b.heading);b.hit.clear();
    }
    if(b.leaf&&!b.returning&&b.travel>=.56)turnBack(g,b);
    if(b.returning){
      if(distance(p,b)<9&&b.travel>.06){b.life=0;return}
      setAngle(b,angleTo(b,p));
    }else if(b.follow){
      const target=guideTarget(g,b,homingReach*Temper.value(g,'compass')/100);if(target){const {current,diff}=steer(b,angleTo(b,target)),limit=(b.small?5:3.6)*Temper.value(g,'compass')/100*(b.attack.scale||1)*dt;setAngle(b,current+Math.max(-limit,Math.min(limit,diff)))}
    }
    if(b.curve&&!b.returning){
      const delta=b.curve*(b.travel<.20?1:-1)*dt;
      setAngle(b,Math.atan2(b.vy,b.vx)+delta);
    }
    const requested=b.speed*dt,length=flightLength(b,requested),step=length/b.speed;
    const x=b.x,y=b.y,dx=b.vx*step,dy=b.vy*step;
    const scatter=b.fx===Shotgun.id,scale=scatter?Shotgun.pelletScale:1;
    const contactRadius=b.lance?5:3*scale;
    const line={x,y,tx:x+dx,ty:y+dy},barrier=boltBarrier(g,line,2*scale);
    const hits=[];
    b.travel+=dt;
    for(const e of g.enemies){
      if(!g.canBasicAttack(e)||b.hit.has(e.id)||!castCanReach(b.bounds,e)||!Ranges.inRange(line,e,b.remaining+(scatter?contactRadius:0)))continue;
      const u=Paths.circleEntry(line,e.x,e.y,e.r+contactRadius);
      if(u!==null&&(!barrier||u<barrier.u)&&g.hasTargetSight(line,e)&&g.clearPath(line,e,1))hits.push({e,u});
    }
    hits.sort((a,z)=>a.u-z.u||distance(line,a.e)-distance(line,z.e)||a.e.id-z.e.id);
    for(const {e,u} of hits){
      if(!g.canBasicAttack(e))continue;
      if(b.leaf&&b.hit.size>=1+b.pierce)break;
      b.x=x+dx*u;b.y=y+dy*u;
      if(b.returnOnly&&!b.returning)continue;
      impact(g,b,e);
      if(b.leaf)continue;
      if(b.pierce>0){b.pierce--;continue}
      b.life=0;return;
    }
    b.remaining-=length*(barrier?.u??1);
    if(!barrier){
      b.x=line.tx;b.y=line.ty;
      if(length+1e-8<requested||b.remaining<=1e-8){
        if(b.leaf&&!b.returning)turnBack(g,b);else b.life=0;
      }
      return;
    }
    if(barrier.prop)g.breakProp(barrier.prop,b.power);
    // Stop just outside the surface, so a reflected bolt can leave it on the next step.
    const safe=Math.max(0,barrier.u-.01/(Math.hypot(dx,dy)||1));
    b.x=x+dx*safe;b.y=y+dy*safe;
    if(b.reflections>0){
      if(barrier.horizontal)b.vx=-b.vx;
      if(barrier.vertical)b.vy=-b.vy;
      if(!b.banked&&!g.inventory.coil)b.power*=1+.08*Temper.rank(g,'mirror')*(b.attack.scale||1);
      b.reflections--;b.banked=true;
      if(g.inventory.coil&&!b.attack.discharged){
        b.attack.discharged=true;
        arc(g,b,null,b.power*Temper.value(g,'coil')/100*(b.attack.scale||1),b.attack,true);
      }
    }else if(b.leaf&&!b.returning)turnBack(g,b);
    else b.life=0;
  }
  function update(g,dt,overlaps,pauseMelee=false){
    // Children start moving next frame, and can never split recursively.
    Books.update(g);
    const count=g.bolts.length;
    for(let i=0;i<count;i++)updateBolt(g,g.bolts[i],dt);
    g.bolts=g.bolts.filter(b=>b.life>0);
    Toolbox.update(g,dt,pauseMelee||g.player.dashTime>0||!!g.repair);
    Field.update(g,dt,Attack.hit);
    Attack.updateBurns(g,dt);
    g.traces=g.traces.filter(t=>(t.life-=dt)>0);
  }
  function describe(relics,bag,key,rank=0){
    if(key==='toyShotgun'&&bag.toolbox)return Toolbox.descriptions[key]+' '+relics[key].description;
    if(key==='compass')return compassDescription(bag,rank);
    if(key==='atk06'&&bag.toolbox)return relics[key].description.replace('사거리 안의','공구함 정면 70도 근접 범위 안의');
    if(key==='field01'&&bag.toolbox)return '일반 공격 주기에 맞춰 정면 70도로 공구함을 휘두릅니다. 한 번 휘두를 때 범위 안의 적을 한 번씩 타격합니다. 첫 적은 공격력의 75% 피해를 받고, 뒤쪽 적은 관통 순서에 따라 피해가 15%씩 줄어 최대 75%까지 감소합니다.';
    if(key==='atk19'&&bag.toolbox)return '정면 70도로 공구함을 휘두르며 접힌 우산 끝으로 찌릅니다. 정면 타격 범위의 가장자리에 일반 적이 바짝 붙으면 우산을 펼쳐 밀어냅니다.';
    if(Field.rules[key]&&bag.toolbox)return '정면 70도 공구함 타격에 유물 효과가 적용됩니다. '+relics[key].description;
    const forms=Field.keys(bag);
    if(key==='seed'&&forms.length)return bag.toolbox?'정면 70도로 공구함을 휘두르며 장착한 공격 유물의 효과를 적용합니다.':'획득한 공격 유물의 방식으로 공격합니다.';
    const description=bag.toolbox&&Toolbox.descriptions[key]?Toolbox.descriptions[key]:relics[key].description;
    if(bag.hood)return description.replaceAll('데하 대기시간','지원 요청 대기시간').replaceAll('데하의 남은','지원 요청의 남은');
    if(bag.brokenMask&&key!=='brokenMask')return description.replaceAll('데하가','감정 분출이').replaceAll('데하와','감정 분출과').replaceAll('데하','감정 분출');
    return bag.perfume?description.replaceAll('데하 대기시간','향수 대기시간').replaceAll('데하가 0.','향수가 0.').replaceAll('데하의 남은','향수의 남은').replaceAll('데하와 공구','향수와 공구'):description;
  }
  function describeCombo(bag,combo){
    const pair=combo.a+':'+combo.b;
    if(bag.toolbox&&pair==='field01:field41')return '일반 공격 주기에 맞춰 정면 70도로 공구함을 휘두릅니다. 첫 적에게 공격력의 75% 피해를 주고 뒤쪽 적마다 피해가 15%씩 줄어 최대 75% 감소합니다. 맞은 적에게 포크를 꽂아 받는 피해를 10% 높이고 이동 속도를 5% 낮춥니다. 실제 포크 피해의 70%(보스 40%)를 기록해 남은 체력이 기록량 미만이면 처형하며, 처형 시 2초간 공격 속도가 30% 증가합니다.';
    return (bag.toolbox&&Toolbox.pairDescriptions[pair])||combo.description;
  }
  return {newRelics,combos,active,potential,talents,targetPlan,aimAndFire,fire,cloneFire,update,describe,describeCombo};
})();
if(typeof module!=='undefined')module.exports=ThornGrafts;
