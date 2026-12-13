'use strict';
const ThornScene=(()=>{
  const {W,H,seeded}=ThornGame;
  const cx=W/2,cy=H/2;
  const {TILE_WIDTH}=ThornDungeon;
  // An eight-pose running cycle advances with ground travel; idle poses use the game clock.
  const gait={bartender:{stride:48,idle:2.5},knight:{stride:51,idle:2.4},gardener:{stride:48,idle:2.3},perfumer:{stride:56,idle:2.8},mercenary:{stride:45,idle:2.1},mime:{stride:53,idle:2.6}};
  const poseCount=8,survivorCell=28;
  // Full-body frames extend upward from the existing ground contact point.
  const survivorCenterY=-1;
  const heroes=Object.keys(gait),sprites={};
  const survivorArt=new Set(heroes.flatMap(hero=>[hero,hero+'-motion']));
  const worldArt=new Set(['menagerie','champions','guardian-regalia','boss-mini-court','boss-mid-court','boss-main-court','greenhouse-smith','shop-jar','root-bud']);
  const artRevisions={"court-finale":"be001ab7dde6","mime-turn":"0c1bc3581567","bartender-action":"b0274051adff","bartender-motion":"3e2b10784b1f","bartender-portrait":"7de63e3d9524","bartender":"db3b7cb306a1","dovlin":"8abbd66057eb","toyShotgun":"43797a75ab49","mag-red":"0473d8260421","mag-yellow":"ec7c2270e7b9","mag-blue":"0c7d4ee44d9b","court-neutral":"08f8270b642b","champions":"b5f1d1d8600e","guardian-regalia":"b2309cdad338","boss-mini-court":"0f133cfc8b15","boss-mid-court":"61150c817072","boss-main-court":"6484b22053fc","court-strikes":"08a145cff0a7","gardener":"bb153542b716","gardener-motion":"eb71bea94772","gardener-portrait":"fce1e1ee351a","knight":"339cb686b0c3","knight-motion":"c6cdcf4f0b96","knight-portrait":"42e4b32157dd","mercenary":"49f107b9b6e1","mercenary-motion":"a48a7942a27d","mercenary-portrait":"1ab384ef1067","perfumer":"a8ca73a7efb4","perfumer-motion":"7f1462d72333","perfumer-portrait":"bda52b5e86ce","mime":"a0179d7af693","mime-motion":"afe9300027cf","mime-portrait":"4b5761b427c0","greenhouse-smith":"2bbd203662e7","shop-jar":"9e32766d3a53","air-support":"c3e971c04ab5","review-door-details":"9fef06cc0e48"};
  const artUrl=id=>'art/'+id+'.png?v='+(artRevisions[id]||(id==='hood'?'1ed63dc42afc':survivorArt.has(id)?'bc9c07d5f43f':worldArt.has(id)?'e8267614dc57':'3b12de08cda2'));
  const courtSheets=['court-neutral',...['mini','mid','main'].map(rank=>'fx-'+rank+'-court')];
  for(const id of [...courtSheets,'mime-turn','bartender-action',...heroes,...heroes.map(id=>id+'-motion'),'shop-jar','greenhouse-smith','coin','guardian-regalia','heart','bloom','root-bud','spark','menagerie','champions','toolbox']){
    const im=new Image();im.src=artUrl(id);sprites[id]=im;
  }
  function rect(c,x,y,w,h,ink){c.fillStyle=ink;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function path(c,pts,ink,fill=false){
    c.beginPath();pts.forEach(([x,y],i)=>{if(i)c.lineTo(Math.round(x)+.5,Math.round(y)+.5);else c.moveTo(Math.round(x)+.5,Math.round(y)+.5)});
    if(fill){c.fillStyle=ink;c.closePath();c.fill()}else{c.strokeStyle=ink;c.lineWidth=1;c.stroke()}
  }
  const redSheets=new Map();
  function imageFor(key,red){
    const im=sprites[key];
    if(!red||!im.complete||!im.naturalWidth)return im;
    if(!redSheets.has(key)){
      const mask=document.createElement('canvas');mask.width=im.naturalWidth;mask.height=im.naturalHeight;
      const ctx=ThornPixels.context(mask);ctx.drawImage(im,0,0);ctx.globalCompositeOperation='source-atop';
      ctx.fillStyle='#ff494c';ctx.fillRect(0,0,mask.width,mask.height);ThornPixels.freeze(mask);redSheets.set(key,mask);
    }
    return redSheets.get(key);
  }
  function sprite(c,key,x,y,w,h=w,flip=false,red=false){
    const im=imageFor(key,red);if(!im?.width||im.complete===false)return;
    c.save();c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);
    c.drawImage(im,-Math.floor(w/2),-Math.floor(h/2),w,h);c.restore();
  }
  function survivor(c,hero,x,y,pose,face,red=false,action=null){
    const sheet=imageFor(hero+'-motion',red);
    if(sheet.complete===false||sheet.width!==survivorCell*poseCount||sheet.height!==survivorCell*2){
      sprite(c,hero,x,y+survivorCenterY,survivorCell,survivorCell,face<0,red);return;
    }
    const column=pose%poseCount,row=Math.floor(pose/poseCount),half=survivorCell/2;
    c.save();c.translate(Math.round(x),Math.round(y)+survivorCenterY);if(face<0)c.scale(-1,1);
    const gestures=action!==null&&imageFor('bartender-action',red);
    if(gestures&&gestures.complete!==false&&gestures.width===poseCount*survivorCell){
      // A throw can happen mid-stride. Keep the walking legs below the belt.
      const upper=19,legs=survivorCell-upper;
      c.drawImage(gestures,action*survivorCell,0,survivorCell,upper,-half,-half,survivorCell,upper);
      c.drawImage(sheet,column*survivorCell,row*survivorCell+upper,survivorCell,legs,-half,upper-half,survivorCell,legs);
    }else c.drawImage(sheet,column*survivorCell,row*survivorCell,survivorCell,survivorCell,-half,-half,survivorCell,survivorCell);
    c.restore();
  }
  function smith(c,station,time){
    const sheet=sprites['greenhouse-smith'];
    if(!sheet.complete||!sheet.naturalWidth)return;
    const cycle=time%1.65;
    const pose=cycle<.49?0:cycle<.85?1:cycle<.96?2:cycle<1.08?3:cycle<1.27?4:0;
    c.drawImage(sheet,pose*44,0,44,34,Math.round(station.x)-21,Math.round(station.y)-32,44,34);
  }
  function merchantMarkings(c,station,isSmith){
    const {x,y}=station;
    const trim=isSmith?'#a9d6e5':'#f1ce84',light=isSmith?'#e4f7ff':'#fff1c4';
    const dark=isSmith?'#223039':'#382d26';
    c.save();
    // Inlaid corners mark the counter on the floor without resembling attack warnings.
    for(const side of [-1,1]){
      const edge=x+side*(isSmith?22:17);
      rect(c,edge,y+3,2,6,trim);rect(c,side<0?edge:edge-5,y+8,7,2,trim);
    }

    // Place upper-room signs underneath the counter, clear of the combat HUD.
    const label=isSmith?'대장장이':'항아리 상점';
    c.font='bold 15px system-ui, sans-serif';
    const width=Math.ceil(c.measureText(label).width)+25;
    const left=Math.round(Math.max(4,Math.min(W-width-4,x-width/2)));
    const top=y<H/2?y+12:y-(isSmith?55:44);
    rect(c,left,top+1,width,20,'#171821');rect(c,left+1,top,width-2,20,trim);
    rect(c,left+2,top+1,width-4,18,dark);
    const ix=left+6,iy=top+5;
    if(isSmith){
      rect(c,ix+4,iy+3,3,8,'#d1af89');rect(c,ix,iy+1,11,4,light);rect(c,ix,iy,3,6,trim);
    }else{
      rect(c,ix+2,iy,6,11,'#ac8048');rect(c,ix,iy+2,10,7,trim);
      rect(c,ix+2,iy+1,6,9,trim);rect(c,ix+4,iy+2,2,7,'#9c713a');rect(c,ix+2,iy+2,1,4,light);
    }
    c.fillStyle=light;c.textBaseline='middle';c.textAlign='left';
    ThornPixels.text(c,label,left+19,top+10,light);
    c.restore();
  }
  function nextPose(previous,game){
    const p=game.player,time=game.clock,pace=gait[game.character];
    if(!previous||time<previous.t)return {run:false,phase:0,pose:0};
    const dt=time-previous.t;
    if(dt===0)return previous;
    const travel=Math.hypot(p.x-previous.x,p.y-previous.y);
    const run=(p.moving||p.dashTime>0)&&travel>.02;
    // Ignore discontinuities such as utility teleports when estimating foot travel.
    const advance=run?Math.min(travel,220*dt)/pace.stride:dt/pace.idle;
    const phase=((run===previous.run?previous.phase:0)+advance)%1;
    return {run,phase,pose:(run?poseCount:0)+Math.floor(phase*poseCount)};
  }
  const royalSizes={mini:56,mid:66,boss:84};
  const heraldry=[
    {metal:'#a48466',light:'#e5c392'},
    {metal:'#8e8980',light:'#d5c0a3'},
    {metal:'#a47680',light:'#e9afb1'}
  ];
  function emblem(c,id,x,y,size,t){
    if(id.index>=0){
      const sheet=sprites['fx-'+(id.rank==='boss'?'main':id.rank)+'-court'],frame=reducedMotion?.matches?0:Math.floor(t*8)%4;
      if(sheet?.width&&sheet.complete!==false)c.drawImage(sheet,id.index*16,frame*16,16,16,Math.round(x-size/2),Math.round(y-size/2),size,size);
      return;
    }
    // The originals retain their insignia even when their special attacks use
    // the same world-space warning geometry as a visiting guardian.
    const marks=[
      [[-6,3],[-5,-2],[-2,-5],[0,-2],[2,-5],[5,-2],[6,3],[-6,3]],
      [[-6,0],[-3,-3],[0,0],[-3,3],[-6,0],[0,0],[3,-3],[6,0],[3,3],[0,0]],
      [[-6,-5],[-5,0],[-2,2],[-2,-3],[0,5],[2,-3],[2,2],[5,0],[6,-5]],
      [[-6,4],[-2,-5],[3,-5],[0,-2],[-3,1],[6,-3],[2,4]],
      [[-6,0],[-3,-4],[-1,-3],[1,3],[3,4],[6,-1]],
      [[-5,3],[5,3],[3,5],[-3,5],[-5,3],[-1,1],[-2,-2],[2,-5]],
      [[-6,3],[-2,1],[0,-5],[2,1],[6,3],[2,3],[0,6],[-2,3],[-6,3]],
      [[0,-6],[5,-3],[2,0],[6,2],[2,5],[0,1],[-3,5],[-6,1],[-2,0],[-3,-4],[0,-6]],
      [[-6,-2],[-3,-5],[0,-2],[3,-5],[6,-2],[4,2],[0,6],[-4,2],[-6,-2]]
    ];
    const k=(id.rank==='mini'?0:id.rank==='mid'?3:6)+id.floor;
    c.save();c.translate(x,y);c.scale(size/16,size/16);
    path(c,marks[k],'#582a36',true);path(c,marks[k],ThornBossEffects.style(id).light);c.restore();
  }
  function creature(c,e,x,y,flap=0,step=0){
    const ordinary=e.type==='mob',sheet=sprites[ordinary?'menagerie':'champions'];
    if(!sheet.width||sheet.complete===false)return;
    const cell=ordinary?32:48,cols=ordinary?9:3,i=e.profile.index;
    const size=ordinary?27:royalSizes[e.type];
    const sx=i%cols*cell,sy=Math.floor(i/cols)*cell,left=Math.round(x-size/2),top=Math.round(y-size/2);
    if(flap){
      // Keep each wing attached at its inner edge while the outer feathers rise and fold.
      const edge=cell/4,span=Math.round(size/4);
      for(const side of [-1,1]){
        const wingX=side<0?left:left+size-span;
        c.save();c.translate(side<0?wingX+span:wingX,top);
        c.transform(1,side*flap/span,0,1,0,0);
        c.drawImage(sheet,sx+(side<0?0:cell-edge),sy,edge,cell,side<0?-span:0,0,span,size);c.restore();
      }
      c.drawImage(sheet,sx+edge,sy,cell-edge*2,cell,left+span,top,size-span*2,size);
    }else if(step){
      const hip=Math.floor(cell*.69),upper=Math.round(size*hip/cell),half=Math.floor(size/2);
      c.drawImage(sheet,sx,sy,cell,hip,left,top,size,upper);
      for(const side of [0,1]){
        const lift=side===(step>0?0:1)?Math.abs(step):0;
        c.drawImage(sheet,sx+side*cell/2,sy+hip,cell/2,cell-hip,left+side*half,top+upper,side?size-half:half,size-upper-lift);
      }
    }else c.drawImage(sheet,sx,sy,cell,cell,left,top,size,size);
  }
  function guardian(c,e,floor,y){
    const sheet=sprites['guardian-regalia'],size=royalSizes.boss;
    if(sheet.width&&sheet.complete!==false)
      c.drawImage(sheet,floor*80,0,80,80,Math.round(e.x-size/2),Math.round(y-size/2),size,size);
  }
  function royalFootprint(e){
    const size=royalSizes[e.type],summons=Math.max(0,1-e.age/.68);
    return {size,summons,x:e.x,y:e.y+size*.18,width:size*(.31+.1*summons)};
  }
  // At touching distance the near edge of the boss's physical footprint can
  // extend past a raised arm or slim waist. Pick out that edge in the floor dust.
  function courtContact(c,e,game){
    if(e.age<ThornCourt.entranceTime||e.mimeStunUntil>game.clock||e.hp<=0)return;
    const dx=game.player.x-e.x,dy=game.player.y-e.y;
    const gap=Math.hypot(dx,dy)-e.r;
    if(gap>24)return;
    const facing=Math.atan2(dy,dx),style=ThornBossEffects.style(e.court);
    c.save();c.globalAlpha*=Math.min(1,(24-gap)/14)*.82;
    for(let i=-6;i<=6;i++){
      const a=facing+i*.095;
      const x=Math.round(e.x+Math.cos(a)*e.r),y=Math.round(e.y+Math.sin(a)*e.r);
      rect(c,x-1,y,3,2,style.shade);
      if(i%2===0)rect(c,x,y,1,1,style.light);
    }
    c.restore();
  }
  // Measure travel along the light ray from the first canal study in native pixels.
  // The Y component recedes into the room. Depth accounts for the prop's own base.
  const firstCastX={stone:18,crate:16,pot:10,root:8,statue:14};
  const castScale=.60;
  const propMasks=new WeakMap();
  let sourceTile,outputTile;
  const dynamicInk=new Map();
  function surface(w,h,reader=false){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=ThornPixels.context(cv,{willReadFrequently:reader});ctx.imageSmoothingEnabled=false;
    return ctx;
  }
  function stamp(c,x,y,w,h,firstReach,depth,air,draw,cache=null,key=''){
    x=Math.floor(x);y=Math.floor(y);w=Math.ceil(w);h=Math.ceil(h);
    if(cache){
      const hit=propMasks.get(cache);
      if(hit&&hit.key===key){c.drawImage(hit.image,x,y-2);return}
    }
    // Rasterize at the exact world coordinates used for the visible body:
    // WebKit can otherwise choose an adjacent texel for a scaled, swaying foot.
    if(!sourceTile)sourceTile=surface(W,H,true);
    const src=sourceTile;
    src.clearRect(x,y,w,h);src.save();draw(src);src.restore();
    const mask=projectShadow(src.getImageData(x,y,w,h).data,w,h,firstReach,depth,air,!!cache);
    if(!mask)return;
    c.drawImage(mask.canvas,0,0,mask.w,mask.h,x,y-2,mask.w,mask.h);
    if(cache)propMasks.set(cache,{key,image:mask.canvas});
  }
  function projectShadow(rgba,w,h,firstReach,depth,air,permanent){
    let top=h,sole=-1;
    for(let row=0;row<h;row++){
      for(let a=(row*w)*4+3,end=a+w*4;a<end;a+=4)if(rgba[a]){
        if(row<top)top=row;sole=row;break;
      }
    }
    if(sole<0)return;
    const reach=firstReach*castScale,travelY=reach*.74;
    const rise=Math.max(1,sole-top),liftX=air?Math.max(3,Math.round(reach*.42)):0,liftY=air?5:0;
    const outW=w+Math.ceil(reach)+liftX+3,outH=h+liftY+4;
    if(!permanent&&(!outputTile||outputTile.canvas.width<outW||outputTile.canvas.height<outH))
      outputTile=surface(Math.max(120,outW),Math.max(110,outH));
    const target=permanent?surface(outW,outH):outputTile;
    const shape=outW*1024+outH;
    let ink=permanent?null:dynamicInk.get(shape);
    if(ink)ink.data.fill(0);
    else{
      ink=target.createImageData(outW,outH);
      if(!permanent){
        if(dynamicInk.size>=16)dynamicInk.delete(dynamicInk.keys().next().value);
        dynamicInk.set(shape,ink);
      }
    }
    const pixels=ink.data;
    const paint=(xx,yy,alpha)=>{
      if(yy<0||yy>=outH||xx<0||xx>=outW)return;
      const i=(yy*outW+xx)*4;
      if(pixels[i+3]>=alpha)return;
      pixels[i]=17;pixels[i+1]=23;pixels[i+2]=32;pixels[i+3]=alpha;
    };
    // Forward-project every occupied source texel. At sole the offsets are
    // exactly zero. A tall crown spans more travel than a low rim and actual
    // holes between handles, feet and wings remain holes in the silhouette.
    for(let row=top;row<=sole;row++){
      const elevation=(sole-row)/rise;
      const dx=liftX+Math.round(reach*elevation);
      const projectedDepth=Math.min(depth,rise)+travelY;
      const yy=sole+2+liftY-Math.round(elevation*projectedDepth);
      const lower=row===sole?yy:sole+1+liftY-Math.round((sole-row-1)/rise*projectedDepth);
      const alpha=air?92-19*elevation:139-50*elevation;
      for(let col=0;col<w;col++){
        const a=rgba[(row*w+col)*4+3];if(!a)continue;
        const xx=col+dx;
        if(elevation>.48)paint(xx+1,yy-1,a/255*alpha*.22);
        for(let py=yy;py<=Math.max(yy,lower);py++)paint(xx,py,a/255*alpha);
        if(!air&&sole-row<=2){
          // A fractional support pixel still meets its own shadow. Reinforce
          // only occupied texels in the lowest two-pixel contact band.
          paint(col,row+2,a/255*112);
          paint(col,row+3,a/255*(sole-row===2?54:98));
        }
      }
    }
    target.putImageData(ink,0,0);
    return {canvas:target.canvas,w:outW,h:outH};
  }
  function actorStamp(c,e,x,y,draw){
    const royal=e.court?.design,cell=royal?ThornBossStage.nativeCell(e.court):royalSizes[e.type];
    const air=royal?ThornBossMotion.profile(e.court).support==='air':e.profile?.gait==='fly';
    if(royal){
      const foot=ThornBossMotion.footY({y,r:e.r});
      stamp(c,x-cell/2-4,foot-cell-3,cell+8,cell+9,cell*.48,5,air,draw);
    }else{
      const radius=cell?Math.ceil(cell*.6):20;
      stamp(c,x-radius-2,y-radius-7,radius*2+5,radius*2+11,cell?cell*.46:air?16:13,3,air,draw);
    }
  }
  let plasterSource,plasterCast;
  function plasterShadow(c,w,still){
    // The wall runs along the floor. Extrude its two solid panel masks a few
    // texels, preserving the opening and the contact edge along each panel.
    const x=Math.round(w.x)-14;
    if(!plasterSource){plasterSource=surface(30,H);plasterCast=surface(42,H)}
    plasterSource.clearRect(0,0,30,H);
    plasterSource.save();plasterSource.translate(-x,0);
    ThornMimeEffects.wall(plasterSource,w,still,true);plasterSource.restore();
    plasterCast.clearRect(0,0,42,H);
    const reach=Math.round(14*castScale);
    for(let dx=0;dx<=reach;dx++)plasterCast.drawImage(plasterSource.canvas,dx,-Math.round(dx*.74));
    plasterCast.globalCompositeOperation='source-in';
    plasterCast.fillStyle='#1117205c';plasterCast.fillRect(0,0,42,H);
    plasterCast.globalCompositeOperation='source-over';
    c.drawImage(plasterCast.canvas,x,0);
  }
  // Keep a chipped piece of the original floor under stranded props and
  // bodies. It does not add a traversable tile or touch destructible objects.
  function ledges(c,game,bg){
    const stage=game.bossStage;
    const gaps=stage.zones.filter(z=>(z.kind==='pit'||z.kind==='magma')&&FlorabyssReview.exists(stage,z));
    if(!gaps.length)return;
    function ledge(cx,cy,w,h){
      const x=Math.round(cx-w/2),y=Math.round(cy-h/2),bottom=y+h;
      if(!gaps.some(z=>x+w>z.x&&x<z.x+z.w&&bottom>z.y&&y<z.y+z.h))return;
      rect(c,x+2,y+2,w-4,h+2,'#161424');
      rect(c,x,y+2,w,h-2,'#191624');
      for(let i=2;i<w-2;i+=4){
        const size=Math.min(4,w-2-i),drop=(i+3*w)%5;
        rect(c,x+i,bottom-1,size,3+drop,'#231b30');
        rect(c,x+i,bottom-1,size,2+(drop>>1),'#493446');
        rect(c,x+i,bottom-1,size-1,1,'#92696a');
      }
      c.drawImage(bg,x+2,y,w-4,h-1,x+2,y,w-4,h-1);
      c.drawImage(bg,x,y+2,w,h-5,x,y+2,w,h-5);
      rect(c,x+1,y+2,1,h-6,'#625363');
      rect(c,x+2,y,4,1,'#d0a273');
      rect(c,x+w-7,bottom-2,4,1,'#c49c76');
    }
    for(const b of game.beds)ledge(b.x+b.w/2,b.y+b.h*.72,Math.ceil(b.w)+6,Math.max(9,Math.round(b.h*.7)));
    for(const drop of game.room.drops)ledge(drop.x,drop.y+2,12,7);
    for(const e of game.enemies)if(e.court&&e.hp>0)ledge(e.x,e.y+8,29,11);
    ledge(game.player.x,game.player.y+8,16,8);
  }
  function groundShadows(c,game,pose,bg){
    const t=game.clock,still=!!reducedMotion?.matches,p=game.player,room=game.room;
    for(const b of game.beds){
      const rock=b.courtShelf&&b.kind==='stone';
      const depth=b.h*({stone:.92,crate:.88,pot:.66,root:.62,statue:.50}[b.kind]??.66);
      const pad=rock?38:18;
      const key=[game.floor,b.kind,b.w,b.h,b.seed,b.content,b.hp<b.max].join('/');
      stamp(c,b.x-pad,b.y-pad,b.w+2*pad,b.h+2*pad,firstCastX[b.kind]||12,depth,false,
        ctx=>rock?ThornBossGeology.shelf(ctx,b,t,still,bg):drawProp(ctx,b),rock?null:b,key);
    }
    if(game.roomEmotion&&game.emotion.wall)plasterShadow(c,game.emotion.wall,still);
    if(room.jar)stamp(c,room.jar.x-18,room.jar.y-22,36,38,13,6,false,
      ctx=>sprite(ctx,'shop-jar',room.jar.x,room.jar.y-4,32));
    if(room.smith)stamp(c,room.smith.x-25,room.smith.y-36,50,42,18,9,false,
      ctx=>smith(ctx,room.smith,t));
    for(const item of room.drops)dropShadow(c,item,t);
    for(const e of game.enemies){
      actorStamp(c,e,e.x,e.y,ctx=>enemyBody(ctx,e,game,t,still,true));
      if(e.court?.design)courtContact(c,e,game);
    }
    for(const a of game.repairAllies||[])
      actorStamp(c,a.body,a.x,a.y,ctx=>repairedAlly(ctx,a,game,t));
    for(const image of game.images){
      if(image.floor!==game.floor||image.room!==game.roomId)continue;
      const idle=Math.floor((t/gait.perfumer.idle%1)*poseCount);
      c.save();c.globalAlpha*=.48;
      stamp(c,image.x-19,image.y-23,38,40,15,3,false,ctx=>survivor(ctx,'perfumer',image.x,image.y-5,idle,image.face));
      c.restore();
    }
    for(const mark of game.defeatMarks){
      if(!mark.design?.design)continue;
      const e={x:mark.x,y:mark.y+4,r:mark.radius,court:mark.design};
      const end=ThornBossMotion.defeated(mark,t,still);
      c.save();c.globalAlpha*=Math.min(1,mark.life/.18);
      actorStamp(c,e,e.x,e.y,ctx=>drawRoyal(ctx,e,end,false));c.restore();
    }
    const heroRadius=game.emotion?64:28;
    stamp(c,p.x-heroRadius,p.y-heroRadius-5,heroRadius*2,heroRadius*2+8,15,3,false,
      ctx=>playerBody(ctx,game,pose,still,true));
  }
  // Boss regalia stays close to the body. Only the separate attack warning projects into the room.
  function royalPresence(c,e,floor,t){
    const {x,y,width,size,summons}=royalFootprint(e);
    const colors=heraldry[floor],still=!!reducedMotion?.matches;
    const winding=e.wind>0||e.aftershot||e.echo>0,angry=e.hp<=e.max/2;
    c.save();
    c.globalAlpha=.64;
    for(const side of [-1,1]){
      const sx=x+side*width;
      path(c,[[x+side*width*.54,y+4],[sx,y+1],[sx+side*3,y-2]],colors.metal);
      if(winding||angry||summons){
        const lift=(still?0:Math.sin(t*4+side))+summons*6;
        if(floor===0){
          // Thorn branches unfurl along the keeper's flanks.
          path(c,[[sx-3*side,y],[sx+2*side,y-5],[sx+4*side,y-14-lift],
            [sx+6*side,y-17-lift],[sx+5*side,y-7],[sx+9*side,y-10],[sx+6*side,y-4]],colors.metal,true);
        }else if(floor===1){
          // Three pressure grooves belong to the wheel-shell.
          for(let i=0;i<3;i++){
            const dx=sx+side*(i*2-2),dy=y-i*4-lift;
            path(c,[[dx-side*3,dy],[dx+side*2,dy-2],[dx+side*4,dy-6]],colors.metal);
          }
        }else{
          // Curved sepals and splitting root tips flank the heart.
          path(c,[[sx-4*side,y],[sx+side*2,y-8],[sx+side*7,y-12-lift],
            [sx+side*5,y-5],[sx+side*8,y-5],[sx+side*3,y-1]],colors.metal,true);
        }
        if(e.type!=='mini'){
          c.globalAlpha=angry?.95:.75;
          const n=still?2:Math.floor((t*9+3*(side+1))%8);
          rect(c,sx+side*5,y-6-n-lift,1,angry?3:2,angry?'#ff9478':colors.light);
        }
      }
    }
    if(summons>0&&!still){
      // Dust rises inward in staggered steps as the silhouette resolves.
      const radius=size*(.38+.14*summons);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,dx=x+Math.cos(a)*radius,dy=y+Math.sin(a)*radius*.32;
        rect(c,dx,dy-5*(1-summons),i%2+1,2,colors.light);
      }
    }
    c.restore();
  }
  function tell(c,e,game){
    const floor=game.floor;
    const area=['mine','hop','mortar','flare','bloom','lattice','furrow'].includes(e.action);
    const royal=!!royalSizes[e.type],fx=e.court&&ThornBossEffects.style(e.court);
    if(fx){
      if(e.action==='hop'&&e.target)ThornBossEffects.arrow(c,e.x,e.y,e.target.x,e.target.y,fx);
      if(e.action==='hook'){ThornBossEffects.hook(c,e,game);return}
    }
    if(area)return;
    if(e.action==='pincer'||(e.action==='fork'&&!royal)){
      const a=e.angle,dx=Math.cos(a),dy=Math.sin(a);
      for(const sign of [-1,1]){
        const start=e.action==='pincer'?15*sign:0;
        if(fx&&e.action==='pincer'){
          const x=e.x-dy*start,y=e.y+dx*start;
          const a=Math.atan2(e.target.y-y,e.target.x-x);
          ThornBossEffects.arrow(c,x,y,x+50*Math.cos(a),y+50*Math.sin(a),fx);continue;
        }
        const bend=e.action==='fork'?sign*.28:0;
        for(let n=6;n<=(royal?68:44);n+=6){
          const spread=start*(1-n/65),branch=Math.max(0,n-23);
          rect(c,e.x+dx*n-dy*(spread+bend*branch),e.y+dy*n+dx*(spread+bend*branch),2,2,'#ffad75');
        }
      }
      return;
    }
    const rush=['dash','hook','trail','charge','rail'].includes(e.action);
    let offsets=e.profile?ThornFoes.rays(e):ThornGame.angles(e,floor);
    if(e.aftershot)offsets=e.aftershot.angles;
    if(e.echo>0)offsets=offsets.map(a=>a+e.echoTurn);
    if(e.action==='charge')offsets=[e.angle];
    for(const a of offsets){
      const length=rush?105:royal?70:42;
      if(fx){
        ThornBossEffects.arrow(c,e.x+Math.cos(a)*10,e.y+Math.sin(a)*10,e.x+Math.cos(a)*length,e.y+Math.sin(a)*length,fx);
        continue;
      }
      for(let n=12;n<length;n+=7){
        const turn=e.action==='hook'?-e.side*n/165:0;
        rect(c,e.x+Math.cos(a+turn)*n,e.y+Math.sin(a+turn)*n,rush?3:2,2,rush?'#ffac65':'#ff995ce0');
      }
    }
  }
  function leaf(c,x,y,rand,large=false){
    const s=large?2:1;const dx=rand()>.5?1:-1;
    path(c,[[x,y],[x+dx*4*s,y-2*s],[x+dx*5*s,y-5*s],[x+dx*s,y-4*s]],rand()>.5?'#505e58':'#647066',true);
  }
  function background(game){
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const c=ThornPixels.context(canvas);c.imageSmoothingEnabled=false;
    const room=game.room,r=seeded(room.seed),grain=seeded(room.seed^0x54b930),boss=room.type==='boss';
    const tiles=[['#44434b','#45454d','#49474e','#42434a'],['#34484d','#384b50','#3b4e53','#35464e'],['#463c43','#4a4047','#423b42','#4d4148']][game.floor];
    rect(c,0,0,W,H,'#292a32');
    for(let row=0;row*17-5<H;row++){
      const y=row*17-5;
      for(let x=-TILE_WIDTH+(row%2)*16;x<W;x+=TILE_WIDTH){
        const color=tiles[Math.floor(r()*tiles.length)];
        rect(c,x+1,y+1,TILE_WIDTH-1,16,color);rect(c,x+2,y+1,TILE_WIDTH-3,1,'#55515a');rect(c,x+1,y+2,1,14,'#4e4c54');
        if(r()>.82){const lx=x+3+r()*14;path(c,[[lx,y+1],[lx+3,y+5],[lx+2,y+8],[lx+6,y+11]],'#383a43')}
        for(let n=0;n<5;n++)rect(c,x+3+r()*26,y+3+r()*11,1+Math.floor(r()*3),1,r()>.5?'#4d4c53':'#404149');
        if(grain()<.28){
          const sx=x+5+Math.floor(grain()*23);
          rect(c,sx,y+14,4,1,'#20243130');rect(c,sx+3,y+13,2,1,'#c4b5bd17');
        }
      }
    }
    if(game.floor===0){
    for(const radius of [37,43]){
      const p=[];for(let i=0;i<=8;i++)p.push([cx+Math.cos(i*Math.PI/4)*radius,cy+Math.sin(i*Math.PI/4)*radius*.7]);
      path(c,p,boss?'#72606a':'#68636a');
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const rot=(s,t)=>[cx+Math.cos(a)*s-Math.sin(a)*t,cy+(Math.sin(a)*s+Math.cos(a)*t)*.7];
      path(c,[rot(3,0),rot(18,4),rot(32,0),rot(18,-4),rot(3,0)],'#6c636a');
      const [tipX,tipY]=rot(35,0);rect(c,tipX,tipY,2,1,'#9b8a8b85');
    }
    }else if(game.floor===1){
      // Grated water channels sit flush with the walkable stone.
      for(const y of [67,H-81]){
        rect(c,15,y,W-30,9,'#283d44');rect(c,15,y,W-30,1,'#6b7a79');
        for(let x=18;x<W-16;x+=8){rect(c,x,y+1,2,7,'#5a6b71');if(r()>.5)rect(c,x+3,y+4,3,1,'#6d8c87')}
        for(let x=34;x<W-20;x+=48){
          rect(c,x,y+1,2,1,'#89918b');rect(c,x+3,y+6,4,1,'#47636a');rect(c,x+6,y+5,2,1,'#78948f');
        }
      }
      for(let i=0;i<22;i++){const x=22+r()*(W-50),y=32+r()*(H-68);rect(c,x,y,5+r()*8,1,'#66807d')}
    }else if(!ThornRoomFinish.isCanal(game)){
      for(let i=0;i<32;i++){
        let x=r()*W,y=r()*(H-10);
        const points=[[x,y]];for(let j=0;j<5;j++){x+=r()*13-5;y+=r()*11-3;points.push([x,y])}
        path(c,points,'#615052');path(c,points.map(([x,y])=>[x+1,y+1]),'#37333c');
        if(i%4===0)path(c,[points[1],[points[1][0]-5,points[1][1]-6],[points[1][0]-12,points[1][1]-6]],'#6f5d59');
        if(i%3===0){
          const [bx,by]=points[3];
          rect(c,bx-2,by-1,3,1,'#786463');rect(c,bx-4,by-2,2,1,'#66575a');
        }
      }
    }
    ThornRoomWalls.draw(c,game);
    for(const [x,y] of [[21,32],[W-25,34],[24,H-28],[W-25,H-30]]){
      for(let j=0;j<32;j++){
        const xx=x+(r()-.5)*25,yy=y+(r()-.5)*16;
        leaf(c,xx,yy,r,true);if(r()>.89){rect(c,xx,yy-5,3,2,'#bb8596');rect(c,xx+1,yy-6,2,1,'#d4a0a5')}
      }
    }
    if(room.type==='rest'){
      for(const [s,col] of [[26,'#373a44'],[23,'#92828b'],[20,'#506363'],[17,'#809f9a']]){
        path(c,[[cx-s,cy],[cx-s/2,cy-s*.55],[cx+s/2,cy-s*.55],[cx+s,cy],[cx+s/2,cy+s*.55],[cx-s/2,cy+s*.55]],col,true);
      }
    }
    if(room.type==='vault'){
      path(c,[[cx,cy-15],[cx+20,cy],[cx,cy+15],[cx-20,cy],[cx,cy-15]],'#a18a71');
      rect(c,cx-11,cy+1,23,6,'#554954');rect(c,cx-13,cy-2,27,4,'#877573');
    }
    ThornRoomFinish.apply(c,game);
    return canvas;
  }
  function masonry(c,w,h,iron){
    // A broad, socketed plinth meets the floor at the collision boundary.
    rect(c,0,h-6,w,6,'#353b43');rect(c,1,h-6,w-2,2,'#899093');
    rect(c,2,h-3,w-4,2,'#5b646a');
    if(iron){
      rect(c,3,0,w-6,h-6,'#414c55');rect(c,5,1,w-10,h-9,'#667580');
      rect(c,7,2,w-14,2,'#89979d');rect(c,8,5,w-16,h-12,'#44505a');
      path(c,[[7,4],[w-9,h-8],[w-6,h-8],[9,4]],'#829097',true);
      path(c,[[w-8,4],[8,h-8]],'#667780');
      for(const bx of [2,w-8]){
        rect(c,bx,-3,6,h-4,'#39434c');rect(c,bx+1,-3,2,h-5,'#92a0a3');
        rect(c,bx,-3,6,2,'#a8b3b2');rect(c,bx+1,h-9,3,2,'#adb6b4');
      }
    }else{
      rect(c,2,0,w-4,h-6,'#555d65');rect(c,4,1,w-8,5,'#747e84');
      rect(c,4,8,w-8,h-15,'#687078');rect(c,2,6,w-4,2,'#404850');rect(c,w/2,1,2,5,'#4b525a');
      rect(c,10,8,2,h-15,'#4b525a');rect(c,w-3,1,2,h-7,'#404952');
      rect(c,0,-4,w,4,'#747f86');rect(c,2,-5,w-4,2,'#a5adae');
    }
    for(const bx of [0,w-6]){
      rect(c,bx,h-6,6,6,'#414c54');rect(c,bx+1,h-7,4,2,'#87949a');
      rect(c,bx+1,h-3,3,2,'#303a42');rect(c,bx+1,h-3,2,1,'#adb2ad');
    }
  }
  function woodenProp(c,w,h,v){
    if(v===1){
      const shape=[[3,0],[w-4,0],[w-1,4],[w-1,h-5],[w-4,h-1],[3,h-1],[0,h-5],[0,4]];
      path(c,shape,'#654a3c',true);rect(c,3,2,w-6,h-5,'#aa794c');
      for(let i=5;i<w-3;i+=5){rect(c,i,3,1,h-6,'#75523e');rect(c,i+1,5,1,h-10,'#c2915b')}
      for(const y of [4,h-6]){rect(c,0,y,w,3,'#705d49');rect(c,1,y,w-2,1,'#b9a27b')}
      rect(c,4,-3,w-8,5,'#b5875d');rect(c,6,-4,w-12,1,'#d6ab78');
      rect(c,6,-2,w-12,1,'#825d46');rect(c,4,1,w-8,1,'#dab181');
      rect(c,4,h-1,w-8,1,'#8a6348');
    }else{
      rect(c,0,0,w,h,'#684b3e');rect(c,2,2,w-4,h-4,'#a67650');
      if(v===0){
        for(let i=5;i<w-2;i+=5){rect(c,i,2,1,h-4,'#76513c');rect(c,i+1,4,1,5,'#c79463')}
        path(c,[[2,h-4],[w-4,2],[w-2,4],[4,h-2]],'#d1a270',true);
      }else{
        for(let i=3;i<h-3;i+=6){rect(c,2,i,w-4,3,'#4d4038');rect(c,3,i+3,w-6,1,'#c99664')}
        rect(c,3,0,3,h,'#b58757');rect(c,w-6,0,3,h,'#b58757');
      }
      rect(c,0,-2,w,4,'#cd9e6c');rect(c,2,-1,w-4,1,'#e0b682');rect(c,0,h-3,w,3,'#91664b');
      for(const x of [2,w-4]){rect(c,x,0,1,1,'#71564a');rect(c,x,h-2,1,1,'#553e36')}
    }
  }
  function pottery(c,w,h,v,rand){
    const middle=Math.floor(w/2);
    if(v===1){
      path(c,[[5,0],[w-6,0],[w-6,3],[w-1,6],[w-1,h-4],[w-5,h-1],[4,h-1],[0,h-5],[0,7],[5,3]],'#ab714f',true);
      rect(c,4,-2,w-8,3,'#d49a70');rect(c,6,-2,w-12,1,'#654b45');
      rect(c,3,7,2,4,'#efb58c');rect(c,w-5,h-7,2,4,'#8e584c');
      rect(c,3,h-3,w-6,1,'#dc9b72');
    }else{
      path(c,[[0,0],[w-1,0],[w-3,h-4],[w-5,h-1],[4,h-1],[2,h-5]],v===0?'#b6755f':'#be8869',true);
      rect(c,0,-2,w,4,'#dc9c79');rect(c,1,-2,w-2,2,'#5d4643');rect(c,2,1,w-4,1,'#edb495');
      rect(c,3,4,2,5,'#e5a080');rect(c,w-5,5,2,h-9,'#975f52');
      rect(c,4,h-2,w-8,2,'#955e51');
      if(v===0)leaf(c,middle,0,rand,true);
      else{rect(c,2,5,w-4,2,'#e5baa0');rect(c,6,-2,3,2,'#b47961')}
    }
    path(c,[[middle+2,3],[middle,6],[middle+2,8],[middle+1,10]],'#81544b');
  }
  function brushwood(c,w,h,v){
    if(v===0){
      // Three sawn logs, with warm end grain showing at the near edge.
      for(const [x,y] of [[1,h*.58],[w*.22,h*.68],[w*.12,h*.31]]){
        const len=w*.64;
        path(c,[[x,y],[x+len,y-5],[x+len+3,y-3],[x+len+3,y+2],[x+4,y+6],[x,y+4]],'#7c5946',true);
        path(c,[[x+3,y+1],[x+len,y-3]],'#bc8e62');
        rect(c,x+1,y+1,6,5,'#c29769');rect(c,x+2,y+2,3,2,'#8a694f');
      }
    }else{
      for(let i=0;i<5;i++){
        const x=2+i*(w-7)/5,foot=h-3-i%2;
        path(c,[[x,foot],[x+4,h*.5],[x+2,h*.25],[x+4,i%2*3]],'#85624c');
        path(c,[[x+1,foot],[x+5,h*.5],[x+8,h*.3]],'#c19465');
        path(c,[[x+4,h*.5],[x+1,h*.36],[x-1,h*.34]],'#a48160');
        rect(c,x+3,i%2*3,2,2,'#ddbb87');
      }
      path(c,[[1,h-5],[w*.48,h-8],[w-3,h-6],[w-5,h-2],[w*.42,h-4],[0,h-2]],'#9e7957',true);
      for(const x of [w*.29,w*.68])rect(c,x,h-7,2,5,'#c5b48b');
    }
  }
  function drawProp(c,b){
    ThornReviewProps.draw(c,b,drawOriginalProp);
  }
  function drawOriginalProp(c,b){
    const {w,h}=b,variant=b.seed%4;
    c.save();c.translate(Math.round(b.x),Math.round(b.y));
    if(b.kind==='statue')mimeStatue(c,b);
    else if(b.kind==='stone')masonry(c,w,h,b.seed%2===1);
    else if(b.kind==='crate'){
      woodenProp(c,w,h,variant);
      if(b.content==='relic'){rect(c,w/2-2,6,4,4,'#e8cc91');rect(c,w/2-1,5,2,6,'#f4dba3')}
    }else if(b.kind==='pot')pottery(c,w,h,variant,seeded(b.seed));
    else brushwood(c,w,h,b.seed%2);
    if(b.hp<b.max){
      path(c,[[w*.54,2],[w*.41,h*.36],[w*.56,h*.54],[w*.45,h-1]],'#443632');
      rect(c,w*.45+2,h-3,3,1,'#d8ae81');
    }
    c.restore();
  }
  function stairs(c,t){
    rect(c,cx-19,cy-14,38,29,'#89787d');rect(c,cx-17,cy-12,34,25,'#221f2a');
    for(let i=0;i<5;i++){const w=29-i*4;rect(c,cx-w/2,cy+10-i*4,w,2,['#b19b98','#99878a','#796b76','#615567','#4e4556'][i])}
    const y=cy-13+Math.floor(Math.sin(t*3));path(c,[[cx-3,y],[cx,y+3],[cx+3,y]],'#e8c49d');
  }
  const gateStyles={
    mini:{stone:'#787682',edge:'#d4cadb',jewel:'#b6c6ea',points:1},
    mid:{stone:'#79566f',edge:'#e8aed5',jewel:'#db8fce',points:2},
    boss:{stone:'#805746',edge:'#ffc98a',jewel:'#ff7564',points:3}
  };
  function royalGate(c,style,clear,t){
    const {stone,edge,jewel,points}=style;
    rect(c,-29,-9,58,25,'#261e29');rect(c,-19,-10,38,23,clear?'#10111a':'#46333c');
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      rect(c,18,-9,8,23,stone);rect(c,19,-8,2,21,edge);
      rect(c,16,12,13,4,stone);rect(c,17,12,10,1,edge);
      path(c,[[20,0],[31,6],[29,-3],[24,-6],[23,-10]],stone,true);
      path(c,[[19,0],[30,6],[26,-1]],edge);
      for(let i=0;i<points;i++)path(c,[[17+i*4,13],[19+i*4,20+i%2*3],[21+i*4,13]],edge,true);
      c.restore();
    }
    if(!clear){
      for(let x=-15;x<=15;x+=6){rect(c,x,-9,2,19,stone);rect(c,x,4,1,6,edge)}
      path(c,[[-16,-4],[16,7]],edge);path(c,[[16,-4],[-16,7]],edge);
    }
    rect(c,-19,12,38,2,stone);
    // The crest faces into the current room on every wall.
    const y=18;
    path(c,[[-10,y-5],[-6,y+4],[0,y+7],[6,y+4],[10,y-5],[4,y-1],[0,y-8],[-4,y-1]],'#2b202a',true);
    if(points===3)path(c,[[-8,y-4],[-6,y+3],[6,y+3],[8,y-4],[3,y],[0,y-6],[-3,y],[-8,y-4]],edge);
    if(points===2)for(const sign of [-1,1])path(c,[[0,y],[6*sign,y-5],[6*sign,y],[0,y+4]],edge);
    path(c,[[0,y-3],[3,y],[0,y+4],[-3,y]],jewel,true);
    if(clear){
      const dy=Math.floor(Math.sin(t*2)*1.1);
      path(c,[[-4,3+dy],[0,-1+dy],[4,3+dy]],edge);
    }
  }
  function barTop(e){
    if(e.court?.design){
      const foot=e.y+e.r*.75,above=Math.round(foot-ThornBossStage.headroom(e.court)-7);
      // Keep both the bar and target mark clear of raised weapons against the north wall.
      return above>=3?above:Math.round(foot+13);
    }
    return Math.max(3,Math.round(e.y-(royalSizes[e.type]?royalSizes[e.type]/2+6:23)));
  }
  function armorBadge(c,game,e,x,y,w){
    // The shield shows shared armor, before the player's personal penetration.
    const defense=e.armorReductions?game.armorState(e,0).remaining:e.armor??0;
    const value=Math.ceil(defense),wide=10+String(value).length*5;
    const onLeft=x>wide+2,left=onLeft?x-wide-2:x+w+2,top=Math.max(1,y-3);
    const edge='#181623',light='#b5e4e8';
    rect(c,left,top+1,wide,7,edge);rect(c,left+1,top,wide-2,9,edge);
    rect(c,left+1,top+1,7,4,light);
    rect(c,left+2,top+5,5,1,light);rect(c,left+3,top+6,3,1,light);
    rect(c,left+4,top+7,1,1,light);
    rect(c,left+2,top+2,5,3,'#518093');rect(c,left+3,top+5,3,1,'#518093');
    rect(c,left+3,top+2,1,2,'#8bc6c4');
    c.fillStyle='#dcf9f4';ThornPixels.digits(c,value,left+9,top+1);
    ThornDovlinEffects.status(c,game,e,w/2,y,onLeft?wide+2:0,onLeft?0:wide+2);
  }
  function healthBar(c,e,game){
    const pending=game.hall?.records.get(e)?.damage||0;
    const elite=e.type==='boss'||e.type==='mid'||e.type==='mini';
    const w=e.type==='boss'?43:elite?34:21,h=elite?4:3;
    const x=Math.round(Math.max(3,Math.min(W-w-3,e.x-w/2)));
    const y=barTop(e);
    rect(c,x-1,y-1,w+2,h+2,'#17131d');rect(c,x,y,w,h,'#4d3138');
    const ratio=hp=>Math.max(0,Math.min(w,Math.ceil(w*hp/e.max)));
    rect(c,x,y,ratio(e.barHp),h,'#ffd9a0');rect(c,x,y,ratio(e.hp),h,'#ed7955');
    rect(c,x,y,ratio(e.hp),1,'#ffb981');
    if(pending>0){const left=ratio(Math.max(0,e.hp-pending));rect(c,x+left,y,ratio(e.hp)-left,h,'#ed9fc0');rect(c,x+left,y,1,h,'#fff3f3')}
    if(elite)for(let i=1;i<4;i++)rect(c,x+w*i/4,y,1,h,'#582c2b');
    armorBadge(c,game,e,x,y,w);
  }
  function hitMark(c,x,y,remaining,big,mimeInk=null){
    const progress=1-Math.min(1,remaining/.19),radius=(big?12:7)+progress*6;
    c.save();c.globalAlpha=Math.min(1,remaining*10);
    if(progress<.52){
      const span=(big?9:6)*(1-progress*.65);
      path(c,[[x-span-2,y+span],[x-1,y-1],[x+span,y-span-2],[x+1,y+1]],mimeInk?'#383838':'#812f42',true);
      path(c,[[x-span,y+span],[x,y-1],[x+span,y-span],[x+1,y+1]],mimeInk||'#ffe5cd',true);
    }
    for(const [dx,dy] of [[-.8,-.6],[.85,-.48],[.62,.78]]){
      const sx=x+dx*radius,sy=y+dy*radius;
      path(c,[[sx,sy],[sx+dx*7,sy+dy*7],[sx+dx*2-dy*1.7,sy+dy*2+dx*1.7]],mimeInk||'#ff695c',true);
      rect(c,sx,sy,2,1,mimeInk?'#fff':'#fff0d8');
    }c.restore();
  }
  const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function royalImpact(c,x,y,remaining,span,floor){
    // Fragments catch the attack flash at the edge of the armour, where the body tint ends.
    const progress=1-Math.min(1,remaining/.19);
    const radius=span*(reducedMotion?.matches ? .27 : .23+progress*.13);
    const facet=heraldry[floor];
    c.save();c.globalAlpha=Math.min(1,remaining*10);
    for(const [dx,dy] of [[-.84,-.52],[.73,-.68],[.6,.78],[-.52,.85]]){
      const sx=x+dx*radius,sy=y+dy*radius;
      path(c,[[sx,sy],[sx+dx*5-dy*2,sy+dy*5+dx*2],
        [sx+dx*9,sy+dy*9],[sx+dx*3+dy,sy+dy*3-dx]],facet.metal,true);
      rect(c,sx+dx*6,sy+dy*6,2,1,facet.light);
    }
    c.restore();
  }
  function playerImpact(c,p,still){
    const guard=p.hitTone==='guard',plaster=p.hitTone==='plaster';
    const color=guard?'#a6e1ff':plaster?'#e2ddd5':'#ff6576';
    const ink=guard?'#243849':plaster?'#48454a':'#451d34';
    const progress=1-Math.min(1,p.hurtFlash/.48);
    const radius=still?16:15+3*Math.min(1,progress*3);
    const x=Math.round(p.x),y=Math.round(p.y-4);
    c.save();
    c.globalAlpha=still?1:Math.min(1,p.hurtFlash/.16);
    c.translate(x,y);
    // Keep the center clear. The wider arc faces the source of the blow.
    const direction=p.hitAngle,known=Number.isFinite(direction);
    for(let i=0;i<(known?2:4);i++){
      const a=(known?direction:Math.PI/4)+i*(known?Math.PI:Math.PI/2);
      const half=known&&i===0?.74:.32;
      c.beginPath();c.arc(0,0,radius,a-half,a+half);
      c.lineWidth=4;c.strokeStyle=ink;c.stroke();
      c.lineWidth=2;c.strokeStyle=color;c.stroke();
    }
    c.translate(0,Math.max(7-y,-22));
    if(guard){
      path(c,[[-5,-4],[0,-5],[5,-4],[5,0],[3,4],[0,6],[-3,4],[-5,0]],ink,true);
      path(c,[[-3,-3],[0,-4],[3,-3],[3,0],[0,4],[-3,0]],color,true);
      path(c,[[-2,-2],[0,-3],[2,-2]],'#fff9eb');
    }else{
      path(c,[[-7,-2],[-5,-5],[-2,-5],[0,-3],[2,-5],[5,-5],[7,-2],[7,0],[0,7],[-7,0]],ink,true);
      path(c,[[-5,-2],[-4,-3],[-2,-3],[0,-1],[2,-3],[4,-3],[5,-2],[5,0],[0,5],[-5,0]],color,true);
      rect(c,-4,-2,2,1,'#fff9eb');rect(c,2,-2,2,1,'#fff9eb');
      path(c,[[1,-2],[-1,0],[1,1],[-1,4]],ink);
    }
    c.restore();
  }
  // Hostile attacks keep their hot orange edge. Gardener effects use cool inks
  // and long, directional silhouettes, including an indigo flame for the ember.
  const inks={
    seed:['#304933','#a5c787','#eff0cb'],compass:['#224b40','#69cbb2','#e1ffc8'],
    prism:['#513958','#cca1e6','#fae9ff'],ember:['#333c75','#819fff','#d7f5ff'],
    coil:['#43502d','#c6e468','#f1ffd0'],crescent:['#305642','#9cdca3','#e2ffe0'],
    moon:['#433f70','#a99ae0','#efe7ff'],lens:['#2c4b67','#8cd7f6','#ecfbff'],
    split:['#3b573a','#a6d285','#edffcf'],bloom:['#553950','#d89fc7','#fbe7fc'],
    echo:['#493b6c','#b6a1e6','#efe8ff'],mirror:['#3c5066','#b3d2e9','#f1f8ff'],
    thorn:['#4c455e','#bba7cd','#efe8fc'],toolbox:['#4a445b','#c6bfdc','#ffefcf']
  };
  const clamp01=v=>Math.max(0,Math.min(1,v));
  function friendlyShot(c,b,clock,still){
    const fx=b.fx||'seed',ink=inks[fx]||inks.seed;
    // Orbiting seeds have a tangent until release; velocity describes only the later shot.
    const facing=b.orbit>0?b.orbitStart+(1-b.orbit/.78)*Math.PI*2+Math.PI/2:Math.atan2(b.vy,b.vx);
    c.save();c.translate(Math.round(b.x),Math.round(b.y));c.rotate(facing);
    if(b.attack?.clone)c.globalAlpha*=.66;
    if(b.drill){
      path(c,[[-13,-2],[3,-3],[10,0],[3,3],[-13,2]],'#6b80be',true);
      const shift=Math.floor(clock*24)%4;for(let n=-9+shift;n<6;n+=4)path(c,[[n-2,2],[n,-2]],'#deedff');
      c.restore();return;
    }
    if(b.small)c.scale(.77,.77);
    if(b.book){
      // A folded page distinguishes the extra spell from its triggering relic.
      if(b.returnOnly&&!b.returning)c.globalAlpha*=.52;
      path(c,[[-6,-3],[1,-4],[6,-1],[4,3],[-4,4],[-2,1]],ink[0],true);
      path(c,[[-4,-2],[1,-3],[4,-1],[2,2],[-2,3],[0,0]],ink[1],true);
      path(c,[[1,-3],[0,0],[4,-1]],ink[2]);
      if(b.returning)path(c,[[-9,-2],[-6,0],[-9,2]],ink[2]);
    }else if(fx==='toyShotgun'){
      ThornShotgunEffects.pellet(c,b,still,facing);
    }else if(b.lance||fx==='lens'){
      path(c,[[-17,0],[-6,-1],[-1,-3],[7,0],[-1,3],[-6,1]],ink[0],true);
      path(c,[[-14,0],[0,-2],[5,0],[-2,1]],ink[1],true);rect(c,-3,0,7,1,ink[2]);
    }else if(b.orbit>0){
      path(c,[[-8,-4],[-5,-1],[0,0],[4,-4],[6,-3],[5,1],[1,4],[-4,3],[-8,0]],ink[0],true);
      path(c,[[-6,-2],[-3,0],[1,1],[5,-3],[3,1],[0,3],[-4,2]],ink[1],true);
      rect(c,2,-1,2,1,ink[2]);path(c,[[-10,-2],[-9,0],[-7,1]],ink[1]);
    }else if(b.leaf||fx==='crescent'||fx==='moon'){
      const sign=b.returning?-1:1;c.scale(1,sign);
      path(c,[[-7,-4],[-2,-1],[2,-2],[4,-5],[5,-2],[3,2],[-2,4],[-5,3]],ink[0],true);
      path(c,[[-6,-3],[-1,0],[3,-2],[4,-3],[2,1],[-3,3]],ink[1],true);
      path(c,[[-4,2],[0,1],[2,0]],ink[2]);
      if(b.returning)path(c,[[-9,-3],[-6,0],[-9,3]],ink[2]);
      if(fx==='moon')rect(c,-7,3,2,1,ink[2]);
    }else if(fx==='ember'){
      const flicker=Math.floor(clock*15)%2;
      path(c,[[-10,-3+flicker],[-5,-2],[-7,-4],[-2,-3],[1,-3],[5,-1],[5,1],[2,3],[-3,3],[-9,1],[-5,0]],ink[0],true);
      path(c,[[-8,-2],[-2,-1],[-3,-3],[1,-2],[4,0],[2,2],[-2,2],[-5,0]],ink[1],true);
      path(c,[[-2,0],[1,-1],[3,0],[1,1]],ink[2],true);
    }else if(fx==='mirror'){
      // The silver face catches light on the outbound side and flips after a bank.
      path(c,[[-7,2],[-4,0],[-4,-3],[-2,-5],[2,-5],[5,-3],[5,1],[3,3],[-1,4],[-3,2],[-6,5]],ink[0],true);
      path(c,[[-3,-2],[-1,-4],[2,-4],[4,-2],[4,1],[2,2],[-1,2],[-3,0]],ink[1],true);
      path(c,[[-6,4],[-3,1]],ink[1]);
      if(b.banked){
        path(c,[[-4,1],[-1,-2],[1,-2]],ink[2]);
        path(c,[[-12,-2],[-10,1],[-7,1]],ink[1]);
      }else path(c,[[0,-2],[3,0],[1,1]],ink[2]);
    }else if(fx==='prism'){
      if(b.small){
        path(c,[[-6,-2],[6,0],[-3,2],[-2,0]],ink[0],true);
        path(c,[[-4,-1],[4,0],[-1,1]],ink[2],true);
      }else{
        path(c,[[-3,-5],[0,-4],[6,3],[5,4],[-7,4]],ink[0],true);
        path(c,[[-3,-3],[4,3],[-5,3]],ink[1],true);
        path(c,[[-3,-3],[-1,1],[4,3]],ink[2]);
      }
    }else if(fx==='coil'){
      path(c,[[-10,1],[-4,-2],[-1,-1],[3,-4],[1,-1],[6,0],[-2,3],[0,0],[-4,1]],ink[0],true);
      path(c,[[-8,1],[-4,-1],[-1,0],[3,-2],[2,0],[4,0],[-2,2],[-1,0]],ink[1],true);rect(c,2,-1,2,1,ink[2]);
    }else if(fx==='echo'){
      // The charged pod carries three pale seeds until its first impact.
      path(c,[[-8,-2],[-4,-2],[-3,-4],[2,-4],[6,-1],[6,1],[2,4],[-3,3],[-5,1]],ink[0],true);
      path(c,[[-6,-1],[-2,-3],[2,-3],[4,-1],[1,2],[-3,1]],ink[1],true);
      if(b.burst){
        rect(c,-4,-1,8,2,ink[0]);for(const x of [-3,0,3])rect(c,x,-1,1,1,ink[2]);
      }else path(c,[[-4,1],[-1,-1],[3,-1]],ink[0]);
    }else if(fx==='bloom'){
      path(c,[[-7,-4],[-2,-2],[0,-4],[3,-2],[5,0],[3,2],[0,4],[-2,2],[-7,4],[-5,0]],ink[0],true);
      path(c,[[-5,-2],[-1,-1],[0,-3],[3,-1],[4,0],[1,2],[-1,1],[-5,2]],ink[1],true);
      path(c,[[-2,0],[2,0]],ink[2]);
    }else if(fx==='split'){
      // A sprouted seed has a broad upright leaf and a smaller curled cotyledon.
      path(c,[[-7,-6],[-2,-6],[1,-3],[1,-1],[4,-2],[6,0],[4,2],[0,2],[-2,4],[-6,4],[-6,2],[-3,0],[-6,-2]],ink[0],true);
      path(c,[[-6,-5],[-3,-5],[0,-3],[0,-1],[-3,-2]],ink[1],true);
      path(c,[[-5,3],[-4,1],[0,0],[-2,2]],ink[1],true);
      rect(c,2,-1,3,2,ink[1]);rect(c,3,-1,2,1,ink[2]);
    }else if(fx==='compass'){
      path(c,[[-8,0],[-3,-2],[0,-4],[1,-2],[7,0],[1,2],[0,4],[-3,2]],ink[0],true);
      path(c,[[-6,0],[-1,-2],[1,0],[-1,2]],ink[1],true);
      path(c,[[0,-2],[5,0],[0,1]],ink[2],true);
    }else if(fx==='thorn'){
      path(c,[[-9,2],[-5,-1],[-4,-4],[-1,-2],[7,-1],[1,2],[-2,4],[-3,2]],ink[0],true);
      path(c,[[-7,1],[-3,-1],[-3,-2],[0,-1],[5,-1],[-1,1],[-2,2]],ink[1],true);rect(c,0,-1,3,1,ink[2]);
    }else{
      const flutter=Math.sin(clock*18+(b.heading||0))>.2?1:0;
      // Seed coat, paired sepals and a tiny wake stay legible at the base projectile size.
      path(c,[[-3,0],[-8,-2],[-9,-5+flutter],[-5,-4+flutter],[-2,-1],[-4,2],[-9,4],[-7,1]],ink[0],true);
      path(c,[[-8,-4+flutter],[-4,-2],[-3,0],[-6,-1]],ink[1],true);
      path(c,[[-8,3],[-4,1],[-3,0]],ink[1]);
      path(c,[[-4,0],[-2,-3],[2,-3],[6,-1],[5,1],[1,3],[-2,3]],'#31352e',true);
      path(c,[[-2,0],[-1,-2],[2,-2],[5,-1],[2,1],[-1,2]],ink[1],true);
      path(c,[[-1,1],[1,-1],[4,-1]],ink[2]);
    }
    c.restore();
  }
  function magicTrace(c,tr){
    const ink=inks[tr.fx]||inks.coil;
    const dx=tr.tx-tr.x,dy=tr.ty-tr.y,len=Math.hypot(dx,dy)||1;
    const nx=-dy/len,ny=dx/len;
    const at=(f,n)=>[tr.x+dx*f+nx*n,tr.y+dy*f+ny*n];
    c.save();c.globalAlpha=clamp01(tr.life*11);
    if(tr.fx==='prism'){
      const w=Math.min(3,len*.1);
      path(c,[at(0,0),at(.4,-w),at(.86,-.75),at(1,0),at(.55,w)],ink[0],true);
      path(c,[at(.08,0),at(.44,-w*.75),at(1,0),at(.52,1)],ink[1],true);
      path(c,[at(.42,-w*.8),at(.53,0),at(.86,0)],ink[2]);
    }else if(tr.fx==='echo'){
      // Released seeds follow each actual struck neighbour's trace as the pod opens.
      const elapsed=1-clamp01(tr.life/.15),spread=Math.min(3,len*.08);
      for(let i=0;i<3;i++){
        const f=clamp01(elapsed*1.65-i*.21),offset=(i-1)*spread*Math.sin(f*Math.PI);
        const [x,y]=at(f,offset);
        path(c,[at(Math.max(0,f-.14),offset),[x,y]],ink[1]);
        rect(c,x-1,y-1,2,2,ink[2]);
      }
    }else{
      const bend=Math.min(6,len*.12),trail=[at(0,0),at(.25,-bend*.45),at(.42,bend*.8),at(.53,-bend),at(.72,bend*.30),at(1,0)];
      path(c,trail.map(([x,y])=>[x,y+1]),ink[0]);path(c,trail,ink[1]);
      path(c,[at(.42,bend*.8),at(.53,-bend),at(.68,.5)],ink[2]);
      path(c,[at(.53,-bend),at(.46,-bend*.95),at(.38,-bend*1.6)],ink[1]);
    }
    c.restore();
  }
  function burnMark(c,e,clock){
    const r=e.r>9?11:6,size=e.r>9?1.25:1;
    c.save();c.translate(Math.round(e.x),Math.round(e.y-3));c.scale(size,size);
    for(let i=0;i<2;i++){
      const k=i?-1:1,phase=clock*8+(e.offset||0)+i*2.4,lift=Math.sin(phase);
      const x=k*(r-1),y=3+i;const tip=x+k*(1+Math.round(Math.cos(phase)*2));
      path(c,[[x-3,y],[x-1,y-4],[tip,y-8-lift*2],[x+3,y-4],[x+3,y-1],[x,y+1]],'#424982',true);
      path(c,[[x-2,y],[x,y-3],[tip,y-6-lift],[x+2,y-2],[x+1,y]],'#8da9ff',true);
      rect(c,x,y-2,1,2,'#e1eeff');
      const speck=(clock*.9+i*.42+(e.offset||0))%1;
      rect(c,tip+Math.sin(phase)*2,y-6-speck*7,1,2,'#a5c2ff');
    }
    c.restore();
  }
  function toolboxSwing(c,s){
    const ink=s.tint?['#453b55',s.tint,'#eff4fa']:inks[s.fx]||inks.toolbox;
    const phase=clamp01(1-s.life/s.duration),sweep=1-(1-phase)*(1-phase);
    const radius=s.reach,reverse=s.kind==='cross'||s.kind==='return';
    if(reverse&&s.motion==='cross'){c.save();c.translate(s.x,s.y);c.rotate(s.angle);c.scale(1,-1);toolboxSwing(c,{...s,x:0,y:0,angle:0,kind:'swing'});c.restore();return}
    const start=s.angle-s.arc/2,head=start+s.arc*sweep;
    const tail=Math.max(start,head-Math.min(1.18,s.arc*.75));
    c.save();c.translate(Math.round(s.x),Math.round(s.y));
    const opacity=Math.min(1,s.life/.06);
    c.globalAlpha=.24*opacity;
    c.fillStyle=ink[1];c.beginPath();c.arc(0,0,radius-1,tail,head);
    c.arc(0,0,Math.max(1,radius-8),head,tail,true);c.closePath();c.fill();
    c.globalAlpha=.86*opacity;c.strokeStyle=ink[1];c.lineWidth=1;
    c.beginPath();c.arc(0,0,Math.max(1,radius-1),tail,head);c.stroke();
    for(const inset of [5,9]){
      c.globalAlpha=opacity*(inset===5?.62:.37);c.strokeStyle=ink[1];c.beginPath();
      c.arc(0,0,Math.max(1,radius-inset),Math.max(tail,head-.23-inset*.045),head);c.stroke();
    }
    c.globalAlpha=opacity;
    c.strokeStyle=ink[2];c.beginPath();c.arc(0,0,Math.max(1,radius-3),Math.max(tail,head-.39),head);c.stroke();
    const tipX=Math.cos(head),tipY=Math.sin(head);
    c.globalAlpha=opacity;
    path(c,[[tipX*6,tipY*6],[tipX*12,tipY*12]],'#d9c6ae');
    c.translate(tipX*(radius-7),tipY*(radius-7));c.rotate(head+.84);
    sprite(c,'toolbox',0,0,17);
    c.restore();
  }
  function perfumeMist(c,image,t){
    const age=t-image.lastShot;if(!(age>=0&&age<.32))return;
    const phase=age/.32;
    c.save();c.translate(image.x,image.y-4);c.rotate(image.sprayAngle);
    c.globalAlpha=.75*(1-phase);
    for(const side of [-1,1]){
      const near=6+phase*8,far=10+phase*19,spread=2+phase*5;
      c.beginPath();c.moveTo(near,side);c.quadraticCurveTo(far-2,side*(spread+2),far,side*spread);
      c.strokeStyle=side>0?'#d4b0f7':'#e5dbfa';c.lineWidth=1;c.stroke();
      rect(c,far+2,side*(spread-1),2,1,'#f3dffd');
    }
    c.restore();
  }
  function dashEcho(c,trail,p,character,world){
    const available=trail.length;
    if(!available||p.dashTime<=0)return;
    const travel=Math.hypot(p.x-trail[0].x,p.y-trail[0].y);
    if(travel<1)return;
    const nx=-p.dy,ny=p.dx;
    c.save();c.globalAlpha=.28;
    const left=trail.map(pt=>[pt.x+nx*2,pt.y+ny*2+1]);
    const right=trail.slice().reverse().map(pt=>[pt.x-nx*2,pt.y-ny*2+1]);
    path(c,[...left,[p.x+nx*3,p.y+ny*3+1],[p.x-nx*3,p.y-ny*3+1],...right],'#bcc8f9',true);
    for(const i of [0,Math.floor(available*.55)]){
      const pt=trail[i];
      world.push({foot:pt.y+8,draw:()=>{
        c.save();c.globalAlpha=i?.4:.21;survivor(c,character,pt.x,pt.y-4,pt.pose,pt.face);c.restore();
      }});
    }
    c.globalAlpha=.82;path(c,left,'#d7dbf5');
    for(const k of [-1,1])path(c,[[p.x-9*p.dx+k*nx*5,p.y-9*p.dy+k*ny*5],[p.x-4*p.dx+k*nx*6,p.y-4*p.dy+k*ny*6]],'#c4d7ec');
    c.restore();
  }
  function spike(c,x,y,height,width,lean){
    if(height<1)return;
    const tx=x+lean,ty=y-height;
    path(c,[[x-width,y],[x-width*.9,y-height*.36],[tx,ty],[x+width*.75,y-height*.34],[x+width,y]],'#472a31',true);
    path(c,[[x-width+1,y-1],[x-width*.65,y-height*.4],[tx,ty+1],[x+width*.3,y-height*.15],[x,y]],'#dc8258',true);
    path(c,[[x+width*.35,y-1],[x+width*.15,y-height*.38],[tx,ty+1],[x+width*.65,y-height*.3],[x+width-1,y]],'#9c4f42',true);
    if(height>5)path(c,[[tx,ty+1],[x-width*.35,y-height*.37]],'#ffe1aa');
  }
  function groundAttack(c,h,clock){
    if(h.delay>0)return;
    const active=h.wait<=0,age=Math.max(0,-h.wait);
    const rise=Math.min(1,age/.065),retract=Math.min(1,h.live/.09);
    const height=active?Math.max(.2,rise*retract):0;
    const warning=clamp01(1-h.wait/.8);
    const keyline=active?'#ffe1ad':'#ff8e83';
    if(h.shape==='lane'){
      const vertical=h.h>h.w,long=vertical?h.h:h.w,short=vertical?h.w:h.h;
      c.save();c.beginPath();c.rect(13,22,W-26,H-37);c.clip();
      c.beginPath();c.rect(h.x,h.y,h.w,h.h);c.clip();
      rect(c,h.x,h.y,h.w,h.h,active?'#b6543b89':'#e44d5a42');
      const across=(n,col)=>vertical?rect(c,h.x+n,h.y,1,h.h,col):rect(c,h.x,h.y+n,h.w,1,col);
      across(0,keyline);across(short-1,keyline);
      for(let n=0,i=0;n<long;n+=19,i++){
        const x=h.x+(vertical?short/2:n+8),y=h.y+(vertical?n+11:short-3),side=i%2?-1:1;
        if(!active){
          const hx=h.x+(vertical?1:n),hy=h.y+(vertical?n:1);
          path(c,[[hx,hy+8],[hx+8,hy]],'#f6ae7655');
        }
        if(vertical)path(c,[[x-side*2,y-10],[x+side*2,y-4],[x-side,y],[x+side*2,y+8]],'#723f3e');
        else path(c,[[x-10,y-2],[x-4,y-4],[x,y-2],[x+8,y-3]],'#723f3e');
        path(c,[[x-3,y+1],[x,y-2],[x+3,y+1]],active?'#ffd09b':'#d39370');
        if(active)spike(c,x,y,(vertical?14:10)*height,3.2,side*3);
        else if(warning>.62)rect(c,x-4,y-3-warning*3,2,1,'#d0a07b');
      }
      c.restore();return;
    }
    const {x,y,r}=h;
    const lean=(Math.floor(x+y)%2?1:-1);
    c.save();
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);
    c.fillStyle=active?'#c95c3f63':'#e64e5b35';c.fill();
    if(!active){c.strokeStyle='#431e2c';c.lineWidth=3;c.stroke()}
    c.strokeStyle=keyline;c.lineWidth=active?1:1.5;c.stroke();c.clip();
    if(!active)for(let offset=-r*2;offset<r*2;offset+=8){
      path(c,[[x+offset-r,y+r],[x+offset+r,y-r]],'#f8858658');
    }
    for(let n=0;n<5;n++){
      const a=n*Math.PI*.4+lean*.32,dx=Math.cos(a),dy=Math.sin(a);
      const len=r*(active?.97:.42+.54*warning),bend=(n%2?1:-1)*2;
      const pts=[[x+dx*2,y+dy*2],[x+dx*len*.46-dy*bend,y+dy*len*.46+dx*bend],[x+dx*len*.7,y+dy*len*.7],[x+dx*len,y+dy*len]];
      path(c,pts,'#482c32');path(c,[pts[1],[pts[2][0],pts[2][1]-1],pts[3]],active?'#faaa78':'#c58b6d');
    }
    if(!active){
      const rr=Math.max(1,(1-warning*.78)*(r-1));
      c.strokeStyle='#ffa09b';c.setLineDash([3,3]);c.beginPath();c.arc(x,y,rr,0,Math.PI*2);c.stroke();
      if(warning>.58)for(const s of [-1,1]){
        const tremor=Math.round(Math.sin(clock*20+s)*1.2);
        rect(c,x+s*r*.38+tremor,y-2-warning*3,2,2,'#cb9f7a');
      }
    }else{
      const base=y+r*.31;
      spike(c,x-r*.38,base-1,r*.67*height,Math.max(2,r*.2),-r*.22);
      spike(c,x+r*.42,base-1,r*.81*height,Math.max(2,r*.18),r*.17);
      spike(c,x,base+2,r*1.11*height,Math.max(3,r*.28),lean*r*.21);
      if(age<.19){
        const hop=Math.sin(Math.min(1,age/.19)*Math.PI)*r*.31;
        rect(c,x-r*.61,base-hop,3,2,'#c99069');rect(c,x+r*.61,base-hop-2,2,2,'#efd1a3');
      }
    }
    c.restore();
  }
  function hostileShot(c,b){
    c.save();c.translate(Math.round(b.x),Math.round(b.y));
    const angle=Math.atan2(b.vy,b.vx);
    c.rotate(angle);


    if(b.rail){
      path(c,[[-14,-1],[-8,-3],[-2,-2],[0,-1]],'#b55341');path(c,[[-14,1],[-8,3],[-2,2],[0,1]],'#f6b985');
      path(c,[[-16,0],[-4,-2],[1,0],[-4,2]],'#763936',true);rect(c,-12,0,11,1,'#ffd39c');
    }else if(b.forkAfter>0){
      for(const sign of [-1,1]){
        path(c,[[-9,sign*5],[-6,sign*2],[-1,sign],[-4,sign*4]],'#8a443d',true);
        path(c,[[-9,sign*5],[-6,sign*2],[-3,sign]],'#ffc085');
      }
    }else if(b.bounces>0){
      path(c,[[-6,-3],[-3,-5],[1,-5]],'#f4ad79');path(c,[[-6,3],[-3,5],[1,5]],'#f4ad79');
    }else if(b.curve){
      const side=Math.sign(b.curve);
      path(c,[[-8,side*4],[-8,side*2],[-6,0],[-3,-side]],'#de7859');
    }
    // The dark rim survives over pale sprites; the split tail points away from travel.
    path(c,[[-6,-3],[-2,-3],[0,-5],[3,-3],[5,0],[3,3],[0,5],[-2,3],[-6,3],[-4,0]],'#3a1723',true);
    path(c,[[-4,-2],[-1,-2],[0,-4],[4,0],[0,4],[-1,2],[-4,2],[-2,0]],'#ff7649',true);
    path(c,[[-1,-2],[2,-1],[3,0],[0,2],[-2,0]],'#ffedaf',true);
    c.restore();
  }
  function prints(c,t){
    c.save();
    c.shadowColor='#49ffca';c.shadowBlur=3+Math.sin(t*3)*.8;
    for(const [x,y,lean] of [[-5,18,-.19],[3,25,.16],[-4,32,-.12]]){
      c.save();c.translate(x,y);c.rotate(lean);
      path(c,[[-2,-5],[1,-5],[3,-3],[2,0],[-2,1],[-3,-2]],'#a6ffe3',true);
      rect(c,-2,3,4,2,'#56fbc4');rect(c,-1,-4,2,2,'#edfff7');
      c.restore();
    }
    c.restore();
  }
  function gate(c,side,clear,crossed,t,other,trail,room,floor){
    const destination=other.type;
    c.save();
    const pos=[[cx,17],[W-10,cy],[cx,H-10],[10,cy]][side];
    c.translate(...pos);c.rotate(side*Math.PI/2);
    if(trail){
      // A narrow spill of light falls inward from the next useful doorway.
      path(c,[[-13,10],[13,10],[20,37],[8,43],[-18,36]],'#edcc8525',true);
      rect(c,-13,12,26,2,'#efd89d');
    }
    if(gateStyles[destination]){royalGate(c,gateStyles[destination],clear,t);if(crossed)prints(c,t);c.restore();return}
    ThornDoorFinish.draw(c,floor,room,other,side,clear,t);
    if(crossed)prints(c,t);
    c.restore();
  }
  function mimeStatue(c,b){
    const {w,h}=b,x=w/2;
    rect(c,0,h-5,w,5,'#434343');rect(c,1,h-6,w-2,3,'#c8c8c8');
    path(c,[[2,h-7],[4,h-12],[x-3,h-15],[x+3,h-15],[w-4,h-12],[w-2,h-7]],'#8c8c8c',true);
    path(c,[[3,h-8],[5,h-12],[x-2,h-14],[x,h-9]],'#dbdbdb',true);
    path(c,[[x-5,h-19],[x-3,h-23],[x+3,h-23],[x+5,h-20],[x+4,h-14],[x,h-12],[x-4,h-15]],'#eeeeee',true);
    rect(c,x-3,h-19,2,1,'#4e4e4e');rect(c,x+1,h-19,2,1,'#4e4e4e');
    path(c,[[x+1,h-23],[x-1,h-20],[x+1,h-17],[x-1,h-14]],'#565656');
    path(c,[[x+3,h-13],[x+1,h-10],[x+4,h-8],[x+2,h-6]],'#515151');
  }
  function characterRelicEffects(c,g,t){
    const calm=reducedMotion?.matches;
    for(const fx of g.heroEffects||[]){
      if(fx.kind==='plasterBreak'){
        ThornMimeEffects.shatter(c,fx,t-fx.start,calm,mimeStatue);continue;
      }
      const age=Math.min(1,(t-fx.start)/fx.duration),fade=Math.min(1,(1-age)*3);
      const u=calm?.45:age,spin=calm?0:u;
      c.save();c.globalAlpha=.85*fade;c.translate(fx.x,fx.y);
      if(fx.kind==='zip'||fx.kind==='ally'){
        const dx=fx.tx-fx.x,dy=fx.ty-fx.y,length=Math.hypot(dx,dy);
        c.rotate(Math.atan2(dy,dx));
        const tip=length*(calm?.95:Math.min(1,.3+u*3)),tail=Math.max(0,tip-Math.min(length,65)*(1-u));
        path(c,[[tail,-1],[tip,-2],[Math.max(tail,tip-6),1],[tail,2]],fx.kind==='ally'?'#8edbb8':'#bfa6ff',true);
        path(c,[[tail+(tip-tail)*.45,0],[tip,0]],'#f7f0d6');
        for(const sign of [-1,1])path(c,[[tip-5,sign*2],[tip-8,sign*5],[tip-11,sign*5]],'#dac686');
      }else if(fx.kind==='gear'){
        const r=11+u*15;c.rotate(spin*.8);
        for(let i=0;i<12;i++){
          c.rotate(Math.PI/6);
          path(c,[[r-2,-3],[r+2,-2],[r+3,1],[r,3],[r-2,3]],i%3?'#c5b9dc':'#ffdf96',true);
        }
        c.strokeStyle='#e9c788';c.beginPath();c.arc(0,0,r-2,0,Math.PI*2);c.stroke();
        for(let i=0;i<3;i++){c.rotate(Math.PI*2/3);path(c,[[r-7,-3],[r-4,0],[r-7,3]],'#fff1cf')}
      }else if(fx.kind==='perfumeGuard'){
        c.translate(0,-4);
        const spread=calm?2:u*7;
        path(c,[[0,-16],[-12,-10],[-10,4],[0,13],[10,4],[12,-10],[0,-16]],'#efd7ff');
        path(c,[[-6,-3],[-1,3],[7,-6]],'#c2f4e7');
        for(const side of [-1,1]){
          const x=side*(12+spread),y=-9-u*5;
          path(c,[[x,y-4],[x+side*4,y],[x,y+4],[x-side*2,y]],'#cfb0ee');
          path(c,[[side*6,8+spread],[side*10,10+spread],[side*13,8+spread]],'#a9e3d6');
        }
      }else if(fx.kind==='willHeal'){
        // Upright crosses distinguish recovery from the angular retaliation shield.
        for(const side of [-1,1]){
          const x=side*12,y=-8-(calm?4:u*13)+(side>0?3:0);
          path(c,[[x-3,y],[x+3,y]],'#d9ffde');
          path(c,[[x,y-3],[x,y+3]],'#d9ffde');
        }
        const rise=calm?2:u*5;
        path(c,[[-9,5-rise],[-5,8-rise],[0,9-rise],[5,8-rise],[9,5-rise]],'#8fe0ba');
      }else if(fx.kind==='perfume'){
        const r=7+22*u;
        for(let i=0;i<6;i++){
          c.save();c.rotate(i*Math.PI/3+spin*.4);
          c.strokeStyle=i%2?'#dda9ef':'#9ccded';c.beginPath();
          c.moveTo(2,0);c.bezierCurveTo(r*.55,-8,r+5,-4,r,0);
          c.bezierCurveTo(r*.63,8,6,5,2,0);c.stroke();
          path(c,[[r+2,0],[r+5,-2],[r+8,0],[r+5,2]],'#f2ddff',true);c.restore();
        }
      }else{
        if(fx.kind==='will'){
          const dx=fx.tx-fx.x,dy=fx.ty-fx.y;
          c.save();c.globalAlpha=.52*fade;c.setLineDash([3,5]);
          path(c,[[0,0],[dx*.5,dy*.5-3],[dx,dy]],'#8de3be');c.restore();
          const at=calm?.5:u;
          path(c,[[dx*at-2,dy*at],[dx*at,dy*at-3],[dx*at+2,dy*at],[dx*at,dy*at+3]],'#d8ffe9',true);
        }
        const r=10+u*6;
        path(c,[[-r,-r*.5],[0,-r*.8],[r,-r*.5],[r*.8,r*.25],[0,r],[-r*.8,r*.25],[-r,-r*.5]],'#b5f5c9');
        path(c,[[-r*.55,-r*.24],[0,r*.18],[r*.55,-r*.24]],'#ebf6c7');
        for(const side of [-1,1])for(let i=0;i<3;i++){
          const x=side*(r*.7+i*3),y=4-i*4;
          path(c,[[x,y],[x+side*7,y-5],[x+side*3,y+1]],'#85cfb2',true);
        }
      }
      c.restore();
    }
  }
  function repairedAlly(c,a,g,t){
    const e={...a.body,x:a.x,y:a.y,cast:null,wind:0},y=e.y-4;
    c.save();c.globalAlpha=Math.min(.78,(a.until-t)*3);
    if(e.court?.design)drawRoyal(c,e,ThornBossMotion.repaired(a,t,!!reducedMotion?.matches),false);
    else if(e.type==='boss')guardian(c,e,g.floor,y);
    else if(e.type==='bud')sprite(c,'root-bud',e.x,y,25);
    else creature(c,e,e.x,y);
    c.restore();
  }
  function drawRoyal(c,e,pose,red){
    if(!ThornBossMotion.draw(c,pose,red)){
      // The compact sheet has this boss's native resting cel while its rank decodes.
      ThornBossStage.body(c,e,0,true,imageFor('court-neutral',red),null,-1,pose.flip);
    }
  }
  let hitSurface;
  function flashBody(c,e,paint){
    // Leave room for the widest regalia frame and its animated lean.
    const half=Math.ceil((royalSizes[e.type]||27)/2)+12,size=half*2;
    if(!hitSurface||hitSurface.canvas.width<size)hitSurface=surface(size,size);
    const ink=hitSurface,left=Math.round(e.x)-half,top=Math.round(e.y)-4-half;
    ink.clearRect(0,0,size,size);
    ink.save();ink.translate(-left,-top);paint(ink);ink.restore();
    c.drawImage(ink.canvas,0,0,size,size,left,top,size,size);
    ink.save();ink.globalCompositeOperation='source-in';
    ink.fillStyle='#ff494c';ink.fillRect(0,0,size,size);ink.restore();
    c.globalAlpha=.82*e.flash/.19;
    c.drawImage(ink.canvas,0,0,size,size,left,top,size,size);
  }
  function enemyBody(c,e,game,t,still,bodyOnly=false){
    const gait=e.profile?.gait,wing=gait==='fly',phase=t*6+e.offset;
    const stride=e.stepping?Math.sin((e.strideTravel||0)*.36+e.offset):0;
    let bob=0,lean=0,squash=0,flap=0,step=0;
    if(!still&&!e.court?.design){
      if(wing){flap=Math.round(Math.sin(phase*2)*3);bob=Math.round(Math.sin(phase)*2)-1}
      else if(e.stepping){
        if(gait==='skate'||gait==='flank')lean=stride*.065;
        else if(gait==='perch')squash=stride*.045;
        else step=Math.round(stride*2);
        bob=-Math.round(Math.abs(stride));
      }else squash=Math.sin(phase*.48)*.035;
      if(e.wind>0||e.cast&&!e.cast.motion){
        squash=-.075;lean=-Math.cos(e.angle||0)*.055;
      }else if(e.charge>0||e.slide>0||e.cast?.motion){
        lean=Math.cos(e.heading??e.angle??0)*.105;squash=.035;
      }
      if(e.flash>.08){squash=-.09;lean=-Math.cos(e.heading??0)*.06}
    }
    c.save();
    if(!e.onStage&&e.age<.6&&!e.court?.review)c.globalAlpha=.5+e.age*.7;
    const pose=e.court?.design?ThornBossMotion.sample(e,t,still):null;
    const flash=!bodyOnly&&e.flash>0&&(e.court?.design||!e.mimeInk);
    if(pose){
      drawRoyal(c,e,pose,false);
      if(flash&&!e.court.review){c.globalAlpha=.82*e.flash/.19;drawRoyal(c,e,pose,true)}
    }else{
      // Draw the original source under the authored pose; tells and collision
      // stay in world space. A hit takes its alpha from this exact sampled body.
      const paint=ink=>{
        const px=Math.round(e.x),py=Math.round(e.y+e.r*.6);
        ink.save();ink.translate(px,py+bob);
        ink.transform(1-squash*.45,0,-lean,1+squash,0,0);ink.translate(-px,-py);
        if(e.profile&&e.type!=='bud')creature(ink,e,e.x,e.y-4,flap,step);
        else if(e.type==='boss')guardian(ink,e,game.floor,e.y-4);
        else sprite(ink,'root-bud',e.x,e.y-4,25);
        ink.restore();
      };
      if(flash)flashBody(c,e,paint);
      else paint(c);
    }
    c.restore();
    if(bodyOnly)return;
    if(e.mimeStunUntil>game.clock){
      for(let i=0;i<3;i++){
        const a=(still?0:t*5)+i*Math.PI*2/3;
        rect(c,e.x+Math.cos(a)*7,e.y-e.r-8+Math.sin(a)*2,2,2,'#f3f3f3');
      }
    }
    if(e.burn)burnMark(c,e,t);
    if(game.airBurns.has(e)){
      const lift=still?1:Math.floor(t*9)%3;
      rect(c,e.x+4,e.y-5,3,4,'#ee9060');rect(c,e.x+5,e.y-6-lift,1,5,'#ffdf91');
    }
    if(e.forkScale)ThornWeaponHeads.draw(c,'field41',e.x+e.r*.65,e.y-4,-2.35,t,.75);
    if(e.shield){c.save();c.strokeStyle='#dcc2a3';c.setLineDash([3,3]);c.beginPath();c.arc(e.x,e.y-3,royalSizes.boss*.44,0,Math.PI*2);c.stroke();c.restore()}
  }
  function enemyFloor(c,e,game,t,still){
    if(e.court?.design){
      ThornBossStage.arrival(c,e,still);
    }else if(royalSizes[e.type])royalPresence(c,e,game.floor,t);
    if(!e.onStage&&!e.court&&e.age<.6){
      c.save();c.globalAlpha=.5+e.age*.7;
      path(c,[[e.x-11,e.y],[e.x,e.y-7],[e.x+11,e.y],[e.x,e.y+7],[e.x-11,e.y]],'#c994a2');
      c.restore();
    }
    if(e.court)ThornBossEffects.wake(c,e,t,still);
  }
  function enemySignals(c,e,game,still){
    const royal=!!royalSizes[e.type];
    if(e.cast)ThornBossEffects.cast(c,e,still);
    else if(e.wind>0||e.aftershot||e.echo>0||(royal&&e.repeat>0))tell(c,e,game);
    if(e.flash>0){
      if(e.court?.review){
        // Separate hit marks preserve every entry of the model's palette.
        const ink=ThornBossEffects.style(e.court),lift=Math.round((.19-e.flash)*26);
        for(const side of [-1,1]){
          const x=e.x+side*(ThornBossStage.nativeCell(e.court)/2+2),y=e.y-10-lift;
          rect(c,x-2,y,5,1,ink.ink);rect(c,x,y-2,1,5,ink.ink);
          rect(c,x,y,1,1,ink.light);
        }
        return;
      }
      hitMark(c,e.x,e.y-4,e.flash,royal,e.mimeInk);
      if(e.court)emblem(c,e.court,e.x+e.r*.8,e.y-e.r*.55,18,game.clock);
      else if(royal)royalImpact(c,e.x,e.y-4,e.flash,royalSizes[e.type],game.floor);
    }
  }
  function playerBody(c,game,pose,still,bodyOnly=false){
    const p=game.player,t=game.clock;
    if(!bodyOnly&&p.invul>0&&!still&&p.hurtFlash<=0&&Math.floor(t*13)%2)c.globalAlpha=.58;
    const action=ThornDovlinEffects.pose(game,still);
    const face=p.face;
    const signaling=ThornMercenary.signalRemaining(game)>0;
    if(game.emotion){
      const motion=sprites[game.character+'-motion'];
      const art=motion.complete&&motion.width===survivorCell*poseCount?motion:sprites[game.character];
      ThornMimeEffects.perform(c,game,still,pose,art,sprites['mime-turn']);
    }
    else if(signaling)ThornMercenaryEffects.signalPose(c,game,pose,false,survivor,still);
    else{
      c.save();
      if(game.inventory.toyShotgun)ThornShotgunEffects.brace(c,game,p,still);
      survivor(c,game.character,p.x,p.y-4,pose,face,false,action);
      c.restore();
      if(game.inventory.dovlin&&action===null){
        const sheet=sprites['bartender-motion'];
        ThornDovlinEffects.held(c,game,sheet.complete&&sheet.width===poseCount*survivorCell&&sheet.height===2*survivorCell?pose:0);
      }
    }
    c.globalAlpha=1;
    if(bodyOnly)return;
    if(p.ward>0){
      c.save();c.strokeStyle='#b8dcff';c.lineWidth=1.4;c.beginPath();c.ellipse(p.x,p.y-3,13,15,0,0,Math.PI*2);c.stroke();c.restore();
    }
    if(!game.emotion&&p.hurtFlash>.32&&!still&&p.hitTone==='health'){
      c.globalAlpha=.63*(p.hurtFlash-.32)/.16;
      if(signaling)ThornMercenaryEffects.signalPose(c,game,pose,true,survivor,still);
      else survivor(c,game.character,p.x,p.y-4,pose,face,true,action);
      c.globalAlpha=1;
    }
    if(game.dovlin?.swapEnd)ThornDovlinEffects.mix(c,game,still);
    if(game.inventory.toyShotgun&&!game.emotion&&!signaling)ThornShotgunEffects.held(c,game,p,still);
    if(p.toolTime>0){
      c.save();c.translate(Math.round(p.x),Math.round(p.y));c.rotate(p.toolAngle+.6-p.toolTime*6);
      path(c,[[9,6],[17,0],[21,-8]],'#ead4ac');path(c,[[9,6],[20,4],[25,-2]],'#c4d1bb');c.restore();
    }
  }
  const dropArt={
    coin:{key:'coin',size:13},heart:{key:'heart',size:13},shard:{key:'spark',size:13},
    relic:{key:'bloom',size:23},well:{key:'heart',size:19}
  };
  function dropY(item,t){return Math.round(item.y-3+Math.sin(t*3+item.x)*1.7)}
  function pickupCel(kind){
    const art=dropArt[kind];
    if(art.body)return art;
    const im=sprites[art.key];
    if(!im.complete||!im.naturalWidth)return;
    // Scale the collectible once with the same native sampler used for bodies.
    // These five small surfaces belong to their items for their entire lifetime.
    const size=art.size,half=Math.floor(size/2),ink=surface(size,size,true);
    sprite(ink,art.key,half,half,size);
    const rgba=ink.getImageData(0,0,size,size).data;
    const mask=projectShadow(rgba,size,size,8,2,true,true);
    if(!mask)return;
    art.body=ink.canvas;art.shadow=mask.canvas;
    return art;
  }
  function dropBody(c,item,t){
    const art=pickupCel(item.kind);if(!art)return;
    const half=Math.floor(art.size/2);
    c.drawImage(art.body,Math.round(item.x)-half,dropY(item,t)-half);
  }
  function dropShadow(c,item,t){
    const art=pickupCel(item.kind);if(!art)return;
    const half=Math.floor(art.size/2);
    c.drawImage(art.shadow,Math.round(item.x)-half,dropY(item,t)-half-2);
  }
  class Painter{
    constructor(canvas){this.c=ThornPixels.context(canvas);this.c.imageSmoothingEnabled=false;this.current=null;this.trail=[];this.lastPoint=null}
    draw(game){
      if(game.room!==this.current){this.canal=ThornRoomFinish.isCanal(game);this.bg=background(game);this.current=game.room;this.trail=[];this.lastPoint=null}
      const c=this.c,t=game.clock,p=game.player,room=game.room,still=!!reducedMotion?.matches;
      c.drawImage(this.bg,0,0);
      ThornWallTorches.draw(c,game.floor,room.seed,t,still);
      for(const [d,id] of Object.entries(room.doors))gate(c,Number(d),room.clear,room.crossed[d]||game.rooms[id].visited,still?0:t,game.rooms[id],Number(d)===game.trailDoor,room,this.canal?1:game.floor);
      if(room.type==='boss'&&room.clear&&game.floor<2)stairs(c,t);
      if(room.smith)merchantMarkings(c,room.smith,true);
      if(room.jar)merchantMarkings(c,room.jar,false);
      if(game.roomEmotion)ThornMimeEffects.stage(c,game,still);
      if(game.bossStage){
        const cast=game.bossStage;
        this.lastTerrain={cast,room,started:t-cast.time};
        FlorabyssReview.terrain(c,cast,still,this.bg);
        ledges(c,game,this.bg);
      }else if(this.lastTerrain){
        // Only debris survives a natural ending. A room change, kill or
        // interrupted cast discards the visual immediately, never a collider.
        const {cast,room:source,started}=this.lastTerrain;
        const age=t-started;
        if(room===source&&!room.clear&&cast.time>=cast.end&&age>=cast.end&&age<cast.end+.38){
          FlorabyssReview.terrain(c,cast,still,this.bg,age);
        }else this.lastTerrain=null;
      }
      for(const r of game.courtResidue)ThornBossEffects.residue(c,r.shape.travel?FlorabyssReview.motion(r.shape,1):r.shape,r.design,t-r.at,still);
      for(const f of game.faults)ThornBossGeology.fissure(c,f,t,still,this.bg);
      ThornBossMotion.prepare(game);
      const {run,phase,pose}=nextPose(this.lastPoint,game);
      groundShadows(c,game,pose,this.bg);
      ThornDovlinEffects.floor(c,game,still);
      ThornMercenaryEffects.floor(c,game,still);
      ThornKnightEffects.hall(c,game,still);
      if(game.roomEmotion&&game.emotion.wall)ThornMimeEffects.wall(c,game.emotion.wall,still);
      for(const e of game.enemies)enemyFloor(c,e,game,t,still);
      const shield=game.enemies.find(e=>e.shield);
      if(shield)for(const bud of game.enemies.filter(e=>e.type==='bud')){
        path(c,[[shield.x,shield.y],[Math.round((shield.x+bud.x)/2),Math.round((shield.y+bud.y)/2+Math.sin(t*4)*4)],[bud.x,bud.y]],'#c3ab9577');
      }
      const boss=game.enemies.find(enemy=>enemy.court);
      const designFor=effect=>effect.design||(boss&&effect.owner===boss.id?boss.court:null);
      let movingAreas;
      for(const h of game.hazards){
        const design=designFor(h);
        if(design){
          if(h.travel)FlorabyssReview.guide(c,h);
          const area=h.travel?FlorabyssReview.placed(h):h;
          if(area!==h)(movingAreas??=new Map()).set(h,area);
          ThornBossEffects.area(c,area,design,still);
        }
        else groundAttack(c,h,t);
      }

      // Sort each elevation by its ground contact. Flying bodies clear scenery; their shadows stay on the floor.
      const world=[];
      for(const b of game.beds)world.push({foot:b.y+b.h,draw:()=>b.courtShelf&&b.kind==='stone'?ThornBossGeology.shelf(c,b,t,still,this.bg):drawProp(c,b)});
      if(room.smith)world.push({foot:room.smith.y,draw:()=>smith(c,room.smith,t)});
      if(room.jar)world.push({foot:room.jar.y+9,draw:()=>sprite(c,'shop-jar',room.jar.x,room.jar.y-4,32)});
      for(const item of room.drops)world.push({foot:item.y+5,draw:()=>dropBody(c,item,t)});
      const allies=game.repairAllies||[];
      for(const a of allies){
        c.save();c.globalAlpha=Math.min(.78,(a.until-t)*3);c.strokeStyle='#8dd9b4';
        c.beginPath();c.ellipse(a.x,a.y+6,a.body.r+2,3,0,0,Math.PI*2);c.stroke();c.restore();
        const pose=a.body.court?.design?ThornBossMotion.repaired(a,t,still):null;
        world.push({air:pose?pose.profile.support==='air':a.body.profile?.gait==='fly',
          foot:pose?pose.footY:a.y+a.body.r,draw:()=>repairedAlly(c,a,game,t)});
      }
      for(const e of game.enemies){
        const royal=e.court?.design;
        world.push({air:royal?ThornBossMotion.profile(e.court).support==='air':e.profile?.gait==='fly',
          foot:royal?ThornBossMotion.footY(e):e.y+e.r,draw:()=>enemyBody(c,e,game,t,still)});
      }
      for(const mark of game.defeatMarks)if(mark.design?.design){
        const pose=ThornBossMotion.defeated(mark,t,still);
        world.push({air:pose.profile.support==='air',foot:pose.footY,draw:()=>{
          const e={x:mark.x,y:mark.y+4,r:mark.radius,court:mark.design};
          c.save();if(!mark.design.review)c.globalAlpha=Math.min(1,mark.life/.15);drawRoyal(c,e,pose,false);
          const flash=(mark.life-(.6-.19))/.19;
          if(flash>0&&!mark.design.review){c.globalAlpha*=.82*flash;drawRoyal(c,e,pose,true)}
          c.restore();
        }});
      }
      const doubles=game.images.filter(image=>image.floor===game.floor&&image.room===game.roomId);
      for(const image of doubles){
        c.save();c.globalAlpha=.78;c.strokeStyle='#d7b8fc';c.beginPath();c.ellipse(image.x,image.y+7,10,3,0,0,Math.PI*2);c.stroke();c.restore();
        world.push({foot:image.y+7,draw:()=>{
          const idle=Math.floor((t/gait.perfumer.idle%1)*poseCount);
          c.save();c.globalAlpha=.48;
          if(game.inventory.toyShotgun)ThornShotgunEffects.brace(c,game,image,still);
          survivor(c,'perfumer',image.x,image.y-5,idle,image.face);
          if(game.inventory.toyShotgun)ThornShotgunEffects.held(c,game,image,still);
          c.restore();
        }});
      }
      if(p.dashTime>0){
        if(this.lastPoint&&this.lastPoint.t<t){
          this.trail.push(this.lastPoint);
          while(this.trail.length>1&&t-this.trail[0].t>.12)this.trail.shift();
        }
        dashEcho(c,this.trail,p,game.character,world);
      }else this.trail.length=0;
      this.lastPoint={x:p.x,y:p.y,t,face:p.face,run,phase,pose};
      const bossSize=boss?.court.design?ThornBossStage.nativeCell(boss.court):0;
      const overlapsBoss=bossSize>0&&Math.abs(p.x-boss.x)<bossSize*.5+6&&
        p.y>=boss.y+boss.r*.75-bossSize-5&&p.y<=boss.y+boss.r*.75+12;
      world.push({air:!!overlapsBoss,foot:overlapsBoss?H+1:p.y+8,draw:()=>playerBody(c,game,pose,still)});
      world.sort((a,b)=>Number(!!a.air)-Number(!!b.air)||a.foot-b.foot);
      for(const entry of world)entry.draw();
      ThornDovlinEffects.air(c,game,still);
      ThornMercenaryEffects.flyover(c,game,still);

      characterRelicEffects(c,game,t);
      for(const image of doubles)perfumeMist(c,image,t);
      const weaponHeads=ThornRelicEffects.trails(c,game);
      ThornWeaponHeads.status(c,game);
      for(const swing of game.swings||[])toolboxSwing(c,swing);
      ThornMercenaryEffects.warnings(c,game,still);
      ThornKnightEffects.action(c,game,still,survivor);
      ThornRelicEffects.tips(c,weaponHeads,t);
      for(const mark of game.defeatMarks){
        if(mark.design?.design){
          ThornBossStage.curtain(c,mark);
          continue;
        }
        hitMark(c,mark.x,mark.y,mark.life,mark.big,mark.mimeInk);
        if(mark.design)emblem(c,mark.design,mark.x,mark.y,26,t);
        else if(mark.big)royalImpact(c,mark.x,mark.y,mark.life,72,game.floor);
      }
      // Re-ink only warnings covered by a large body or the player. The floor retains the full artwork.
      if(boss&&!boss.court.review)for(const h of game.hazards){
        const design=designFor(h);
        if(design&&(game.hazardTouches(h,p,14)||game.hazardTouches(h,{x:boss.x,y:boss.y-22},36)))ThornBossStage.rim(c,h,design,p,boss);
      }
      for(const e of game.enemies)enemySignals(c,e,game,still);
      for(const trace of game.traces)magicTrace(c,trace);
      for(const f of game.particles)rect(c,f.x,f.y,2,1,f.color);
      for(const b of game.bolts)friendlyShot(c,b,t,still);
      for(const flash of game.courtImpacts)ThornBossEffects.burst(c,flash,t,still);
      for(const b of game.hostile){
        const design=designFor(b);
        if(design)ThornBossEffects.missile(c,b,design,t,still);
        else hostileShot(c,b);
      }
      ThornKnightEffects.focus(c,game,still);
      for(const a of allies){
        const h=a.y-4-a.body.r-7;
        c.save();c.globalAlpha=Math.min(.78,(a.until-t)*3);
        path(c,[[a.x-4,h+1],[a.x,h-3],[a.x+4,h+1],[a.x,h+4]],'#bff4cf',true);c.restore();
      }
      for(const image of doubles){
        const x=image.x,y=Math.max(7,image.y-24);
        c.save();c.globalAlpha=.78;
        path(c,[[x-4,y-3],[x,y-5],[x+4,y-3],[x+3,y+1],[x,y+4],[x-3,y+1],[x-4,y-3]],'#b9eee0');
        path(c,[[x-2,y],[x,y+1],[x+2,y-2]],'#f3e6ff');c.restore();
      }
      for(const e of game.enemies)healthBar(c,e,game);
      const marked=game.attackTarget;
      if(marked&&marked.hp>0&&!marked.shield){
        const x=Math.round(marked.x),elite=marked.r>9,barY=barTop(marked);
        const below=marked.court?.design&&barY>marked.y;
        const tip=below?barY+6:barY>=10?barY-2:barY+(elite?4:3)+8,dir=below?-1:1;
        path(c,[[x-5,tip-dir*6],[x+5,tip-dir*6],[x,tip+dir]],'#311922',true);
        path(c,[[x-3,tip-dir*5],[x+3,tip-dir*5],[x,tip-dir]],'#ff4b58',true);
      }
      if(p.hurtFlash>0)playerImpact(c,p,still);
      // Reproduce the full collision edge above high cover and skill effects.
      if(boss?.court.review)for(const h of game.hazards){
        if(h.design?.review)ThornBossEffects.rim(c,movingAreas?.get(h)||h,h.design,true);
      }
      c.canvas?.presentPixels?.();
    }
  }
  return {Painter,artUrl};
})();
