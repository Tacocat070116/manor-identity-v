'use strict';

const ThornMidScores=(()=>{
  const {W,H}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const pi=Math.PI, tau=2*pi;
  const clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
  const insideX=x=>clamp(x,26,W-26);
  const insideY=y=>clamp(y,32,H-29);
  const polar=(x,y,r,t)=>[x+r*Math.cos(t),y+r*Math.sin(t)];
  const direction=(x,y,tx,ty)=>Math.atan2(ty-y,tx-x);

  function ray(a,x,y,angle,length,width,at,live){
    const [tx,ty]=polar(x,y,length,angle);
    a.stroke(x,y,tx,ty,width,at,live);
  }
  function rowGap(a,y,gap,half,at,live){
    a.stroke(19,y,gap-half,y,9,at,live);
    a.stroke(gap+half,y,W-19,y,9,at,live);
  }
  function warp(a,x,gap,at,live){
    a.stroke(x,29,x,gap-27,7,at,live);
    a.stroke(x,gap+27,x,H-24,7,at,live);
  }

  return [
    {name:'거울뿔 사슴',moves:[
      ['거울 맞댄 뿔',a=>{
        const y=clamp(a.py,65,H-65), x=clamp(a.px,70,W-70);
        // The second antler strikes the first one's reflection across the room.
        const leftFirst=a.turn>0;
        a.stroke(leftFirst?38:W-38,41,x,y,12,.84,.28);
        a.stroke(leftFirst?W-38:38,41,W-x,y,12,1.42,.28);
        a.disc(x,y,16,1.88,.26);
        if(Math.abs(W-2*x)>30)a.disc(W-x,y,16,1.88,.26);
      }],
      ['반사 도약',a=>{
        const tx=clamp(a.px,65,W-65),ty=clamp(a.py,55,H-58);
        const reflected=Math.abs(W-2*tx)<74?tx+78*a.turn:W-tx;
        const hop=a.glide(tx,ty,.83,.44);a.disc(tx,ty,24,1.27,.22,hop);
        const rebound=a.glide(reflected,ty,1.72,.46);a.disc(reflected,ty,24,2.18,.22,rebound);
        a.stroke(tx,ty,reflected,ty,11,2.79,.24);
      }],
      ['겹친 반사광',a=>{
        const mouth=a.turn>0?42:W-42,other=W-mouth;
        const y=clamp(a.py,74,H-75);
        for(const [i,dy] of [-21,0,21].entries()){
          const shot=direction(mouth,y+dy,a.px,a.py);
          a.shot(mouth,y+dy,shot,143,.84+i*.19,{bounce:1,life:2.2,radius:4});
          a.shot(other,y-dy,pi-shot,143,1.38+i*.19,{bounce:1,life:2.2,radius:4});
        }
      }]
    ]},
    {name:'베틀거미',moves:[
      ['날실 고르기',a=>{
        const gap=clamp(a.py,81,H-81);
        const x=clamp(a.px,118,W-118);
        for(const [i,dx] of [-68,0,68].entries())warp(a,x+a.turn*dx,gap+.24*dx,.83+.27*i,1.05);
        a.stroke(x-90,gap+43,x+90,gap-43,6,2.28,.24);
      }],
      ['북이 오가는 길',a=>{
        const x=clamp(a.px,121,W-121),y=clamp(a.py,87,H-87);
        // A shuttle runs back and forth between two rails, stepping down one row per pass.
        for(let i=0;i<4;i++){
          const sign=i%2?-a.turn:a.turn, yy=y-48+32*i;
          a.shot(x-sign*96,yy,sign>0?0:pi,182,.80+i*.43,{life:1.05,radius:6});
          a.disc(x+sign*96,yy,12,1.85+i*.43,.22);
        }
      }],
      ['직조 틀 조이기',a=>{
        const x=clamp(a.px,106,W-106),y=clamp(a.py,94,H-93);
        // Three sides of each frame close in. The opening changes sides once.
        for(let i=0;i<2;i++){
          const w=76-i*32,h=55-i*24,t=.98+i*.84;
          const shut=(i===0?a.turn:-a.turn)*w;
          a.stroke(x-w,y-h,x+w,y-h,8,t,.53);
          a.stroke(x-w,y+h,x+w,y+h,8,t,.53);
          a.stroke(x+shut,y-h,x+shut,y+h,8,t,.53);
        }
        a.disc(x,y,19,2.52,.26);
      }]
    ]},
    {name:'파이프오르간 올빼미',moves:[
      ['발건반 음계',a=>{
        const x=clamp(a.px,131,W-131);
        for(let i=0;i<5;i++){
          const pipe=x+(i-2)*43*a.turn, top=97-i*11;
          a.stroke(pipe,H-25,pipe,top,16,.78+i*.21,.39);
          a.shot(pipe,top,-pi/2,101,1.17+i*.21,{life:.64,radius:4});
        }
      }],
      ['끊긴 화음',a=>{
        const spacing=Math.round((W-104)/7),pipe=i=>52+i*spacing;
        const missing=clamp(Math.round((a.px-52)/spacing),1,6);
        for(let i=0;i<8;i++){
          if(i===missing||i===missing+a.turn)continue;
          a.stroke(pipe(i),42,pipe(i),H-44,12,1.03,.44);
        }
        // Only the two silent pipes answer the first chord.
        for(const i of [missing,missing+a.turn])a.disc(pipe(i),clamp(a.py,57,H-56),24,2.12,.29);
      }],
      ['잔음의 합창',a=>{
        const cx=clamp(a.x,92,W-92),cy=clamp(a.y,82,H-84);
        for(let i=0;i<3;i++){
          const origin=cx+(i-1)*53*a.turn, gap=direction(origin,cy,a.px,a.py)+a.turn*(i-1)*.55;
          // Across the three pipes, an open sector moves through each sound wave.
          a.arc(origin,cy,51+9*i,gap+pi,1.56*pi,9,.83+i*.43,.42);
          a.arc(origin,cy,91+9*i,gap+pi,1.56*pi,8,1.13+i*.43,.34);
        }
      }]
    ]},
    {name:'물레방아 거인',moves:[
      ['엇갈린 물받이',a=>{
        const x=clamp(a.px,118,W-118),y=clamp(a.py,95,H-95),first=a.aim+.29;
        for(let beat=0;beat<3;beat++){
          for(let k=0;k<3;k++){
            const angle=first+k*tau/3+beat*.47*a.turn;
            const [sx,sy]=polar(x,y,22,angle),[tx,ty]=polar(x,y,82,angle);
            a.stroke(sx,sy,tx,ty,11,.86+beat*.40,.27);
          }
        }
      }],
      ['수문 넘치기',a=>{
        const gap=clamp(a.px,126,W-126),dir=a.py>H/2?1:-1;
        for(let i=0;i<4;i++){
          const row=66+i*(H-138)/3,y=dir>0?row:H-row;
          rowGap(a,y,gap+(i-1.5)*24*a.turn,36,.88+i*.34,.40);
        }
      }],
      ['물동이 쏟기',a=>{
        const cx=clamp(a.x,90,W-90),cy=clamp(a.y,90,H-88);
        for(let i=0;i<4;i++){
          const angle=-pi*.8+i*.54*a.turn,[x,y]=polar(cx,cy,52,angle);
          const aim=direction(x,y,a.px,a.py);
          a.disc(x,y,13,.78+i*.29,.20);
          for(const spread of [-.18,.18])a.shot(x,y,aim+spread,134,1.01+i*.29,{curve:spread*a.turn,life:1.7,radius:4});
        }
      }]
    ]},
    {name:'제본사 왜가리',moves:[
      ['책장 접기',a=>{
        const x=clamp(a.px,106,W-106),y=clamp(a.py,88,H-86),hinge=x-55*a.turn;
        // Each edge pivots on the same book spine; the inside of the spine stays open.
        for(let i=0;i<4;i++){
          const angle=(a.turn>0?0:pi)+a.turn*(-.66+i*.44);
          ray(a,hinge,y,angle,106,8,.83+i*.30,.24);
        }
        a.stroke(hinge,y-48,hinge,y+48,9,2.18,.30);
      }],
      ['등매듭 박기',a=>{
        const x=clamp(a.px,134,W-134),y=clamp(a.py,83,H-83);
        for(let i=0;i<5;i++){
          const px=x+(i-2)*39*a.turn,py=y+(i%2?-22:22);
          a.disc(px,py,12,.82+i*.20,.29);
          if(i<4)a.stroke(px,py,px+39*a.turn,2*y-py,6,1.65+i*.17,.33);
        }
      }],
      ['책갈피 뽑기',a=>{
        const x=clamp(a.px,76,W-76),y=clamp(a.py,72,H-72);
        for(let i=0;i<3;i++){
          const sx=x+(i-1)*31,sy=i%2?H-38:38;
          const tip=y+(i-1)*14*a.turn;
          a.shot(sx,sy,sy<tip?pi/2:-pi/2,157,.79+i*.18,{life:Math.abs(sy-tip)/157,radius:5});
          a.stroke(sx,tip,sx+27*a.turn,sy,8,2.75-i*.21,.24);
        }
      }]
    ]},
    {name:'유리 무희',moves:[
      ['세 걸음 왈츠',a=>{
        const cx=clamp(a.px,103,W-103),cy=clamp(a.py,94,H-95);
        let prev=null;
        for(let i=0;i<3;i++){
          const p=polar(cx,cy,59,-pi/2+i*a.turn*tau/3);
          const step=a.glide(...p,.83+i*.56,.34);a.disc(...p,16,1.17+i*.56,.23,step);
          if(prev)a.stroke(...prev,...p,7,2.67,.24);
          prev=p;
        }
        a.stroke(...prev,...polar(cx,cy,59,-pi/2),7,2.67,.24);
      }],
      ['발끝의 소용돌이',a=>{
        const x=clamp(a.px,86,W-86),y=clamp(a.py,84,H-84);
        a.glide(x,y,.82,.50);
        for(let beat=0;beat<3;beat++){
          const r=28+beat*22,angle=a.aim+a.turn*beat*1.05;
          a.arc(x,y,r,angle,pi*.82,9,1.32+beat*.33,.38);
          a.arc(x,y,r,angle+pi,pi*.82,9,1.32+beat*.33,.38);
        }
      }],
      ['무너지는 커튼콜',a=>{
        const x=clamp(a.px,110,W-110),y=clamp(a.py,62,H-60);
        for(let i=0;i<4;i++){
          const side=i%2?-1:1,px=x+side*(82-17*Math.floor(i/2));
          a.shot(px,37,pi/2+side*.30,150,.80+i*.24,{bounce:1,life:1.95,radius:4});
        }
        a.stroke(x-72,y,x-21,y,9,2.04,.36);
        a.stroke(x+21,y,x+72,y,9,2.04,.36);
      }]
    ]},
    {name:'광차 멧돼지',moves:[
      ['분기 선로',a=>{
        // Run horizontally to the switch, turn only after reaching it.
        const trackY=clamp(a.y,55,H-55);
        let switchX=clamp(a.px,79,W-79);
        if(Math.abs(switchX-a.x)<71)switchX=clamp(a.x+(a.x<W/2?90:-90),62,W-62);
        const endY=trackY<H/2?H-50:50;
        const first=a.glide(switchX,trackY,.79,.40);
        a.stroke(a.x,a.y,switchX,trackY,14,.79,.35,first);
        const turn=a.glide(switchX,endY,1.55,.48);
        a.stroke(switchX,trackY,switchX,endY,15,1.55,.45,turn);
        for(const side of [-1,1])a.shot(switchX,endY,side>0?0:pi,125,2.10,{life:.9,radius:5});
      }],
      ['완충기 반동',a=>{
        const stopX=a.turn>0?W-51:51,stopY=clamp(a.py,58,H-58),back=stopX-118*a.turn;
        const first=a.glide(stopX,stopY,.84,.69);
        a.disc(stopX,stopY,32,1.53,.25,first);
        const rebound=a.glide(back,stopY,1.95,.31);
        a.stroke(stopX,stopY,back,stopY,17,1.95,.28,rebound);
        a.shot(back,stopY,a.turn>0?pi:0,165,2.37,{life:1.25,radius:7});
      }],
      ['건널목 신호',a=>{
        const x=clamp(a.px,110,W-110),y=clamp(a.py,85,H-85);
        a.stroke(x-19,30,x-19,H-27,9,.82,.42);
        a.stroke(x+19,30,x+19,H-27,9,.82,.42);
        rowGap(a,y,x,36,1.61,.42);
        // A lone carriage finally takes the strip between the original rails.
        const y0=a.turn>0?38:H-38;
        a.shot(x,y0,a.turn*pi/2,193,2.35,{life:1.2,radius:8});
      }]
    ]},
    {name:'등불아귀',moves:[
      ['가짜 등불',a=>{
        const x=clamp(a.px,94,W-94),y=clamp(a.py,77,H-75);
        const lureX=x+47*a.turn;
        a.ring(lureX,y,30,7,.90,.31);
        a.disc(x,y,13,1.19,.29);
        const hop=a.glide(lureX,y,1.54,.58);a.disc(lureX,y,27,2.12,.31,hop);
        a.arc(lureX,y,51,a.aim,pi*1.4,10,2.48,.32);
      }],
      ['부레 기포',a=>{
        const x=clamp(a.px,117,W-117);
        for(let i=0;i<3;i++)for(const sign of [-1,1]){
          const sx=x+sign*(72-i*18);
          a.shot(sx,H-33,-pi/2-sign*.14,104+i*11,.83+i*.47,{curve:sign*.31,life:2.1,radius:5+i});
        }
      }],
      ['벌어진 턱',a=>{
        const x=clamp(a.px,107,W-107),y=clamp(a.py,90,H-88),back=x-64*a.turn;
        for(let i=0;i<2;i++){
          const dx=78*a.turn,dx0=16*a.turn,spread=i?16:49;
          for(const sign of [-1,1]){
            a.stroke(back,y,back+dx0,y+sign*spread*.68,9,.88+i*.70,.30);
            a.stroke(back+dx0,y+sign*spread*.68,x+dx,y+sign*spread,9,.88+i*.70,.30);
          }
        }
        a.disc(back,y,19,2.18,.25);
      }]
    ]},
    {name:'주판지네',moves:[
      ['윗알과 아랫알',a=>{
        const x=clamp(a.px,104,W-104),y=clamp(a.py,80,H-80);
        for(let i=0;i<3;i++){
          const yy=y+(i-1)*29,side=i%2?-a.turn:a.turn;
          a.shot(x-side*86,yy,side>0?0:pi,183,.76+i*.29,{life:.47,radius:7});
          a.disc(x,yy,12,1.23+i*.29,.52);
        }
        a.stroke(x,y-46,x,y+46,8,2.24,.30);
      }],
      ['자리 올림',a=>{
        const x=clamp(a.px,115,W-115),y=clamp(a.py,96,H-96);
        for(let col=0;col<3;col++){
          const xx=x+(col-1)*57*a.turn;
          for(let bead=0;bead<3-col;bead++)a.disc(xx,y+29-bead*22,10,.79+col*.62,.33);
          if(col<2)a.stroke(xx,y-29,xx+57*a.turn,y-29,7,1.10+col*.62,.26);
        }
      }],
      ['한 줄 비우기',a=>{
        const spacing=(H-156)/3,rows=[0,1,2,3].map(i=>77+i*spacing);
        const free=clamp(Math.round((a.py-rows[0])/spacing),0,3);
        for(let i=0;i<4;i++){
          if(i===free)continue;
          const side=(i%2?-a.turn:a.turn),x0=side>0?33:W-33;
          for(let k=0;k<3;k++)a.shot(x0,rows[i],side>0?0:pi,177,.82+k*.22,{life:2.25,radius:6});
        }
        // The spared rod clicks only once, at the player's original column.
        a.disc(insideX(a.px),rows[free],19,2.08,.27);
      }]
    ]},
    {name:'접부채 사마귀',moves:[
      ['서서히 펴는 살',a=>{
        const x=a.x,y=a.y,center=a.aim;
        for(let i=0;i<5;i++){
          const angle=center+(i-2)*.34*a.turn;
          ray(a,x,y,angle,143,8,.81+i*.22,.33);
        }
        a.arc(x,y,143,center,1.57,9,2.05,.26);
      }],
      ['되감기는 부챗살',a=>{
        for(const sign of [-1,1]){
          a.shot(a.x,a.y,a.aim+sign*.53,139,.80,{curve:-sign*1.51,life:2.62,radius:5});
          a.shot(a.x,a.y,a.aim+sign*.31,120,1.29,{curve:-sign*1.80,life:2.54,radius:4});
        }
        a.disc(insideX(a.x),insideY(a.y),24,3.25,.30);
      }],
      ['합죽선 찌르기',a=>{
        const x=clamp(a.x,60,W-60),y=clamp(a.y,53,H-53);
        const aim=direction(x,y,a.px,a.py);
        for(let step=0;step<2;step++)for(const sign of [-1,1]){
          const angle=aim+sign*(step?.25:.69);
          ray(a,x,y,angle,105,10,.77+step*.43,.26);
        }
        const [rawX,rawY]=polar(x,y,146,aim);
        const tx=insideX(rawX),ty=insideY(rawY);
        const rush=a.glide(tx,ty,1.93,.40);
        a.stroke(x,y,tx,ty,14,1.93,.31,rush);
      }]
    ]}
  ];
})();
if(typeof module!=='undefined')module.exports=ThornMidScores;
