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
    const brush=atlas.getContext('2d');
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
  return {draw};
})();
if(typeof module!=='undefined')module.exports=ThornWeaponHeads;
