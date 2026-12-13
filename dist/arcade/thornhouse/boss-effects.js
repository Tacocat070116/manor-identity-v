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
  const reviewInk={shade:'#341929',ink:'#ff435d',light:'#fff0ce',hatch:'#c63250',dash:'#ffabb1'};
  function style(id){
    if(id.review)return reviewInk;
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
  // Use the same warning ink and late flash for floor hazards and moving tells.
  function reviewRim(c,solid,dashes,wait){
    c.save();
    c.fillStyle=reviewInk.shade;
    c.translate(0,1);c.fill(solid);c.translate(0,-1);
    c.fillStyle=wait>0?reviewInk.ink:reviewInk.light;c.fill(solid);
    if(wait>0){c.fillStyle=wait<=.22?reviewInk.light:reviewInk.dash;c.fill(dashes)}
    c.restore();
  }
  function rim(c,h,id,aboveActor=false){
    if(h.delay>0||h.live<=0)return;
    const {solid,dashes}=contour(h),s=style(id),warning=h.wait>0;
    if(id.review)return reviewRim(c,solid,dashes,h.wait);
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
  // Five opaque inks on the collision footprint. Leave the gaps between
  // warning stripes open so the tile and the safest route remain visible.
  const hatches=new Map();
  function reviewHatch(c,ink){
    if(!hatches.has(ink)){
      const tile=document.createElement('canvas');
      tile.width=tile.height=5;
      const ctx=tile.getContext('2d');ctx.fillStyle=ink;
      for(let i=0;i<5;i++)ctx.fillRect(i,4-i,1,1);
      hatches.set(ink,c.createPattern(tile,'repeat'));
    }
    return hatches.get(ink);
  }
  // All decorative motion is a deterministic function of the existing warning,
  // active and residue clocks. It never changes the physical shape or its expiry.
  const bloom = (()=>{
  const roster={boss:[],mid:[],mini:[]};
  function define(rank,index,label,material,ink,draw){
    if(roster[rank][index])throw Error('Duplicate effect '+rank+index);
    const rgb=ink.map(code=>[1,3,5].map(at=>parseInt(code.slice(at,at+2),16)));
    roster[rank][index]={rank,index,label,material,ink,rgb,draw};
  }
  // A local, integer-addressed 35 × 35 surface. Zero denotes empty space,
  // indices 1…7 use the same opaque inks across the three skills.
  function rasterize(profile,frame,skill){
    const size=35,mid=17,row=new Uint8Array(size*size),{round,abs,max,min}=Math;
    function p(x,y,k){
      x=round(x)+mid;y=round(y)+mid;
      if(x>=1&&y>=1&&x<34&&y<34)row[y*size+x]=k+1;
    }
    function rect(x,y,w,h,k){
      x=round(x);y=round(y);w=round(w);h=round(h);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++)p(x+i,y+j,k);
    }
    function line(x,y,u,v,k,w=1){
      x=round(x);y=round(y);u=round(u);v=round(v);
      const n=max(1,abs(u-x),abs(v-y)),offset=Math.floor(w/2);
      for(let i=0;i<=n;i++){
        const a=x+(u-x)*i/n,b=y+(v-y)*i/n;
        if(w<=1)p(a,b,k);else rect(a-offset,b-offset,w,w,k);
      }
    }
    function oval(x,y,rx,ry,k){
      x=round(x);y=round(y);rx=max(0,round(rx));ry=max(0,round(ry));
      for(let j=-ry;j<=ry;j++){
        const half=round(rx*Math.sqrt(1-(j/(ry+.1))**2));
        for(let i=-half;i<=half;i++)p(x+i,y+j,k);
      }
    }
    function ring(x,y,rx,ry,k,w=1){
      const n=max(8,Math.ceil(max(rx,ry)*9));
      for(let a=0;a<n;a++){
        const angle=a*Math.PI*2/n;
        for(let l=0;l<w;l++)p(x+(rx-l)*Math.cos(angle),y+(ry-l)*Math.sin(angle),k);
      }
    }
    function poly(a,k){
      a=a.map(round);
      for(let y=-16;y<=16;y++){
        const cuts=[];
        for(let i=0;i<a.length;i+=2){
          const j=(i+2)%a.length,x=a[i],v=a[i+1],u=a[j],w=a[j+1];
          if((v>y)!==(w>y))cuts.push(x+(u-x)*(y-v)/(w-v));
        }
        cuts.sort((a,b)=>a-b);
        for(let n=0;n<cuts.length;n+=2)for(let x=round(cuts[n]);x<=round(cuts[n+1]);x++)p(x,y,k);
      }
      for(let i=0;i<a.length;i+=2){
        const j=(i+2)%a.length;line(a[i],a[i+1],a[j],a[j+1],k);
      }
    }
    function star(x,y,r,k){
      r=round(r);
      line(x-r,y,x+r,y,k);line(x,y-r,x,y+r,k);
      if(r>=3)rect(x-1,y-1,3,3,k);
    }
    profile.draw({p,rect,line,oval,ring,poly,star},frame/8,skill);
    const filled=row.slice();
    for(let i=0;i<row.length;i++)if(filled[i]){
      for(const step of [-1,1,-size,size])if(!filled[i+step])row[i+step]=1;
    }
    return row;
  }

  // Floor bosses. The first four frames grow and strike, then the material disintegrates.
  {
    const {sin,cos,PI,round,max,min}=Math, tau=2*PI, pair=[-1,1];
    const bloom=t=>[.54,.81,1,1,.92,.76,.51,.25,0][round(t*8)];
    // A small local coordinate system for hand-drawn crystal facets, feathers and petals.
    function brush(d,x,y,a,z=1,w=z){
      const u=cos(a),v=sin(a);
      function tr(p){
        const out=[];
        for(let i=0;i<p.length;i+=2)out.push(x+p[i]*z*u-p[i+1]*w*v,y+p[i]*z*v+p[i+1]*w*u);
        return out;
      }
      return {fill:(color,...p)=>d.poly(tr(p),color),cut:(color,...p)=>d.line(...tr(p),color)};
    }
    function slash(d,x,y,a,len,width,k=2,l=3){
      const b=brush(d,x,y,a,width,len);
      b.fill(k,-1,0,0,-1,1,0,0,.28);
      b.fill(l,-1,0,0,-1,0,.14);
      b.cut(4,0,-.78,0,-.32);
    }
    function dust(d,t,s,k,ang=0,n=7){
      for(let i=0;i<n;i++){
        const q=i*tau/n+ang+s*.7,r=(4+15*t)*(i%2?.91:.75);
        const x=r*cos(q),y=r*sin(q)-3*t;
        if(t>.74&&i%3===0)continue;
        if(t===1&&i!==2)continue;
        if(i%3===1&&t<.83)d.star(x,y,t<.25?1:2,4);
        else d.p(x,y,i%2?k:3);
      }
    }

    define('boss',0,'핏빛 장미','petal',['#290f25','#6d1535','#e33356','#ff8981','#fff1b9','#247356','#aaed80'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.83){
        // Thorned calyx, with the two side shoots closing in for the coronet.
        for(const side of pair){
          const x=side*(s===2?15-12*t:13)*q,y=(s===1?-11:2-9*t)*q;
          const b=brush(d,0,9*q,0,side*q,q);
          b.fill(5,0,1,5,-1,11,-6,13,-11,12,-3,8,1,3,2);
          b.fill(6,4,0,10,-5,13,-10,10,-3);
          b.fill(5,8,-2,15,-3,11,0);
          d.line(side*9*q,4*q,x,y,5,2);
          d.line(side*9*q,3*q,x,y,6);
          if(s!==0)slash(d,x,y,-side*.24,5*q,2.3*q,5,6);
        }
        if(s===1){
          for(let n=-2;n<=2;n++){
            const x=n*3*q,y=8*q-2*Math.abs(n);
            slash(d,x,y,n*.24,(21-Math.abs(n)*5)*q,3*q,1,2);
            d.line(x,y-4,x+2,y-7,3);
          }
        }
        const count=s===2?7:9;
        for(let i=0;i<count;i++){
          const a=i*tau/count+(s===2?-2:1)*t,dist=q*(s===2?12-9*t:s===1?3:5);
          const b=brush(d,dist*sin(a),-dist*cos(a)+(s===1?5:0),a,q*(s===1?.64:1));
          b.fill(1,-3,3,-5,-2,-3,-6,0,-5,3,-7,5,-3,3,2,0,4);
          b.fill(2,-4,-2,-3,-6,0,-5,3,-7,4,-3,1,1,-1,1);
          b.cut(3,0,-5,3,-7);b.cut(3,-3,-5,-1,-4);
        }
        const cy=s===1?5:0;
        d.oval(0,cy,5*q,4*q,1);d.oval(0,cy-1,3*q,2*q,2);
        d.line(-2*q,cy,0,cy+1,3);d.star(1,cy-1,2,4);
      }
      if(t>.37)for(let i=0;i<6;i++){
        const a=i*tau/6+t,r=5+t*10,x=r*cos(a),y=r*sin(a)-3;
        if(t<.88){d.oval(x,y,1,1,2);d.p(x+1,y,3)}else if(i%3===0&&t<1)d.p(x,y,3);
      }
    });

    define('boss',1,'흑일의 광휘','gold',['#241833','#59466c','#dc9554','#ffe787','#fffdf3','#932945','#ff7062'],(d,t,s)=>{
      const q=bloom(t),r=7*q;
      if(t<.85){
        if(s===2)for(const v of pair){
          for(let i=0;i<5;i++){
            const b=brush(d,v*(2+i)*q,(i-2)*3*q,v*(.86-t*.67),v*q,(1-i*.13)*q);
            b.fill(1,-1,3,1,-6,5,-14,6,-6,4,-2,1,3);
            b.fill(3,1,-1,1,-6,5,-14,4,-6);
            b.cut(4,2,-6,5,-14);
          }
        }else{
          const n=s===0?12:8;
          for(let i=0;i<n;i++){
            const a=i*tau/n+(s===0?t:0);
            slash(d,r*sin(a)*.52,-r*cos(a)*.52,a,((i%2===0?11:6)+(s===1&&i===4?3:0))*q,(s===1?2:1.6)*q);
          }
        }
        if(s===0){
          d.oval(0,0,r,r,3);d.oval(0,0,r-1,r-1,4);
          const shift=round((.4-t)*10);
          d.oval(shift,0,max(1,r-1),max(1,r-1),0);d.ring(0,0,r,r,2);
          d.star(-r,r*.35,3,4);
        }else{
          d.oval(0,0,4*q,5*q,5);d.oval(0,0,2*q,4*q,6);
          d.star(0,0,(s===1?9:5)*q,4);d.star(0,0,2*q,3);
        }
      }
      dust(d,t,s,6,-t,9);
    });

    define('boss',2,'비취 향연','gold',['#241429','#74332a','#d2763e','#ffc775','#fffbd6','#058379','#7bffdb'],(d,t,s)=>{
      const q=bloom(t),cx=s===0?8*sin(t*7-2.2):0,cy=s===0?4-4*Math.abs(cx)/8:4-t*5;
      if(t<.8){
        if(s===1){
          for(let i=-2;i<=2;i++){
            const x=i*5*q,y=i*5*q,wide=i%2===0;
            d.ring(x,y,wide?4*q:2*q,wide?3*q:4*q,1,3);
            d.ring(x,y,wide?4*q:2*q,wide?3*q:4*q,2,2);
            d.line(x-2,y-2,x,y-3,3);
          }
          d.star(0,0,5*q,6);d.star(0,0,2*q,4);
        }else{
          if(s===0)for(let i=0;i<4;i++){
            const f=i/4,y=-13+(cy+8)*f,x=cx*f;
            d.ring(x,y,i%2?1:2,2,2);d.p(x-1,y-2,4);
          }
          for(let n=0;n<3;n++){
            let x=cx+(n-1)*2,y=cy-2;
            for(let i=1;i<=9;i++){
              const nx=cx+(n-1)*(2+i*.55)+sin(i*.76+t*9+n)*i*.43,ny=cy-2-i*q*1.55;
              d.line(x,y,nx,ny,n===1?6:5,i<=5?2:1);
              x=nx;y=ny;
            }
          }
          const b=brush(d,cx,cy,0,q);
          b.fill(1,-8,-3,8,-3,5,4,0,7,-5,4);
          b.fill(2,-6,-3,6,-3,3,3,0,5,-3,3);
          b.fill(3,-9,-4,9,-4,7,-2,-7,-2);
          b.fill(5,0,-2,3,0,0,4,-3,0);
          d.star(cx,cy,2,6);d.p(cx,cy,4);
          if(s===2)for(let i=0;i<2;i++)d.ring(cx,cy+6+i*3,(9+i*4)*q,2*q,i?5:6);
        }
      }
      dust(d,t,s,6,t*2);
    });

    define('boss',3,'산호 군락','water',['#132637','#983246','#f46457','#ffa56f','#fff2cb','#00747c','#45f1cb'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.83){
        for(const v of pair){
          if(s===1){
            const b=brush(d,v*5*q,5*q,v*(.36-t*.98),v*q,q);
            b.fill(1,-3,5,5,5,9,-3,7,-12,1,-17,3,-9,-1,-6,-3,-10,-5,-7);
            b.fill(2,-2,2,5,2,8,-4,6,-12,2,-16,4,-9,0,-5,-3,-9);
            b.fill(3,1,2,6,-4,6,-11,8,-4,5,2);
            b.cut(4,6,-11,3,-15);
            b.fill(6,-2,2,2,3,-1,6);
          }else{
            for(let i=0;i<3;i++){
              const x=v*(1+4*i)*q,shift=s===2?-6*t+2:0;
              const y=(s===0?-11+4*i:-7+4*sin(i+v+t*6))*q;
              const b=brush(d,x+shift,y,0,v*q,q);
              d.line(v*2,10*q,x+shift,y,1,5);d.line(v*2,8*q,x+shift,y,2,3);
              b.fill(2,-1,8,4,3,4,-2,6,-2,6,5,1,10);
              b.fill(3,-2,1,-2,-2,1,-2,1,4);
              b.cut(3,1,6,4,3);b.cut(4,4,-2,5,-2);d.p(x+shift-1,y-2*q,4);
            }
          }
        }
        d.oval(0,10*q,11*q,2*q,5);
        for(let i=-2;i<=2;i++)d.line(i*4*q,10*q,i*4*q+2,9*q,6);
      }
      for(let i=0;i<6;i++){
        const x=sin(i*4+1)*13,y=11-26*((t+i/6)%1);
        if(t<.75)d.ring(x,y,i%2+1,i%2+1,5);
        if(t<.94)d.p(x-1,y-1,6);
      }
    });

    define('boss',4,'만화경 날개','frost',['#1d1432','#5a3175','#aa63dc','#efadff','#fffee3','#147a88','#54ffdb'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.84){
        if(s===2){
          for(let i=0;i<5;i++){
            const x=(i-2)*5.4,y=-9+((i*13+32*t)%20);
            slash(d,x,y,.24,(i%2?8:6)*q,3*q,i%2?2:5,i%2?3:6);
            d.line(x,y,x+2,y-5,4);
          }
        }else for(const v of pair){
          const shift=s===1?8*t:0;
          const b=brush(d,v*shift,0,v*(.33-t),v*q,q);
          b.fill(1,0,3,1,-6,14,-13,11,-3,6,0,11,6,7,12,1,6);
          b.fill(2,1,-1,5,-7,13,-12,8,-3);
          b.fill(5,1,2,7,1,10,6,7,10);
          b.fill(6,2,3,7,1,5,5,7,10);
          b.cut(3,1,-4,13,-12);b.cut(4,8,-8,12,-11);
          if(s===0){
            const x=v*7*q,y=-5*q;
            d.oval(x,y,3*q,3*q,6);d.oval(x,y,2*q,2*q,0);d.p(x,y-1,4);
          }else{
            b.cut(4,2,-6,5,-4);b.cut(4,5,-4,4,-2);
            slash(d,v*(12+3*t),2,v*.56,4*q,2*q,2,3);
          }
        }
        if(s===0)slash(d,0,4*q,0,13*q,2.4*q,5,6);
      }
      dust(d,t,s,6,t);
    });

    define('boss',5,'태고의 뿌리','vine',['#181b29','#643d35','#ac6238','#f9b85e','#fff7cc','#308361','#a0ffc4'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.86){
        for(const v of pair){
          const a=brush(d,0,0,0,v*q,q);
          a.fill(1,0,-7,7,-11,5,-5,10,1,7,4,14,10,8,10,4,7,5,13,1,8,0,4);
          a.fill(2,2,-7,7,-11,3,-3,7,3,5,4,10,9,3,5);
          a.cut(3,5,-8,3,-4);a.cut(3,3,-4,5,2);
          if(s===0){
            const b=brush(d,3*v,8*q,v*(.8-2*t),v*q,q);
            b.fill(2,-1,0,4,-5,4,-17,1,-21,7,-17,8,-4,4,0);
            b.cut(3,4,-5,5,-16);b.cut(3,5,-16,2,-20);
            b.fill(5,5,-11,9,-15,7,-10);
          }else{
            a.fill(5,3,-7,6,-14,12,-11,15,-6,8,-4);
            a.fill(6,4,-8,7,-13,9,-11);a.cut(6,8,-9,13,-7);
          }
        }
        if(s===1){
          d.oval(0,-1,7*q,9*q,2);d.oval(0,-1,6*q,8*q,1);
          d.oval(0,-1,4*q,6*q,0);d.star(0,-1,4*q,6);d.p(0,-1,4);
        }else if(s===2)for(let i=-1;i<=1;i++){
          const x=i*10*q,y=i===0?-4:1+3*sin(t*9+i);
          d.line(x,-9*q,x,y,5);
          d.oval(x,y,3*q,4*q,2);d.oval(x,y,2*q,3*q,3);d.star(x,y,2*q,4);d.p(x,y+4*q,6);
        }
      }
      dust(d,t,s,6,-t,8);
    });

    define('boss',6,'흑조의 깃','wind',['#120f25','#312653','#7261a3','#d2bef7','#fff5d9','#d47540','#ffda80'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.86){
        if(s===0){
          const a=t*3.5-1.3,x=13*sin(a)*q,y=-13*cos(a)*q;
          for(let i=1;i<5;i++)d.line(0,0,11*sin(a-i*.14)*q,-11*cos(a-i*.14)*q,i<3?2:1);
          d.line(-x*.8,-y*.8,x,y,1,3);d.line(-x*.8,-y*.8,x,y,4);
          d.line(-x*.8,-y*.8,-x*.45,-y*.45,5,3);d.star(x,y,3*q,6);
        }else{
          const n=s===1?5:2;
          for(let i=0;i<n;i++){
            const a=s===1?(i-2)*(.28+t*.55):(i===0?.86:-.86);
            const b=brush(d,0,9*q,a,q,q*(s===1?1:.94));
            b.fill(1,0,4,-3,-6,-3,-13,-1,-19,3,-24,4,-16,3,-14,4,-13,2,-5);
            b.fill(2,0,0,-2,-8,0,-5,-2,-12,1,-18,3,-22,1,-9);
            b.cut(3,0,2,1,-13);b.cut(3,1,-13,3,-21);b.cut(4,1,-15,3,-21);
            b.cut(2,1,-8,4,-13);b.cut(2,1,-11,3,-15);
          }
          if(s===2)for(const v of pair)slash(d,0,0,v*.86+PI,14*q,2*q,5,6);
        }
        for(const v of pair){
          const x=v*(s===0?8:11)*q,y=(s===0?4:-2)+3*sin(7*t+v);
          d.oval(x,y,2*q,1.5*q,6);d.line(x+2,y,x+2,y-6*q,6);
          d.line(x+2,y-6*q,x+4,y-4*q,5);
        }
      }
      dust(d,t,s,6,t);
    });

    define('boss',7,'조수의 종','water',['#0b2030','#734131','#ca742e','#ffce72','#fffbd9','#126878','#67ffe1'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.86){
        const cy=(s===1?-9+18*t:0);
        if(s===0)for(let i=0;i<3;i++)d.ring(0,3+3*i,(14-2*i)*q,(6-i)*q,i===1?6:5);
        if(s===2){
          const x=round(9*q);
          d.line(-x,-8*q,x,-8*q,3,3);
          d.line(-x,-6*q,x,-6*q,2);
        }
        for(const v of s===2?pair:[0]){
          const x=v*8*q,ang=(s===0?.55*sin(9*t):s===1?t*.7:v*(.5-t));
          const b=brush(d,x,cy,ang,q*(s===2?.6:1));
          b.fill(1,-10,7,-6,0,-5,-6,-1,-9,3,-9,6,-5,7,1,10,7,3,10,-4,10);
          b.fill(2,-9,5,-5,0,-5,-5,-2,-8,3,-8,5,2,9,5);
          b.fill(3,-8,4,-4,0,-3,-5,-1,-7,-1,1,-3,4);
          b.cut(4,-3,-3,-4,0);b.cut(5,-5,-2,5,-2);b.cut(6,-5,-3,5,-3);
          b.fill(3,-10,5,10,5,8,7,-8,7);
          b.fill(5,-5,8,5,8,0,12);b.cut(6,-1,9,1,9);
          d.star(x,cy,2,4);
        }
        for(const v of pair){
          const b=brush(d,0,6*q,0,v*q,q);
          b.fill(5,0,0,9,-1,14,-9,12,0,6,3);
          b.cut(6,8,-1,14,-9);b.cut(6,6,1,12,-2);
        }
      }
      for(let i=0;i<6&&t<1;i++){
        const x=12*cos(i+3),y=10-23*((i/6+t)%1);
        if(t<.8)d.ring(x,y,1,2,5);d.p(x-1,y-1,6);
      }
    });

    define('boss',8,'백야의 수정','spark',['#0c253a','#163f72','#268ed3','#9becff','#ffffff','#155667','#3dffde'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.85){
        if(s===0){
          for(let i=-2;i<=2;i++){
            const x=i*5*q,y=10*q;
            slash(d,x,y,i*.09,(24-4*Math.abs(i))*q,3*q);
          }
          d.poly([-10*q,0,0,-5*q,10*q,0,0,6*q],0);
          d.poly([-8*q,0,0,-4*q,8*q,0,0,4*q],6);
          d.oval(0,0,2*q,4*q,1);d.star(1,-2,2,4);
        }else if(s===1){
          for(let i=0;i<4;i++){
            const a=t*4+i*PI/2,b=brush(d,0,0,a,q);
            b.fill(1,-2,0,8,-14,5,-6,0,4);
            b.fill(2,1,0,8,-14,13,-6,6,-7);
            b.cut(3,0,0,8,-14);b.cut(4,1,-2,7,-12);
          }
          d.star(0,0,6*q,6);d.star(0,0,3*q,4);
        }else{
          for(const v of pair){
            const b=brush(d,0,0,0,v*q,q);
            b.fill(2,0,14,0,-15,5,-8,3,-4,13,-1,4,3,6,8);
            b.fill(3,0,10,0,-12,3,-7,1,-2,10,-1,2,1);
            b.cut(6,4,9,12,0);b.cut(6,6,-8,12,-2);
          }
          d.star(0,0,7*q,4);
        }
      }
      dust(d,t,s,6,-t,10);
    });

    define('boss',9,'핏빛 자수','silk',['#190f21','#711a42','#e53256','#ff8692','#fff3d6','#624c89','#c8caf7'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.87){
        if(s===0){
          for(let i=0;i<8;i++){
            const a=i*PI/4+.2*t;
            d.line(0,0,15*q*cos(a),15*q*sin(a),6);
            for(let k=0;k<2;k++){
              const r=(6+6*k)*q;
              for(const v of pair)d.line(r*cos(a),r*sin(a),r*.76*cos(a+v*PI/8),r*.76*sin(a+v*PI/8),k?5:6);
            }
          }
          d.oval(0,0,4*q,6*q,1);d.oval(0,-1,3*q,4*q,2);d.star(0,0,2,4);
        }else if(s===1){
          for(let i=0;i<5;i++){
            const y=(i-2)*4*q;
            d.oval(0,y,(8-Math.abs(i)*2)*q,3*q,1);
            d.ring(0,y,(8-Math.abs(i)*2)*q,3*q,5,2);
            d.line(-6*q,y+2,6*q,y-2,6);
            d.line(-4*q,y-2,4*q,y+2,2);
          }
          for(const v of pair)d.star(v*4,v*3,2,4);
        }else for(const v of pair){
          const x=v*10*q,y=-12*q,z=v*(6-23*t);
          d.line(x,y,z,11*q,5,3);d.line(x,y,z,11*q,4);
          d.ring(x,y+1,2,3,6);d.line(x,y+1,-x,6*q,2,2);d.line(x,y+1,-x,6*q,3);
          d.line(x,6*q,v*14,2*q,2);
        }
        for(const v of pair){
          for(let i=0;i<2;i++){
            const y=3*i-4,x=(10+i*3)*q*v;
            d.line(0,y,x,y-4,1,2);d.line(x,y-4,x+v,y+6,2);d.p(x,y-4,3);
          }
        }
      }
      dust(d,t,s,3,0);
    });

    define('boss',10,'은하의 낚싯바늘','water',['#101327','#885333','#e8a444','#ffe68a','#fffde3','#01808c','#76fbe3'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.84){
        if(s===0){
          const b=brush(d,0,0,t*1.95-.86,q);
          b.fill(1,-3,-14,2,-8,4,6,9,5,12,-1,12,7,8,12,0,14,-10,7,-12,-1,-8,-7,-5,-8,-8,-2,-5,4,0,6);
          b.fill(2,-2,-13,1,-8,3,8,10,5,12,0,10,8,6,11,0,12,-8,7,-11,0,-7,-6,-9,0,-5,6,1,8);
          b.cut(3,-1,-11,2,8);b.cut(3,-8,6,0,11);b.cut(4,2,9,8,6);
          d.star(-6,-4,3,4);
        }else if(s===1){
          for(const v of pair){
            let x=0;
            for(let i=-13;i<=13;i++){
              const y=i*q,nx=8*q*v*sin(i*.28+t*5);
              d.line(x,y-1,nx,y,v===1?2:5,3);d.line(x,y-1,nx,y,v===1?3:6);
              x=nx;
            }
          }
          d.oval(0,0,4*q,4*q,1);d.star(0,0,3,4);
        }else{
          d.oval(0,-4*q,9*q,9*q,2);d.oval(0,-5*q,8*q,8*q,3);
          d.oval(3*q,-8*q,7*q,7*q,0);
          d.star(-5*q,-2*q,3,4);
        }
        if(s!==1)for(let i=0;i<3;i++){
          const y=(4+4*i)*q;
          for(let x=-12;x<12;x++)d.line(x*q,y+2*sin(x*.35+t*7),x*q+1,y+2*sin((x+1)*.35+t*7),i===1?5:6);
        }
      }
      dust(d,t,s,6,t,8);
    });

    define('boss',11,'용암 싹','fire',['#270f1c','#90242b','#ff5627','#ffbb32','#fff6b1','#413349','#9688ae'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.85){
        if(s===1){
          for(let i=0;i<7;i++){
            const a=i*tau/7+t,b=brush(d,0,0,a,q);
            b.fill(1,-2,0,-4,-7,0,-14,4,-8,2,-1);
            b.fill(2,-1,-1,-2,-7,0,-13,3,-7);
            b.cut(3,0,-3,0,-10);
          }
          d.oval(0,0,6*q,5*q,2);d.oval(0,0,4*q,3*q,3);d.star(0,0,3,4);
        }else{
          const n=s===0?2:3;
          for(let i=0;i<n;i++){
            const a=s===0?(i===0?-.5:.5):.4+i*.24;
            const b=brush(d,(i-1)*q,s===0?6*q:4*q,a,q,q*(s===0?1:1-i*.15));
            b.fill(1,-6,3,-9,-7,-5,-4,-6,-15,-2,-10,2,-22,5,-8,8,-10,6,-2,4,3);
            b.fill(2,-4,2,-7,-5,-4,-3,-5,-10,-1,-6,2,-19,4,-6,6,-8,4,2);
            b.fill(3,-3,2,-4,-6,-1,-4,1,-13,3,2);
            b.cut(4,0,1,1,-7);
          }
        }
        for(const v of pair){
          const b=brush(d,0,0,0,v*q,q);
          b.fill(5,0,11,6,4,11,3,15,8,12,12,4,12);
          b.cut(6,5,5,11,3);b.cut(2,10,4,6,9);b.cut(3,6,9,8,12);
        }
      }
      for(let i=0;i<9&&t<1;i++){
        const x=(i%2?-1:1)*(3+i)*(.6+t),y=4-18*sin(PI*(t*.83+i*.02))+i;
        d.line(x,y,x-1,y+2,i%2?2:3);d.p(x,y,4);
      }
    });

    define('boss',12,'별의 성소','star',['#171235','#603fa7','#8b7dff','#97e4ff','#fffde4','#b97448','#ffd480'],(d,t,s)=>{
      const q=bloom(t);
      if(t<.85){
        if(s===0){
          const a=t*.8-.35;
          for(let i=0;i<5;i++){
            const u=i*tau/5+a,x=13*sin(u)*q,y=-13*cos(u)*q;
            d.line(x,y,13*sin(u+2*tau/5)*q,-13*cos(u+2*tau/5)*q,5,2);
            d.line(x,y,13*sin(u+2*tau/5)*q,-13*cos(u+2*tau/5)*q,6);
            d.star(x,y,2,3);d.p(x,y,4);
          }
        }else if(s===1){
          for(let i=0;i<3;i++){
            let x=0,y=0;
            for(let k=0;k<=20;k++){
              const a=i*tau/3+t*6+k*.08,nx=13*cos(a)*q,ny=9*sin(a)*q;
              if(k)d.line(x,y,nx,ny,k>14?6:k>7?2:1,k>12?2:1);
              x=nx;y=ny;
            }
            d.star(x,y,3,4);
          }
        }else{
          for(const v of pair){
            const b=brush(d,0,0,0,v*q,q);
            b.fill(1,0,-15,12,-6,12,11,15,13,5,13,8,9,8,-4);
            b.fill(5,0,-15,12,-6,12,11,10,10,10,-5);
            b.cut(6,1,-14,11,-6);b.cut(6,10,-5,10,9);b.cut(3,8,-4,8,9);
            b.cut(6,0,12,14,12);
          }
        }
        for(let i=0;i<4;i++){
          const a=i*PI/2;
          slash(d,0,0,a,q*(i%2?7:11),3*q);
        }
        d.star(0,0,5*q,4);
      }
      dust(d,t,s,6,-t,10);
    });
  }

  // Middle court. Each family has its own impact, wind-down and three silhouettes.
  {
    const pi=Math.PI,cos=Math.cos,sin=Math.sin;
    // Local-space pen. Expand as the spell strikes, then separate the fragments.
    function pen(d,t,s){
      const n=Math.round(t*8),k=[.64,.84,1,1,.97,.82,.63,.4,.1][n];
      const map=(a,b,f)=>[a*k,b*k+f];
      const fall=n<4?0:(4-n)*1.55;
      const xy=(x,y)=>map(x,y,fall);
      const L=(x,y,X,Y,c,w=1)=>d.line(...xy(x,y),...xy(X,Y),c,Math.max(1,Math.round(k*w)));
      const P=(c,...p)=>{for(let j=0;j<p.length;j+=2)[p[j],p[j+1]]=xy(p[j],p[j+1]);d.poly(p,c)};
      const E=(x,y,a,b,c)=>d.oval(...xy(x,y),Math.max(1,k*a),Math.max(1,k*b),c);
      const R=(x,y,a,b,c,w=1)=>d.ring(...xy(x,y),k*a,k*b,c,w);
      const B=(x,y,a,c)=>d.star(...xy(x,y),Math.max(1,k*a),c);
      function arc(cx,cy,rx,ry,start,end,c,w=1){
        let x=cx+rx*cos(start),y=cy+ry*sin(start);
        for(let i=1;i<=16;i++){
          const a=start+(end-start)*i/16,X=cx+rx*cos(a),Y=cy+ry*sin(a);
          L(x,y,X,Y,c,w);x=X;y=Y;
        }
      }
      function shard(x,y,u,v,w,c=2){
        const l=Math.hypot(u,v)||1,a=v*w/l,b=-u*w/l;
        P(1,x-a,y-b,x+u,y+v,x+a,y+b,x-u*.14,y-v*.14);
        P(c,x-a,y-b,x+u,y+v,x,y);
        L(x-a*.7,y-b*.7,x+u,y+v,c===5?6:3);L(x+u*.65,y+v*.65,x+u,y+v,4);
      }
      return {n,L,P,E,R,B,arc,shard};
    }
    // Bits move ballistically; the final few frames are deliberately sparse.
    function scatter(d,t,s,kind){
      for(let i=0;i<9;i++){
        const age=t-.065*(i%3),a=i*2.4+s*1.77,r=4+age*(11+i%4);
        if(age<=.02||age>.7+(i%4)*.066)continue;
        const x=cos(a)*r, y=sin(a)*r*.76-4*age+(kind===1?age*.5:age*age*7),c=[6,3,4,5,3][i%5];
        const k=age<.64?2:1;
        if(i%4===0&&age<.63)d.star(x,y,k,c);
        else if(kind===0)d.line(x,y,x+k*cos(a),y+k*sin(a),c);
        else if(kind===1)d.oval(x,y,k-1+.5,k,c);
        else if(kind===2){d.p(x,y,c);if(k>1)d.p(x+1,y-1,3)}
        else d.rect(x,y,k,k,c);
      }
    }

    // 수문직조자 — sluice crests, crossing water threads, a draining water clock.
    define('mid',0,'물실 폭포','water',['#101f32','#104464','#158f9e','#3df8dc','#e1fff8','#9d563b','#ffcc70'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc}=pen(d,t,s);
      scatter(d,t,s,1);if(n>=7)return;
      const y=8-n*1.3;
      if(s===0){
        for(const z of [-1,1]){
          const x=z*(6+Math.min(n,4));
          L(x,-11,x,7,5,3);L(x-z,-10,x-z,6,6);
          P(5,x-3,-9,x,-14,x+3,-9,x,-6);L(x-1,-10,x,-13,6);
          P(2,0,8,2*z,-9+n,5*z,-6+n,6*z,2,13*z,4,14*z,10,7*z,7,4*z,11);
          L(3*z,-7+n,4*z,4,3,2);L(4*z,4,11*z,6,4);B(10*z,6,2,4);
        }
        L(-8,-10-n*.7,8,-10-n*.7,6,2);
        for(let i=-1;i<=1;i++)L(i*2,y-6,i*2,y,i===0?4:3);
      }else if(s===1){
        for(const z of [-1,1]){
          const a=z*1.1+t*1.4;
          for(let j=0;j<3;j++){
            let u=-14,v=-14*sin(a);
            for(let i=-12;i<=14;i+=2){
              const x=i*cos(a)-z*(j-1)*3,y=i*sin(a)+(j-1)*3+sin(i*.32+t*9)*2;
              if(i>-12)L(u,v,x,y,[2,4,3][j],j===0?3:1);
              u=x;v=y;
            }
          }
        }
        B(0,0,6,6);B(0,0,3,4);
      }else{
        R(0,10,12,4,2,2);arc(0,9,12,4,.2,2.6,3);
        for(const z of [-1,1]){
          L(-9,z*10,9,z*10,5,3);L(-8,z*10-1,8,z*10-1,6);
          L(-8,z*9,1,0,2,2);L(8,z*9,-1,0,3);
        }
        P(3,-6+n*.7,-7+n,6-n*.7,-7+n,0,-1);
        P(2,-7,8,0,7-n*1.2,7,8);L(0,-1,0,7,4);B(0,0,4,4);
      }
    });

    // 서리등대 — split prism, sweeping lens, interlocking ice teeth.
    define('mid',1,'빙정 프리즘','frost',['#131b36','#283967','#467cc6','#9fe9ff','#ffffff','#7464cf','#e9c8ff'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc,shard}=pen(d,t,s);
      scatter(d,t,s,0);if(n>=7)return;
      if(s===0){
        for(let i=-1;i<=1;i++){
          const a=-pi/2+i*(.45+t*.8);
          shard(i*3,6,15*cos(a),17*sin(a),3,i?2:5);
        }
        P(2,-7,7,0,-4,7,7);L(-5,6,0,-3,4);L(0,-3,5,6,6);B(0,4,3,4);
        L(-9,9,9,9,3,2);
      }else if(s===1){
        const a=-2.6+t*4.6;
        arc(0,0,13,10,a-1.45,a,5,3);arc(0,0,13,10,a-1,a,6);
        for(const z of [-1,1]){
          P(2,0,0,z*15*cos(a-.27),z*15*sin(a-.27),z*15*cos(a+.31),z*15*sin(a+.31));
          L(0,0,z*15*cos(a),z*15*sin(a),4,2);
          shard(z*3,6,z*6,5,2);
        }
        E(0,0,5,5,1);R(0,0,5,5,3);B(0,0,5,4);
      }else{
        for(let i=-2;i<=2;i++){
          const h=10+4*cos(n+i*1.7);
          shard(i*5,2,i*1.4,-h,3,i%2?5:2);shard(i*4,3,-i,h*.55,2);
        }
        L(-14,3,14,0,3,3);L(-13,3,13,0,4);B(10-3*n,1,3,4);
      }
    });

    // 월식나방 — waxing crescent, scales opening into wings, binary occultation.
    define('mid',2,'월식 비늘','void',['#170e31','#392965','#8654c2','#c3a0ff','#fff8db','#ce7a64','#ffcf77'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc}=pen(d,t,s);
      scatter(d,t,s,2);if(n>=7)return;
      function moon(x,y,r,z){
        for(let i=0;i<10;i++){
          const a=.25+i*.3;
          const X=x-z*r*sin(a),Y=y+r*cos(a);
          L(X,Y,X+z*4*sin(a),Y,2,3);L(X,Y,X+z*2*sin(a),Y,6,2);
          if(i<6)L(X,Y,X+z*sin(a),Y,4);
        }
        B(x-z*r,y-r*.25,3,4);
      }
      if(s===0){moon(2+n*.7,-1,13,1);moon(2+n*.7,2,6,-1);B(5,-5,4,6)}
      if(s===1){
        for(const z of [-1,1]){
          const up=-12+Math.abs(n-2)*2;
          P(1,0,1,z*7,up+3,z*15,up,z*13,-1,z*7,3,z*12,6,z*8,11,z*2,7);
          P(2,z,1,z*8,up+5,z*14,up+1,z*10,-1,z*6,2);
          L(z*2,1,z*14,up+1,3);L(z*4,5,z*8,9,3,2);
          E(z*9,-3,3,3,1);B(z*9,-3,2,6);B(z*7,5,2,4);
          L(0,-3,z*4,-8,6);
        }
        L(0,-3,0,7,6,2);B(0,0,3,4);
      }
      if(s===2){
        const x=9-n*1.6;
        E(-x,-2,8,8,5);R(-x,-2,8,8,6);E(x,1,9,9,1);R(x,1,9,9,3);
        arc(x,1,9,9,pi*.63,pi*1.45,4,2);B(0,-7,4,6);
        arc(0,0,14,5,.4+n*.6,4.6+n*.6,3);B(14*cos(.4+n*.6),5*sin(.4+n*.6),2,4);
      }
    });

    // 회전초 사제 — joined sickles, rolling briar and the broken solar corona.
    define('mid',3,'윤회 일륜','gold',['#2a1722','#793426','#d87e22','#ffcc43','#fff7ad','#80452a','#e7ab72'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc,shard}=pen(d,t,s);
      scatter(d,t,s,0);if(n>=7)return;
      const spin=t*4.5;
      if(s===0){
        for(let i=0;i<4;i++){
          const a=spin+i*pi*.5;
          arc(0,0,11,11,a-.9,a,2,4);arc(0,0,13,13,a-.66,a,3);
          L(0,0,11*cos(a),11*sin(a),3,2);L(8*cos(a),8*sin(a),12*cos(a),12*sin(a),4);
        }
        B(0,0,6,4);E(0,0,2,2,2);
      }else if(s===1){
        for(let i=0;i<9;i++){
          const a=spin+i*pi*2/9;
          L(9*cos(a),9*sin(a),9*cos(a+2.15),9*sin(a+2.15),i%2?2:5,3);
          L(9*cos(a),9*sin(a),9*cos(a+2.15),9*sin(a+2.15),i%2?3:6);
          shard(8*cos(a),8*sin(a),6*cos(a+.55),6*sin(a+.55),2);
        }
        B(-3,-2,3,4);
      }else{
        for(let i=0;i<12;i++){
          const a=spin*.24+i*pi/6,r=i%3===0?8:4;
          shard(7*cos(a),7*sin(a),r*cos(a),r*sin(a),2);
        }
        E(0,0,7,7,2);E(-1,-1,5,5,3);B(-1,-1,6,4);
        for(const z of [-1,1])arc(-z*4,1,10,9,pi*.6*z,pi*1.45*z,6);
      }
    });

    // 자개잠수종 — an iridescent shell, diving dome and tidal jaws.
    define('mid',4,'진주 파도','water',['#170f31','#45335e','#b76fa8','#f5bcd4','#fff6cf','#277790','#7df1ed'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc}=pen(d,t,s);
      scatter(d,t,s,1);if(n>=7)return;
      function pearl(x,y,r){
        E(x,y,r+1,r+1,1);E(x,y,r,r,2);E(x,y-1,r-1,r-1,3);
        E(x-1,y-1,r-2,r-2,4);B(x-r*.5,y-r*.5,2,4);
      }
      if(s===0){
        for(let i=-3;i<=3;i++){
          const a=i*.325,x=14*sin(a),y=2-12*cos(a);
          L(0,7,x,y,1,6);E(x,y,3,3,2);L(0,7,x,y,2,4);L(0,7,x-1,y-1,3);L(x-1,y-2,x+1,y-2,4);
        }
        arc(0,3,14,6,0,pi,5,3);arc(0,3,14,6,0,pi,6);
        pearl(0,4-n,5);
      }else if(s===1){
        R(0,6,10+n,3+n*.7,6);
        P(1,-11,6,-8,0,-7,-7,0,-10,7,-7,8,0,11,6);
        arc(0,-1,8,8,pi,pi*2,2,3);arc(0,-1,8,8,pi,pi*1.66,3);
        pearl(0,-1,4);R(0,5,10,3,2,2);L(-9,4,9,4,3);
        B(0,7,3,6);R(0,-11,2,2,4);
      }else{
        const g=Math.abs(2-n)*1.25;
        for(const z of [-1,1]){
          const x=z*(7+g);
          arc(x,0,6,11,z>0?-1.6:1.55,z>0?1.6:4.72,2,4);
          for(let i=-1;i<=1;i++){
            P(3,x,i*6-4,x-z*5,i*6,x,i*6+4,x+z*4,i*6);L(x-z*4,i*6,x+z*3,i*6,4);
          }
        }
        L(0,-11,0,11,6);pearl(0,0,4);
      }
    });

    // 유리온상 — mirrored buds, a faceted colonnade and splintering glass.
    define('mid',5,'수정 꽃눈','petal',['#201534','#702e6d','#cc478d','#ffabc4','#fffbeb','#38716d','#b4efbc'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc,shard}=pen(d,t,s);
      scatter(d,t,s,2);if(n>=7)return;
      if(s===0){
        for(const z of [-1,1]){
          const x=z*(4+Math.min(n,4)),y=z*2;
          L(0,11,x,y+1,5,3);L(0,11,x,y+1,6);
          P(5,x,y+6,x+6*z,y+2,x+7*z,y-2,x+2*z,y);L(x,y+5,x+6*z,y-1,6);
          shard(x,y+2,z,-12,4);shard(x,y+2,-z*5,-7,2);B(x,y-5,2,4);
        }
        L(0,-11,0,6,4);
      }else if(s===1){
        for(let i=-1;i<=1;i++){
          const x=8*i,h=13-Math.abs(i)*5;
          P(5,x-3,9,x-3,1-h,x,-h-3,x+3,1-h,x+3,9,x,12);
          P(2,x,9,x,1-h,x+3,2-h,x+3,7);
          L(x-2,8,x-2,2-h,6);L(x-2,1-h,x,-h-2,4);
          L(x,-h+3,x,7,3);L(x-3,6-n,x+3,1-n,4);
        }
        for(const z of [-1,1])shard(z*9,10,z*6,-8,2);
      }else{
        for(let i=0;i<7;i++){
          const a=pi*2*i/7+t*2,r=3+n*.7,l=6+i%3*1.4;
          shard(r*cos(a),r*sin(a),l*cos(a+.25),l*sin(a+.25),3,i%3?2:5);
        }
        B(0,0,8,3);B(0,0,4,4);
      }
    });

    // 용광로지기 — hot tongs clap shut; molten channels split into a fan.
    define('mid',6,'주홍 쇳물','fire',['#251227','#702638','#dc421b','#ff9b26','#fff9ad','#91463d','#ffd265'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc}=pen(d,t,s);
      scatter(d,t,s,0);if(n>=7)return;
      function flame(x,y,w,h,lean){
        P(2,x-w,y-1,x-w*.7,y-h*.65,x-w*.3,y-h*.5,x+lean,y-h,x+w*.4,y-h*.25,x+w,y-h*.6,x+w,y,x,y+3);
        P(3,x-w*.6,y,x+lean*.5,y-h*.72,x+1,y-h*.28,x+w*.7,y-h*.38,x+w*.5,y+1,x,y+2);
        L(x,y,x+lean*.25,y-h*.38,4,2);
      }
      if(s===0){
        const g=Math.abs(n-2)*1.5;
        flame(0,3,5,16,2*cos(n));
        for(const z of [-1,1]){
          const x=z*(8+g);
          L(-8*z,12,x,-1,5,4);L(-8*z,11,x,-2,6);
          L(x,-1,x,-8,2,4);L(x,-8,x-5*z,-5,3,3);L(x-z,-7,x-5*z,-4,4);
        }
        E(0,5,3,3,1);E(0,5,2,2,3);B(0,0,3,4);
      }else if(s===1){
        for(const z of [-1,1]){
          L(-11,z*5,12,z*5,5,6);L(-14,z*5,14,z*5,2,4);
          for(let i=-12;i<12;i+=6)L(i,z*5+cos(n+i)*2,i+5,z*5-sin(n+i)*2,3,2);
          flame(z*7,z*5,4,7+sin(n+z)*2,z*3);
        }
        B(0,4,3,4);B(-6,-6,2,4);
      }else{
        for(let i=-1;i<=1;i++)flame(i*8,6+2*Math.abs(i),5,18-4*Math.abs(i)+2*cos(i*2+n),4*i+1);
        arc(0,6,13,5,0,pi,2,3);arc(0,6,13,5,.2,2.9,3);
      }
    });

    // 형광포자군 — mushrooms grow, linked spores travel, and gills open below.
    define('mid',7,'인광 균사','vine',['#161b39','#403473','#776ad5','#b4aaff','#f5ffdc','#149480','#70ffbd'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc}=pen(d,t,s);
      scatter(d,t,s,1);if(n>=7)return;
      function cap(x,y,w,h){
        L(x,y,x-2,y+h,5,3);L(x,y,x-2,y+h,6);
        E(x,y,w,2,1);arc(x,y,w-1,2,.2,2.9,6);
        for(let i=0;i<w*.72;i++)L(x-w+i*.7,y-i,x+w-i*.7,y-i,i>w*.47?3:2);
        L(x-w*.8,y,x+w*.8,y,3);
        E(x-w*.35,y-2,1,1,6);B(x+1,y-w*.43,2,4);d.p(x+4,y+3,6);
      }
      if(s===0){
        for(const z of [-1,1])cap(9*z,4+2*z,5,6);
        cap(0,-3-.65*n,9,14);E(0,9,5,2,5);B(0,7,3,6);
      }else if(s===1){
        for(let i=-1;i<=1;i++){
          const x=i*10,y=4*sin(n*.92+i*2);
          if(i<1){L(x,y,x+10,4*sin(n*.92+(i+1)*2),5,3);L(x,y,x+10,4*sin(n*.92+(i+1)*2),6)}
        }
        for(let i=-1;i<=1;i++){
          const x=i*10,y=4*sin(n*.92+i*2);
          E(x,y,5,5,1);R(x,y,5,5,3);E(x-1,y-1,3,3,5);B(x-1,y-1,2,6);B(x+2,y-3,1,4);
        }
      }else{
        cap(1,-3,12,12);
        for(let i=-2;i<=2;i++){
          const x=i*4,y=5+3*cos(i+n*.72);
          L(x,-1,x+1,y,5);B(x+1,y,2,6);
        }
        arc(0,6,15,6,n*.65,n*.65+5.4,6);B(15*cos(n*.65),6+6*sin(n*.65),2,4);
      }
    });

    // 침묵의 종탑 — mute chime, pendulum weights, and a lengthening tower shadow.
    define('mid',8,'무음 편종','gold',['#21182f','#673f39','#ba713a','#ffbc5b','#fff5b4','#493d75','#bf93ef'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc}=pen(d,t,s);
      scatter(d,t,s,3);if(n>=7)return;
      if(s===0){
        R(0,7,10+n,3+n*.7,6);R(0,6,11,4,5);
        E(sin(2*t*pi)*5,7,3,3,3);L(0,0,sin(2*t*pi)*5,7,2);
        P(1,-11,5,-7,0,-6,-7,0,-10,6,-7,7,0,11,5);
        P(2,-9,4,-6,0,-5,-6,0,-9,4,-6,3,0,6,4);
        L(-4,0,-3,-6,3,2);L(-8,3,8,3,3);L(-11,5,11,5,4);
        R(0,-11,2,2,3);B(-4,-5,3,4);
      }else if(s===1){
        for(const z of [-1,1]){
          const x=z*(8+cos(n*1.2)*3);
          L(z*3,-13,x,2,2,2);
          for(let i=0;i<3;i++)E(z*3+(x-z*3)*i/3,-12+i*4,1,1,3);
          P(5,x-5,5,x,0,x+5,5,x,12);P(2,x-4,5,x,1,x,10);
          L(x-4,5,x,1,4);L(x+4,5,x,10,6);B(x,5,2,3);
        }
        L(-10,-13,10,-13,3,2);
      }else{
        P(5,-14,11,0,-5,14,11,5,10,2,14,-9,10);
        for(const z of [-1,1]){
          L(z*5,8,z*5,-5,5,4);L(z*5,5,z*5,-5,6);
          L(z*6,-3,z*14,-3+n,3,2);B(z*13,-3+n,3,4);
        }
        P(2,-9,-5,0,-14,9,-5);P(3,-7,-6,0,-13,-1,-6);
        L(-9,-5,9,-5,4);L(0,-3,0,9,3,2);B(0,1,4,4);
      }
    });

    // 철쭉가면 — antler buds open, heartwood splits, the porcelain face parts.
    define('mid',9,'철쭉 뿔','thorn',['#27101f','#722642','#df4769','#ff9a93','#fff3d2','#8f5439','#ffc584'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc,shard}=pen(d,t,s);
      scatter(d,t,s,2);if(n>=7)return;
      function flower(x,y,r){
        for(let k=0;k<5;k++){
          const a=k*pi*2/5+n*.13;E(x+r*cos(a),y+r*sin(a),r*.75,r*.75,k%2?3:2);
        }
        B(x,y,r,4);
      }
      if(s===0){
        for(const z of [-1,1]){
          const x=z*(10+n*.6);
          L(0,9,z*7,0,5,4);L(z*7,0,x,-11,5,3);L(z*5,1,z*13,-3,6,2);
          L(0,8,z*7,-1,6);L(z*8,-3,z*5,-10,6);
          flower(x,-9,2.6);flower(z*12,-2,1.6);
        }
        shard(0,9,0,-19,3);B(0,-4,3,4);
      }else if(s===1){
        for(let k=0;k<3;k++){
          const r=5+4*k+n*.3;
          arc(0,1,r,r*.7,t*5+k*2,t*5+k*2+5.35,k%2?5:2,3);
          arc(0,0,r,r*.7,t*5+k*2,t*5+k*2+4.6,k%2?6:3);
        }
        flower(0,0,3);flower(10*cos(n),7*sin(n),1.8);
      }else{
        for(const z of [-1,1]){
          const x=z*(1+Math.pow(n,1.5)*.4);
          P(z>0?5:3,x,-8,x+z*10,-11,x+z*9,0,x+z*6,6,x,11);
          P(z>0?1:6,x,-5,x+z*6,-8,x+z*4,4,x,9);
          L(x+z*2,-2,x+z*7,-4,0,3);L(x+z*2,-2,x+z*6,-3,4);
          flower(x+z*8,4,2);
        }
        B(0,-9,4,4);
      }
    });

    // 매듭가오리 — figure-eight tail, undulating fins, cresting waves.
    define('mid',10,'비취 너울','silk',['#101c32','#12435c','#0e959a','#39efcb','#d9fff0','#9c6836','#ffdb7f'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc}=pen(d,t,s);
      scatter(d,t,s,1);if(n>=7)return;
      if(s===0){
        for(const [w,c] of [[5,1],[3,2],[1,3]]){
          let x=0,y=0;
          for(let i=1;i<=42;i++){
            const a=i*pi/21,X=13*sin(a),Y=7*sin(a*2)+sin(a)*5*cos(t*6);
            L(x,y,X,Y,c,w);x=X;y=Y;
          }
        }
        L(0,2,-4,12,6,2);L(-4,12,2,9,3);B(0,0,5,4);
      }else if(s===1){
        const up=-5-9*sin(pi*t);
        for(const z of [-1,1]){
          P(1,z,0,15*z,up,13*z,3,7*z,8,z,5);
          P(2,z,-3,15*z,up,10*z,1,z,4);
          L(z,-3,14*z,up+1,3,2);L(4*z,3,10*z,0,6);
          L(z*3,6,z*8,10,3);B(z*8,0,2,4);
        }
        P(3,-4,3,0,-9,4,3,0,10);B(0,-3,3,4);
        L(0,7,4*cos(t*10),14,6);
      }else{
        for(let i=-1;i<=1;i++){
          const x=8*i,y=3*sin(n+i*1.6);
          P(2,x-7,y+8,x-3,y-3,x+1,y-7,x+6,y-6,x+2,y-3,x+1,y+3,x+5,y+8);
          arc(x+2,y-2,5,5,pi*.92,pi*1.87,3,2);
          L(x-5,y+5,x-2,y-2,3);B(x+4,y-6,2,4);
        }
        L(-11,8,12,8,6);
      }
    });

    // 백야의 눈 — radiant cross, fractured gaze and a quick lid snap.
    define('mid',11,'백야 홍채','star',['#1a1332','#452e69','#9655db','#e0aeff','#fffdeb','#bf8956','#ffda98'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc,shard}=pen(d,t,s);
      scatter(d,t,s,3);if(n>=7)return;
      if(s===0){
        for(const x of [-1,1])for(const y of [-1,1]){
          shard(x*3,y*3,x*9,y*9,3,5);B(x*10,y*10,2,4);
        }
        B(0,0,15,6);B(0,0,10,4);
      }else if(s===1){
        for(const z of [-1,1]){
          P(2,z*3,1,z*9,-4,z*14,-12,z*13,-2,z*6,4);
          L(z*3,1,z*10,-3,3,2);L(z*10,-3,z*14,-12,4);
          L(z*7,-1,z*12,6,6);L(z*12,6,z*15,7,4);
        }
        L(-4,14,3,-14,4,2);B(2,-10,3,4);
      }else{
        const a=t*4;
        for(let i=0;i<8;i++){
          const x=cos(a+i*pi*.25),y=sin(a+i*pi*.25);
          shard(13*x,13*y,-5*x,-5*y,2,5);
        }
        R(0,0,10,10,2);
      }
      const h=s===2?Math.max(2,10-n):5;
      P(1,-11,0,-5,-h,5,-h,11,0,5,h,-5,h);
      P(4,-9,0,-4,1-h,4,1-h,9,0,4,h-1,-4,h-1);
      E(0,0,Math.min(h,5),h,2);E(0,0,s===2?Math.max(1,4-n):2,h-1,0);B(-2,-2,2,4);
    });

    // 심해우물 — an anchor descends through a vortex, opening a deep fissure.
    define('mid',12,'남빛 해구','water',['#0e1539','#243168','#2f65bd','#72c6ff','#e1faff','#5749ae','#b699ff'],(d,t,s)=>{
      const {n,L,P,E,R,B,arc,shard}=pen(d,t,s);
      scatter(d,t,s,1);if(n>=7)return;
      if(s===0){
        const y=n*1.6-5;
        R(0,8,13,4,2);R(0,9,10,3,3);
        L(0,-9+y,0,8+y,5,5);L(-1,-8+y,-1,7+y,3);
        R(0,-10+y,3,3,6,2);L(-6,-5+y,6,-5+y,4,2);
        for(const z of [-1,1]){
          L(0,8+y,10*z,2+y,2,4);L(0,7+y,10*z,1+y,3);
          P(6,6*z,2+y,12*z,-4+y,11*z,4+y);L(11*z,-3+y,8*z,1+y,4);
        }
      }else if(s===1){
        E(0,0,7,7,0);
        for(let i=0;i<3;i++){
          const a=i*2*pi/3+7*t;
          for(const [w,c] of [[5,1],[3,i%2?5:2],[1,i%2?6:3]]){
            for(let j=0;j<18;j++){
              const b=a+j*.19,r=14-j*.545;
              L(r*cos(b),r*sin(b)*.81,(r-.545)*cos(b+.19),(r-.545)*sin(b+.19)*.81,c,w);
            }
          }
          B(13*cos(a),10*sin(a),2,4);
        }
      }else{
        const g=3+Math.min(n,4);
        for(const z of [-1,1]){
          P(1,z*g,-14,z*(g-1),-6,z*(g+3),0,z*(g-2),6,z*g,14,z*14,6,z*13,-7);
          L(z*g,-13,z*(g-1),-6,3,2);L(z*(g-1),-6,z*(g+3),0,6,2);
          L(z*(g+3),0,z*(g-2),6,3,2);L(z*(g-2),6,z*g,14,4);
          shard(z*10,4,z*4,-10,2);B(z*(g-2),6,2,4);
        }
      }
    });
  }

  // Miniature apparitions. Local coordinates follow each blossom, antler or plume.
  {
    const pi=Math.PI, sin=Math.sin, cos=Math.cos, sides=[-1,1];
    function life(t){return [.54,.84,1,1,.95,.78,.51,.26,0][Math.round(t*8)]}
    function pen(d,X=0,Y=0,k=1,flip=1,a=0){
      const cx=k*cos(a),cy=k*sin(a);
      const xy=(x,y)=>[X+x*flip*cx-y*cy,Y+x*flip*cy+y*cx];
      return {
        dot:(x,y,c)=>d.p(...xy(x,y),c),
        gem:(x,y,r,c)=>d.star(...xy(x,y),Math.max(1,r*k),c),
        orb:(x,y,w,h,c)=>d.oval(...xy(x,y),Math.max(1,w*k),Math.max(1,h*k),c),
        seg:(x,y,u,v,c,w=1)=>d.line(...xy(x,y),...xy(u,v),c,Math.max(1,w*k)),
        fill:(c,...v)=>{const p=[];for(let i=0;i<v.length;i+=2)p.push(...xy(v[i],v[i+1]));d.poly(p,c)}
      };
    }
    function scatter(d,t,s,n,style,c=3){
      for(let i=0;i<n;i++){
        const u=t+.055*(i%4),a=i*2.4+s*.75+t*.65;
        if(u>=1)continue;
        const k=7+11*u-(i%3), x=k*cos(a),y=k*sin(a)*.75+10*u*(u-.84);
        const p=pen(d,x,y,1.15-u*.68,1,a+t*4);
        if(style===0)p.gem(0,0,(i%3===0?2.5:1),i%2?4:c);
        if(style===1){p.fill(i%2?5:2,-2,0,0,-1,3,0,0,1);p.seg(-1,0,1,0,i%2?6:c)}
        if(style===2){p.orb(0,0,1.5,1.5,i%2?2:5);p.dot(-1,-1,i%2?c:6)}
      }
    }
    function leaf(p,x,y,u,v,w,c,h){
      const L=Math.hypot(u-x,v-y)||1,dx=(v-y)*w/L,dy=(x-u)*w/L;
      const m=x*.55+u*.45,n=y*.55+v*.45;
      p.fill(c,x,y,m+dx,n+dy,u,v,m-dx,n-dy);
      p.fill(h,x,y,m+dx,n+dy,u,v);
      p.seg(x,y,m,n,4);
    }
    define('mini',0,'보랏빛 종화','petal',['#211731','#3c2869','#7152bb','#d2a8ff','#fff7cc','#b56826','#ffc453'],(d,t,s)=>{
      const k=life(t);
      if(t<.75)for(const e of sides){
        const v=10+6*t;
        d.line(e*v,1,e*(v-2),5,6);
        d.line(e*v,-3,e*v,1,3);
      }
      if(k){
        const angle=s===0?.32*sin(9*t):0;
        for(const e of sides){
          const f=s===1?3+7*t:0;
          const p=pen(d,f*e,2-5*t,k,e,angle+e*f*.08);
          if(s===2){
            for(let i=0;i<3;i++)leaf(p,0,4,5+i*4,-13+i*7,3.6,i===1?2:1,i===1?3:2);
            leaf(p,0,5,11,10,3,2,3);
          }
          p.fill(1,0,-9,4,-8,7,-4,8,3,11,7,5,8,0,7);
          p.fill(2,0,-8,4,-7,6,-3,6,2,9,6,5,5,0,6);
          p.fill(3,0,-8,2,-6,3,-1,1,4,0,5);
          p.seg(0,-9,4,-8,6);p.seg(0,-7,3,-6,5);
          p.seg(0,6,9,6,6,2);p.seg(1,6,5,6,4);
          p.seg(0,8,7,8,5);
          p.fill(6,0,-8,0,-13,4,-11,2,-8);
          p.dot(1,-11,4);
          if(s===1)p.seg(1,-4,4,0,4);
        }
        const b=pen(d,-9*angle,2-5*t,k);
        b.orb(0,10,2.6,2.5,5);b.orb(-.5,9,1.5,1,6);b.dot(-1,9,4);
      }
      scatter(d,t,s,6,s===2?1:0,6);
    });
    define('mini',1,'유리 날개편','silk',['#101c42','#19397a','#168ac2','#5df6f2','#eefffe','#ac65d0','#ffc1ec'],(d,t,s)=>{
      const k=life(t);
      if(k)for(const e of sides){
        const p=pen(d,0,-3*t,k,e,e*(s===2?.14*cos(11*t):.45*sin(10*t)));
        if(s!==1){
          p.fill(1,0,3,2,-4,7,-9,15,-12,13,-4,9,1,12,5,5,12,2,9);
          p.fill(2,1,2,4,-6,13,-10,10,-3,6,1);
          p.fill(3,3,-2,6,-7,13,-10,9,-6);
          p.seg(1,3,11,-7,1);p.seg(1,3,11,-1,3);
          p.fill(s===2?5:2,1,4,9,2,8,7,4,10);
          p.seg(4,8,8,4,s===2?6:4);p.gem(8,-6,2,4);
          if(s===2){p.seg(3,3,9,3,6);p.seg(6,10,11,11,6)}
        }else{
          for(let i=0;i<3;i++){
            const g=pen(d,e*(2+i*4),6-(i%2)*9-9*t,k,e,e*(i*.4-.45+t));
            leaf(g,0,5,0,-9,3,i===1?5:2,i===1?6:3);
            g.dot(0,-6,4);
          }
        }
        p.seg(0,-3,0,6,3,2);p.seg(0,-3,3,-8,6);
      }
      scatter(d,t,s,10,s===1?1:0);
    });
    define('mini',2,'밀랍 성화','fire',['#3c1729','#9d2738','#f25127','#ffb531','#fffbd0','#a87387','#ffe1b0'],(d,t,s)=>{
      const k=life(t);
      if(k)for(const i of (s===1?[0]:[-1,1,0])){
        const c=i===0,h=c?1:.66;
        const p=pen(d,i*(s===2?9:8),c?0:3+2*sin(t*9),k*h,1,i*(s===2?-.65*t:0));
        if(s!==2){
          p.fill(5,-4,-2,4,-2,4,8,6,11,-6,11,-4,8);
          p.fill(6,-4,-2,2,-2,2,9,4,10,-4,10);
          p.seg(-3,0,-3,8,4);p.seg(1,3,1,7,5);
          p.orb(0,-2,4,1,4);p.seg(0,-2,0,-5,0);
          if(s===1){
            p.orb(0,10,13,2,5);p.orb(-1,9,12,2,6);
            for(const e of sides){
              p.fill(6,4*e,9,8*e,2,10*e,7,14*e,5,12*e,10);
              p.seg(5*e,8,8*e,3,4);p.orb(11*e,1-8*t,1.3,2,4);
            }
            p.seg(2,0,3,3+8*t,4,2);
            p.orb(3,4+8*t,1,2,4);
          }
        }
        const q=s===2?6:0,a=3*sin(18*t+i*3);
        p.fill(1,0,-2+q,-5,-5+q,-4,-12,0,-9,a,-15,4,-9,5,-4+q,2,-2+q);
        p.fill(2,-3,-4+q,-3,-10,0,-7,a,-13,3,-7,3,-4+q,0,-1+q);
        p.fill(3,0,-2+q,-3,-5+q,0,-10,3,-5+q);
        p.fill(4,0,-2+q,-1,-5+q,0,-7,1,-4+q);
        if(s===2){p.seg(-3,7,-5,10,2,2);p.seg(0,8,0,12,3);p.gem(2,3,2,4)}
      }
      scatter(d,t,s,9,0);
    });
    define('mini',3,'사슴뿔 새순','vine',['#192617','#674127','#b77945','#fbdc8a','#fffacf','#478547','#b5fc70'],(d,t,s)=>{
      const k=life(t);
      if(k)for(const e of sides){
        const p=pen(d,0,3-5*t,k,e,e*(s===1?-.8:s===2?-.26:.17-.35*t));
        const branches=[[0,10,5,5,4],[4,6,11,0,4],[11,0,11,-10,3],[11,-5,14,-8,2],[7,3,6,-6,3],[6,-4,3,-9,2],[10,-3,8,-6,1]];
        for(const [x,y,u,v,w] of branches)p.seg(x,y,u,v,1,w+1);
        for(const [x,y,u,v,w] of branches){p.seg(x,y,u,v,2,w);p.seg(x-1,y,u-1,v,3)}
        p.seg(11,-9,11,-13,4);p.seg(6,-6,5,-10,4);
        leaf(p,5,8,14,5,2.5,5,6);leaf(p,3,8,2,1,2,5,6);
        if(s===2){
          for(let i=0;i<3;i++)leaf(p,2+4*i,11,5+4*i,-1+2*i,3,5,6);
          p.seg(0,8,13,8,5,2);
        }
        if(s===1)leaf(p,7,3,10,10,2.6,5,6);
        p.gem(10,0,2,4);
      }
      scatter(d,t,s,8,1);
    });
    define('mini',4,'점박이 포자갓','void',['#30182e','#632142','#bb3157','#ff8a85','#fff3ba','#608443','#d5f36e'],(d,t,s)=>{
      const k=life(t);
      if(k)for(const i of (s===0?[-1,1,0]:[0])){
        const p=pen(d,i*9,i?4:2-4*t,k*(i?.49:s===0?.8:1),1,s===2?.8*sin(t*5):i*.28);
        if(s!==2){
          p.fill(5,-2,-2,3,-2,4,7,7,10,-6,10,-2,5);
          p.fill(6,-2,-2,1,-2,1,6,-2,9,-5,9);
          p.seg(-1,3,-2,7,4);leaf(p,2,9,8,5,2,5,6);
        }
        p.fill(1,-14,0,-9,-7,-4,-10,4,-10,10,-7,14,0,11,3,4,4,-7,4,-12,2);
        for(let n=-10;n<=10;n+=3)p.seg(n,0,n*.6,3,3);
        p.fill(2,-13,0,-7,-7,-1,-10,6,-8,11,-4,13,0);
        p.fill(3,-12,-1,-5,-8,3,-8,-2,-6,-6,-1);
        p.seg(-12,0,12,0,4);
        for(const [x,y,w] of [[-7,-4,2],[0,-7,2],[6,-3,2],[-2,-2,1]])p.orb(x,y,w,1,4);
        if(s===2){
          p.seg(-9,5,2,6,3);p.seg(2,6,10,4,4);
          p.orb(2,8,1.4,1.6,6);
        }
      }
      scatter(d,t,s,s===0?13:6,2);
    });
    define('mini',5,'홍련 물보라','water',['#202043','#6d244e','#d64475','#ffa6c8','#fff5dc','#277caa','#72f1fa'],(d,t,s)=>{
      const k=life(t);
      if(k){
        const a=pen(d,0,-4,k);
        if(s===2){
          a.fill(3,-1,-9,3,-9,-2,-6,-4,0,-1,4,4,5,9,2,7,6,2,9,-4,8,-9,3,-9,-3,-6,-7);
          a.seg(-8,-2,-5,-7,4,2);a.seg(-8,1,-5,5,4,2);
          a.gem(3,-3,4,4);
        }
        for(const e of sides){
          const p=pen(d,0,4,k,e);
          const h=s===1?7+3*e*sin(t*8):0;
          p.fill(5,0,3,6,0,11,-4-h,15,-3-h,11,-1-h,11,3,7,6,0,5);
          p.seg(4,2,11,-4-h,6,2);p.seg(11,-4-h,14,-3-h,4);
          p.seg(8,7,13,5,6);
        }
        const n=s===0?3:2;
        for(let i=n;i>=0;i--)for(const e of i?sides:[1]){
          const p=pen(d,0,5,k*(s===0?1:.61),1,e*i*(.34+.43*t));
          leaf(p,0,2,0,-15+(i>1?2:0),4.3,1,2);
          p.seg(-2,-9,0,-14+(i>1?2:0),3,2);
          p.dot(-1,-9,4);
        }
        d.oval(0,6,4*k,2*k,3);d.line(-2,5,2,5,4);
      }
      scatter(d,t,s,6,s===0?1:2,6);
    });
    define('mini',6,'흑갑 가시턱','thorn',['#130f29','#711939','#cf3146','#ff805f','#fff2c2','#404079','#aa9ae7'],(d,t,s)=>{
      const k=life(t);
      if(k)for(const e of sides){
        const p=pen(d,(s===0?3-10*t:0)*e,0,k,e,s===2?pi/2:0);
        if(s===1){
          for(const j of [2,1,0]){
            const x=2+j*5,y=-14+j*6;
            p.fill(1,x-4,9,x-2,-2,x+1,y,x+2,1,x+4,7,x,11);
            p.fill(2,x-3,6,x+1,y,x,4);
            p.seg(x-1,2,x+1,y,3);p.dot(x+1,y,4);
            p.fill(5,x-3,8,x,4,x+3,6,x,10);p.dot(x,6,6);
          }
        }else{
          p.fill(5,11,0,15,6,12,13,7,9,5,5);
          p.seg(7,7,13,5,6);p.seg(11,10,13,8,6);
          p.fill(1,13,6,15,-3,11,-10,2,-13,7,-8,6,-5,10,-5,10,1,7,3,1,-2,3,5,9,9);
          p.fill(2,13,4,13,-3,10,-9,4,-12,9,-8,11,-3,9,6,3,2,8,8);
          p.seg(5,-11,12,-7,3,2);p.seg(11,-8,13,-2,3);
          p.seg(3,-12,7,-10,4);p.gem(10,5,2,4);
          if(s===2){p.fill(6,9,0,2,-4,6,1);p.fill(4,8,-6,1,-8,6,-4)}
        }
      }
      scatter(d,t,s,7,1);
    });
    define('mini',7,'황혼의 해침','gold',['#341b24','#793421','#cb7029','#ffd54e','#fffce2','#50408c','#ccaff5'],(d,t,s)=>{
      const k=life(t);
      if(k){
        const a=t*3.8;
        const p=pen(d,0,0,k);
        for(let i=0;i<12;i++){
          const b=i*pi/6+a*.32;
          if(s===2&&sin(b)>.23)continue;
          const q=pen(d,0,0,k,1,b);
          const l=i%2?10:14;
          q.fill(2,6,-2,l,0,6,2);q.fill(3,6,-2,l,0,7,0);
        }
        p.orb(0,0,8,8,1);p.orb(0,0,7,7,3);p.orb(0,0,5,5,s===2?2:5);
        if(s===2){
          p.fill(1,-15,2,15,2,11,4,-10,4);
          p.seg(-8,6,9,6,3);p.seg(-4,9,5,9,2);
          p.seg(-12,1,13,1,4);
        }else{
          for(let i=0;i<4;i++)pen(d,0,0,k,1,i*pi/2).seg(5,0,s===1?15:8,0,4,2);
          const q=pen(d,0,0,k,1,s===1?-pi/2:a-2.7);
          q.fill(5,-12,0,0,-3,0,3);q.seg(-12,0,-2,0,6);
          q.fill(4,0,-2,14,0,0,2);q.seg(2,1,10,0,3);
          p.orb(0,0,2,2,1);p.gem(0,0,2,4);
        }
      }
      scatter(d,t,s,6,0);
    });
    define('mini',8,'고사리 말림','vine',['#101837','#214863','#118a86','#55ffcb','#eeffe3','#774098','#ebb4fc'],(d,t,s)=>{
      const k=life(t);
      if(k)for(const e of sides){
        const p=pen(d,0,2-4*t,k,e,s===2?-pi/2:s===1?.38*e:0);
        if(s===1){
          p.seg(0,9,11,-10,1,4);p.seg(0,9,11,-10,3);
          for(let j=0;j<4;j++){
            const x=2+2*j,y=6-4*j;
            leaf(p,x,y,x+6,y-1,2,2,3);
            leaf(p,x,y,x-1,y-6,2,2,3);
          }
        }else{
          const a0=t*1.8-.5;
          p.fill(1,-2,12,5,4,12,-7,14,-3,10,8,6,11);
          p.fill(2,0,11,10,-3,9,5,6,8);
          let x=10,y=3;
          for(let i=0;i<18;i++){
            const r=6-i*.28,a=1.2-i*.43+a0;
            const u=8+cos(a)*r,v=-5+sin(a)*r;
            p.seg(x,y,u,v,i<13?2:3,i<9?5:3);
            p.dot(u+1,v,3);
            if(i===8){p.seg(u,v-1,u-3,v+1,3);p.dot(u+1,v-1,4)}
            x=u;y=v;
          }
          if(s===0){
            p.orb(8,-5,3,3,1);p.orb(8,-5,2,2,2);p.dot(7,-6,3);
            p.seg(7,-3,9,-3,3);p.dot(9,-6,4);
          }
          for(let i=0;i<4;i++){
            p.orb(3+i*2,8-i*3,s===2?3:1.5,s===2?2:1.5,5);
            p.orb(3+i*2,7-i*3,1,1,6);p.dot(4+i*2,7-i*3,4);
          }
          p.seg(0,10,9,0,3);
          if(s===2){p.orb(7,-5,5,5,6);p.orb(7,-5,3,3,5);p.orb(6,-6,1,1,4)}
        }
      }
      scatter(d,t,s,6,2);
    });
    define('mini',9,'석류 핏방울','spark',['#300e2a','#780f34','#d52245','#ff8292','#fff2bf','#bd5e25','#ffb23e'],(d,t,s)=>{
      const k=life(t);
      if(k)for(const e of sides){
        const p=pen(d,s===0?e*7*t:0,1,k,e,s===0?e*t*.35:0);
        if(s===2){
          for(let i=0;i<3;i++){
            const q=pen(d,e*(3+i*3),6-i*6-t*5,k,e,e*(t*2-.8));
            q.fill(1,1,-6,4,1,2,4,-2,4,-4,0);
            q.fill(2,1,-5,3,0,0,3,-3,0);
            q.seg(-2,0,0,-3,3,2);q.dot(-1,-1,4);
          }
        }else{
          p.fill(1,0,12,9,6,12,-3,8,-9,3,-9,0,s===1?-5:-9);
          p.fill(2,0,10,7,5,10,-2,7,-8,4,-8,0,s===1?-4:-8);
          p.seg(5,-7,9,-4,3,2);p.dot(7,-6,4);
          if(s===0){
            p.fill(5,0,-7,4,-9,5,-14,2,-11,0,-14);
            p.fill(6,0,-6,6,-4,8,2,0,9);
            for(const [x,y] of [[2,-3],[5,0],[2,2],[3,5]]){
              p.orb(x,y,1.6,1.8,1);p.orb(x,y,1,1,2);p.dot(x,y-1,4);
            }
          }else{
            p.seg(0,-4,3,3,4);p.seg(3,3,6,-1,4);p.seg(6,-1,8,0,4);p.seg(8,0,15,0,6,2);
          }
        }
      }
      scatter(d,t,s,9,2);
    });
    define('mini',10,'서리 깃비','frost',['#102139','#244583','#388adb','#87ebff','#fbffff','#6859ab','#c4cbff'],(d,t,s)=>{
      const k=life(t);
      if(k)for(const e of sides){
        const p=pen(d,0,0,k,e);
        if(s===1){
          p.fill(1,0,-6,6,-5,15,-11,10,0,5,5,0,7);
          p.fill(3,0,-3,8,-2,5,3,0,5);
          p.fill(4,0,-3,1,1,6,0,3,3,0,5);
          p.seg(0,-3,0,2,0,2);p.seg(1,-2,10,-5,2,2);
          p.seg(0,-6,7,-5,4);p.seg(7,-5,14,-10,4);
          leaf(p,5,4,3,12,2,2,3);p.gem(10,-5,2,4);
        }else{
          const n=s===2?4:2;
          for(let i=n-1;i>=0;i--){
            const a=e*(s===2?1.83-i*.57-.8*sin(t*6):.16+i*.6);
            const q=pen(d,e*2,s===2?1:5,k*(s===2?.8:1),1,a);
            q.fill(1,0,5,-4,-7,0,-16,4,-7,2,-1);
            q.fill(i%2?5:2,0,4,-3,-8,0,-15,3,-8);
            q.fill(i%2?6:3,0,1,-3,-8,0,-15);
            q.seg(0,5,0,-14,4);q.seg(-3,-7,0,-4,1);q.seg(0,-2,3,-6,1);
          }
          p.gem(1,5,3,4);
        }
      }
      scatter(d,t,s,8,0);
    });
    define('mini',11,'청동 향연','wind',['#201b34','#513274','#7d61b1','#d3bfff','#fffadd','#b56a28','#ffcd6e'],(d,t,s)=>{
      const k=life(t);
      if(k){
        for(const e of sides){
          const p=pen(d,0,0,k,e);
          let x=0,y=7;
          for(let i=1;i<=17;i++){
            const a=i*.41+5*t,b=i/17;
            const u=(s===1?4:6)+4*sin(a)*(1-b*.5),v=6-i*1.12+2*cos(a);
            const yy=s===2?v*.7:v;
            p.seg(x,y,u,yy,1,6-b*4);p.seg(x-1,y-1,u-1,yy-1,2,4-b*3);
            p.seg(x,y-2,u,yy-2,s===2?6:3);
            x=u;y=yy;
          }
          if(s===0){
            p.fill(5,0,11,6,10,11,4,10,2,0,2);
            p.seg(0,2,11,2,6,2);p.seg(0,6,8,6,6);p.seg(0,9,6,9,6);
            p.seg(4,10,6,13,6,2);p.gem(7,3,2,4);
          }else if(s===1){
            p.fill(6,0,8,3,1,0,-5);p.dot(1,1,4);
            p.seg(2,7,7,13,5,2);p.seg(5,8,10,11,6);
          }else{
            p.seg(0,5,8,3,3,3);p.seg(8,3,14,7,3,3);p.seg(0,4,7,2,4);p.seg(8,2,14,6,4);
            p.seg(2,8,7,7,6);p.seg(8,7,12,10,6);
          }
        }
      }
      scatter(d,t,s,6,0,6);
    });
    define('mini',12,'흑장미 접목','thorn',['#120e26','#3b1a4a','#9e2553','#f26688','#ffe2bd','#135154','#5cd2a2'],(d,t,s)=>{
      const k=life(t);
      if(k){
        const a=s===1?pi:0;
        for(const e of sides){
          const p=pen(d,0,0,k,e,a);
          p.seg(0,10,7,5,5,4);p.seg(7,5,10,-3,5,3);
          p.seg(0,9,6,4,6);p.seg(6,4,10,-3,6);
          p.fill(5,6,8,11,11,8,5);p.fill(6,9,1,15,0,9,-2);
          p.fill(5,9,-1,12,-9,7,-5);
          if(s===0){
            p.seg(0,10,5,0,1,3);p.seg(4,-4,4,-10,5,4);p.seg(2,-5,7,-8,4);
            p.seg(1,-1,8,-4,3,2);p.seg(4,1,13,-3,4);
          }else leaf(p,1,9,7,12,2,5,6);
        }
        if(s!==0){
          const p=pen(d,0,s===1?5:-5,k,1,a+t*.7);
          p.fill(1,-9,-2,-5,-7,3,-8,9,-4,8,3,0,8,-7,4);
          for(let i=0;i<6;i++){
            const b=a+t*.7+i*1.06;
            const q=pen(d,0,s===1?5:-5,k,1,b);
            q.fill(2,0,-3,3,-7,8,-4,7,1,4,4);
            q.seg(4,-6,7,-4,3);q.seg(7,-4,6,-1,3);
          }
          p.orb(0,0,4,4,1);p.seg(-3,-2,1,-3,3,2);p.seg(2,-2,2,1,3,2);
          p.seg(1,2,-2,1,2,2);p.gem(-1,-1,1,4);
        }
      }
      scatter(d,t,s,7,1);
    });
  }

  const {PI,sin,cos,round,ceil,max,min,abs}=Math;
  // Keep only a few recently used sets. A single frame is 35 × 35 native pixels.
  const animated=new Map();
  function image(fx,s,n){
    const key=fx.rank+fx.index+'-'+s;
    if(!animated.has(key)){
      if(animated.size>=9)animated.delete(animated.keys().next().value);
      animated.set(key,[]);
    }
    const stack=animated.get(key);
    if(stack[n])return stack[n];
    const src=rasterize(fx,n,s),art=document.createElement('canvas');
    art.width=art.height=35;
    const ctx=art.getContext('2d'),bitmap=ctx.createImageData(35,35);
    for(let j=0;j<src.length;j++)if(src[j]){
      const rgb=fx.rgb[src[j]-1];
      bitmap.data.set(rgb,4*j);bitmap.data[4*j+3]=255;
    }
    ctx.putImageData(bitmap,0,0);
    stack[n]=art;
    return art;
  }
  function profile(id){
    const r=id.review;
    return roster[r.rank]?.[r.index];
  }
  // Sample one rail per actual hit region. Skip all off-board projection
  // points; in particular never connect the two ends of a gap.
  const shapes=new WeakMap();
  function plan(h){
    if(shapes.has(h))return shapes.get(h);
    const radial=h.shape==='disc',straight=h.shape==='stroke';
    const x=h.x,y=h.y,span=h.shape==='arc'?h.span:2*PI;
    const ang=h.shape==='arc'?h.angle-span/2:0;
    const length=radial?h.r*2*PI:straight?Math.max(1,Math.hypot(h.x2-x,h.y2-y)):h.orbit*span;
    const r=radial?h.r:h.width/2;
    function point(u){
      if(straight){
        const dx=(h.x2-x)/length,dy=(h.y2-y)/length;
        return [x+dx*u,y+dy*u,-dy,dx];
      }
      const angle=ang+u*span/length,dx=cos(angle),dy=sin(angle);
      return [x+(radial?h.r:h.orbit)*dx,y+(radial?h.r:h.orbit)*dy,dx,dy];
    }
    // Keep the texture attached to the cast as it travels.
    const tr=h.travel;
    const seed=(round((tr?.x??x)*11+(tr?.y??y)*7+(tr?.from??length)*5)+(h.fxSlot||0)*73)&255;
    let lo=0,hi=length;
    if(straight){
      // Clipping for rays extending beyond the room, in parametric distance.
      for(const [v,t,end] of [[x,h.x2,ThornGame.W-1],[y,h.y2,ThornGame.H-1]]){
        if(v===t)continue;
        const a=-v*length/(t-v),b=(end-v)*length/(t-v);
        lo=max(lo,min(a,b));hi=min(hi,max(a,b));
      }
    }
    const width=max(1,hi-lo),count=radial?1:max(1,min(7,round(width/81)));
    const anchors=[],points=[];
    for(let i=0;i<count;i++){
      const q=radial?[x,y,0,1]:point(lo+width*(i+.5)/count);
      if(q[0]>-16&&q[0]<ThornGame.W+16&&q[1]>-16&&q[1]<ThornGame.H+16)anchors.push(q);
    }
    for(let u=lo;u<=hi;u+=1.2)points.push(point(u));
    const desc={radial,anchors,points,seed,r,x,y};
    shapes.set(h,desc);return desc;
  }
  function dot(c,x,y,col,size=1){
    c.fillStyle=col;c.fillRect(round(x),round(y),size,size);
  }
  function drawCharge(c,g,fx,s,p){
    const {ink,material}=fx;
    const p0=cap((p-.19)/.81);
    if(!p0)return;
    for(let i=0;i<g.anchors.length;i++){
      const [x,y]=g.anchors[i];
      const count=g.radial?7:4;
      for(let k=0;k<count;k++){
        const f=(p0*.87+k*.17)%1;
        const a=2*PI/count*k+g.seed+p0*(s-1)*.95;
        const r=(g.radial?g.r:11)*(1-f*.81);
        const u=x+cos(a)*r,v=y+sin(a)*r*.86;
        if(p0<k*.065)continue;
        dot(c,u-1,v,ink[0],3);
        dot(c,u,v-1,ink[k%2?6:3],2);
        if(f>.65)dot(c,u,v-1,ink[4]);
      }
    }
    if(!g.radial){
      const n=g.points.length,step=max(10,round(n/max(2,g.anchors.length*3)));
      for(let i=0;i<n;i+=step){
        const [x,y,dx,dy]=g.points[(i+round(step*p0*(s===2?-1:1))+n*20)%n];
        const k=g.r*.63*sin(i+p*5);
        dot(c,x+k*dx,y+k*dy,ink[6],2);
      }
    }
  }
  // Keep the luminous strands inside the real impact. Particles are sparse
  // outside it, and no damaging rim ever survives into the debris phase.
  function surface(c,h,g,fx,s,f){
    const {ink,material:m}=fx;
    const path=footprint(h);
    c.fillStyle=ink[1];c.fill(path);
    c.save();c.clip(path);
    const a=g.seed+s*1.91,fwd=(s===1?-1:1)*f,points=g.points;
    if(g.radial){
      const {x,y,r}=g;
      const t=new Path2D();ellipseRows(t,x,y,r*.82,r*.82);
      c.fillStyle=ink[2];c.fill(t);
      for(let i=0;i<points.length;i++){
        const [px,py,dx,dy]=points[i];
        const d=.51+.18*sin(i*.34+f*6+a)+.09*sin(i*.84-f*5);
        const u=px-dx*r*d,v=py-dy*r*d;
        dot(c,u,v,ink[3],3);
        if(i%3===0)dot(c,px-dx*3,py-dy*3,ink[6],2);
        if(i%7===0){
          filament(c,x+dx*3,y+dy*3,x+dx*r*(1-d*.5),y+dy*r*(1-d*.5),ink[4]);
        }
      }
    }else{
      const r=g.r-1;
      const step=6+(fx.index+2*s)%6;
      for(let j=0;j<points.length;j++){
        const [x,y,nx,ny]=points[j];
        const u=j+fwd*15+a;
        let w=sin(u*.24);
        let v=sin(u*.12+2.4);
        switch(m){
          case 'silk': w=sin(u*.19);v=-w;break;
          case 'water':w=sin(u*.28)*.6+cos(u*.08)*.4;v=sin(u*.17+1.1);break;
          case 'fire': w=.3+.5*sin(u*.43)+.3*cos(j*8+f*4);v=-.48+.4*sin(u*.68);break;
          case 'star':case 'gold':w=abs(((u%22+22)%22)/5.5-2)-1;v=-w;break;
          case 'frost':case 'stone':w=sin(Math.floor(u/6)*3.7);v=-w*.5;break;
          case 'spark':w=sin(u*.7)*sin(u*.1);v=cos(u*.33);break;
          case 'wind':w=sin(u*.08);v=sin(u*.08+1.2);break;
          case 'void':w=.67+.18*sin(u*.3);v=-w;break;
          case 'vine':case 'thorn':w=sin(u*.18);v=cos(u*.18);break;
          case 'petal':w=abs(sin(u*.18));v=-w;break;
        }
        const a1=w*r*.76,a2=v*r*.7;
        dot(c,x-1+nx*a1,y-1+ny*a1,ink[2],4);
        dot(c,x+nx*a2,y+ny*a2,ink[5],3);
        dot(c,x+nx*a1,y+ny*a1,ink[3],2);
        if((j+round(f*9))%step<step*.7)dot(c,x+nx*a2,y+ny*a2,ink[6],2);
        if((j+round(f*13))%step<4)dot(c,x+nx*a1,y+ny*a1,ink[4],2);
      }
    }
    c.restore();
  }
  // Ejected sparks and fragments use a ballistic arc, a rising drift or
  // a rotating orbit, depending on the material. No fractional alpha.
  function fragments(c,g,fx,s,f){
    const {ink,material:m}=fx;
    for(let j=0;j<g.points.length;j+=g.radial?5:6){
      const [x,y,dx,dy]=g.points[j],k=(j*71+g.seed*11+s*23)%97;
      const u=f*(1+(k%4)*.13)-(k%6)*.033;
      if(u<0||u>=.91)continue;
      const side=g.radial?1:(k%2?-1:1);
      const v=(g.radial?-2:g.r*.65)+u*(6+k%10);
      const bend=sin(k+u*5)*u*4;
      const fall=(m==='water'||m==='stone'||m==='frost'||m==='gold');
      const drift=fall?u*(u*30-26):m==='fire'?-u*25:-u*12;
      const px=x+dx*side*v+dy*bend,py=y+dy*side*v+drift-dx*bend;
      const b=k%3?2:5,light=ink[b===2?3:6];
      if(u>.64){dot(c,px,py,light);continue}
      if(m==='fire'||m==='thorn'||m==='frost'||m==='water'){
        const ux=px+dx*side*3,uy=py-2-(k%4);
        filament(c,px+1,py+1,ux+1,uy+1,ink[1]);
        filament(c,px,py,ux,uy,light);
        dot(c,ux,uy,ink[4]);
      }else if(m==='star'||m==='spark'||m==='gold'||m==='void'){
        const len=k%5?1:2;
        filament(c,px-len,py,px+len,py,light);
        filament(c,px,py-len-1,px,py+len+1,light);
        dot(c,px,py,ink[4]);
      }else{
        dot(c,px-1,py,ink[0],3);
        dot(c,px,py-1,ink[b],3);
        dot(c,px+1,py-1,light,2);
      }
    }
  }
  function erupt(c,g,fx,s,f,still){
    const frame=still?2:min(8,Math.floor(f*9));
    if(!still)fragments(c,g,fx,s,f);
    for(let i=0;i<g.anchors.length;i++){
      const [x,y]=g.anchors[i];
      const lift=still?6:3+Math.round(6*sin(f*PI)+f*3);
      const n=still?frame:max(0,frame-(i%2&&frame<5?1:0));
      const u=round(x),v=round(y)-lift;
      if(f<=.45&&!still){
        const radius=g.radial?g.r*.7:8;
        for(let k=0;k<5;k++){
          const bx=u+round((k-2)*radius*.34);
          const h=round((1-abs(k-2)*.21)*(7+12*sin(f*6)));
          filament(c,bx,y,bx+(k-2)*2,y-h,fx.ink[k===2?4:3]);
        }
      }
      c.drawImage(image(fx,s,n),u-17,v-17);
    }
  }
  // A long hit is one moving body. A collision outline is drawn separately
  // above actors. Do not repeat the entire 35px impact stamp along the path.
  function current(c,h,g,fx,s,life,still){
    const {ink:I,material:m}=fx,B=fx.rank==='boss'?fx.index:-1;
    const P=g.points,n=P.length,r=max(1,g.r-1),time=still?.34:life*h.duration;
    if(n<2)return;
    const k=g.seed+.8*s,drift=(s===1?-1:1)*time;
    const echo=B===2&&s===2,beam=B===8&&s===2;
    const wash=B===3&&s===2,fire=B===11&&s===2;
    const wave=B===7&&s===2,sky=B===12&&s===2;
    const heat=sin(life*PI),inward=h.travel?.mode==='crest'&&h.travel.to<h.travel.from;
    c.save();c.clip(footprint(h));
    // Composite broad underpainting before fine strands. Otherwise each
    // successive 5 px dab would erase the bright core of its neighbour.
    const layers=I.map(()=>[]);
    const track=(x,y,k,w=1)=>layers[k].push(round(x)-(w>>1),round(y)-(w>>1),w);
    for(let j=0;j<n;j++){
      const [x,y,a,b]=P[j];
      const v=j+drift*50;
      const q=sin(v*.075+k),q2=sin(v*.174-k*1.7);
      const p=sin(v*.27+k);
      const sample=(offset,ink,w)=>track(x+a*offset,y+b*offset,ink,w);
      if(echo||wave){
        // Twin wavefronts. Their bright side faces the direction of travel.
        const bend=(echo?.15:.28)*r*q,sign=inward?-1:1;
        sample(bend-sign*.46*r,echo?1:5,3);
        sample(sign*.36*r+bend,echo?5:2,4);
        sample(sign*.55*r+bend,echo?6:3,2);
        if(q2>.18)sample(-sign*.52*r+bend,echo?3:6,1);
        if(q2>.8&&p>.15)sample(bend+sign*.62*r,4,1);
      }else if(beam){
        const f=h.x>ThornGame.W/2?-1:1;
        const D=(Math.abs(x-h.x)*.081-27*time)*f;
        const a1=sin(D*.43+time*7),a2=sin(D*.81-3);
        if(cos(D*.8)>.48)sample(r*a2*.4,6,3);
        if(sin(D+time)>.4)sample(r*a1*.72,3,1);
        sample(r*a1*.6,1,7);sample(r*a1*.6,2,3);
        sample(r*a2*.41,5,3);sample(r*a2*.41,6,1);
        sample(0,2,7+round(4*heat));sample(0,3,4+round(4*heat));
        sample(0,4,3);
        if(cos(D*.7)>.45){
          sample(.8*r,3,2);sample(-.8*r,3,2);
        }
      }else if(wash){
        const side=h.travel.dx>0?-1:1;
        const curl=.27*q+.2*q2;
        sample((curl-.46)*r*side,5,5);
        sample((curl+.12)*r*side,6,4);
        sample((curl+.42)*r*side,4,2);
        if(q>.12)sample(-.8*r*side,6,1);
        if(p>.4)sample((curl+.64)*r*side,5,2);
      }else if(fire){
        sample(0,1,9);
        sample((q2*.22+p*.15)*r,2,7);
        sample(.26*r*q,3,4);
        if(q2>-.35)sample(.3*r*q,4,2);
        sample((-1+q2*.32)*r,2,3);
      }else if(sky||m==='star'||m==='spark'){
        const a0=sin(.051*j+time*8),a1=sin(.069*j-time*9+.9);
        sample(a0*.58*r,1,5);sample(a0*.58*r,2,3);sample(a0*.58*r,3,1);
        sample(a1*.49*r,5,3);sample(a1*.49*r,6,1);
        if(abs(a0-a1)<.24)sample(a0*.54*r,4,2);
      }else if(m==='silk'){
        const w=r*(.36+.39*q);
        sample(w,1,3);sample(-w,1,3);
        sample(w,3,2);sample(-w,6,1);
        if(q2>.4)sample(w*.23,4,1);
      }else if(m==='wind'||m==='water'){
        const peak=r*(.4*q+.22*q2);
        sample(peak,1,5);sample(peak,2,3);sample(peak,3,1);
        if(q2<.46)sample(-r*(.47+.33*q2),6,2);
        if(q>.61)sample(peak+1,4,1);
      }else if(m==='petal'||m==='vine'||m==='thorn'){
        const bend=r*(.47*q+.11*q2);
        sample(bend,0,6);sample(bend,5,4);sample(bend-.8,6,1);
        sample(-.52*r*q2,1,3);sample(-.52*r*q2,2,1);
        if(p>.35)sample(bend+2,3,2);
      }else{
        const w=r*(.29*q+.19*q2),w2=r*sin(v*.048)*.65;
        sample(w,1,5);sample(w,2,3);sample(w,3,1);
        sample(w2,5,2);
        if(p>.14)sample(w2,6,1);
        if(q>.68)sample(-r*.6,4,1);
      }
    }
    for(const ink of [0,1,5,2,6,3,4]){
      const points=layers[ink];c.fillStyle=I[ink];
      for(let i=0;i<points.length;i+=3)c.fillRect(points[i],points[i+1],points[i+2],points[i+2]);
    }
    c.restore();
    // Material escaping the attacking wave is small and unoutlined.
    // A rising tongue of flame, trailing droplet, resonant mote, or thorn.
    for(let i=0;i<n;i+=fire?3:5){
      const key=(((i+g.seed*3)*503)^((i+g.seed+5)*1229>>>3))%251;
      const j=(i+key%4)%n,[x,y,a,b]=P[j];
      const q=(time*(1.25+(key%9)*.115)+key*.0123)%1;
      const side=key%2?-1:1;
      if(fire){
        const w=(1-q)*(8+key%19)*(.74+.26*heat)*(.89+.4*sin(i*.17+time*3));
        const off=sin(i*.17+time*9)*4;
        for(let h=0;h<w;h++){
          const z=h/w,px=x+off*z+sin(z*5+time*8)*z*2;
          dot(c,px,y-h,I[z>.77?1:2],max(1,round((1-z)*6)));
          if(z<.74)dot(c,px+1,y-h,I[z<.28?4:3],2);
        }
        if(key%3===0)dot(c,x+off,y-12*q-7,I[3]);
      }else if(wash){
        const sign=h.travel.dx>0?-1:1;
        const off=r*.3-23*q*q;
        const v=x+sign*off*a,l=y-9*sin(q*PI);
        if(key%3)dot(c,v,l,I[key%2?6:4],q<.6?2:1);
        if(key%5===0)filament(c,x,y,x-a*sign*q*13,y-3*sin(q*PI),I[6]);
      }else if(echo||wave||sky){
        const sign=inward?-1:1,off=sign*(r*.25-q*(r+8));
        const u=x+a*off,v=y+b*off;
        if(key%3&&q<.84)dot(c,u,v,I[key%2?3:6],q<.32?2:1);
        if(key%9===0&&q<.36){
          const h=round(3-7*q);
          filament(c,u-h,v,u+h,v,I[3]);filament(c,u,v-h-1,u,v+h+1,I[4]);
        }
      }else if(beam){
        const l=(h.x>ThornGame.W/2?-1:1)*q*17;
        if(key%2)filament(c,x,y+b*r*side*(1-q*.7),x+l,y+b*r*side*(1-q*.7),I[key%5?3:4]);
      }else if(m==='vine'||m==='petal'||m==='thorn'){
        if(key%3)continue;
        const reach=side*(r+2+sin(time*5+i*.67)*3);
        const u=x+a*reach-b*3,v=y+b*reach+a*3;
        filament(c,x,y,u,v,I[5]);filament(c,x+a,y+b,u,v,I[6]);
        if(key%2)dot(c,u,v-1,I[3],2);
      }else if(q<.75&&key%3===0){
        dot(c,x+side*a*(r+q*5),y+side*b*(r+q*5)-q*6,I[key%2?3:6],q<.38?2:1);
      }
    }
    // One focal motif per travelling path, never a string of identical seals.
    if(!echo&&!beam&&!wave&&!wash&&!fire&&!sky&&g.anchors.length){
      const n=still?2:min(4,1+Math.floor(3*life));
      const [x,y]=g.anchors[Math.floor(g.anchors.length/2)];
      c.drawImage(image(fx,s,n),round(x)-17,round(y)-21);
    }
  }
  function wakeTrail(c,h,fx,s,u){
    if(h.travel?.mode!=='run'||u<=0)return;
    const {x,y,bend,u:X,v:Y}=h.travel;
    const dx=X-x,dy=Y-y,L=Math.hypot(dx,dy)||1;
    for(let i=1;i<=12;i++){
      const t=u-i*.009/max(.2,h.duration);
      if(t<0)break;
      const b=bend*4*t*(1-t)/L;
      const px=x+dx*t-dy*b,py=y+dy*t+dx*b;
      const drift=sin(i*1.7+u*22+s)*i*.55;
      dot(c,px-dy/L*drift,py+dx/L*drift,fx.ink[i%2?6:3],i<6?2:1);
    }
  }
  function render(c,h,id,still,elapsed){
    const fx=profile(id);
    if(!fx)return false;
    const g=plan(h),s=h.fxSlot??0;
    const ribbon=!g.radial&&((fx.rank==='boss'&&s===2)||h.travel||h.duration>=.4);
    c.save();c.imageSmoothingEnabled=false;
    if(elapsed!==undefined){
      if(!still&&elapsed>=0&&elapsed<.27){
        const f=.5+.5*elapsed/.27;
        if(ribbon)fragments(c,g,fx,s,f);else erupt(c,g,fx,s,f,false);
      }
    }else if(h.wait>0){
      const p=still?.7:cap(1-h.wait/(h.lead||.82));
      c.fillStyle=reviewHatch(c,reviewInk.hatch);c.fill(footprint(h));
      drawCharge(c,g,fx,s,p);
    }else{
      const u=still?.46:cap(-h.wait/(h.duration||.22));
      if(ribbon)current(c,h,g,fx,s,u,still);
      else{
        if(!still)wakeTrail(c,h,fx,s,u);
        surface(c,h,g,fx,s,u);
        erupt(c,g,fx,s,u*.5,still);
      }
    }
    c.restore();
    return true;
  }
  return {render,profile,roster,rasterize};
  })();
  function area(c,h,id,still){
    if(h.delay>0||h.live<=0)return;
    const s=style(id),active=h.wait<=0,path=footprint(h);
    if(id.review){
      if(bloom.render(c,h,id,still))return;
      c.save();c.imageSmoothingEnabled=false;
      if(active){c.fillStyle=s.hatch;c.fill(path)}
      c.fillStyle=reviewHatch(c,active?s.ink:s.hatch);c.fill(path);
      c.restore();return;
    }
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
    if(id.review){bloom.render(c,h,id,still,age);return}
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
  return {bloom,style,reviewHatch,reviewRim,footprint,ellipseRows,clearRim,rim,area,residue,cast,missile,burst,wake,arrow,hook,stamp,paintObject};
})();
