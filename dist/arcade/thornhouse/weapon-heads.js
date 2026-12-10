'use strict';
// Drawn at one texel per arena pixel. Each stamp has a dark silhouette for pale floors.
// Rows use d for deep shadow, m for body, l for light, w for glint and a for an accent.
const ThornWeaponHeads=(()=>{
  const edge='#252738';
  const colors={
    water:['#344f85','#538db8','#9fe5ef','#ecffff','#739ce2'],
    glass:['#344d6a','#589699','#97dec9','#e8fff1','#95c2ee'],
    steel:['#414258','#787e92','#c0d5db','#f6faf1','#bb9d80'],
    silver:['#414761','#8791ad','#ccd7e9','#ffffff','#b5a9c9'],
    moss:['#384c50','#658979','#a7d991','#eeffd3','#c4b364'],
    brass:['#554958','#92806d','#d5be87','#fff0bd','#99bdc3'],
    thorn:['#503b68','#8b6999','#c49ccc','#f3dced','#a7bd94'],
    jewel:['#473e69','#7377ac','#afa4e3','#e0f7ff','#81c6c6'],
    silk:['#49385d','#6d587e','#ae8ebe','#f2d8ee','#a9b2c6'],
    ink:['#333446','#575974','#9caac9','#e5eff5','#a1a1e7'],
    ice:['#3e5266','#6c9aaf','#b4dfeb','#f1fff8','#c6c3e8'],
    firefly:['#354b54','#528174','#b4d595','#f8ffd1','#9dc9d0']
  };
  // Right is forward. A second pattern is a hand-pixelled keyframe.
  const art={
    field01:{palette:'water',frames:[`
........mlm
.....mlwwllmm
..amlwwllmmmmld
mmllwwwlaammmld
..amlwllammmdld
.....mlammddlm
........mdm`]},
    field04:{palette:'glass',frames:[`
............aw
.........alwwl
......alwwlml
....alwwmllmm
..mwwlmmlaml
mwllmlwwlamd
..amwlaldmm
.mwlamld
..mal`]},
    field10:{palette:'moss',rotate:'spin',frames:[`
.....lw...l
..ll.llmmlw
..llwlmlllmw
..lmmlmddmlml
wllmmddammlml
.llmddmwmddmm
..mmdaawaddmwll
wllmdmamadmlmm
..mmldmddmlmm
..lmlmddmmllw
.lwlmlmmlmdl
....llmmllm..m
....wl...ll`]},
    field11:{palette:'steel',frames:[`
.mm.......lww
l..m....lwwm
m..ma..lwm
.maalawlm
...aalwl
.maaalawm
m..ma..lwm
l..m....lwwm
.mm.......lww`,`
.mmm
l..ma
m..ma....lwwww
.maalalwwwlmm
...aalwll
.maaalalmmmlw
m..ma....llwwl
l..ma
.mmm`]},
    field16:{palette:'silver',frames:[`
.........wwwwwww
........wlmlllm
.......lmmllm
mdmdmaalllm
mlmlmlmm
.dmdmd`]},
    field17:{palette:'brass',rotate:'upright',frames:[`
.....lw
....m..l
.....lm
...mlwllm
..mlwllmmd
..mlwllmmd
..mlwllamd
.mlwllammdm
lwwlllmammml
mlllllllllld
.....al
.....dm`]},
    field26:{palette:'thorn',frames:[`
.....aw...l
..l...ll.ml
..lmllwllml..l
..lmdlmwwlmll
..mldmlwlmm
wwlmlamwldmlwl
..lmmldlmllml
...lmmlmmmdl
..ll.dllmmlmm
..l..l...lm..m
.........l`]},
    field28:{palette:'jewel',rotate:'upright',frames:[`
.....l..a..l
.....mlalaam
......mlalm
....alwwlllm
...lwwllwdmml
..lwwmlmallmlm
..lwlmdamwldmm
..lwmmwallmdlm
..almmllwmmldm
...mlmmadmall
....mllmllmm
......mmm`]},
    field35:{palette:'moss',frames:[`
....lwwl
...ll..ml.....wl
....ml..ml...l.l
..mlwml..mlmmlld
.lm..mllwwwmld
..mlmdlamml
...m...lm.mlld
......ml...l.mmd
..dmlml.....llmm
...aw`]},
    field39:{palette:'silk',rotate:'upright',frames:[`
..mllllla
..llwwlla
...mlmamd
...lllmam
...mlllam
...ldllla
...lldllm
...llaldm
..mllmmll...lm
..alllllll.ml
.......dmmm`]},
    field41:{palette:'brass',frames:[`
.........lllwwwww
........lmm
.......lam
aa.....laalllllwl
mlllllwlam
amddmmmmlmm
.........lllwwwww`]},
    field47:{palette:'brass',frames:[`
.alla
al..la
.l..wml
..llal..alm
....allllmlwaalwm
..lllllmmmlaallm
.l..lmm..md..md
al..a
.alla`]},
    field49:{palette:'ink',frames:[`
.mmm
..lwwlm
.mmmwwlmm
...dlwwlamm
....dldwwlmm
.....mldlwllm
.......lmdlawmm
........mdllawma
...........mmamlla
...............alwa
..................w`]},
    field55:{palette:'brass',frames:[`
.wl
.lwlm..w
..llll.lwl
..mlammllwll..w
....mamlmllwlmlw
.lw...mlmlllmla
..lwllmmlmlllam
...mmllmlmllla
.....maammllam
.......mllwla
........maalm`]},
    field64:{palette:'glass',rotate:'flying',frames:[`
....lm
....mlwl
.....mlwl...mal
......mlwl.mwlwm
..al...mlmllamwwll
.mlwwmlmllaaa
...mllllwwll
..mllmmmmlm
.mlm...md`,`
............mal
...........mwlwm
...mml....lmamwwll
..mlllwwlllmmaa
.mwlllmllwwllm
...mllmlmlllm
.....mllmllm
...mlm.mlm
..md`]},
    field66:{palette:'firefly',rotate:'flying',frames:[`
....wwl
...wamll....a
...l.a.ll..am
.....aall.mam
..mlwwllaadam
mlwwwwlllmmmd
..mlwwllaala
......aa.l.la
.......l..l`,`
...........a
...waal...am
..wl.aml.ma
...lwwlllladm
mlwwwwlllmmmd
..mlwwlllmla
.....alllmaa
....wl..ml
.....www`]},
    field73:{palette:'silver',frames:[`
.............lw
..........lwlwm
.........llwla
.......lwlwlam
......llwwllmm
.m..lwlwlmllm
..mllwwllamlm
...mwlmlwlll
...llwlmlm
..w.mlmm
.w`]},
    field82:{palette:'ice',rotate:'upright',frames:[`
.lllllllll
.alwwwwwla
..la...al
..l.wwl.l
...lammw
....lwl
.....w
....lml
...l.w.l
..l..l..l
..lamwaml
.alwwwlwla
.mlllllllm`,`
.lllllllll
.alwwwwwla
..la...al
..l.....l
...lwwlw
....lml
.....l
....lwl
...l.w.l
..l.wwl.l
..lawwwal
.alwwwlwla
.mlllllllm`]}
  };

  const cell=24,columns=8,stamps=new Map();
  let atlas;
  function buildAtlas(){
    const frameCount=Object.values(art).reduce((n,entry)=>n+entry.frames.length,0);
    atlas=document.createElement('canvas');
    atlas.width=columns*cell;atlas.height=Math.ceil(frameCount/columns)*cell;
    const brush=ThornPixels.context(atlas);
    let index=0;
    for(const [id,entry] of Object.entries(art)){
      const [d,m,l,w,a]=colors[entry.palette],inks={d,m,l,w,a};
      const frames=[];
      for(const pattern of entry.frames){
        const rows=pattern.trim().split('\n'),width=Math.max(...rows.map(row=>row.length));
        const x=index%columns*cell,y=Math.floor(index/columns)*cell;
        const left=x+Math.floor((cell-width)/2),top=y+Math.floor((cell-rows.length)/2);
        const pixels=[];
        for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
          const shade=inks[rows[j][i]];
          if(shade)pixels.push({x:left+i,y:top+j,shade});
        }
        brush.fillStyle=edge;
        for(const p of pixels){
          brush.fillRect(p.x-1,p.y,3,1);brush.fillRect(p.x,p.y-1,1,3);
        }
        for(const p of pixels){brush.fillStyle=p.shade;brush.fillRect(p.x,p.y,1,1)}
        frames.push({x,y});index++;
      }
      stamps.set(id,frames);
    }
    ThornPixels.freeze(atlas);
  }
  function draw(ctx,id,x,y,angle,time,scale=1){
    if(!Object.hasOwn(art,id))return false;
    const entry=art[id];
    if(!atlas)buildAtlas();
    const frames=stamps.get(id),frame=frames[Math.floor(Math.max(0,time)*9)%frames.length];
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    if(entry.rotate==='spin')ctx.rotate(Math.floor(time*18)*Math.PI/12);
    else if(entry.rotate!=='upright'){
      ctx.rotate(angle);
      if(entry.rotate==='flying'&&Math.cos(angle)<0)ctx.scale(1,-1);
    }
    ctx.scale(scale,scale);ctx.imageSmoothingEnabled=false;
    ctx.drawImage(atlas,frame.x,frame.y,cell,cell,-cell/2,-cell/2,cell,cell);
    ctx.restore();return true;
  }
  // Small, distinct silhouettes leave the enemy's warning and health bar above its head.
  // Empty sockets remain visible, so a single lit feather reads as one of three.
  const socketArt={
    feather:['#e4c77c','#fff2bd',['...x','..xX','.xXx','xXx.','x...']],
    stride:['#9fe4b8','#dcffe3',['x...','Xx..','.Xx.','Xx..','x...']],
    ember:['#9ea9ff','#f0ecff',['..x.','.xX.','xXXX','xXxx','.xx.']],
    underline:['#f2c67b','#fff2be',['....','..x.','.Xx.','XXXX','....']],
    soil:['#bd8d59','#ffe0ac',['....','.x..','xXx.','xXxx','.xxx']],
    lens:['#8bd9fa','#e6fbff',['.xx.','xXXx','xXxx','.xx.','...x']],
    pod:['#d8a9df','#ffe3fb',['.x.x','..x.','.XXx','xXxx','.xx.']]
  };
  const socketWidth=4,socketHeight=5;
  const socketRows=new Map();
  let sockets;
  function socket(ctx,id,x,y,lit){
    if(!sockets){
      sockets=document.createElement('canvas');
      sockets.width=socketWidth*2;sockets.height=socketHeight*Object.keys(socketArt).length;
      const brush=ThornPixels.context(sockets);
      let top=0;
      for(const [name,[tint,light,rows]] of Object.entries(socketArt)){
        socketRows.set(name,top);
        for(let j=0;j<socketHeight;j++)for(let i=0;i<socketWidth;i++){
          if(rows[j][i]==='.')continue;
          brush.fillStyle='#575764';brush.fillRect(i,top+j,1,1);
          brush.fillStyle=rows[j][i]==='X'?light:tint;brush.fillRect(i+socketWidth,top+j,1,1);
        }
        top+=socketHeight;
      }
    }
    ctx.drawImage(sockets,lit?socketWidth:0,socketRows.get(id),socketWidth,socketHeight,x,y,socketWidth,socketHeight);
  }
  function statusRow(ctx,owner,offset,groups){
    if(!groups.length)return;
    const width=groups.reduce((sum,[,limit])=>sum+limit*5+3,0)-1;
    let x=Math.max(1,Math.min(ctx.canvas.width-width-1,Math.round(owner.x-width/2)));
    const y=Math.min(ctx.canvas.height-8,Math.round(owner.y+offset));
    for(const [id,limit,active] of groups){
      const w=limit*5+1;
      ctx.fillStyle=edge;ctx.fillRect(x,y,w,7);
      for(let i=0;i<limit;i++)socket(ctx,id,x+1+i*5,y+1,i<active);
      x+=w+2;
    }
  }
  function casterStatus(ctx,g,owner,clone){
    const bag=g.inventory,mem=g.fieldMemory.get(owner);
    // These are fixed floor positions, even if the tagged enemy walks away.
    if(bag.field49&&mem?.ink){
      const x=Math.round(mem.ink.x),y=Math.round(mem.ink.y);
      ctx.fillStyle='#242333';ctx.fillRect(x-4,y,7,2);ctx.fillRect(x-2,y-1,6,2);
      ctx.fillStyle='#b0acdf';ctx.fillRect(x-2,y-1,3,1);ctx.fillRect(x+3,y+2,2,1);
    }
    const seal=mem?.seal;
    if(bag.atk03&&seal&&seal.enemy.hp>0&&seal.until>g.clock){
      const x=Math.round(seal.x),y=Math.round(seal.y);
      ctx.fillStyle='#a57898';ctx.fillRect(x-5,y-2,2,4);ctx.fillRect(x+3,y-2,2,4);
      ctx.fillRect(x-3,y-3,6,1);ctx.fillRect(x-3,y+2,6,1);
      ctx.fillStyle='#ffe6d4';ctx.fillRect(x-1,y-1,2,2);
    }
    const groups=[];
    if(bag.field55&&mem?.feathers)groups.push(['feather',3,mem.feathers]);
    if(bag.atk13&&mem?.soil)groups.push(['soil',1,1]);
    if(!clone&&bag.toolbox&&owner.toolboxUntil>g.clock&&owner.toolboxStacks)
      groups.push(['stride',3,owner.toolboxStacks]);
    // Display the ready round only. A field weapon has its own cast instead of these seed effects.
    if(!g.fieldSlots.length){
      if(bag.lens&&owner.volley%3===2)groups.push(['lens',1,1]);
      if(bag.echo&&owner.volley%4===3)groups.push(['pod',1,1]);
    }
    // A toolbox can stack stride while the glass straw already displays its channel at +11.
    const offset=bag.atk06?25:clone&&owner.y+27>=ctx.canvas.height?-37:clone?20:12;
    statusRow(ctx,owner,offset,groups);
  }
  function status(ctx,g){
    ctx.save();
    if(g.player.hp>0)casterStatus(ctx,g,g.player,false);
    for(const image of g.images){
      if(image.floor!==g.floor||image.room!==g.roomId||image.until<=g.clock)continue;
      ctx.globalAlpha=.78;casterStatus(ctx,g,image,true);ctx.globalAlpha=1;
    }
    for(const e of g.enemies){
      if(e.hp<=0)continue;
      const burn=e.burn,mark=g.book?.id==='bookMark'&&g.bookMarkTarget===e.id&&g.bookMarkCount;
      const y=e.r+3;
      if(burn||mark){
        const groups=[];
        // The next half-second tick uses this tier. A refreshed burn keeps its original age.
        if(burn)groups.push(['ember',4,1+Math.min(3,Math.floor((burn.nextTick-.25)/1.5))]);
        if(mark)groups.push(['underline',3,mark]);
        statusRow(ctx,e,y,groups);
      }
      if(e.forkDamage>0){
        // Forks record actual damage, including forge and split damage, rather than an integer pin count.
        const x=Math.max(1,Math.min(ctx.canvas.width-20,Math.round(e.x-9)));
        const top=Math.min(ctx.canvas.height-6,Math.round(e.y+y+(burn||mark?8:0)));
        ctx.fillStyle=edge;ctx.fillRect(x,top,18,5);
        ctx.fillStyle='#d5be87';ctx.fillRect(x+1,top+1,1,3);ctx.fillRect(x+2,top+2,2,1);
        ctx.fillStyle='#645851';ctx.fillRect(x+5,top+1,12,3);
        const fill=Math.floor(12*Math.min(1,e.forkDamage/e.hp));
        ctx.fillStyle='#f1cf85';ctx.fillRect(x+5,top+1,fill,3);
      }
    }
    ctx.restore();
  }
  return {draw,status};
})();
if(typeof module!=='undefined')module.exports=ThornWeaponHeads;
