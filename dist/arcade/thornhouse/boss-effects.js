'use strict';
const ThornBossEffects = (() => {
  const tau = Math.PI * 2;
  // Flourishes sit inside the damaging shape. A common amber warning rim remains
  // legible against every floor, independent of the boss's own colors.
  // Each seal is drawn at a nominal 12 × 12 world-pixel size. Open lines
  // inside it distinguish e.g. the loom from a spool and the clock from sand.
  const themes = {
    '해시계 거북':['brass','M-5 3L-2 -3L3 -4L6 1L4 4ZM0 2L2 -6M-3 2L0 2L4 0'],
    '솔기나방':['silk','M0 2Q-7 2 -5 -5L0 -1L5 -5Q7 2 0 2L0 5M-4 -2L-2 0M2 0L4 -2'],
    '금 간 종달팽이':['brass','M-5 3L-3 0Q-3 -5 0 -5Q4 -5 4 0L6 3ZM-1 4Q0 7 2 4M1 -4L-1 -1L1 0L0 2'],
    '태엽집게':['iron','M-5 -5L-1 -2L-3 1L-1 3L0 5L-5 2ZM5 -5L1 -2L3 1L1 3L0 5L5 2Z'],
    '밀랍지기':['brass','M-5 -2L0 -5L5 -2V2L0 5L-5 2ZM-3 -1L0 -3L3 -1L3 1L0 3L-3 1Z'],
    '우산해파리':['water','M-6 0Q-3 -8 2 -5Q5 -4 6 0Q3 -2 1 0Q-2 -2 -6 0ZM-3 1Q-5 4 -3 5M1 1Q3 3 1 6M4 1L5 4'],
    '가위토끼':['rose','M-4 5Q-7 2 -3 1Q0 1 -2 4ZM3 5Q0 3 2 1Q7 0 5 4ZM-3 1L5 -6L0 0L-5 -5L2 1'],
    '구슬쥐':['glass','M5 0A5 5 0 1 1 -5 0A5 5 0 1 1 5 0ZM-3 -1Q0 -5 3 -2M-3 1Q0 4 3 1'],
    '굴뚝두꺼비':['fire','M-4 5V-1H4V5ZM-5 -3H5M-1 -3Q-4 -5 -1 -6M2 -3L4 -6'],
    '종이연 까마귀':['paper','M0 -6L5 -2L1 3L-5 -2ZM0 -6L1 3M-5 -2H5M1 3Q-3 5 1 6L4 5'],
    '거울뿔 사슴':['glass','M0 4L-2 0L0 -3L2 0ZM-2 0L-5 -2L-5 -5M-5 -2L-2 -5M2 0L5 -2V-5M5 -2L2 -5'],
    '베틀거미':['silk','M-5 -4H5V4H-5ZM-2 -4V4M2 -4V4M-5 0H5M-6 2L2 -2L6 -1L-2 3Z'],
    '파이프오르간 올빼미':['brass','M-5 4V-2H-3V4ZM-1 4V-6H1V4ZM3 4V-3H5V4ZM-6 5H6'],
    '물레방아 거인':['water','M5 0A5 5 0 1 1 -5 0A5 5 0 1 1 5 0ZM0 -5V5M-5 0H5M-4 -4L4 4M-4 4L4 -4'],
    '제본사 왜가리':['paper','M-6 -4Q-3 -5 0 -2Q3 -5 6 -4V3Q3 2 0 5Q-3 2 -6 3ZM0 -2V5M2 -1L5 -2'],
    '유리 무희':['glass','M0 -6L5 -1L2 4L0 6L-3 2L-5 -1ZM0 -6L-1 0L0 6M-5 -1L-1 0L5 -1'],
    '광차 멧돼지':['iron','M-6 -2H5L3 2H-4ZM-3 4L-2 5L-1 4M2 4L3 5L4 4M-3 -2L-1 -5L2 -2'],
    '등불아귀':['brass','M-3 -2Q-5 -6 0 -6Q3 -6 2 -3M-2 -2H4L5 2L1 5L-3 2ZM1 -1V3'],
    '주판지네':['brass','M-6 -4H6V4H-6ZM-4 -2L-2 -3L0 -2L-2 0ZM1 1L3 -1L5 1L3 3ZM-5 1H0'],
    '접부채 사마귀':['root','M-1 5L-6 -2Q-2 -8 5 -4L6 -1ZM-1 4L-4 -3M-1 4L0 -5M-1 4L4 -3'],
    '천구고래':['night','M0 -6L1 -2L5 0L1 1L0 5L-1 1L-5 0L-1 -2ZM-6 4Q-3 6 6 -3'],
    '가시 대성당의 여왕':['rose','M0 0Q-7 -2 -3 -5Q0 -6 0 0Q2 -7 5 -3Q6 0 0 0Q7 3 3 5Q0 6 0 0Q-2 7 -5 3Q-6 0 0 0Z'],
    '모래시계 해룡':['brass','M-5 -5H5L1 0L5 5H-5L-1 0ZM-3 -3H3M-2 3L0 1L2 3Z'],
    '실타래 극단장':['silk','M-5 -4L4 -5L5 -3L-4 -2ZM-3 -2L-2 3M1 -3L1 2M4 -3L3 4M-3 4L1 2L4 5'],
    '검은 성채의 왕':['iron','M-5 5L-4 1V-2L-5 -3V-5H-3V-3H-1V-5H1V-3H3V-5H5V-3L4 -2V1L5 5ZM-3 2H3'],
    '가마의 불도롱뇽':['fire','M0 6Q-7 3 -4 -2L-2 0Q0 -3 -1 -6Q4 -4 4 0L5 -2Q7 4 0 6ZM0 4Q-2 2 1 0L2 3Z'],
    '씨앗 방주의 거상':['root','M0 5Q-6 2 -5 -4Q0 -4 1 0Q2 -5 6 -5Q6 0 1 2L0 6M-4 -3L1 2'],
    '월식의 옥토끼':['night','M3 -5A5.5 5.5 0 1 0 5 3Q-2 5 -2 0Q-2 -3 3 -5ZM4 -2L6 0L4 1L3 0Z'],
    '밤기차 기관룡':['iron','M-4 5V-5M4 5V-5M-5 -4H5M-5 0H5M-5 4H5M-3 3L3 -3'],
    '폭풍유리 지휘자':['electric','M1 -6L-5 1H-1L-3 6L5 -2H1ZM3 2L6 5'],
    '온실의 갑각왕':['brass','M-6 1L-4 -3L0 -5L4 -3L6 1L2 5H-2ZM0 -5L-1 -1L2 0L0 4'],
    '사슬집게 대장':['iron','M-5 2Q-6 0 -4 -2L-2 -4Q1 -5 1 -2L-2 1ZM-1 3L2 0Q5 -2 5 1L2 4Q0 6 -1 3Z'],
    '뿌리뿔 군주':['root','M0 6L0 -3M0 1L-5 -2L-5 -5M0 0L5 -3V-6M-3 -1L-2 -4M3 -2L2 -4'],
    '전정의 사마귀':['root','M-5 4Q-6 -3 0 -6L-2 0L0 2ZM1 3Q5 0 5 -4Q8 2 4 5Z'],
    '수차뱀장어':['electric','M-6 -2Q-3 -6 0 -2Q4 3 6 -1M-6 2Q-3 -2 0 2L-1 5L3 2L2 1'],
    '잿불 향로지기':['fire','M-5 0H5L3 4H-3ZM-4 5H4M-2 -1Q-4 -3 -1 -5M2 -1Q4 -3 2 -5'],
    '접목지기':['root','M-5 5L4 -5M-1 0L-5 -1L-5 -4L-2 -3ZM0 1L4 1L5 -2L2 -1Z'],
    '수로의 파수꽃':['water','M-6 1Q-4 -3 -1 0Q2 3 5 -1M-6 4Q-3 1 0 4Q2 6 6 2M0 -2Q-2 -4 1 -6Q4 -3 0 -2Z'],
    '온실의 심장':['rose','M0 5Q-7 0 -5 -4Q-2 -6 0 -3Q3 -6 5 -3Q7 0 0 5ZM-5 0H-2L-1 -2L1 2L2 0H5']
  };
  // Backlit, middle and lit edges sampled from the owner's attack palette, in atlas order.
  const materials=[
    ['dial','#40394d','#f18a43','#f8db95'],
    ['thread','#282849','#84a654','#f1eba2'],
    ['chime','#211e32','#bc6360','#f3dec1'],
    ['gear','#191d29','#e4a642','#fde4a0'],
    ['wax','#603044','#d96b73','#f4d796'],
    ['tide','#172939','#e0805e','#f8d69c'],
    ['blade','#171c2b','#e49c50','#f6e5c7'],
    ['shard','#243d68','#70b8d0','#c2ece1'],
    ['cinder','#18272d','#d97947','#ffd99b'],
    ['paper','#2d455d','#e98b75','#f5e9c7'],
    ['shard','#453f68','#878fa5','#eff1de'],
    ['thread','#392739','#c47b63','#e9c888'],
    ['chime','#3f303c','#bc8e59','#f6dcab'],
    ['tide','#293c47','#ad8c6a','#8fd9ce'],
    ['paper','#353144','#ce7d62','#ece0bf'],
    ['shard','#353452','#a38761','#e4e4de'],
    ['rail','#38303b','#bc8b61','#edb96c'],
    ['lantern','#4c3547','#ca9364','#e1d9b5'],
    ['gear','#292443','#e5b341','#edf5e3'],
    ['blade','#2e334b','#f09761','#f5eccc'],
    ['orbit','#273d68','#dc7b81','#ffe7ad'],
    ['petal','#703449','#b99858','#ffdf99'],
    ['sand','#30394b','#d89861','#ffe6a6'],
    ['thread','#26192c','#c68a52','#ffe2a1'],
    ['stone','#3a3445','#b18a51','#dfccad'],
    ['lava','#342336','#fb6b35','#ffe6a4'],
    ['wood','#3f3034','#b98568','#fee0a1'],
    ['orbit','#231c34','#659072','#f9ebcb'],
    ['rail','#242738','#d98a63','#cef3e0'],
    ['spark','#16203a','#81a9be','#daeed2'],
    ['stone','#332641','#c18a51','#f9dca1'],
    ['chain','#293a42','#e59c70','#ebd2a0'],
    ['wood','#3b2e40','#bb9070','#f1dfad'],
    ['blade','#353032','#d36b47','#fbd39a'],
    ['spark','#282c47','#c48d50','#f8ec9b'],
    ['cinder','#362d39','#ef9c54','#ffce81'],
    ['wood','#342d43','#d1a76b','#f9e3bc'],
    ['tide','#28384a','#ef8c82','#d6e1bf'],
    ['petal','#352342','#d65a7e','#c1dac0']
  ];
  const styles=new Map();
  function style(id){
    let s=styles.get(id.name);
    if(!s){
      const [palette,seal]=themes[id.name];
      const [motion,shade,ink,light]=materials[id.slot];
      s={name:id.name,slot:id.slot,palette,motion,shade,ink,light,seal:new Path2D(seal)};
      styles.set(id.name,s);
    }
    return s;
  }
  const seals=new Map();
  function stamp(c,s,x,y,size,angle=0){
    const n=Math.max(1,Math.round(size)),key=[s.slot,n,angle].join('/');
    let tile=seals.get(key);
    if(!tile){
      // Sample the vector emblem at pixel centers. Outlining the lit stroke at
      // its final size keeps the highlight one world pixel in every entrance.
      tile=document.createElement('canvas');
      const half=Math.ceil(n*.9+3);tile.width=tile.height=half*2;
      const ctx=tile.getContext('2d');
      const path=new Path2D();
      path.addPath(s.seal,new DOMMatrix().translate(half,half).rotate(angle*180/Math.PI).scale(n/12));
      ctx.lineJoin=ctx.lineCap='round';
      for(const [width,color] of [[0,s.ink],[3,'#392130'],[1,s.light]]){
        ctx.fillStyle=color;if(width)ctx.lineWidth=width;
        for(let row=0;row<tile.height;row++)for(let col=0;col<tile.width;col++){
          const hit=width?ctx.isPointInStroke(path,col+.5,row+.5):ctx.isPointInPath(path,col+.5,row+.5);
          if(hit)ctx.fillRect(col,row,1,1);
        }
      }
      seals.set(key,tile);
    }
    c.drawImage(tile,Math.round(x)-tile.width/2,Math.round(y)-tile.height/2);
  }
  const outlines=new WeakMap();
  function ellipseRows(path,x,y,rx,ry){
    for(let row=Math.ceil(y-ry-.5);row<=Math.floor(y+ry-.5);row++){
      const dy=(row+.5-y)/ry,reach=rx*Math.sqrt(Math.max(0,1-dy*dy));
      const first=Math.ceil(x-reach-.5),last=Math.floor(x+reach-.5);
      if(last>=first)path.rect(first,row,last-first+1,1);
    }
  }
  function footprint(h){
    let path=outlines.get(h);
    if(path)return path;
    path=new Path2D();
    if(h.shape==='lane'){
      const x=Math.ceil(h.x-.5),y=Math.ceil(h.y-.5);
      path.rect(x,y,Math.ceil(h.x+h.w-.5)-x,Math.ceil(h.y+h.h-.5)-y);
    }else if(isDisc(h)){
      ellipseRows(path,h.x,h.y,h.r,h.r);
    }else{
      // Round caps and open arcs use the same point test as a damaging hit.
      const line=h.shape==='stroke',radius=h.width/2+(line?0:h.orbit);
      const x2=line?h.x2:h.x,y2=line?h.y2:h.y;
      const left=Math.max(0,Math.ceil(Math.min(h.x,x2)-radius-.5));
      const right=Math.min(ThornGame.W-1,Math.floor(Math.max(h.x,x2)+radius-.5));
      const top=Math.max(0,Math.ceil(Math.min(h.y,y2)-radius-.5));
      const bottom=Math.min(ThornGame.H-1,Math.floor(Math.max(h.y,y2)+radius-.5));
      const point={x:0,y:0};
      for(let row=top;row<=bottom;row++){
        let start=-1;point.y=row+.5;
        for(let col=left;col<=right+1;col++){
          point.x=col+.5;
          if(col<=right&&ThornCourt.touches(h,point,0)){
            if(start<0)start=col;
          }else if(start>=0){
            path.rect(start,row,col-start,1);start=-1;
          }
        }
      }
    }
    outlines.set(h,path);return path;
  }
  const omen=typeof Image==='undefined'?null:new Image();
  if(omen)omen.src='art/court-omens.png?v=b09a7e18d8de';
  const cap=x=>Math.max(0,Math.min(1,x));
  const round=Math.round;
  function isDisc(h){return !['stroke','arc','lane','ring'].includes(h.shape)}
  function omenFrame(t){return Math.min(5,Math.floor(cap(t)*6))}
  function seededMark(h,id){return (Math.floor(h.x*3+h.y*7)+id.slot*19)>>>0}

  // Sample a collision boundary at world-pixel resolution. Keeping the stepped outline
  // separate from the artwork lets a dark frame of animation keep the same readable range.
  const rims=new WeakMap();
  function contour(h){
    let cached=rims.get(h);
    if(cached)return cached;
    const solid=new Path2D(),dashes=new Path2D();
    let lastX,lastY,along=0;
    function mark(x,y){
      const px=round(x),py=round(y);
      if(px===lastX&&py===lastY)return;
      solid.rect(px,py,1,1);
      if(along%11<7)dashes.rect(px,py,1,1);
      lastX=px;lastY=py;along++;
    }
    function line(x,y,tx,ty){
      const dx=tx-x,dy=ty-y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)*1.4));
      for(let i=0;i<=n;i++)mark(x+dx*i/n,y+dy*i/n);
    }
    function arc(x,y,r,from,to){
      const n=Math.max(2,Math.ceil(Math.abs(to-from)*r*1.4));
      for(let i=0;i<=n;i++){
        const a=from+(to-from)*i/n;
        mark(x+r*Math.cos(a),y+r*Math.sin(a));
      }
    }
    const {x,y}=h;
    if(h.shape==='lane'){
      line(x,y,x+h.w,y);line(x+h.w,y,x+h.w,y+h.h);
      line(x+h.w,y+h.h,x,y+h.h);line(x,y+h.h,x,y);
    }else if(h.shape==='stroke'){
      const a=Math.atan2(h.y2-y,h.x2-x),r=h.width/2,nx=-Math.sin(a)*r,ny=Math.cos(a)*r;
      line(x-nx,y-ny,h.x2-nx,h.y2-ny);arc(h.x2,h.y2,r,a-Math.PI/2,a+Math.PI/2);
      line(h.x2+nx,h.y2+ny,x+nx,y+ny);arc(x,y,r,a+Math.PI/2,a+1.5*Math.PI);
    }else if(h.shape==='arc'||h.shape==='ring'){
      const closed=h.shape==='ring'||h.span>=tau,half=h.width/2;
      const start=closed?0:h.angle-h.span/2,end=closed?tau:h.angle+h.span/2;
      arc(x,y,h.orbit+half,start,end);
      if(!closed)arc(x+h.orbit*Math.cos(end),y+h.orbit*Math.sin(end),half,end,end+Math.PI);
      if(h.orbit>half)arc(x,y,h.orbit-half,end,start);
      if(!closed)arc(x+h.orbit*Math.cos(start),y+h.orbit*Math.sin(start),half,start+Math.PI,start+tau);
    }else arc(x,y,h.r,0,tau);
    cached={solid,dashes};rims.set(h,cached);
    return cached;
  }
  function clearRim(c,h){
    const rim=contour(h);
    if(!rim.clearance){
      rim.clearance=new Path2D();
      for(let dy=-2;dy<=1;dy++)for(let dx=-2;dx<=1;dx++){
        if((dx+.5)**2+(dy+.5)**2<=4)rim.clearance.addPath(rim.solid,new DOMMatrix().translate(dx,dy));
      }
    }
    c.fill(rim.clearance);
  }
  function rim(c,h,id,aboveActor=false){
    if(h.delay>0||h.live<=0)return;
    const {solid,dashes}=contour(h),s=style(id),warning=h.wait>0;
    c.save();
    c.translate(0,1);c.fillStyle=warning?'#30242bd6':aboveActor?'#251f2bad':'#251f2b62';c.fill(solid);c.translate(0,-1);
    c.fillStyle=warning?'#b5906c85':s.light+(aboveActor?'af':'57');c.fill(solid);
    if(warning){c.fillStyle=h.wait<.22?'#ffe3b4':'#efc38e';c.fill(dashes)}
    c.restore();
  }
  // Stable tangent samples keep the textile, water, root or metal surface joined
  // around bends without ever spanning an arc opening.
  const rails=new WeakMap();
  function rail(h){
    let cached=rails.get(h);if(cached)return cached;
    let width=h.width,length,at;
    if(h.shape==='arc'||h.shape==='ring'){
      const span=h.shape==='ring'?tau:h.span,start=h.shape==='ring'?0:h.angle-span/2;
      length=span*h.orbit;
      at=f=>{
        const a=start+f*span;
        return {x:h.x+Math.cos(a)*h.orbit,y:h.y+Math.sin(a)*h.orbit,a:a+Math.PI/2};
      };
    }else{
      let x=h.x,y=h.y,dx=h.x2-x,dy=h.y2-y;
      if(h.shape==='lane'){
        const vert=h.h>h.w;width=Math.min(h.w,h.h);
        x+=vert?h.w/2:0;y+=vert?0:h.h/2;dx=vert?0:h.w;dy=vert?h.h:0;
      }
      length=Math.hypot(dx,dy);
      const a=Math.atan2(dy,dx);
      at=f=>({x:x+dx*f,y:y+dy*f,a});
    }
    const n=Math.max(1,Math.ceil(length/Math.max(16,Math.min(35,width*2.1))));
    const tiles=Array.from({length:n},(_,i)=>at((i+.5)/n));
    cached={tiles,step:length/n,width,at};rails.set(h,cached);
    return cached;
  }
  function omenDisc(c,h,id,t){
    if(!omen?.width||omen.complete===false)return;
    const side=Math.max(16,round(h.r*2.05));
    ThornBossImpactArt.blit(c,omen,omenFrame(t)*64,id.slot*78,64,64,h.x,h.y-side*.05,side,side);
  }
  function omenStrip(c,id,q,width,length,t){
    if(!omen?.width||omen.complete===false)return;
    ThornBossImpactArt.blit(c,omen,omenFrame(t)*64,id.slot*78+64,64,14,q.x,q.y,
      Math.max(1,round(length)),Math.max(3,round(width)),q.a);
  }
  function strikeBand(c,h,id,t,active,still){
    const {tiles,step,width}=rail(h),seed=seededMark(h,id);
    for(let i=0;i<tiles.length;i++){
      const q=tiles[i],f=(i+.5)/tiles.length;
      const beat=still?t:cap(t+.09*Math.sin(f*6.1+(seed%9))*Math.sin(Math.PI*t));
      if(active&&ThornBossImpactArt.track(c,id,q.x,q.y,step*1.26,width*1.06,q.a,beat,i+seed))continue;
      omenStrip(c,id,q,width*.92,step+2,beat);
    }
  }
  function fleck(c,slot,variant,x,y,scale){
    if(!omen?.width||omen.complete===false)return;
    const size=Math.max(3,round(scale));
    // Small broken pieces have their own lighting and contours, independent of the main strike.
    ThornBossImpactArt.blit(c,omen,(slot%8)*48+(variant%4)*12,39*78+Math.floor(slot/8)*12,12,12,x,y,size,size);
  }
  function ejecta(c,h,id,t,settled=false){
    const seed=seededMark(h,id),disc=isDisc(h),band=disc?null:rail(h);
    const count=disc?Math.max(5,Math.min(14,Math.ceil(h.r*.23))):
      Math.max(2,Math.min(16,Math.ceil(band.tiles.length*1.25)));
    const s=style(id);
    for(let i=0;i<count;i++){
      const v=(i*13+seed)%19;
      const phase=settled?1:cap((t-v*.003)/.92);
      if(!phase)continue;
      let x,y,lift,size;
      if(disc){
        const angle=(i*2.39996+(seed%29)*.19),range=h.r*(.53+v*.022);
        const d=range*(.29+.71*(1-(1-phase)**2));
        x=h.x+Math.cos(angle)*d;y=h.y+Math.sin(angle)*d*.87;
        lift=(4+v*.42)*Math.sin(phase*Math.PI);size=Math.max(5,Math.min(13,h.r*.23))+i%3;
      }else{
        const q=band.at((i+.55)/count);
        const side=(i+seed)%2?1:-1,normal=band.width*side*(.13+phase*(.18+.008*v));
        x=q.x-Math.sin(q.a)*normal;y=q.y+Math.cos(q.a)*normal;
        lift=Math.sin(phase*Math.PI)*(2+v*.22);size=Math.min(10,3+band.width*.37+v*.11);
      }
      if(!settled)pixel(c,x-1,y,Math.max(1,round(size*.28)),1,s.shade);
      fleck(c,id.slot,i+seed,x,y-lift,size);
    }
  }
  function area(c,h,id,still){
    if(h.delay>0||h.live<=0)return;
    const s=style(id),active=h.wait<=0,path=footprint(h);
    const t=active?cap(-h.wait/(h.duration||.28)):cap(1-h.wait/(h.lead||.85));
    const frame=still?(active?.46:.70):t;
    c.save();c.imageSmoothingEnabled=false;
    if(!active||!h.terrain){
      // Tints separate overlapping footprints without obscuring props or painted terrain.
      c.fillStyle=active?s.shade+'5c':'#a9785024';c.fill(path);
    }
    c.save();c.clip(path);
    if(h.terrain){
      if(!active)ThornBossGeology.warn(c,h,s,frame,still);
      else if(h.terrain==='lift')ThornBossGeology.liftImpact(c,h,s,frame,still);
    }else if(isDisc(h)){
      if(!active||!ThornBossImpactArt.impact(c,id,h.x,h.y,h.r*2,frame,seededMark(h,id)))omenDisc(c,h,id,frame);
    }else strikeBand(c,h,id,frame,active,still);
    if(active&&!h.terrain)ejecta(c,h,id,frame);
    c.restore();rim(c,h,id);c.restore();
  }
  function residue(c,h,id,age,still){
    if(age<0||age>=.32||h.terrain)return;
    const fade=1-age/.32,frame=still?.92:.81+.18*(1-fade);
    c.save();c.clip(footprint(h));c.imageSmoothingEnabled=false;
    c.globalAlpha*=.55*fade;
    ejecta(c,h,id,1,true);
    c.globalAlpha*=.35*fade;
    if(isDisc(h))omenDisc(c,h,id,frame);
    else strikeBand(c,h,id,frame,false,still);
    c.restore();
  }
  function pixel(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(round(x),round(y),w,h);
  }
  // Native stepped pixels keep glints, directional tips and airborne fragments crisp at 1×.
  function filament(c,x,y,tx,ty,color){
    const dx=tx-x,dy=ty-y,n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
    c.fillStyle=color;
    for(let k=0;k<=n;k++)c.fillRect(round(x+dx*k/n),round(y+dy*k/n),1,1);
  }
  function paintObject(c,s,x,y,size,heading,progress=.45){
    c.save();c.imageSmoothingEnabled=false;
    if(!ThornBossImpactArt.object(c,s,x,y,size,heading,progress)){
      // While the sheet decodes, the projectile still has a readable center.
      pixel(c,x-2,y-1,5,3,s.shade);pixel(c,x-1,y-2,3,5,s.ink);pixel(c,x,y-1,2,2,s.light);
    }
    c.restore();
  }
  function arrow(c,x,y,tx,ty,s){
    const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy);
    if(len<2)return;
    const ux=dx/len,uy=dy/len;
    // Pointed flecks follow a shared axis. The dark underside can be read over light stone.
    for(let dist=3;dist<len-6;dist+=8){
      const a=x+ux*dist,b=y+uy*dist,l=Math.min(4,len-dist);
      filament(c,a,b+1,a+l*ux,b+l*uy+1,'#382a35');
      filament(c,a,b,a+l*ux,b+l*uy,'#edb77c');
    }
    const back=Math.min(6,len*.34);
    for(const side of [-1,1]){
      const bx=tx-back*ux-side*uy*3,by=ty-back*uy+side*ux*3;
      filament(c,bx,by+1,tx,ty+1,'#412d35');filament(c,bx,by,tx,ty,'#ffdb9c');
    }
    pixel(c,tx,ty,1,1,s.light);
  }
  function hook(c,e,game){
    // The menagerie flips its side at release. Trace the curved rush at the actual
    // movement speed and stop at cover, just as a running body would.
    const s=style(e.court),step=1/30,probe={x:e.x,y:e.y};
    const speed=game.enemySpeed(e,(e.type==='mid'?254:242)+game.floor*7);
    let heading=e.angle,fromX=e.x,fromY=e.y;
    for(let i=0;i<13;i++){
      heading-=e.side*2.7*step;
      const x=probe.x,y=probe.y;
      game.move(probe,Math.cos(heading)*speed*step,Math.sin(heading)*speed*step,e.r);
      if(Math.hypot(probe.x-x,probe.y-y)<1)break;
      fromX=x;fromY=y;
      const midX=(x+probe.x)*.5,midY=(y+probe.y)*.5;
      filament(c,x,y+1,midX,midY+1,s.shade);filament(c,x,y,midX,midY,'#efbe86');
    }
    arrow(c,fromX,fromY,probe.x,probe.y,s);
  }
  function cast(c,e,still){
    const s=style(e.court),cast=e.cast;
    let lastX,lastY;
    for(const v of cast.events){
      const left=v.when-cast.time;
      if(left>.68)break;
      if(v.kind==='glide'){arrow(c,e.x,e.y,v.x,v.y,s);continue}
      const len=Math.min(50,v.speed*.34),ux=Math.cos(v.angle),uy=Math.sin(v.angle);
      arrow(c,v.x,v.y,v.x+len*ux,v.y+len*uy,s);
      // For remote emitters, a dart emerges from the spawning point. The boss sprite
      // supplies its own wind-up for attacks that originate at the body.
      if((v.x!==lastX||v.y!==lastY)&&Math.hypot(v.x-e.x,v.y-e.y)>e.r+6){
        const wind=still?.64:cap(1-left/.68);
        paintObject(c,s,v.x,v.y,8+7*wind,v.angle,wind);
      }
      lastX=v.x;lastY=v.y;
    }
  }
  function burst(c,flash,clock,still){
    const t=(clock-flash.at)/.2;
    if(t<0||t>=1)return;
    const hit=flash.kind==='impact',frame=still?.53:t,id=flash.design;
    c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=Math.min(1,(1-t)*2.4);
    if(hit)ThornBossImpactArt.impact(c,id,flash.x,flash.y,30,frame,0);
    else{
      const a=flash.angle;
      if(Number.isFinite(a))ThornBossImpactArt.track(c,id,flash.x+4*Math.cos(a),flash.y+4*Math.sin(a),22,11,a,frame,1);
      else ThornBossImpactArt.impact(c,id,flash.x,flash.y,21,frame,1);
    }
    c.restore();
  }
  function missile(c,b,id,clock=0,still=false){
    const s=style(id),r=b.radius??3.5,speed=Math.hypot(b.vx,b.vy);
    const a=Math.atan2(b.vy,b.vx),ux=Math.cos(a),uy=Math.sin(a);
    const frame=still?.48:(clock*2.2+s.slot*.19)%1;
    // Both position and bend are calculated backwards from the current tangent.
    // No leading glow beyond the head, even on the returning leg of a bank shot.
    const len=Math.min(b.rail?22:16,speed*.085);
    c.save();c.imageSmoothingEnabled=false;
    for(let i=3;i>=1;i--){
      const trail=len*i/4,dt=trail/(speed||1),curve=(b.curve||0)*dt*trail*.5;
      const x=b.x-ux*trail-uy*curve,y=b.y-uy*trail+ux*curve;
      c.save();c.globalAlpha*=.12+(3-i)*.13;
      ThornBossImpactArt.track(c,id,x,y,len*.62,Math.max(2,r*(1-i*.16)),a,frame,s.slot);
      c.restore();
    }
    paintObject(c,s,b.x,b.y,Math.max(13,2*r+5),a,frame);
    c.restore();
  }
  function wake(c,e,time,still){
    const w=e.courtWake,age=w?time-w.at:1;
    if(age<0||age>=.15)return;
    const dx=e.x-w.x,dy=e.y-w.y,d=Math.hypot(dx,dy);
    if(d<1)return;
    const a=Math.atan2(dy,dx),p=still?.68:cap(age/.15);
    c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=.62*(1-age/.15);
    ThornBossImpactArt.track(c,e.court,w.x+dx*.35,w.y+dy*.35,Math.min(30,d+9),Math.min(13,e.r*.72),a,p,e.court.slot);
    c.restore();
  }
  return {style,footprint,ellipseRows,clearRim,rim,area,residue,cast,missile,burst,wake,arrow,hook,stamp,paintObject};
})();
