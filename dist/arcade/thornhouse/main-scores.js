'use strict';
const ThornMainScores=(()=>{
  const {W,H}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const pi=Math.PI;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const bearing=(x,y,tx,ty)=>Math.atan2(ty-y,tx-x);
  function ray(a,x,y,angle,length,width,at,live){
    a.stroke(x,y,x+length*Math.cos(angle),y+length*Math.sin(angle),width,at,live);
  }
  function fan(a,x,y,aim,count,spread,speed,at,options){
    for(let i=0;i<count;i++)a.shot(x,y,aim+spread*(i-(count-1)/2),speed,at,options);
  }
  return [
    {name:'천구고래',moves:[
      ['쌍성의 공전',a=>{
        const cx=clamp(a.px,115,W-115),cy=clamp(a.py,94,H-94);
        const start=bearing(cx,cy,a.x,a.y);
        for(let i=0;i<(a.angry?7:5);i++){
          const angle=start+a.turn*i*pi/7;
          const at=.84+i*.32;
          a.disc(cx+70*Math.cos(angle),cy+56*Math.sin(angle),18,at,.28);
          a.disc(cx-70*Math.cos(angle),cy-56*Math.sin(angle),12,at,.28);
        }
        if(a.angry)a.ring(cx,cy,35,11,3.2,.27);
      }],
      ['황도의 틈',a=>{
        const cx=clamp(a.x,96,W-96),cy=clamp(a.y,75,H-75);
        const heading=bearing(cx,cy,a.px,a.py);
        for(let i=0;i<3;i++){
          const angle=heading+pi+a.turn*i*.48;
          a.arc(cx,cy,43+i*37,angle,pi*1.54,13,.83+i*.47,.25);
        }
        if(a.angry)a.arc(cx,cy,80,heading+a.turn*.3,pi*1.1,11,2.62,.24);
      }],
      ['중력 돛',a=>{
        const tx=clamp(a.x+a.turn*98,80,W-80),ty=a.y<H/2?H-101:101;
        const fx=a.turn>0?W-75:75,fy=ty<H/2?H-86:86;
        a.ring(tx,ty,27,7,.79,.25);
        a.glide(tx,ty,.99,.59);
        a.disc(fx,fy,18,1.45,.39);
        const aim=bearing(fx,fy,a.px,a.py);
        fan(a,fx,fy,aim,3,.32,88,1.91,{curve:a.turn*.82,life:2.05});
        if(a.angry)fan(a,tx,ty,bearing(tx,ty,a.px,a.py),3,.28,98,2.49,{curve:-a.turn*.68,life:1.6});
      }]
    ]},
    {name:'가시 대성당의 여왕',moves:[
      ['장미창의 파편',a=>{
        const cx=clamp(a.px,98,W-98),cy=clamp(a.py,82,H-82);
        for(let i=0;i<6;i++){
          const angle=a.aim+i*pi/3,at=i%2?1.5:.88;
          const x=cx+24*Math.cos(angle),y=cy+24*Math.sin(angle);
          ray(a,x,y,angle,50,9,at,.36);
          a.disc(cx+79*Math.cos(angle),cy+79*Math.sin(angle),10,at+.22,.27);
        }
        if(a.angry)a.disc(cx,cy,24,2.21,.3);
      }],
      ['버팀벽 행렬',a=>{
        const center=clamp(a.py,96,H-96),offset=a.turn>0?0:1;
        for(let i=0;i<4;i++){
          const offsetX=66+i*Math.round((W-92)/4),x=a.turn>0?offsetX:W-offsetX;
          const high=(i+offset)%2===0,edge=high?30:H-30,tip=center+(high?-13:13);
          const at=.87+i*.39;
          a.stroke(x,edge,x,edge*.47+tip*.53,12,at,.4);
          a.stroke(x,edge*.47+tip*.53,x+a.turn*31,tip,11,at,.4);
          if(a.angry)a.disc(x+a.turn*31,tip,13,at+.32,.22);
        }
      }],
      ['닫히는 제단문',a=>{
        const x=clamp(a.px,98,W-98),y=clamp(a.py,82,H-82);
        // Each jamb leaves a 70px doorway. The second doorway shifts sideways.
        a.stroke(20,y,x-35,y,13,.97,.59);
        a.stroke(x+35,y,W-20,y,13,.97,.59);
        const gap=clamp(x+a.turn*57,80,W-80),nextY=y+(y<H/2?47:-47);
        a.stroke(20,nextY,gap-35,nextY,14,1.86,.54);
        a.stroke(gap+35,nextY,W-20,nextY,14,1.86,.54);
        if(a.angry){a.disc(x,y,18,2.57,.32);a.ring(gap,nextY,44,8,2.91,.24)}
      }]
    ]},
    {name:'모래시계 해룡',moves:[
      ['잘록한 모래목',a=>{
        const waist=clamp(a.px,135,W-135),middle=clamp(a.py,95,H-95);
        const joins=[[37,32],[W-37,32],[40,H-31],[W-40,H-31]];
        for(let i=0;i<4;i++){
          const side=i%2?-1:1;
          a.stroke(...joins[i],waist-side*18,middle,13,i<2?.83:1.53,.45);
        }
        a.disc(waist,middle,19,2.16,.3);
        if(a.angry)a.shot(waist,middle,a.py<middle?-pi/2:pi/2,105,2.53,{bounce:1,life:2.4});
      }],
      ['뒤집힌 낙사',a=>{
        const x=clamp(a.px,86,W-86),y=clamp(a.py,77,H-77),marks=[];
        for(let i=-2;i<=2;i++)marks.push([x+i*29,y+i*a.turn*17]);
        for(let i=0;i<marks.length;i++)a.disc(...marks[i],13,.78+i*.19,.26);
        // The grains leave around the same impact marks in reverse order.
        for(let i=marks.length-1;i>=0;i--){
          const at=2.00+(marks.length-1-i)*.17;
          a.ring(...marks[i],22,7,at,.22);
          if(a.angry&&i%2===0)a.shot(...marks[i],-a.turn*pi/2,87,at+.16,{life:1.24});
        }
      }],
      ['모래폭포',a=>{
        const neck=clamp(a.px,115,W-115),up=a.turn>0;
        const top=up?38:H-38,bottom=up?H-38:38,middle=H/2,vertical=up?pi/2:-pi/2;
        for(const dx of [-74,0,74])a.stroke(neck+dx,top,neck,middle,8,.89,.48);
        fan(a,neck,middle,vertical,a.angry?7:5,.245,99,1.62,{life:1.57});
        a.arc(neck,bottom,43,-vertical,pi*.98,10,2.48,.34);
        if(a.angry)a.stroke(neck,bottom,neck,middle,10,3.03,.28);
      }]
    ]},
    {name:'실타래 극단장',moves:[
      ['꼭두각시의 세 줄',a=>{
        const jointX=clamp(a.px,90,W-90),jointY=clamp(a.py,76,H-76);
        const pins=a.turn>0?[65,W/2-5,W-65]:[W-65,W/2-5,65];
        for(let i=0;i<pins.length;i++){
          const at=.85+i*.32;
          a.stroke(pins[i],32,jointX,jointY,7,at,.28);
          a.disc(pins[i],32,11,at,.3);
        }
        a.disc(jointX,jointY,19,1.97,.27);
        if(a.angry)a.stroke(jointX,jointY,W-pins[0],H-31,11,2.49,.3);
      }],
      ['무대 횡단',a=>{
        const tx=a.turn>0?W-124:124,ty=clamp(a.py,82,H-82),middle=W/2;
        a.glide(middle,ty,.78,.45);
        a.stroke(W/2-99,29,middle,ty,7,1.26,.25);
        const cross=a.glide(tx,ty,1.55,.51);
        a.stroke(W/2+98,29,tx,ty,8,2.09,.35);
        a.stroke(middle,ty,tx,ty,10,2.12,.35,cross);
        if(a.angry){a.glide(tx,ty<H/2?H-85:85,2.69,.47);a.disc(tx,ty,24,2.72,.4)}
      }],
      ['매듭 바꿔치기',a=>{
        const y=clamp(a.py,78,H-78),x=clamp(a.px,110,W-110);
        const left=[x-51,y-24*a.turn],right=[x+51,y+24*a.turn];
        const [live,decoy]=a.turn>0?[left,right]:[right,left];
        a.ring(...decoy,21,6,.85,.23);
        a.ring(...live,21,6,.85,.23);
        a.stroke(a.x,a.y,...live,8,1.47,.48);
        a.disc(...live,27,1.67,.39);
        a.stroke(...live,...decoy,7,2.21,.25);
        if(a.angry)a.disc(...decoy,23,2.68,.3);
      }]
    ]},
    {name:'검은 성채의 왕',moves:[
      ['성벽의 룩',a=>{
        const x=clamp(a.px,68,W-68),y=clamp(a.py,65,H-65);
        a.stroke(23,y,W-23,y,15,.84,.45);
        a.stroke(x,29,x,H-30,15,1.52,.45);
        const flank=clamp(x+a.turn*62,50,W-50);
        a.disc(flank,y,21,2.12,.26);
        if(a.angry)a.stroke(flank,29,flank,H-30,12,2.64,.33);
      }],
      ['도약하는 기사',a=>{
        const x=clamp(a.px,143,W-143),y=clamp(a.py,111,H-111);
        const moves=[[0,0],[2*a.turn,-1],[a.turn,1],[-a.turn,0]];
        const tile=33;
        for(const [i,[dx,dy]] of moves.entries()){
          const tx=x+tile*dx,ty=y+tile*dy,at=.82+i*.48;
          a.disc(tx,ty,19,at,.27);
          if(i===2)a.glide(tx,ty,at-.12,.33);
        }
        if(a.angry)a.disc(x+a.turn*2*tile,y+tile,24,2.96,.34);
      }],
      ['흑백 반전',a=>{
        const originX=clamp(a.px,113,W-113),originY=clamp(a.py,88,H-88);
        for(let row=-1;row<=1;row++)for(let col=-2;col<=2;col++){
          const parity=Math.abs(row+col)%2;
          const cx=originX+col*41,cy=originY+row*40;
          a.stroke(cx-10,cy,cx+10,cy,20,parity?.91:1.75,.38);
        }
        if(a.angry)a.stroke(originX-89,originY-63,originX+89,originY+63,10,2.54,.3);
      }]
    ]},
    {name:'가마의 불도롱뇽',moves:[
      ['풀무의 숨',a=>{
        const aim=a.aim;
        for(const sign of [-1,1]){
          const side=aim+sign*.82,x=clamp(a.x+75*Math.cos(side),26,W-26),y=clamp(a.y+75*Math.sin(side),31,H-31);
          a.shot(x,y,bearing(x,y,a.x,a.y),82,.81,{life:.73,radius:4});
        }
        fan(a,a.x,a.y,aim,5,.19,121,1.72,{life:1.62,radius:4});
        if(a.angry)fan(a,a.x,a.y,aim+a.turn*.45,4,.21,108,2.21,{life:1.55});
      }],
      ['가마바닥의 균열',a=>{
        const x=clamp(a.px,100,W-100),y=clamp(a.py,92,H-92);
        a.ring(x,y,56,9,.95,.49);
        for(const angle of [0,2*pi/3,4*pi/3]){
          const d=angle+a.turn*.48;
          ray(a,x+16*Math.cos(d),y+16*Math.sin(d),d,44,9,1.68,.56);
        }
        a.disc(x,y,18,2.31,.43);
        if(a.angry)a.ring(x,y,72,10,2.78,.3);
      }],
      ['잿불 끌기',a=>{
        const tx=clamp(a.px,71,W-71),ty=clamp(a.py,67,H-67);
        const theta=bearing(a.x,a.y,tx,ty);
        const rush=a.glide(tx,ty,.93,.82);
        for(let i=0;i<=4;i++){
          const k=i/4,x=a.x+(tx-a.x)*k,y=a.y+(ty-a.y)*k;
          a.disc(x,y,14,1.1+i*.25,.64,rush);
          if(a.angry&&i%2===0)a.shot(x,y,theta+(i===2?-1:1)*a.turn*pi/2,86,2.33+i*.16,{life:1.38});
        }
      }]
    ]},
    {name:'씨앗 방주의 거상',moves:[
      ['터지는 적재함',a=>{
        const x=clamp(a.px,120,W-120),y=clamp(a.py,92,H-92);
        for(let i=0;i<3;i++){
          const cx=x+(i-1)*61*a.turn,cy=y+(i%2?29:-20),at=.88+i*.36;
          a.disc(cx,cy,16,at,.29);
          for(const sign of [-1,1])a.shot(cx,cy,sign*pi/2,82,at+.29,{curve:i%2?.25:-.25,life:1.35});
        }
        if(a.angry)a.shot(x,y+29,a.turn>0?0:pi,120,2.36,{life:1.7,radius:5});
      }],
      ['뿌리 닻',a=>{
        const sx=a.turn>0?77:W-77,sy=a.py<H/2?H-90:90,tx=W-sx,ty=H-sy;
        a.disc(sx,sy,18,.85,.44);a.disc(tx,ty,18,.85,.44);
        a.stroke(a.x,a.y,sx,sy,10,1.29,.51);
        a.stroke(a.x,a.y,tx,ty,10,1.93,.51);
        a.stroke(sx,sy,tx,ty,13,2.59,.39);
        if(a.angry)a.arc(sx,sy,53,bearing(sx,sy,tx,ty),pi*1.07,11,3.21,.32);
      }],
      ['갈라지는 발아점',a=>{
        const cx=clamp(a.px,122,W-122),cy=clamp(a.py,98,H-98);
        const f=a.turn;
        a.disc(cx-72*f,cy,17,.83,.31);
        a.stroke(cx-72*f,cy,cx-25*f,cy,10,1.18,.39);
        for(const s of [-1,1]){
          const ax=cx+10*f,ay=cy+s*25;
          a.stroke(cx-25*f,cy,ax,ay,9,1.53,.32);
          a.stroke(ax,ay,cx+47*f,cy+s*43,9,1.88,.34);
          a.disc(cx+49*f,cy+s*43,17,2.24,.35);
          if(a.angry)a.shot(cx+49*f,cy+s*43,bearing(cx+49*f,cy+s*43,cx+82*f,cy+s*13),94,2.72,{life:1.18});
        }
      }]
    ]},
    {name:'월식의 옥토끼',moves:[
      ['달그림자 사이',a=>{
        const cx=clamp(a.px,112,W-112),cy=clamp(a.py,95,H-95);
        for(let i=0;i<3;i++){
          const x=cx+(i-1)*38*a.turn;
          a.arc(x,cy,46,a.turn>0?0:pi,pi*1.16,17,.86+i*.48,.33);
        }
        if(a.angry)a.arc(cx,cy,64,a.turn>0?pi:0,pi*.96,12,2.69,.33);
      }],
      ['달을 딛는 발',a=>{
        const x=clamp(a.px,113,W-113),y=clamp(a.py,88,H-88);
        const first=[x-59*a.turn,y-31],second=[x+48*a.turn,y+26];
        a.ring(...first,28,9,.84,.29);
        const hop=a.glide(...first,1.08,.38);
        a.disc(...first,15,1.48,.23,hop);
        const leap=a.glide(...second,1.81,.49);
        a.ring(...second,36,11,2.30,.34,leap);
        if(a.angry){const last=a.glide(x,y,2.86,.35);a.disc(x,y,19,3.24,.27,last)}
      }],
      ['차고 기우는 달',a=>{
        const cx=clamp(a.px,97,W-97),cy=clamp(a.py,95,H-95);
        // The dark center stays safe during the outer halo, then becomes the target.
        a.arc(cx,cy,61,a.aim+pi,pi*1.55,13,.88,.36);
        a.arc(cx,cy,34,a.aim+pi,pi*1.55,10,1.41,.27);
        a.disc(cx,cy,21,1.95,.34);
        a.arc(cx,cy,49,a.aim+a.turn*pi/2,pi*1.11,12,2.50,.31);
        if(a.angry)a.arc(cx,cy,72,a.aim-a.turn*pi/2,pi*.91,10,3.03,.29);
      }]
    ]},
    {name:'밤기차 기관룡',moves:[
      ['전철기 분기',a=>{
        const sign=a.turn,entry=sign>0?43:W-43,exit=W-entry;
        const y=clamp(a.py,80,H-80),endY=y+(y<H/2?52:-52),switchX=W/2;
        a.stroke(entry,y,switchX,y,16,.88,.52);
        a.stroke(switchX,y,switchX+sign*65,endY,17,1.41,.4);
        a.stroke(switchX+sign*65,endY,exit,endY,17,1.82,.53);
        if(a.angry)a.shot(exit,endY,sign>0?pi:0,130,2.57,{life:1.9,radius:5});
      }],
      ['차단기가 내리면',a=>{
        const crossing=clamp(a.px,110,W-110),railY=clamp(a.py,102,H-102);
        a.stroke(crossing-67,railY-40,crossing-14,railY-40,8,.94,1.21);
        a.stroke(crossing+14,railY+40,crossing+67,railY+40,8,.94,1.21);
        const rush=a.glide(a.turn>0?W-73:73,railY,1.72,.75);
        a.stroke(28,railY,W-28,railY,22,1.72,.44,rush);
        if(a.angry)a.stroke(28,railY+(railY<H/2?29:-29),W-28,railY+(railY<H/2?29:-29),14,2.75,.34);
      }],
      ['끊어진 객차',a=>{
        const rail=clamp(a.px,86,W-86),dir=a.turn,firstY=dir>0?33:H-33;
        // Short carriages leave a two-beat crossing window mid-train.
        for(const [i,t] of [0,.38,1.32,1.70].entries()){
          a.shot(rail,firstY,dir*pi/2,i%2?110:120,.81+t,{life:2.15,radius:6});
          a.shot(rail+13,firstY,dir*pi/2,i%2?110:120,.81+t,{life:2.15,radius:5});
        }
        if(a.angry)a.shot(rail-38,H-firstY,-dir*pi/2,118,1.79,{life:2.1,radius:6});
      }]
    ]},
    {name:'폭풍유리 지휘자',moves:[
      ['갈라진 번개 지휘봉',a=>{
        const x=clamp(a.px,118,W-118),y=clamp(a.py,88,H-88),side=a.turn;
        const tip=[x+side*12,y-13],elbow=[x-side*28,clamp(y-61,36,H-112)];
        a.stroke(x+side*12,29,...elbow,10,.86,.25);
        a.stroke(...elbow,...tip,11,1.12,.27);
        a.stroke(...tip,x-side*61,y+39,9,1.45,.29);
        a.stroke(...tip,x+side*52,y+48,9,1.45,.29);
        if(a.angry)a.disc(x-side*61,y+39,19,1.98,.31);
      }],
      ['쉼표 뒤의 속주',a=>{
        const x=clamp(a.px,120,W-120),y=clamp(a.py,89,H-89);
        a.arc(x,y,55,a.aim+pi,pi*1.5,11,.93,.43);
        for(let i=0;i<3;i++){
          const cx=x+(i-1)*48*a.turn;
          a.arc(cx,y,32,i%2?pi/2:-pi/2,pi*1.24,11,2.12+i*.26,.24);
        }
        if(a.angry){a.disc(x,y,17,3.07,.23);a.arc(x,y,45,a.aim+pi,pi*1.5,8,3.52,.2)}
      }],
      ['폭풍의 합주',a=>{
        const left=[72,79],right=[W-72,86],bass=[W/2,H-51];
        const lead=a.turn>0?left:right,reply=a.turn>0?right:left;
        fan(a,...lead,bearing(...lead,a.px,a.py),3,.22,111,.89,{curve:a.turn*.34,life:2.13});
        a.stroke(...reply,...bass,9,1.55,.35);
        a.arc(...bass,64,-pi/2,pi*.93,13,2.12,.32);
        fan(a,...reply,bearing(...reply,a.px,a.py),3,.22,111,2.39,{curve:-a.turn*.34,life:1.9});
        if(a.angry)a.stroke(...lead,...reply,13,3.22,.37);
      }]
    ]}
  ];
})();
if(typeof module!=='undefined')module.exports=ThornMainScores;
