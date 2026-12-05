'use strict';
const ThornAttackExpansion=(()=>{
  const {formatMeters,TILE_WIDTH}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const Books=typeof module==='undefined'?ThornBooks:require('./spellbooks.js');
  const Core=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const sipRates=[40,60,90,120,160],stageSeconds=1.5,sipInterval=.5;
  const pinReleaseDistance=10;
  const tau=2*Math.PI;
  const rules={};
  // The shape supplies the toolbox grip and trail material. Timing, geometry and contacts
  // below are authored per weapon and are shared by player, toolbox and perfume casts.
  function weapon(id,name,description,shape,glyph,color,reach,width,duration){
    rules[id]={name,description,shape,glyph,color,reach,width,duration};
  }
  weapon('atk01','접이식 부채','부채를 좌우로 번갈아 펼칩니다. 살에 닿은 일반 적은 부채가 열리는 쪽으로 밀려납니다.','whip','feather','#c7def3',99,5,.32);
  weapon('atk02','심추','겨눈 적이 서 있던 바닥으로 심추를 떨어뜨립니다. 낙하 지점 한가운데에 남은 적은 40% 더 큰 피해를 받습니다.','hammer','drop','#afc5ff',189,5,.46);
  weapon('atk03','밀랍 봉인반지','첫 적의 발밑에 밀랍 자국을 찍습니다. 2초 안에 같은 적이 같은 자리에 있을 때 다시 찍으면 봉인이 완성되어 피해가 45% 증가합니다.','fork','star','#dfbee5',164,5,.34);
  weapon('atk04','진주 주판','진주 세 알이 차례로 딸깍거리며 조준한 쪽의 서로 다른 적을 겨눕니다. 첫 알은 원래 피해를, 두 번째와 세 번째 알은 각각 45%의 피해를 줍니다.','lance','shard','#d7d8f6',165,4,.45);
  weapon('atk05','추시계 진자','조준한 곳에 진자를 걸어 좌우로 한 번 흔듭니다. 양 끝보다 진자 한가운데에서 맞히면 더 강합니다. 다음 타격은 반대쪽에서 시작합니다.','sickle','gear','#e6d3a9',155,7,.55);
  weapon('atk06','유리 빨대','사거리 안의 가장 가까운 적 한 기에게 빨대를 꽂아 '+sipInterval+'초마다 피해를 줍니다. 같은 적에게 연결을 유지하면 '+stageSeconds+'초마다 한 단계씩 올라, 초당 공격력의 '+sipRates.join('% → ')+'% 피해를 줍니다. 최대 5단계이며 공격이 중단되거나 적이 엄폐하거나 사거리를 벗어나면 1단계부터 다시 시작합니다.','fork','loop','#96ddf0',156,4,.33);
  weapon('atk07','장의사의 줄자','줄을 적 너머로 풀었다가 거둡니다. 줄을 거두는 순간만 피해를 주며, 멀리서 맞힐수록 강합니다.','ribbon','loop','#e0d6ae',204,5,.52);
  weapon('atk08','벌집 밀랍틀','겨눈 적을 중심으로 육각형 밀랍틀을 세웁니다. 틀은 1초 동안 시전자 쪽으로 초당 0.4m씩 이동합니다. 틀의 안쪽은 비어 있고, 테두리에 닿은 적은 한 번 베입니다.','rake','gear','#e9d598',162,3,1);
  weapon('atk09','은빛 편자','회전하는 편자가 날아갑니다. 편자가 적의 일반 탄환을 한 발 받으면 탄환이 사라지고 이번 편자의 타격이 35% 강해집니다.','sickle','loop','#bcccef',183,6,.5);
  weapon('atk10','봉제용 시침핀','첫 적의 그림자에 핀을 박습니다. 1.2초 안에 적이 그 자리를 ' + formatMeters(pinReleaseDistance) + ' 이상 벗어나면 핀이 뽑히며 한 번 더 찌릅니다.','fork','blade','#ead8f5',176,4,.40);
  weapon('atk11','철제 문빗장','무거운 빗장이 첫 적을 밀어붙입니다. 일반 적이 벽이나 장애물에 걸려 밀리지 않은 거리만큼 충돌 피해가 커집니다.','lance','gear','#b8d5df',129,7,.38);
  weapon('atk12','등대의 차광판','차광판을 열어 좁은 빛 한 줄기로 좌우를 훑습니다. 같은 방향에 선 적은 앞의 적에게 가려집니다.','lance','star','#c5e9f5',203,3,.42);
  weapon('atk13','모래성 삽','삽날로 정면의 흙을 곧게 갈아엎습니다. 부술 수 있는 장애물에 삽날이 닿으면 흙을 뜹니다. 다음 삽질은 흙덩이를 포물선으로 던져 착지할 때 한 번 주변 적을 덮칩니다.','whip','blade','#dbcdac',145,6,.43);
  weapon('atk14','매듭추','추 두 개를 벌려 던집니다. 서로 다른 두 적이 걸리면 한 번 끌어당겨 간격을 좁힙니다. 보스가 걸리면 일반 적만 끌려갑니다.','twin','loop','#b6e4d6',157,5,.55);
  weapon('atk15','백자 물수제비','백자 조각이 세 번 뜁니다. 착지할 때만 적을 때리고, 마지막 도약은 앞쪽에서 체력이 가장 많이 남은 적을 향해 꺾입니다.','shuttle','shard','#ccedec',180,5,.62);
  weapon('atk16','황혼의 주사위','겨눈 곳에 주사위를 굴려 눈 모양대로 바닥에 타격을 찍습니다. 던질 때마다 1부터 6까지 한 눈씩 올라가며, 한 적은 한 눈에만 맞습니다.','hammer','star','#c4b4ec',169,4,.42);
  weapon('atk17','나침반 작도기','첫 적에 작도기의 축을 꽂습니다. 이웃 적이 있으면 그 적까지 다리를 벌려 반원을 그리며 베고, 혼자라면 축으로 깊게 찌릅니다.','orbit','gear','#a8d9ee',174,5,.46);
  weapon('atk18','채석장의 쐐기','첫 적에 쐐기를 박습니다. 3초 안에 같은 적을 60도 이상 다른 방향에서 다시 맞히면 쐐기가 벌어져 60% 강하게 타격합니다.','lance','tooth','#b9d8ce',155,5,.33);
  weapon('atk19','고래뼈 우산','평소에는 접힌 우산 끝으로 정면을 찌릅니다. 옆이나 뒤에 일반 적이 붙으면 우산을 그쪽으로 펼쳐 가까운 적들을 밀어냅니다.','lance','leaf','#c1cfee',181,5,.37);
  weapon('atk20','양초 심지 가위','첫 적의 심지를 집어 0.6초 뒤 가위를 닫습니다. 집힌 동안 그 적이 다른 타격으로 잃은 체력을 닫는 피해에 더합니다. 추가량은 공격력의 60%까지입니다.','scissors','blade','#ddd3ed',167,4,.32);

  const recipes=[
    {a:'atk02',b:'atk07',lead:'atk02',name:'눈금 다림추',description:'적에게 뻗은 줄자의 끝에 심추가 떨어집니다. 줄을 걸고 물러설수록 낙하 지점의 피해가 커집니다. 심추가 떨어질 때까지의 거리를 사용합니다.'},
    {a:'atk10',b:'atk18',lead:'atk10',name:'옆솔기 쐐기',description:'시침핀이 그림자에 쐐기처럼 박힙니다. 1.2초 안에 적이 핀이 박힌 방향의 옆으로 ' + formatMeters(pinReleaseDistance) + ' 이상 벗어나면 쐐기가 벌어지며 강하게 찌릅니다.'},
    {a:'atk05',b:'atk12',lead:'atk12',name:'추시계 등대',description:'진자가 차광판을 움직여 좁은 빛줄기를 좌우로 훑습니다. 가운데를 지날 때 빛이 강해지고, 앞의 적이 뒤의 적을 가립니다. 다음 빛은 반대쪽에서 출발합니다.'},
    {a:'atk08',b:'atk03',lead:'atk08',name:'벌집 봉인',description:'육각 틀은 1초 동안 시전자 쪽으로 초당 0.4m씩 이동합니다. 테두리에 닿은 적에게 밀랍이 묻습니다. 틀이 남아 있는 동안 그 적이 안쪽 중심까지 들어오면 봉인이 닫혀 공격력의 55%만큼 한 번 더 피해를 줍니다.'},
    {a:'atk15',b:'atk09',lead:'atk15',name:'편자 물수제비',description:'편자가 세 번 튀어 오릅니다. 도약 중 일반 탄환을 한 발 받아내면 다음 착지의 반경이 두 배로 넓어지고 피해가 35% 증가합니다.'},
    {a:'atk16',b:'atk04',lead:'atk16',name:'진주 주사위',description:'주사위가 멈추면 진주 한 알이 눈 사이를 차례로 구릅니다. 첫 눈과 진주가 지나간 선에 닿은 적은 각각 한 번만 맞습니다. 눈이 하나면 그 자리만 때립니다.'},
    {a:'atk01',b:'atk11',lead:'atk01',name:'빗장 부채',description:'부채살이 빗장처럼 펼쳐져 일반 적을 옆으로 밀어냅니다. 벽이나 장애물에 가로막힌 거리만큼 충돌 피해를 줍니다.'},
    {a:'atk06',b:'atk20',lead:'atk06',name:'심지 빨대',description:rules.atk06.description+' 흡입 세 번마다 그동안 다른 공격으로 잃은 체력을 모아 세 번째 타격에 한 번 더합니다. 추가 피해는 공격력의 60%까지이며, 연결이 끊기면 모은 피해도 사라집니다.'}
  ];
  const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const ordinary=e=>e.type==='mob';
  const angleTo=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  const unit=a=>({x:Math.cos(a),y:Math.sin(a)});
  const at=(p,dx,dy)=>({x:p.x+dx,y:p.y+dy});
  const point=(p)=>({...p,tx:p.x,ty:p.y,head:true});
  const line=(p,q,head=true)=>({x:p.x,y:p.y,tx:q.x,ty:q.y,head});
  function project(s,x,y=0){const v=unit(s.angle);return at(s,x*v.x-y*v.y,x*v.y+y*v.x)}
  function fused(s,other){
    const pair=s.cast.recipe;
    return !!pair&&(pair.a===other||pair.b===other);
  }
  function candidates(g,s,targetable,halfAngle=.65){
    return g.enemies.filter(e=>targetable(g,s,s,e)&&distance(s,e)<=s.reach+e.r&&g.clearPath(s,e,1)&&Math.abs(delta(angleTo(s,e),s.angle))<=halfAngle)
      .sort((a,b)=>distance(s,a)-distance(s,b)||a.id-b.id);
  }
  function landing(g,s,targetable,overshoot=0){
    const target=candidates(g,s,targetable,.35)[0],length=Math.min(s.reach,target?distance(s,target)+overshoot:Infinity);
    const direction=s.weapon==='atk08'&&target?angleTo(s,target):s.angle;
    const heading=unit(direction),n=Math.ceil(length/3);
    let pos={x:s.x,y:s.y};
    // Land on the near side of cover, including the four room borders.
    for(let i=1;i<=n;i++){
      const d=length*i/n,q=at(s,heading.x*d,heading.y*d);
      if(q.x<16||q.x>464||q.y<23||q.y>282||!g.clearPath(pos,q,1))break;
      pos=q;
    }
    return pos;
  }
  function moveBody(g,e,a,length){
    if(!ordinary(e))return 0;
    const v=unit(a),old={x:e.x,y:e.y};
    for(let moved=0;moved<length;moved+=3){
      const d=Math.min(length-moved,3);g.move(e,d*v.x,d*v.y,e.r);
    }
    return distance(old,e);
  }
  function init(g,s,targetable){
    if(!rules[s.weapon])return;
    s.sign=s.cast.seq%2?1:-1;
    const mem=s.cast.memory;
    switch(s.weapon){
      case 'atk02':case 'atk08':case 'atk16':
        s.center=landing(g,s,targetable);s.followPlayer=false;
        if(s.weapon==='atk02')s.tape=fused(s,'atk07');
        if(s.weapon==='atk08'){
          s.duration=rules.atk08.duration;
          if(fused(s,'atk03'))s.waxMarks=new Set();
        }
        if(s.weapon==='atk16'){
          if(!s.cast.dieFace){mem.dieFace=(mem.dieFace||0)%6+1;s.cast.dieFace=mem.dieFace}
          s.dieFace=s.cast.dieFace;
        }
        break;
      case 'atk03':case 'atk10':case 'atk11':case 'atk18':case 'atk20':
        s.maxHits=1;
        if(s.weapon==='atk10'){s.crossPin=fused(s,'atk18');s.power*=.78}
        if(s.weapon==='atk20')s.power*=.59;
        break;
      case 'atk04':
        s.beads=0;break;
      case 'atk05': {
        const d=distance(s,landing(g,s,targetable)),a=unit(s.angle);
        s.pivot=at(s,d*a.x,d*a.y);s.followPlayer=false;break;
      }
      case 'atk07':s.tip=landing(g,s,targetable,s.reach*.17);s.followPlayer=false;break;
      case 'atk12':s.pendulum=fused(s,'atk05');s.followPlayer=false;break;
      case 'atk13':
        if(s.cast.soil===undefined){s.cast.soil=!!mem.soil;mem.soil=false}
        if(s.cast.soil){s.center=landing(g,s,targetable);s.followPlayer=false}
        else s.detail='furrow';
        break;
      case 'atk14':
        s.maxHits=2;s.power*=.84;break;
      case 'atk15':
        s.jump=0;s.jumpOrigin={x:s.x,y:s.y};s.jumpAngle=s.angle;s.followPlayer=false;
        s.jumpLength=s.reach/3;break;
      case 'atk17':{
        s.pivotEnemy=candidates(g,s,targetable,.39)[0];s.followPlayer=false;
        if(!s.pivotEnemy)break;
        const p=s.pivotEnemy;
        const other=g.enemies.filter(e=>e!==p&&targetable(g,s,p,e)&&distance(e,p)<(s.cast.melee?26:66)&&g.clearPath(p,e,1))
          .sort((a,b)=>distance(p,a)-distance(p,b))[0];
        if(other){s.radius=distance(p,other);s.bearing=angleTo(p,other)}
        break;
      }
      case 'atk19':{
        const flank=g.enemies.filter(e=>ordinary(e)&&targetable(g,s,s,e)&&distance(s,e)<(s.cast.melee?25:39)&&
          Math.abs(delta(angleTo(s,e),s.angle))>Math.PI*.34&&g.clearPath(s,e,1)).sort((a,b)=>distance(a,s)-distance(b,s))[0];
        if(flank){s.open=true;s.angle=angleTo(s,flank);s.reach=Math.min(s.reach,51);s.power*=.81}
        break;
      }
    }
  }
  function frame(g,s,t){
    if(!rules[s.weapon])return null;
    const x=s.reach*t,amplitude=Math.min(29,s.reach*.24);
    if(s.weapon==='atk01'||s.weapon==='atk19'&&s.open){
      const a=(t-.5)*2.3*s.sign,tip=project(s,s.reach*(.36+.64*Math.sin(t*Math.PI))*Math.cos(a),s.reach*.75*Math.sin(a));
      return [line(project(s,4),tip)];
    }
    if(s.weapon==='atk05'){
      const swing=(t-.5)*Math.PI,across=Math.sin(swing)*amplitude*s.sign;
      const v=unit(s.angle),q=at(s.pivot,v.x*amplitude*(Math.cos(swing)-1)-v.y*across,v.y*amplitude*(Math.cos(swing)-1)+v.x*across);
      return [point(q)];
    }
    if(s.weapon==='atk13'&&!s.cast.soil){
      const halfBlade=Math.min(5,s.reach*.06)*Math.sin(t*Math.PI);
      return [line(project(s,x,-halfBlade),project(s,x,halfBlade))];
    }
    if(s.weapon==='atk14')return [-1,1].map(sign=>point(project(s,x,sign*amplitude*.67*Math.sin(t*Math.PI))));
    if(s.weapon==='atk09')return [point(project(s,x,amplitude*.28*Math.sin(t*tau)*s.sign))];
    if(s.weapon==='atk03'||s.weapon==='atk10'||s.weapon==='atk11'||s.weapon==='atk18'||s.weapon==='atk19'||s.weapon==='atk20'){
      return [line(project(s,Math.max(0,x-s.reach*.07)),project(s,x))];
    }
    return null;
  }
  function modifier(g,s,e){
    switch(s.weapon){
      case 'atk02':
        if(s.tape)return .74+s.cast.partnerRatio*clamp(distance(s.cast.owner,s.center)/s.originalReach,0,1)*s.scale;
        return distance(e,s.center)<7?1+.4*s.scale:1;
      case 'atk03':{
        const seal=s.cast.memory.seal;
        return seal&&seal.enemy===e&&g.clock<seal.until&&distance(seal,e)<=9?1+.45*s.scale:1;
      }
      case 'atk04':return s.beads===1?1:.45*s.scale;
      case 'atk05':return .76+.54*Math.cos(Math.PI*(clamp(s.age/s.duration,0,1)-.5))*s.scale;
      case 'atk07':return .69+.62*clamp(distance(s.cast.origin,e)/s.originalReach,0,1)*s.scale;
      case 'atk09':return s.loaded?1+.35*s.scale:1;
      case 'atk12':return s.pendulum?.68+s.cast.partnerRatio*s.scale*Math.max(0,Math.sin(Math.PI*s.age/s.duration)):1;
      case 'atk13':return s.cast.soil?1+.22*s.scale:1;
      case 'atk15':return (s.jump===0?.85:s.jump===1?.94:1+.10*s.scale)*(s.loaded?1+.35*s.scale*s.cast.partnerRatio:1);
      case 'atk16':return s.pearlInMotion?s.cast.partnerRatio/s.cast.mainScale:1;
      case 'atk17':return e===s.pivotEnemy?(s.radius?.65:1+.16*s.scale):.82;
      case 'atk18':{
        const wedge=s.cast.memory.wedges?.get(e);
        s.openWedge=!!wedge&&g.clock<wedge.until&&Math.abs(delta(s.angle,wedge.angle))>=Math.PI/3;
        return s.openWedge?1+.60*s.scale:1;
      }
      default:return 1;
    }
  }
  function pushIntoCover(g,s,e,heading,length,ratio){
    if(!ordinary(e)||e.hp<=0)return;
    const intended=length*s.scale;
    const blocked=1-Math.min(1,moveBody(g,e,heading,intended)/intended);
    if(blocked>.06)g.damage(e,s.cast.power*ratio*.35*s.scale*blocked,s.cast.melee);
  }
  function onHit(g,s,e){
    const mem=s.cast.memory;
    switch(s.weapon){
      case 'atk01':{
        const sideways=s.angle+Math.PI/2*s.sign;
        if(fused(s,'atk11'))pushIntoCover(g,s,e,sideways,18,s.cast.partnerRatio);
        else moveBody(g,e,sideways,9*s.scale);
        break;
      }
      case 'atk03':
        if(mem.seal?.enemy===e&&mem.seal.until>g.clock&&distance(mem.seal,e)<=9)mem.seal=null;
        else mem.seal={enemy:e,x:e.x,y:e.y,until:g.clock+2};
        break;
      case 'atk08':
        if(s.waxMarks&&distance(s.center,e)>(s.cast.melee?10:19)*.45)s.waxMarks.add(e.id);
        break;
      case 'atk10':case 'atk20':
        s.latched=e;s.latchAge=0;s.startHp=e.hp;s.foot={x:e.x,y:e.y};break;
      case 'atk11':pushIntoCover(g,s,e,s.angle,18,s.cast.mainScale);break;
      case 'atk14':
        if(!s.hook)s.hook=e;
        else if(s.hook!==e&&g.canBasicAttack(s.hook)&&g.canBasicAttack(e)&&g.hasTargetSight(e,s.hook)&&g.clearPath(e,s.hook,2)){
          const first=s.hook,a=angleTo(e,first),inward=Math.min(14*s.scale,distance(e,first)*.35);
          moveBody(g,e,a,inward);moveBody(g,first,a+Math.PI,inward);
        }
        break;
      case 'atk18':
        mem.wedges??=new WeakMap();
        if(s.openWedge)mem.wedges.delete(e);else mem.wedges.set(e,{angle:s.angle,until:g.clock+3});
        break;
      case 'atk19':
        if(s.open)moveBody(g,e,angleTo(s,e),12*s.scale);
        break;
    }
  }
  function drawRing(g,s,api,p,r,count=8,life=.11,detail=''){
    for(let i=0;i<count;i++){
      const a=i*tau/count,b=(i+1)*tau/count;
      api.mark(g,s,line(at(p,Math.cos(a)*r,Math.sin(a)*r),at(p,Math.cos(b)*r,Math.sin(b)*r)),false,life,i,detail);
    }
  }
  function stamp(g,s,p,r,hit,api){
    for(const e of g.enemies){
      if(!s.hit.has(e.id)&&api.targetable(g,s,p,e)&&distance(e,p)<=r+e.r&&g.clearPath(p,e,1))api.impact(g,s,e,hit);
    }
  }
  function trace(g,s,a,b,api,life=.08){api.mark(g,s,line(a,b),false,life)}
  function showHead(g,s,p,api,life=.075,id=s.visualId,detail=''){
    const m=api.mark(g,s,point(p),true,life,0,detail);m.visualId=id;
  }
  function winch(g,s,phase,hit,api){
    const owner=s.cast.owner,tip=s.tip;
    if(phase<.42){const t=phase/.42,q=at(owner,(tip.x-owner.x)*t,(tip.y-owner.y)*t);trace(g,s,owner,q,api);showHead(g,s,q,api);return}
    const t=(phase-.42)/.58,q=at(tip,(owner.x-tip.x)*t,(owner.y-tip.y)*t);
    const visible=api.sweep(g,s,line(s.tail||tip,q),0,hit);
    trace(g,s,owner,q,api);api.mark(g,s,visible,true,.08);s.tail=q;
  }
  function fields(g,s,dt,hit,api){
    const t=clamp(s.age/s.duration,0,1),p=s.center,melee=s.cast.melee;
    if(s.weapon==='atk02'||s.weapon==='atk13'){
      const radius=melee?10:s.weapon==='atk02'?19:26;
      if(s.tape)trace(g,s,s.cast.owner,p,api,dt*1.2);
      const soil=s.weapon==='atk13';
      if(soil)drawRing(g,s,api,p,radius,12,dt,'soilAim');
      else drawRing(g,s,api,p,Math.max(3,radius*(1-t*.55)),6,dt*1.2);
      const origin=s.cast.origin;
      const visual=s.weapon==='atk02'?at(p,0,-(1-t)*24):
        {x:origin.x+(p.x-origin.x)*t,y:origin.y+(p.y-origin.y)*t-20*Math.sin(t*Math.PI)};
      if(t<1)showHead(g,s,visual,api,dt,s.visualId,soil?'soilClod':'');
      if(t>=1){
        stamp(g,s,p,radius,hit,api);
        drawRing(g,s,api,p,radius,soil?12:8,soil?.19:.11,soil?'soilBurst':'');s.finished=true;
      }
      return;
    }
    if(s.weapon==='atk08'){
      const owner=s.cast.owner,gap=distance(p,owner);
      const elapsed=Math.min(dt,Math.max(0,s.duration-(s.age-dt)));
      if(gap>0){
        const fraction=Math.min(1,.4*TILE_WIDTH*elapsed/gap);
        const next=at(p,(owner.x-p.x)*fraction,(owner.y-p.y)*fraction);
        if(g.hasTargetSight(p,next,true)&&g.clearPath(p,next,1))Object.assign(p,next);
      }
      const r=melee?10:19;
      for(let i=0;i<6;i++){
        const a=i*tau/6,b=(i+1)*tau/6,q=at(p,r*Math.cos(a),r*Math.sin(a)),z=at(p,r*Math.cos(b),r*Math.sin(b));
        if(!g.clearPath(p,q,1)||!g.clearPath(p,z,1))continue;
        const visible=api.sweep(g,s,line(q,z,false),i,hit);
        api.mark(g,s,visible,false,dt*1.18,i);
      }
      if(s.waxMarks?.size){
        for(const e of g.enemies){
          if(!s.waxMarks.has(e.id)||!api.targetable(g,s,p,e)||distance(p,e)>r*.45||!g.clearPath(p,e,1))continue;
          s.waxMarks.delete(e.id);
          drawRing(g,s,api,e,5,6,.14);
          hit(g,e,s.cast.power*.55*s.cast.partnerRatio*s.scale,s.cast.attack,'pattern');
        }
      }
      if(t>=1)s.finished=true;
      return;
    }
    // A die's pips are separate contact points and share the cast's single-hit ledger.
    if(t<1){
      const q=at(s,(p.x-s.x)*t,(p.y-s.y)*t-8*Math.sin(t*Math.PI));showHead(g,s,q,api);return;
    }
    const patterns=[[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],[[-1,-1],[1,-1],[-1,1],[1,1]],
      [[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]];
    const spread=melee?5:9;
    const pips=patterns[s.dieFace-1].map(([x,y])=>at(p,x*spread,y*spread));
    if(fused(s,'atk04')){
      for(const pip of pips)if(g.clearPath(p,pip,1))drawRing(g,s,api,pip,2,4,dt*1.2);
      const first=pips[0];
      if(!g.clearPath(p,first,1)){s.finished=true;return}
      if(!s.pearl){
        s.pearl=first;s.pearlLeg=1;s.pearlProgress=0;
        stamp(g,s,first,3,hit,api);showHead(g,s,first,api);
      }
      if(s.pearlLeg<pips.length){
        const a=pips[s.pearlLeg-1],b=pips[s.pearlLeg];
        const step=clamp(s.pearlProgress+dt/.10,0,1);
        const next=at(a,(b.x-a.x)*step,(b.y-a.y)*step);
        s.pearlInMotion=true;
        const visible=api.sweep(g,s,line(s.pearl,next),0,hit);
        const pearl=api.mark(g,s,visible,true,.11,0,'pearl');pearl.visualId='atk04';
        s.pearl=next;s.pearlProgress=step;
        if(s.stopped.has(0)){s.finished=true;return}
        if(step>=1-1e-8){s.pearlLeg++;s.pearlProgress=0}
      }
      s.finished=s.pearlLeg>=pips.length;return;
    }
    for(const pip of pips){
      if(g.clearPath(p,pip,1)){stamp(g,s,pip,3,hit,api);drawRing(g,s,api,pip,3,4,.16)}
    }
    s.finished=true;
  }
  function siphonStage(age){
    return Math.min(sipRates.length,1+Math.floor((age+1e-8)/stageSeconds));
  }
  // Integrate the time actually spent at each stage when a pulse straddles its boundary.
  function siphonRatio(start,end,scale){
    let ratio=0;
    for(let i=0;i<sipRates.length;i++){
      const until=i===sipRates.length-1?end:Math.min(end,(i+1)*stageSeconds);
      const seconds=Math.max(0,until-Math.max(start,i*stageSeconds));
      ratio+=seconds*(sipRates[0]+(sipRates[i]-sipRates[0])*scale)/100;
    }
    return ratio;
  }
  function siphon(g,s,dt,hit,api){
    const c=s.cast,e=s.latched,owner=c.owner,clone=c.attack.clone;
    const interrupted=clone?owner.until<=g.clock:g.player.dashTime>0||g.repair;
    if(interrupted||!g.enemies.includes(e)||!api.targetable(g,s,owner,e)||!g.clearPath(owner,e,1)){
      s.finished=true;return;
    }
    s.latchAge+=dt;
    s.siphonStage=siphonStage(s.latchAge);
    while(s.nextSip<=s.latchAge+1e-8&&g.canBasicAttack(e)){
      // Replacement of the old three-pulse casts keeps one book cast/first-hit per group.
      // Only the connection's damage stage persists across that boundary.
      if(s.sips>0&&s.sips%3===0&&!clone){
        const heading=angleTo(owner,e);
        c.attack.first=null;c.attack.bookHeading=heading;
        c.attack.origin={x:owner.x,y:owner.y};
        c.attack.sequence=++owner.volley;owner.shoot=g.attackInterval;
        Books.cast(g,heading,[],c.reach);
      }
      const power=g.attackPower*(clone?Core.value(g,'perfume')/100:1);
      const release=s.sips%3===2;
      const borrowed=fused(s,'atk20')&&release?
        Math.min(power*.60*c.partnerRatio,Math.max(0,s.startHp-e.hp-s.drained)):0;
      if(borrowed>0)showHead(g,s,e,api,.16,'atk20');
      const damage=power*c.mainScale*siphonRatio(s.lastSip,s.nextSip,s.scale);
      s.drained+=hit(g,e,damage+borrowed*s.scale,c.attack,'pattern');
      s.lastSip=s.nextSip;
      if(release){s.startHp=e.hp;s.drained=0}
      s.sips++;
      s.nextSip+=sipInterval;
    }
    if(!g.canBasicAttack(e))s.finished=true;
  }
  function tickLatch(g,s,dt,hit,api){
    const e=s.latched;
    if(!api.validRecipient(g,s,e)){s.finished=true;return}
    s.latchAge+=dt;
    if(s.weapon==='atk10'){
      const dx=e.x-s.foot.x,dy=e.y-s.foot.y,v=unit(s.angle);
      const gap=s.crossPin?Math.abs(dx*v.y-dy*v.x):Math.hypot(dx,dy);
      showHead(g,s,at(s.foot,1,-1),api);
      if(gap>=pinReleaseDistance){
        const power=s.crossPin?s.power/s.cast.mainScale*s.cast.partnerRatio*.87:s.power*.54;
        hit(g,e,power*s.scale,s.cast.attack,'pattern');s.finished=true;
      }else if(s.latchAge>=1.2)s.finished=true;
    }else{
      showHead(g,s,at(e,0,-e.r),api);
      if(s.latchAge>=.60){
        const base=s.power/.59,loss=Math.max(0,s.startHp-e.hp);
        hit(g,e,s.power*.72*s.scale+Math.min(base*.60,loss)*s.scale,s.cast.attack,'pattern');s.finished=true;
      }
    }
  }
  function sweepLight(g,s,phase,dt,hit,api){
    const heading=s.angle+(s.pendulum?-Math.cos(phase*Math.PI)*s.sign:phase*2-1)*.61;
    const v=unit(heading);
    let range=s.reach,closest=Infinity,front=null;
    // Even an enemy already damaged earlier in the sweep still casts a shadow.
    for(const e of g.enemies){
      if(!api.reachable(g,s,e))continue;
      const x=e.x-s.x,y=e.y-s.y,along=x*v.x+y*v.y;
      const across=x*v.y-y*v.x,radius=e.r+s.width;
      if(along<0||Math.abs(across)>radius)continue;
      const contact=Math.max(0,along-Math.sqrt(radius*radius-across*across));
      if(contact>s.reach||contact>=closest)continue;
      closest=contact;range=Math.min(s.reach,along);front=e;
    }
    const end=at(s,v.x*range,v.y*range),visible=api.sweep(g,s,line(s,end),0,hit,front?[front]:[]);
    api.mark(g,s,visible,true,dt*1.45);s.stopped.clear();
  }
  function catchBullet(g,s,tip){
    if(s.cast.caughtBullet)return;
    const start=s.previousTip||s,dx=tip.x-start.x,dy=tip.y-start.y;
    s.previousTip=tip;
    const i=g.hostile.findIndex(b=>{
      if(b.rail||b.life<=0||!Ranges.inRange(s.cast.melee?g.player:s.rangeOrigin,b,s.cast.range.max)||!g.hasTargetSight(start,b))return false;
      const u=clamp(((b.x-start.x)*dx+(b.y-start.y)*dy)/(dx*dx+dy*dy||1),0,1);
      return Math.hypot(b.x-start.x-u*dx,b.y-start.y-u*dy)<s.width+3&&g.clearPath(start,b,1);
    });
    if(i>=0){g.hostile.splice(i,1);s.loaded=true;s.cast.caughtBullet=true}
  }
  function skipping(g,s,phase,hit,api){
    // Each hop samples only its landing. Flights are drawn but do not deal damage.
    const v=unit(s.jumpAngle),origin=s.jumpOrigin,d=s.jumpLength;
    const portion=clamp(phase*3-s.jump,0,1),ground=at(origin,v.x*d*portion,v.y*d*portion);
    if(ground.x<15||ground.x>465||ground.y<22||ground.y>283||!g.clearPath(origin,ground,1)){s.finished=true;return}
    const airborne=at(ground,0,-(s.cast.melee?4:9)*Math.sin(Math.PI*portion));
    const horseshoe=fused(s,'atk09');
    if(horseshoe)catchBullet(g,s,airborne);
    showHead(g,s,airborne,api,.075,horseshoe?'atk09':s.visualId);
    if(portion<1)return;
    const radius=(s.cast.melee?5:10)*(s.loaded?1+s.scale:1);
    stamp(g,s,ground,radius,hit,api);drawRing(g,s,api,ground,radius,6);
    s.loaded=false;s.previousTip=ground;
    s.jumpOrigin=ground;s.jump++;
    if(s.jump===2){
      const targets=g.enemies.filter(e=>api.targetable(g,s,ground,e)&&distance(e,ground)<=d+e.r&&
        Math.abs(delta(angleTo(ground,e),s.angle))<.85&&g.clearPath(ground,e,1))
        .sort((a,b)=>b.hp-a.hp||distance(a,ground)-distance(b,ground));
      if(targets.length){s.jumpAngle=angleTo(ground,targets[0]);s.jumpLength=Math.min(d,distance(ground,targets[0]))}
    }
    if(s.jump>=3)s.finished=true;
  }
  function compass(g,s,phase,dt,hit,api){
    const anchor=s.pivotEnemy;
    if(!anchor||!api.targetable(g,s,s,anchor)||!g.clearPath(s,anchor,1)){s.finished=true;return}
    const p={x:anchor.x,y:anchor.y};
    if(!s.anchored){
      s.anchored=true;api.impact(g,s,anchor,hit);
      if(!s.radius){showHead(g,s,p,api,.15);s.finished=true;return}
    }
    const a=s.bearing+(phase-.5)*Math.PI*s.sign,tip=at(p,s.radius*Math.cos(a),s.radius*Math.sin(a));
    if(g.clearPath(p,tip,1)){
      const visible=api.sweep(g,s,line(s.lastFoot||tip,tip),0,hit);api.mark(g,s,visible,true,.08);
      trace(g,s,p,tip,api,dt*1.3);
    }
    s.lastFoot=tip;if(phase>=1)s.finished=true;
  }
  function tick(g,s,dt,hit,api){
    if(!rules[s.weapon])return false;
    if(s.weapon==='atk06'){siphon(g,s,dt,hit,api);return true}
    if(s.latched){tickLatch(g,s,dt,hit,api);return true}
    const phase=clamp(s.age/s.duration,0,1);
    switch(s.weapon){
      case 'atk02':case 'atk08':case 'atk16':
        fields(g,s,dt,hit,api);return true;
      case 'atk04':{
        while(s.beads<3&&s.age+1e-8>=s.beads*.16){
          s.beads++;
          const e=candidates(g,s,api.targetable,.74).find(e=>!s.hit.has(e.id));
          if(e){trace(g,s,s.cast.owner,e,api,.10);showHead(g,s,e,api,.10);api.impact(g,s,e,hit)}
        }
        if(s.beads===3)s.finished=true;return true;
      }
      case 'atk07':winch(g,s,phase,hit,api);if(phase>=1)s.finished=true;return true;
      case 'atk09':{
        if(s.stopped.has(0)){s.finished=true;return true}
        const p=frame(g,s,phase)[0];
        catchBullet(g,s,p);
        return false;
      }
      case 'atk12':sweepLight(g,s,phase,dt,hit,api);if(phase>=1)s.finished=true;return true;
      case 'atk13':
        if(s.cast.soil){fields(g,s,dt,hit,api);return true}
        return false;
      case 'atk15':skipping(g,s,phase,hit,api);return true;
      case 'atk17':compass(g,s,phase,dt,hit,api);return true;
      default:return false;
    }
  }
  return {sipInterval,rules,recipes,init,frame,modifier,onHit,tick};
})();
if(typeof module!=='undefined')module.exports=ThornAttackExpansion;
