'use strict';
const ThornBossEffects = (() => {
  const tau = Math.PI * 2;
  // Flourishes sit inside the damaging shape. A common amber warning rim remains
  // legible against every floor, independent of the boss's own colors.
  const palettes = {
    brass:['#bc783d','#ffdd84'], silk:['#ae638e','#ffd4e5'], glass:['#658ba9','#e0faff'],
    water:['#4c8c9b','#bdf2ed'], fire:['#bf543f','#ffd387'], root:['#69865c','#e1ef9b'],
    iron:['#866f88','#e4cfe6'], night:['#7372b0','#e0deff'], rose:['#b55572','#ffd4ce'],
    paper:['#ae8767','#fff0c2'], electric:['#7778ac','#eaf4a8']
  };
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
  const styles = new Map();
  function style(identity) {
    if (!styles.has(identity.name)) {
      const [palette, drawing] = themes[identity.name];
      const [ink, light] = palettes[palette];
      styles.set(identity.name, {palette, ink, light, seal:new Path2D(drawing)});
    }
    return styles.get(identity.name);
  }
  function stamp(c, s, x, y, size, angle=0) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(size/12,size/12);
    c.lineJoin='round'; c.lineCap='round';
    c.fillStyle=s.ink; c.fill(s.seal);
    c.lineWidth=2.6; c.strokeStyle='#392130'; c.stroke(s.seal);
    c.lineWidth=1.15; c.strokeStyle=s.light; c.stroke(s.seal); c.restore();
  }
  const outlines = new WeakMap();
  function footprint(h) {
    if (outlines.has(h)) return outlines.get(h);
    const p=new Path2D();
    if (h.shape==='lane') p.rect(h.x,h.y,h.w,h.h);
    else if (h.shape==='stroke') {
      const a=Math.atan2(h.y2-h.y,h.x2-h.x), half=h.width/2;
      p.arc(h.x2,h.y2,half,a-Math.PI/2,a+Math.PI/2);
      p.arc(h.x,h.y,half,a+Math.PI/2,a+Math.PI*1.5);
    } else if (h.shape==='ring'||h.shape==='arc') {
      const half=h.width/2, outer=h.orbit+half, inner=Math.max(.01,h.orbit-half);
      if (h.shape==='ring'||h.span>=tau) {
        p.arc(h.x,h.y,outer,0,tau); p.closePath();
        p.moveTo(h.x+inner,h.y); p.arc(h.x,h.y,inner,0,-tau,true);
      } else {
        const start=h.angle-h.span/2,end=h.angle+h.span/2;
        p.arc(h.x,h.y,outer,start,end);
        p.arc(h.x+h.orbit*Math.cos(end),h.y+h.orbit*Math.sin(end),half,end,end+Math.PI);
        p.arc(h.x,h.y,inner,end,start,true);
        p.arc(h.x+h.orbit*Math.cos(start),h.y+h.orbit*Math.sin(start),half,start+Math.PI,start+tau);
      }
    } else p.arc(h.x,h.y,h.r,0,tau);
    p.closePath(); outlines.set(h,p); return p;
  }
  // Impact gestures grow within the footprint clip. Their silhouette and
  // direction remain readable with animation paused or colors desaturated.
  function flourish(c,s,x,y,r,angle,t) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
    c.strokeStyle=s.light;c.fillStyle=s.light;c.lineWidth=.11;c.lineCap='round';
    c.beginPath();
    const reach=.5+.46*t;
    switch(s.palette){
      case 'water':
        for(const k of [-.42,.08,.53]){c.moveTo(-reach,k);c.bezierCurveTo(-.45,k-.62*t,.42,k+.56*t,reach,k-.16)}
        break;
      case 'silk':
        for(const k of [-.55,0,.55]){c.moveTo(-1,k);c.quadraticCurveTo(-.28,-k*t,reach,k*.6);c.lineTo(1,-k)}
        break;
      case 'glass':case 'paper':
        for(const side of [-1,1]){const end=side*reach;
          c.moveTo(0,.16);c.lineTo(end*.5,-.8);c.lineTo(end,-.24);c.closePath();
          c.moveTo(end,-.24);c.lineTo(end*.47,.8);c.lineTo(0,.16)}
        break;
      case 'fire':case 'root':
        for(const k of [-.6,0,.6]){const tip=k*reach;
          c.moveTo(k,.8);c.quadraticCurveTo(k-.42,.08,tip,-reach);
          if(s.palette==='fire')c.quadraticCurveTo(k+.28,0,k,.8);
          else{c.moveTo(k-.1,-.13);c.lineTo(k+.32,-.58)}}
        break;
      case 'night':
        c.ellipse(0,0,reach,.42,-.35,0,tau);
        for(const sign of [-1,1]){const a=Math.PI*(t*.48+(sign<0?1:0));
          c.fillRect(reach*Math.cos(a)-.1,.43*Math.sin(a)-.1,.2,.2)}
        break;
      case 'rose':
        for(let i=0;i<4;i++){c.moveTo(0,0);c.quadraticCurveTo(-.52,-reach,.05,-reach);c.quadraticCurveTo(.58,-reach,0,0);c.rotate(Math.PI/2)}
        break;
      case 'brass':
        c.arc(0,0,reach,-2.7,1.8);c.moveTo(0,0);c.lineTo(Math.cos(-2.7+3*t)*reach,Math.sin(-2.7+3*t)*reach);
        for(let i=0;i<5;i++){const a=i*.8-2.6;c.moveTo(.8*Math.cos(a),.8*Math.sin(a));c.lineTo(Math.cos(a),Math.sin(a))}
        break;
      case 'iron':
        for(const k of [-.56,.56]){c.moveTo(-1,k);c.lineTo(1,k)}
        for(const k of [-.7,-.1,.5]){c.moveTo(k+.24*t,-.72);c.lineTo(k+.24*t,.72)}
        break;
      case 'electric':
        c.moveTo(-1,-.18);c.lineTo(-.35,.37);c.lineTo(-.06,-.37);c.lineTo(.28,.2);c.lineTo(reach,-.15);
        c.moveTo(-.06,-.37);c.lineTo(.06,-.69);c.lineTo(.45,-.82);
        break;
    }
    c.stroke();c.restore();
  }
  function decorate(c,h,s,progress,active) {
    const arc=h.shape==='arc'||h.shape==='ring';
    if (arc||h.shape==='stroke'||h.shape==='lane') {
      let x=h.x,y=h.y,dx=h.x2-x,dy=h.y2-y,thickness=h.width;
      if (h.shape==='lane') {
        const vertical=h.h>h.w;
        dx=vertical?0:h.w; dy=vertical?h.h:0; thickness=Math.min(h.w,h.h);
        x+=vertical?h.w/2:0; y+=vertical?0:h.h/2;
      }
      const span=h.shape==='arc'?h.span:tau, start=h.shape==='arc'?h.angle-span/2:0;
      const length=arc?h.orbit*span:Math.hypot(dx,dy);
      const count=Math.max(1,Math.min(active?7:4,Math.ceil(length/(active?52:78))));
      for(let i=0;i<count;i++){
        const f=(i+.5+(active?.22*progress:0))/count, a=start+span*f;
        const px=arc?h.x+h.orbit*Math.cos(a):x+dx*f, py=arc?h.y+h.orbit*Math.sin(a):y+dy*f;
        const heading=arc?a+Math.PI/2:Math.atan2(dy,dx);
        if(active&&(i%2||count===1))flourish(c,s,px,py,Math.min(13,thickness*.7),heading,progress);
        else stamp(c,s,px,py,Math.min(active?15:9,thickness+1),heading);
      }
    } else {
      const scale=Math.min(h.r*1.3,active?23:14);
      if(active)flourish(c,s,h.x,h.y,h.r*.94,0,progress);
      stamp(c,s,h.x,h.y,scale);
      if(active){
        const r=h.r*(.45+.38*progress);
        for(let i=0;i<4;i++){const a=i*Math.PI/2+.45;
          stamp(c,s,h.x+r*Math.cos(a),h.y+r*Math.sin(a),Math.min(7,h.r*.4),a)}
      }
    }
  }
  function area(c,h,id,still) {
    if(h.delay>0||h.live<=0)return;
    const s=style(id),p=footprint(h),active=h.wait<=0;
    const progress=active?(still?.6:Math.min(1,-h.wait/.21)):Math.max(0,1-h.wait/(h.lead||.85));
    c.save();c.lineJoin='round';
    c.fillStyle=active?s.ink+'bd':'#ed704d42';c.fill(p);
    c.lineWidth=active?3:2.5;c.strokeStyle='#452332';c.stroke(p);
    c.lineWidth=active?1.8:1.2;c.strokeStyle=active?s.light:'#ffbe83';
    if(!active){c.setLineDash([5,3]);c.lineDashOffset=still?0:-progress*6}
    c.stroke(p);c.setLineDash([]);c.clip(p);
    if(!active&&h.r){
      c.beginPath();c.arc(h.x,h.y,h.r*(1-.7*progress),0,tau);
      c.lineWidth=1;c.strokeStyle='#ffe5ba';c.stroke();
    }
    decorate(c,h,s,progress,active);
    c.restore();
  }
  // Directional tells use a dark outline and an arrowhead even in reduced motion.
  function arrow(c,x,y,tx,ty,s,dashed=true) {
    const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy);
    if(len<2)return;
    const ux=dx/len,uy=dy/len,head=Math.min(6,len/3);
    c.save();c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);
    c.strokeStyle='#492638';c.lineWidth=3;c.stroke();
    c.strokeStyle=dashed?'#ffd090':s.light;c.lineWidth=1.3;
    if(dashed)c.setLineDash([4,3]);c.stroke();c.setLineDash([]);
    c.beginPath();c.moveTo(tx-head*ux+3*uy,ty-head*uy-3*ux);c.lineTo(tx,ty);
    c.lineTo(tx-head*ux-3*uy,ty-head*uy+3*ux);c.stroke();c.restore();
  }
  function cast(c,e,still) {
    const s=style(e.court),cast=e.cast;
    stamp(c,s,e.x,e.y-e.r*.82,still?12:12+2*Math.sin(Math.min(1,cast.time/.4)*Math.PI));
    for(const v of cast.events){
      if(v.when-cast.time>.65)break;
      if(v.kind==='glide'){
        arrow(c,e.x,e.y,v.x,v.y,s);stamp(c,s,v.x,v.y,11);
      }else{
        const len=Math.min(50,v.speed*.38);
        arrow(c,v.x,v.y,v.x+len*Math.cos(v.angle),v.y+len*Math.sin(v.angle),s);
      }
    }
  }
  function burst(c,flash,clock,still) {
    const age=(clock-flash.at)/.2;
    if(age<0||age>=1)return;
    const s=style(flash.design),hit=flash.kind==='impact',t=still?.5:age;
    const radius=(hit?4:2)+t*(hit?10:7);
    c.save();c.globalAlpha=(1-age)*.9;
    flourish(c,s,flash.x,flash.y,radius*.85,0,t);
    if(!still){
      c.strokeStyle=s.light;c.lineWidth=1.25;c.beginPath();
      for(let i=0;i<5;i++){
        const a=i*tau/5+(hit?.3:0),dx=Math.cos(a),dy=Math.sin(a);
        c.moveTo(flash.x+dx*radius,flash.y+dy*radius);
        c.lineTo(flash.x+dx*(radius+2),flash.y+dy*(radius+2));
      }
      c.stroke();
    }
    c.restore();
  }
  function missile(c,b,id) {
    const s=style(id),radius=b.radius??3.5,angle=Math.atan2(b.vy,b.vx);
    c.save();c.translate(b.x,b.y);c.rotate(angle);
    const length=b.rail?20:Math.min(15,Math.hypot(b.vx,b.vy)*.085);
    c.beginPath();c.moveTo(-length,-1);c.quadraticCurveTo(-5,-radius,1,-radius*.65);
    c.lineTo(1,radius*.65);c.quadraticCurveTo(-5,radius,-length,1);c.closePath();
    c.fillStyle=s.ink;c.fill();c.strokeStyle='#492032';c.lineWidth=1.5;c.stroke();
    if(b.forkAfter>0||b.bounces>0){
      c.beginPath();
      for(const side of [-1,1]){
        c.moveTo(-length*.8,side*(radius+2));c.lineTo(-length*.45,side*radius);
        if(b.bounces>0)c.lineTo(-length*.65,side*1.2);
      }
      c.strokeStyle=s.light;c.lineWidth=1.3;c.stroke();
    }
    c.beginPath();c.arc(0,0,radius+.8,0,tau);c.fillStyle='#662e42';c.fill();
    c.strokeStyle='#ffbb7c';c.lineWidth=1;c.stroke();
    stamp(c,s,0,0,Math.max(6,2*radius),-angle);c.restore();
  }
  function wake(c,e,time,still) {
    const w=e.courtWake;if(!w||time-w.at>.15)return;
    const s=style(e.court);
    c.save();c.globalAlpha=still?.72:Math.max(.12,1-(time-w.at)/.15);
    arrow(c,w.x,w.y,e.x,e.y,s,false);
    stamp(c,s,w.x,w.y,9);c.restore();
  }
  return {style,footprint,area,cast,missile,burst,wake,arrow,stamp};
})();
