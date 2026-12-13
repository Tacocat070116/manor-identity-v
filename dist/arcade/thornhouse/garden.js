const Abyss=(()=>{
"use strict";
function toolkit(ctx){
 const r=Math.round;
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(r(x),r(y),r(w),r(h))};
 const dot=(x,y,c)=>box(x,y,1,1,c);
 function line(x,y,u,v,c){
    x=r(x);y=r(y);u=r(u);v=r(v);let n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
    for(let i=0;i<=n;i++)dot(x+(u-x)*i/n,y+(v-y)*i/n,c)
 }
 function path(pts,c){for(let i=2;i<pts.length;i+=2)line(pts[i-2],pts[i-1],pts[i],pts[i+1],c)}
 function quad(x,y,a,b,u,v,c){let last=[x,y];for(let i=1;i<=20;i++){const t=i/20,s=1-t,p=[x*s*s+2*a*s*t+u*t*t,y*s*s+2*b*s*t+v*t*t];line(...last,...p,c);last=p}}
 function disc(x,y,r1,c,ry=r1){for(let j=-Math.floor(ry);j<=ry;j++){const w=Math.floor(Math.sqrt(Math.max(0,1-j*j/(ry*ry)))*r1);box(x-w,y+j,w*2+1,1,c)}}
 function poly(pts,c){let ay=pts.map(a=>a[1]),mi=Math.min(...ay),ma=Math.max(...ay);for(let y=mi;y<ma;y++){let xx=[];for(let i=0;i<pts.length;i++){let [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length];if((y1<=y&&y2>y)||(y2<=y&&y1>y))xx.push(x1+(x2-x1)*(y-y1)/(y2-y1))}xx.sort((a,b)=>a-b);for(let i=1;i<xx.length;i+=2)box(Math.ceil(xx[i-1]),y,1+Math.floor(xx[i])-Math.ceil(xx[i-1]),1,c)}}
 function spark(x,y,w,c,hi,h=w+1){line(x-w,y,x+w,y,c);line(x,y-h,x,y+h,c);if(w>=3){box(x-1,y-1,3,3,c);box(x,y-1,1,3,hi)}dot(x,y,hi)}
 function seed(t=66){return ()=>((t=(Math.imul(t,1664525)+1013904223)>>>0)/4294967296)}
 function shape(x,y,rows,sw,flip=false,v=false){rows.forEach((q,j)=>{for(let i=0;i<q.length;i++)if(sw[q[i]])dot(x+(flip?-i:i),y+(v?-j:j),sw[q[i]])})}
 return {dot,box,line,path,quad,disc,poly,spark,seed,shape}
}

const Sun=(()=>{
 const names=['흰장미의 난간','낙화의 다리','해바라기 들녘','물빛 정원','석양의 포도원','달맞이 초원','단풍의 별궁'];
 const notes=['흰 장미가 핀 돌난간 너머로 성이 보이고 석회암 바닥에 잎 그림자가 진다.','벚꽃이 흩날리는 붉은 다리 위로 오래된 나무판이 이어진다.','해바라기 너머로 풍차가 보이고 흙길이 풀밭을 가로지른다.','흰 돛이 보이는 바닷가에 수련이 피고 쪽빛 모자이크가 펼쳐진다.','종탑 아래 포도 덩굴을 따라 벽돌 산책로가 노을빛으로 물든다.','달빛 아래 들꽃 사이로 풀밭에 묻힌 둥근 석조 유적이 드러난다.','눈 덮인 산을 마주한 별무늬 석판 위로 단풍잎이 내려앉는다.'];
 const P=[
 '282e31 343b38 40443d 494d44 52554a 5e6052 696b59 747560 827e65 989073 1e252a 192f2d 284536 42613b 738546 acc16b 3d4041 67665c 898572 b0a589 e5d1ae 827557 b79f74 f3dfae fff1da 547575 7ea198 8fbed0 badddc eee9cb fff2c8 ffffa7',
 '2a2230 352934 3c333b 4b3c42 57454a 654e50 755756 836261 956d61 a87e6b 261d2d 242535 3a3545 554358 7a5665 9e6568 422631 713638 9f4a3f c47354 eda169 793954 bd5b76 ec90a0 ffcfca 806a87 a28298 d58f97 f4b3a6 ffd6ad ffe3bd fffacc',
 '253431 2a3b31 35452e 3f502f 4b5a36 58653a 686f3e 787f4b 939651 a0a950 21262a 35362d 504539 63533b 78643e 947746 482f25 704937 935e3c b5834c eab86c 9d5620 d1891b f7bd28 ffe270 697949 8fa652 6da6b8 9bc9c7 eaeccf fcf1b2 fff696',
 '162734 213242 263d48 2e4751 34535d 3e5d64 47696d 537574 688784 779a8b 13212d 114050 135c65 1b7a7d 39a199 84c5af 313f48 55666c 78888a a5aaa2 d4d1b3 793f66 b55879 e88aa0 ffe8ce 4c838a 83b9b6 609bbd 88c8d2 dcecdc fff1ce fbfbad',
 '2e222b 372732 412f35 4f3b3b 5f453e 6b4e42 795849 895f4b 986e54 a17a56 251b2a 2c2928 46412d 696139 928339 c69443 3e2830 684033 936040 b18450 e2af63 3f213c 643054 95527b dc8294 815063 b66358 d76854 f89153 fcb65c ffe095 fff094',
 '1d2337 232c42 2c364b 344056 394861 48566e 516582 617896 8194ac 9caeca 111926 172637 213345 254956 336878 50a194 313d52 414f68 576682 798daa a4b2c9 4b3c83 746ac8 a197f1 c6e0ff 44457b 766694 2e336f 635a9e b18ab8 f9eac9 feffa4',
 '232431 2e303e 353947 40434f 484c55 52585e 5c6267 6c706e 7f8078 8f8c7f 1c1e2b 3b2930 5d3433 863f2b b45028 e47325 38292c 674131 94653a bb8d4a eec275 a43325 dc5926 f38e32 fdc85c 6f7986 9a9e9f 849cb3 b3c4c4 ebdac9 fde2a0 fff2a2'
 ].map(s=>s.split(' ').map(a=>'#'+a));
 const W=512,H=360,abs=Math.abs,fl=Math.floor,R=Math.round,hyp=Math.hypot,S=Math.sin,C=Math.cos,pi=Math.PI;
 const hash=(x,y)=>{let s=(Math.imul(x,3119) +Math.imul(y,1812433253))|0;s=Math.imul(s^(s>>>15),2246822519);s=Math.imul(s^(s>>>13),3266489917);return ((s^(s>>>16))>>>0)/4294967296};
 function draw(c,k){
  const T=toolkit(c),p=P[k],rnd=T.seed(210006+347*k),I=n=>fl(rnd()*n);
  const d=(x,y,i)=>T.dot(x,y,p[i]),b=(x,y,w,h,i)=>T.box(x,y,w,h,p[i]),l=(x,y,u,v,i)=>T.line(x,y,u,v,p[i]),disk=(x,y,r,h,i)=>T.disc(x,y,r,p[i],h),a=(s,i)=>T.path(s,p[i]),pl=(s,i)=>T.poly(s,p[i]),q=(x,y,u,v,X,Y,i)=>T.quad(x,y,u,v,X,Y,p[i]);
  const ink=new Int8Array(W*H),light=new Int8Array(W*H);
  function patch(x,y,r,h,v){
    const x1=Math.round(x),y1=Math.round(y);
    for(let j=-h;j<=h;j++){
      let len=Math.floor(Math.sqrt(Math.max(0,1-j*j/(h*h)))*r);
      if(y1+j>=0&&y1+j<H&&x1+len>=0&&x1-len<W)
         light.fill(v,(y1+j)*W+Math.max(0,x1-len),(y1+j)*W+Math.min(W,x1+len+1));
    }
  }
  // Low evening sun through broad, broken tree crowns.
  for(let i=0;i<16;i++){
    let x=I(560)-25,y=i<8?I(38):H-I(57);
    if(i>=8){x=I(55)+15;y=I(352)}
    const long=k===5?6:14;
    for(let j=0;j<long;j++){
     const sx=x+I(66)-24,sy=y+I(45)-28;
     patch(sx,sy,8+I(21),6+I(11),-1-I(2));
     for(let m=0;m<13;m++)patch(sx+I(57)-29,sy+I(36)-18,2+I(6),1+I(4),-1-I(2));
    }
  }
  let px=[43,-32,118,-22,21,0,79][k];
  const stone=(x,y,w,h,alt=false)=>{
    let yy=fl(y/h),xx=fl((x+((yy%2)?w*.5:0))/w),u=(x+((yy%2)?w*.5:0))%w,v=y%h;
    const v1=hash(xx,yy),v2=hash(yy,xx*121+12);
    let n=(v1<.23?-1:v1>.77?1:0);
    if((v===0||u===0))n-=1+(v2>.6||u<4||v<3?1:0);
    else if(v===h-1||u===1)n+=1;
    else if((v===1||u===w-1)&&((u+v2*w)%9)<3)n--;
    if(v1>.82&&v<9&&v>0&&u===fl(v2*w*.6+v*.6+S(v*1.2)*1.8))n-=1;
    if(alt&&Math.min(u,v,w-u,h-v)===2)n+=1;return n
  };
  // Native indexed ground, including seams that follow the material.
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   let off=y*W+x, bit=(x+y)&1, hsh=hash(x,y),g=0,mix=0,
    X=x-256,Y=(y-180)*1.46,r=hyp(X,Y),theta=Math.atan2(Y,X),
    cloud=S(x*.044+S(y*.087)*1.2)+C(y*.092+S(x*.053))+S((x+y)*.071);
   let edge=Math.min(y-16,(x-10)*1.65,(W-x-10)*1.65,(H-y-10)*1.15);
   let z=x+(y-H)*1.31+px,beam=((z%199)+199)%199;
   let sun=beam<34?1:beam<41?0:beam<54?1:beam>82&&beam<144?-1:0;
   if(k===5)sun=beam<24?1:0;
   if(beam<53&&edge>20&&y>230+S(x*.111)*14+cloud*18+22*hsh) sun+=1;
   if(y<72+19*cloud+hsh*12)sun=Math.min(sun,0);
   let shade= R(.44*cloud+(hsh-.5)*.66+bit*.15-.16)+light[off]+sun;
   if(edge<0)shade-=3;else if(edge<9)shade-=2;else if(edge<24)shade--;
   if(k===0){
    g=4+stone(x+39,y+7,38,20);
    if(abs(X)>204&&abs(X)<219||abs(Y)>178&&abs(Y)<193)g-=1;
    if(abs(X)==206||abs(X)==218||abs(Y)>178&&abs(Y)<180||abs(Y)>191&&abs(Y)<193)g+=2;
    if(Math.abs(r-64)<1.2||Math.abs(r-58)<.85||Math.abs(r-46)<1)g+=2;
    let petal=abs(C(theta*4));
    if(r<59&&(Math.abs(r-44*petal-5)<1.5||Math.abs(r-35*petal-7)<.7))g+=2;
    if(Math.abs(r-9)<1.3)g+=2;
   }
   if(k===1){
    let row=fl((x+8)/15),u=(x+8)%15,v=(y+fl(hash(row,3)*62))%85;
    let grain=S(x*2.4+S(y*.06+row)*1.2)*S(y*.15+row);
    g=4+(hash(row,fl((y+fl(hash(row,3)*62))/85))<.3?-1:0);
    if(!u||!v)g-=2;else if(u===1||v===84)g++;else if(grain>.76)g++;else if(grain<-.8)g--;
    if((u===3||u===11)&&(v===2||v===82))g-=2;
    if(abs(Y)>165&&abs(Y)<186){g=3+stone(x,y,96,12);if(abs(Y)>182||abs(Y)<168)g++}
    if((abs(X)==190||abs(X)==191)&&abs(Y)<165)g+=1
   }
   if(k===2){
    const turf=(hash(fl(x/6),fl(y/4))-.5)*1.5;
    g=4+R(turf+.46*cloud+(hash(x>>1,y)-.5)*1.2);
    let path=Math.min(abs(X+S(y*.033)*13)-40,abs(Y+S(x*.025)*15)-41);
    if(path<cloud*4+(hsh-.5)*9&&r>42+cloud*6){
     mix=1;g=5+R(turf)-((hash(x>>1,y))<.04?1:0)
    }
    if(hyp(X,Y)<34&&hsh<.025)g+=2;
   }
   if(k===3){
    let A=600+x+2*y,B=900+x-2*y,U=A%37,V=B%37;
    g=4+(hash(fl(A/37),fl(B/37))<.28?-1:0);
    if(U<2||V<2)g--;else if(U===2||V===36)g++;
    if(abs(U-18)+abs(V-18)<4)g++;
    const wave=r+7*S(theta*6);
    if(abs(wave-70)<1.1||abs(wave-65)<1.1||abs(wave-32)<1.3||abs(r-76)<1.1)g+=2;
    if(abs(X)>189&&abs(X)<206||abs(Y)>152&&abs(Y)<169){g-=1;if((U<4||V<4))g+=2}
   }
   if(k===4){
    let u=fl((x+700+y*2)/12),v=fl((700+x-y*2)/12),aa=(x+700+y*2)%12,bb=(700+x-y*2)%12;
    const across=((u+v)%4)<2;
    let seam=across?bb:aa,other=across?aa:bb,
     joint=across?(u+v)%4===0:(u+v)%4===2;
    let tint=hash(across?u-((u+v)%4):v-((u+v)%4)+2,across?v:u);
    g=4+(tint>.75?1:tint<.25?-1:0);
    if(seam<2||joint&&other<2)g-=1;
    else if(seam==2||joint&&other==2)g++;

    if(abs(X)>210||abs(Y)>192)g=3+stone(x,y,37,16);
    if(abs(X)===210||abs(Y)>191&&abs(Y)<193)g-=1;
    if(abs(X)===211||abs(Y)>193&&abs(Y)<195)g+=1;
    const oval=hyp(X,Y*1.26);
    if(abs(oval-74)<1.3||abs(oval-69)<.9)g+=2;
    if(oval<74&&oval>63&&S(theta*42)>.45)g+=1;
    if(oval<56){g=4+stone(x,y,33,15);
      if(abs(oval-53)<1.6||abs(oval-48)<1.2)g+=2;
      let rr=abs(X),tt=Y+7;
      if(abs(hyp(rr-17,tt+14)-13)<1.45&&tt<-7||abs(hyp(rr-29,tt+16)-5)<1&&tt<-15)g+=2;
      if(abs(X)<1.1&&Y>-35&&Y<-10)g+=2;
      for(let n=0;n<3;n++)for(let j=0;j<3-n;j++){
       const px=(j-(2-n)*.5)*14,py=-4+n*12;if(abs(hyp(X-px,Y-py)-5.5)<1.3)g+=2;
      }
    }
   }
   if(k===5){
     g=4+R((hash(x>>2,y>>2)-.5)*1.4+.36*cloud+(hash(x>>1,y)-.5)*1.16);
     const cut=r+cloud*2+hsh*3;
     if((cut>48&&cut<83||cut>129&&cut<153||abs(X)<22||abs(Y)<21)&&r>25&&cloud<2){
       g=4;mix=2;
       if(abs(S(theta*(r>100?21:13)))<.15)g-=2;else if(abs(S(theta*(r>100?21:13)))<.31)g++;
       if(cut<52||cut>79&&cut<85||cut>128&&cut<133||cut>149)g++;
       if(abs(r-63)<1.5||abs(r-140)<1.5)g++;
       if(abs(X)<22||abs(Y)<21){g=4+stone(x+15,y+9,37,16);
        if(abs(X)===21||abs(Y)>19&&abs(Y)<21)g--;
        if(abs(X)===20||abs(Y)>17&&abs(Y)<19)g++;
      }
      if(abs(r-66)<1.1||abs(r-138)<.75)g-=1;
      if(S(theta*24)>.8&&abs(r-66)<8)g+=1;
     }else {mix=3;if(abs(r-33)<1.3||abs(r-41)<.8||r<30&&abs(r-22*abs(S(theta*3)))<1.5){mix=2;g=6}}
   }
   if(k===6){
    let u=(x+16)%32,v=(y+10)%24,t=Math.min(u,32-u)+Math.min(v,24-v),
     md=Math.max(abs(X),abs(Y),(abs(X)+abs(Y))*.707);
    g=4+(hash((x+16)>>5,fl((y+10)/24))>.75?1:0);
    if(t<6)g-=1;else if(t===6||(!u||!v))g-=2;else if(u===1||v===23||t===7)g++;
    if(abs(md-81)<1.2||abs(md-75)<1||abs(md-67)<1)g+=3;
    if(md<65&&abs(md+S(theta*4)**2*34-58)<1.7)g+=2;
    if((abs(X)>183&&abs(X)<196)||(abs(Y)>157&&abs(Y)<170)){g=3;if(abs(X)==184||abs(X)==195||abs(Y)>158&&abs(Y)<160||abs(Y)>168)g+=2}
   }
   let j=Math.max(0,Math.min(9,g+shade));
   if(mix===1)j=11+Math.min(4,Math.max(0,fl((j-1)/2)));
   if(mix===2)j=[1,2,16,3,17,5,18,6,7,8][j];
   if(mix===3)j=[0,1,12,2,3,13,13,4,5,14][j];
   ink[off]=j;
  }
  const img=c.createImageData(W,H),rgba=img.data,pal=p.map(s=>parseInt(s.slice(1),16));
  for(let j=0;j<ink.length;j++){let z=pal[ink[j]];rgba[j*4]=z>>>16;rgba[j*4+1]=z>>>8&255;rgba[j*4+2]=z&255;rgba[j*4+3]=255}
  c.putImageData(img,0,0);
  // Shallow marks, chips, chipped mortar and straw.
  for(let i=0;i<(k===2||k===5?3150:1280);i++){
    let x=I(W),y=I(H),j=ink[y*W+x],tone=j+(rnd()>.41?1:-1);
    if((j<10&&tone>=0&&tone<=9)||(j>=11&&j<=14&&tone>=11&&tone<=14)){
      if((k===2&&j<10||k===5&&j<15)&&rnd()<.84){l(x,y,x+I(3)-1,y-I(3),tone);if(!I(4))l(x-1,y,x-2,y-1,tone)}
      else if(k===1)b(x,y,1,1+I(7),tone);else b(x,y,1+I(3),1,tone)
    }
  }
  // Outdoor horizon and distant skyline.
  let sy=[116,365,374,101,154,367,351][k];
  b(0,0,W,23,27);b(0,4,W,17,28);b(0,10,W,9,29);
  for(let i=0;i<(k===5?65:26);i++){
   let x=I(W),y=I(12);if(k===5){d(x,y,I(2)?19:29);continue}
   let w=7+I(19);
   disk(x,y,w,1,29);disk(x+5,y-1,fl(w*.54),1,29);b(x-I(9),y+1,I(19)+2,1,28);
  }
  disk(sy,7,k===5?6:8,8,29);disk(sy,7,k===5?5:6,6,30);
  if(k===5)disk(sy+3,5,4.8,4.5,28);
  for(let x=0;x<W;x++){

   let y=R(11+S(.037*x)*2+S(x*.104)+S(x*.019)*2)+(I(5)===0?1:0);
   if(k===6||k===1){
    let z=abs((x+17)%66-33)*.45+S(.093*x)*2.5+4+S(x*.37);
    y=Math.min(y,R(z));b(x,y,1,10,26);
    if(k===6&&z<7+S(x*.81)+S(.037*x)*1.7)b(x,y,1,1+I(3),29);
   }else b(x,y,1,22-y,26);
   let h=R(15+S(x*.058)*1.5+S(x*.021)*2)-I(2);
   b(x,h,1,23-h,25);
  }
  function tower(x,y,w){
    b(x-w,y,w*2,20-y,25);b(x-w+1,y,w-1,19-y,26);
    for(let j=0;j<=w+2;j++)b(x-j,y-w-2+j,2*j+1,1,25);
    l(x,y-w-4,x,y,25);b(x-1,y+1,2,3,29);b(x-w-1,y+w+1,w*2+3,1,25)
  }
  if(k===6){for(let [x,h,w] of [[68,3,21],[90,0,18],[105,4,18],[172,2,20],[187,1,15],[319,2,24],[383,4,15],[403,1,20],[421,3,15]]){pl([[x-w,12],[x,h],[x+w,12]],25);pl([[x-w,12],[x,h],[x-5,12]],26);pl([[x-w*.6,h+(12-h)*.6],[x,h],[x+w*.48,h+(12-h)*.48],[x+3,h+3],[x+1,h+5],[x-2,h+3]],29);d(x-1,h,30)}}
  if(k===0){for(let [x,y,w] of [[330,11,3],[344,8,4],[350,12,4],[358,9,2],[315,13,2],[84,11,2],[75,9,2]])tower(x,y,w)}
  if(k===4){for(let [x,y,w] of [[340,14,3],[370,10,5],[398,13,3]])tower(x,y,w);b(118,6,7,15,25);b(118,7,3,10,26);pl([[115,6],[121,0],[127,6]],25);b(120,7,3,4,29);b(121,9,1,3,25);b(103,14,27,5,25);pl([[101,14],[109,10],[122,14]],25)}
  if(k===2){
   for(let x of [99,359]){pl([[x-4,19],[x-1,6],[x+1,6],[x+5,19]],17);b(x-1,6,3,10,20);b(x-2,13,2,4,10);for(let t=0;t<4;t++){let u=t*pi*.5+.58,X=x+C(u)*10,Y=7+S(u)*10;l(x,7,X,Y,16);l(x+C(u)*4+S(u),7+S(u)*4-C(u),X+S(u),Y-C(u),17);l(x+C(u)*5,7+S(u)*5,X,Y,19)}d(x,7,30)}
  }
  if(k===3){
    b(0,13,W,10,14);for(let i=0;i<130;i++)b(I(W),13+I(8),1+I(6),1,I(2)?15:13);
    for(let x of [89,164,367]){b(x-7,14,15,2,25);l(x,2,x,13,16);pl([[x-1,3],[x-1,13],[x-7,13]],30);pl([[x+1,5],[x+1,13],[x+5,13]],29)}
  }else if(k!==6){
   for(let x=0;x<W;x+=3){
    let y=I(4)+16;
    if(abs(x-sy)<20)continue;
    if(k===0||k===4){if(!I(5)){disk(x,15,1+I(2),3+I(5),11);b(x,13,1,5,13)}}
    else{disk(x,y,3+I(3),2+I(3),12);disk(x-1,y,3,2,13)}
   }
  }
  if(k===2){for(let x=0;x<W;x++)b(x,17+I(4),1,6,7+I(2))}
  if(k===5){
    for(let i=0;i<42;i++){
     let theta=i*2.4,r=49+i%5+fl(i/17)*38;
     if(abs(C(theta)*r)<23||abs(S(theta)*r)<23)continue;
     let x=256+C(theta)*r,y=180+S(theta)*r/1.46;
     for(let j=0;j<5;j++)l(x-3+j,y,x-4+j+I(4),y-I(6),12+I(3));
     if(i%2===0){b(x,y-3,2,1,22);d(x,y-4,23)}
    }
    for(let j=0;j<9;j++){let t=(j+.5)*2*pi/9;
      let x=256+C(t)*105,y=180+S(t)*72;
      if(abs(y-180)<18||abs(x-256)<25)continue;
      T.spark(x,y,1,p[15],p[8],2)
    }
  }
  // A native wall strip for each biome. The landscape shows through its gaps.
  function edge(len,top=false){
   const y=top?22:10;

   if(!top)b(0,0,len,11,10);
   b(0,y,len,2,10);b(0,y+2,len,1,1);
   if(k===0){
    b(0,y-3,len,3,16);b(0,y-2,len,1,17);b(0,y-4,len,1,19);b(0,y-5,len,1,20);
    for(let x=1;x<len;x+=9){
     b(x,y-10,5,5,17);b(x+1,y-9,2,4,19);b(x,y-6,5,1,20);d(x+1,y-9,20);d(x+2,y-8,20);b(x,y-10,5,1,16)
    }
    b(0,y-12,len,1,20);b(0,y-11,len,1,18);
    for(let x=1;x<len;x+=45){
     b(x,y-13,8,13,16);b(x+1,y-11,6,8,18);b(x+1,y-11,2,7,19);b(x-1,y-14,10,3,17);b(x-1,y-14,10,1,20);b(x,y-13,7,1,19);b(x-1,y-3,10,2,18);b(x,y-3,7,1,20);
     if(top&&x%2===0){disk(x+3,y-17,2,2,19);d(x+2,y-18,20)}
    }
   }else if(k===1){
     b(0,y-4,len,4,16);b(0,y-2,len,1,17);b(0,y-5,len,1,19);b(0,y-11,len,3,16);b(0,y-11,len,1,19);b(0,y-10,len,1,18);
     for(let x=0;x<len;x+=11){b(x,y-8,3,3,17);b(x,y-8,1,3,18);d(x,y-7,20)}
     for(let x=3;x<len;x+=44){b(x,y-14,6,15,16);b(x+1,y-13,3,12,18);b(x+1,y-10,1,8,19);b(x-1,y-13,8,2,10);b(x,y-14,6,2,20);b(x+1,y-16,4,2,16);b(x+2,y-17,2,2,19);b(x-1,y-2,8,3,16);b(x-1,y-2,7,1,19)}
   }else if(k===2){
    b(0,y-3,len,5,3);
    for(let x=0;x<len;x+=4){b(x,y-5+I(3),4,5,5+I(2));d(x,y-6,8)}
    for(let x=0;x<len;x+=24){b(x,y-8,24,4,16);b(x+1,y-8,22,3,18);b(x,y-9,24,1,20);
      let ht=9+I(4);b(x,y-ht,5,ht+1,16);b(x+1,y-ht,3,ht-1,18);b(x+1,y-ht,1,ht-2,19);b(x,y-ht,5,1,20);d(x+2,y-7,16);
      l(x+6,y-6,x+9,y-6,17);l(x+14,y-7,x+18,y-7,19)}
    for(let x=0;x<len;x+=3)l(x,y+2,x+I(6)-3,y-I(5),5+I(3))
   }else if(k===3){
     if(!top){for(let i=0;i<len*1.7;i++)b(I(len),I(y),3+I(9),1,11+I(4))}
     for(let x=0;x<len;x+=18){
      b(x,y-5,18,6,16);b(x+1,y-5,17,4,17);b(x+1,y-5,16,2,19);b(x+1,y-3,16,1,18);b(x+2,y-5,5,1,20)
     }
     for(let x=0;x<len;x+=42){
      b(x,y-8,9,10,16);b(x+1,y-8,6,8,17);b(x,y-9,9,3,19);b(x-1,y-8,11,2,18);b(x,y-8,9,1,20);b(x+4,y-5,2,3,15)
     }
   }else if(k===4){
     for(let j=0;j<2;j++)for(let x=-j*9;x<len;x+=18){let y0=y-j*4-4;b(x,y0,18,4,16);b(x+1,y0,16,3,17+I(2));b(x+2,y0,14,1,19);b(x+2,y0+2,3+I(4),1,17)}
     b(0,y-11,len,3,16);b(0,y-11,len,1,19);b(0,y-10,len,1,18);
     for(let x=1;x<len;x+=56){b(x,y-12,9,13,16);b(x+1,y-10,6,10,18);b(x-1,y-12,11,3,17);b(x,y-13,9,2,19);b(x+2,y-12,6,1,20)}
   }else if(k===5){
    b(0,y-5,len,5,16);b(0,y-5,len,1,18);b(0,y-3,len,1,17);b(0,y-10,len,1,11);
    for(let x=0;x<len;x+=6){b(x,y-12,1,8,10);b(x-1,y-12,3,2,11);d(x,y-13,18)}
    for(let x=0;x<len;x+=48){b(x,y-14,7,15,10);b(x+1,y-14,5,14,16);b(x+1,y-14,2,13,17);b(x-1,y-14,9,2,17);b(x-1,y-15,9,1,19);b(x+2,y-11,3,5,11);b(x+3,y-10,1,3,23);d(x+3,y-9,24)}
   }else{
    b(0,y-10,len,10,16);b(0,y-9,len,6,2);b(0,y-9,len,1,4);b(0,y-4,len,1,4);b(0,y-3,len,1,17);b(0,y-1,len,1,18);
    for(let x=0;x<len;x+=9){b(x,y-9,2,7,0);b(x+1,y-9,1,6,5);l(x+3,y-8,x+7,y-5,4)}
    b(0,y-13,len,3,10);b(0,y-12,len,1,18);b(0,y-13,len,1,8);
    for(let x=0;x<len;x+=45){b(x,y-15,7,17,10);b(x+1,y-12,5,13,3);b(x+1,y-12,1,13,6);b(x-1,y-14,9,3,17);b(x-1,y-14,9,1,19);b(x+2,y-9,3,2,18);d(x+3,y-10,20);b(x-1,y-2,9,1,18)}
   }
  }
  edge(W,true);c.save();c.translate(W,H);c.scale(-1,-1);edge(W);c.restore();
  c.save();c.translate(W,0);c.rotate(pi/2);edge(H);c.restore();
  c.save();c.translate(0,H);c.rotate(-pi/2);edge(H);c.restore();
  function leaf(x,y,u,v,size,pal){
   const n=hyp(x-u,y-v)||1,dx=(u-x)/n,dy=(v-y)/n;
   for(let j=0;j<=n;j++){
    let t=j/n,r=size*S(t*pi),X=x+j*dx,Y=y+j*dy;
    l(X-r*dy,Y+r*dx,X+r*dy,Y-r*dx,pal[0]);l(X,Y,X-r*dy,Y+r*dx,pal[1]);if(r>1.5&&t<.7)d(X,Y,pal[2])
   }
  }
  const greens=k===2?[2,4,6,8,9]:k===6?[11,12,13,14,15]:[11,12,13,14,15];
  const bunch=(x,y,w,h,n,sw=greens)=>{
   disk(x,y,Math.max(w-3,2),Math.max(h-2,1),sw[0]);
   for(let j=0;j<n;j++){
    let f=rnd()*pi*2,r=Math.sqrt(rnd()),X=x+C(f)*r*w,Y=y+S(f)*r*h,m=S(f)>0?1:0;
    disk(X,Y,2+I(4),1+I(3),sw[m]);
   }
   for(let idx=0;idx<n*1.55;idx++){
    let f=rnd()*pi*2,r=Math.sqrt(rnd()),X=x+C(f)*r*w,Y=y+S(f)*r*h,ang=f+rnd()*.94-.47,
      g=Math.max(0,Math.min(2,fl((y-Y)/h*1.2+1.28+rnd()*.65)));
    leaf(X,Y,X+C(ang)*(2+I(6)),Y+S(ang)*(2+I(4)),1+I(2),sw.slice(g,g+3));
   }
   for(let j=0;j<n*.85;j++){
    let f=rnd()*pi*2,r=rnd(),X=x+C(f)*r*w,Y=y+S(f)*r*h;
    b(X,Y,1+I(3),1,sw[I(4)])
   }
  }
  // Distinct species, large enough for the silhouette to survive at 1x.
  function flower(x,y,s=1){
   if(k===0){
    if(s<1){disk(x,y,2,1.5,22);b(x-1,y-2,2,2,24);d(x+1,y-1,23);return}
    T.shape(x-4,y-4,['...aaa...','.acbbbba.','.bcddbab.','acbaabcd.','acbdcabbc','bccabcaba','.bcbbdbc.','..aabba..'],{a:p[21],b:p[22],c:p[23],d:p[24]})
   }else if(k===1){
    if(s<1){b(x-1,y,2,2,23);d(x,y,24);return}
    T.shape(x-2,y-2,['.cc..','.db.d','cbabc','cbbbc','.c.c.'],{a:p[16],b:p[22],c:p[23],d:p[24]})
   }else if(k===2){
    l(x,y,x,y+9,2);leaf(x,y+8,x-6,y+2,2,[2,5,8]);leaf(x,y+5,x+6,y+1,2,[2,5,8]);
    if(s<1){disk(x,y,3.5,3,22);disk(x,y-1,3,2,23);disk(x,y,1.5,1.5,16);return}
    for(let j=0;j<12;j++){let t=j*.524;l(x,y,x+C(t)*6,y+S(t)*5,22);l(x,y,x+C(t+.13)*(6+I(2)),y+S(t+.13)*(5+I(2)),S(t)<0?24:23)}
    disk(x,y,3,2.5,16);disk(x-.5,y-.5,2,1.5,17);d(x-1,y,10);d(x,y-1,19)
   }else if(k===3){
    disk(x,y+1,7,2,11);disk(x-3,y,5,2,14);l(x-6,y,x-4,y,15);
    if(s<1){b(x-2,y-3,5,2,22);b(x-1,y-4,2,2,24);return}
    T.shape(x-5,y-7,['.....c.....','..d.dbc.c..','..cbcdbcb..','c.bbcdcbb.c','bccbcccbccb','.bccbdbccb.','...bbcbb...','....aaa....'],{a:p[21],b:p[22],c:p[23],d:p[24]});
   }else if(k===4){
    for(let j=0;j<4;j++)for(let w=0;w<4-j;w++){let X=x+w*2+j-4,Y=y+2*j;disk(X,Y,1.6,1.6,21);b(X-1,Y-1,2,2,22);d(X-1,Y-1,I(5)?23:24)}
    leaf(x,y-2,x+4,y-6,2,[12,13,14])
   }else if(k===5){
    let n=s<1?3:5; l(x,y,x-1,y-n*2,14);for(let j=0;j<n;j++){
     let X=x+(j%2?1:-2),Y=y-j*2;
     b(X-1,Y-1,3,2,21);b(X-1,Y-2,2,2,22);d(X,Y-1,23);if(j===n-1)d(X,Y-2,24)
    }
   }else{
    for(let j=0;j<5;j++){let f=.6+j*.49;l(x,y,x+C(f)*5,y-S(f)*5,I(2)?22:23)}
    b(x-1,y-2,3,2,23);d(x-2,y-3,24);d(x,y-3,24)
   }
  }
  function shade(x,y,w,h){
    let s=1+I(2);disk(x,y,w,h,s);for(let j=0;j<15;j++)disk(x+I(w*2)-w,y+I(h)-h/2,2+I(3),1+I(2),s)
  }
  function bush(x,y,w,h,n=2){
    shade(x+3,y+2,w,h);bunch(x,y,w,h,w*1.6);
    for(let j=0;j<n;j++){
      let X=x+I(w*1.66)-w*.83,Y=y+I(h*1.4)-h*.82;
      flower(X,Y,j%3===0?1:.6)
    }
  }
  // Top-down map edges frame the skyline without covering thresholds.
  if(k===3){
   for(let j=0;j<2;j++)for(let x=0;x<195;x++){
    let h=7+R(3*S(.083*x)+2*C(.21*x));
    if(x>172)h-=R((x-172)*.48);
    let x0=j?W-1-x:x;
    for(let s=0;s<h;s++){b(x0,348-s,1,1,s===h-1?14:s<3?11:12);if(!I(16))b(x0,348-s,2+I(4),1,13)}
   }
  }
  function tree(x,y,flip){
    const fw=flip?-1:1,petals=k===1?[11,21,22,23,24]:[11,12,13,14,15];
    a([x,y+22,x+fw*6,y+11,x+fw*3,y+3,x+fw*8,y-7],10);
    for(let u=-3;u<=4;u++)a([x+u,y+19,x+fw*5+u,y+11,x+u+fw*3,y+3,x+fw*8+u,y-7],u>1?11:10);
    for(let j=0;j<7;j++){
      let X=x+fw*(15+I(48)),Y=y-4+I(11);q(x,y+12,X-fw*22,y-1,X,Y,10);q(x,y+11,X-fw*22,y-3,X,Y,11)
    }
    for(let j=0;j<20;j++){
      let X=x+fw*(I(73)-7),Y=y+I(12)-7;
      bunch(X,Y,5+I(9),4+I(4),14,petals);
      if(j<8)flower(X,Y);
    }
  }
  for(let f of [0,1]){
    let x=f?497:15,step=f?-1:1;
    for(let j=0;j<2;j++){
      let y=j?346:24;
      for(let [dx,dy,w,h] of [[2,0,18,9],[20,-2,13,7],[0,16,9,12],[2,-5,12,9],[37,-4,7,5]])bush(x+step*dx,j?y-dy:y+dy,w,h,k===3?1:3)
    }
    if(k===1||k===6)tree(x,9,f);
    if(k===0||k===4){
      for(let y of [46,91,257,307]){
       if(!I(3))continue;let len=15+I(16);
       q(x-step*7,y,x+step*2,y+len*.61,x-step*9,y+len,12);
       for(let j=0;j<len;j+=5)leaf(x-step*4,y+j,x-step*4+(I(2)?-6:5),y+j+5,2,[12,13,14]);
       flower(x-step*2,y+len*.45);if(k===4)flower(x-step*7,y+len*.77);
      }
    }
    for(let j=0;j<5;j++){
      let y=[59,114,239,287,318][j]+I(15),cx=x-step*8;
      if(k===5||k===2||!I(2))bush(cx,y,5+I(2),7+I(7),2+I(2));
    }
    for(let j=0;j<4;j++){
     let u=x+step*(58+38*j+I(22));
     if(k===2||k===5||!I(2))bush(u,17,8+I(9),4+I(3),3+I(2));
     if(k===3){
      for(let n=0;n<2;n++)flower(u+n*10,345+I(5),I(2)?1:.6)
     }else if(I(3)||k===4)bush(u,351,8+I(11),5+I(3),2+I(3))
    }
  }
  if(k===3){
   for(let x of [103,154,331,390])flower(x,15,.7);
   for(let x of [18,490])for(let y of [74,126,255,298]){
    disk(x,y,5,13,11);disk(x,y,4,11,12);
    for(let j=-9;j<10;j+=4)b(x-4+I(4),y+j,3,1,13);
    flower(x-1,y+4,1);flower(x+1,y-5,.5)
   }
  }
  if(k===4){for(let i=0;i<6;i++){
    let x=47+i*53+(i>2?111:0);q(x,9,x+22,23,x+53,8,12);
    for(let j=0;j<12;j++){let xx=x+j*4,yy=9+S(j*pi/12)*7;leaf(xx,yy,xx+I(7)-3,yy-5,2,[12,13,14])}
    flower(x+19,17);flower(x+32,17)
  }}
  // Sparse tufts and spent petals. Nothing in this layer has a hitbox.
  for(let i=0;i<43;i++){
    let x=I(472)+20,y=I(296)+34;
    if(i<31){if(i%2)x=rnd()<.5?19+I(29):461+I(29);else y=rnd()<.5?33+I(19):306+I(30)}
    if((x<58||x>450)&&abs(y-180)<43||(y<57||y>308)&&abs(x-256)<44)continue;
    if(k===1||k===6){
     for(let j=0;j<1+I(3);j++){let X=x+I(15)-7,Y=y+I(7);b(X,Y,3,1,1);b(X,Y-1,2,1,21);d(X+1,Y-2,22);if(j>0)d(X,Y-2,23);if(k===6&&!I(4)){d(X-1,Y-2,22);d(X+1,Y-3,23);d(X+2,Y-2,22);d(X,Y-1,23)}}
    }else{
     b(x-4,y,10,1,2);
     for(let j=0;j<4+I(4);j++){let u=x+I(8)-4,h=1+I(5),X=u+I(5)-2;
      l(u,y,X,y-h,greens[1+I(2)]);d(X,y-h,greens[3]);if(k===5&&j===4)d(X,y-h-1,23)}
     if(k===0||k===3||k===4){d(x+7,y-2,14);d(x-7,y+1,13)}
    }
  }
 }
 function animate(c,k,t){
  const {dot,box,line,seed}=toolkit(c),r=seed(34567+k),p=P[k];
  const n=k===5?13:6;
  for(let i=0;i<n;i++){
    let x=R(28+r()*457),y=R(i%2===0?31+r()*45:286+r()*44);
    if(i<3){x=R(i===0?27+r()*12:466+r()*20);y=R(48+r()*250)}
    const a=t*(.58+r()*.32)+i*4.19;
    if(k===1||k===6){
      y=R((y+t*(6+r()*4))%330)+15;
      x+=R(S(a)*10);line(x,y,x+1,y+(C(a)>0?1:0),p[k===1?23:22]);dot(x+1,y,p[k===1?24:23]);continue
    }
    x+=R(S(a)*7+C(a*1.33)*3);y+=R(C(a*1.27)*5);
    let v=S(a*2.9);if(v<-.7)continue;
    if(v>.78){line(x-1,y,x+1,y,p[k===5?15:9]);line(x,y-1,x,y+1,p[k===5?15:9])}
    dot(x,y,p[v>.15?31:9])
  }
  if(k===3){for(let i=0;i<21;i++){
    let x=R(24+r()*460),y=R(i%2===0?15+r()*3:343+r()*4);if(abs(x-256)<52)continue;
    if(S(t*1.7+i*3)>.22)box(x+R(S(t+i)*2),y,2,1,p[15])
  }}
 }
 return {names,notes,draw,animate}
})();

// B1. Opaque indexed backgrounds, with separate wall-flame and moving-water cels.
const Water=(()=>{
 const names=['잠긴 회랑','녹슨 심장','밤이끼 동굴','푸른 예배당','적벽 수문','수련의 안뜰','별을 가둔 우물'];
 const notes=[
  '석조 아치에서 흘러내린 물이 두 줄의 좁은 수로를 따라 흐른다.',
  '황동 배관과 톱니바퀴 사이로 오래된 펌프실의 물이 샌다.',
  '석회암 틈에 고인 물과 작은 야광 버섯이 어두운 동굴을 밝힌다.',
  '첨두 아치 아래로 보랏빛 타일과 꽃 모양의 상감이 이어진다.',
  '붉은 벽돌 수문에 난 배수구와 쇠살 틈으로 급류가 지난다.',
  '뿌리가 벽을 감싼 웅덩이에 연잎과 작은 수련이 떠 있다.',
  '바닥에 새긴 동심원을 따라 보랏빛 결정이 잔물결에 비친다.'
 ];
 // 0–4 shade, 5–11 steps of paving, 12–17 water, 18–21 botanical or gem,
 // 22–25 masonry inlay, 26–31 amber fire.
 const ramps=[
 '0a171f 11232a 192f34 223a3c 2e4646 26393f 2b4046 30454a 33494e 374e52 40585b 506a69 0b2933 103c46 1d5360 327480 54a1a2 84ccc0 223c31 335949 53765a 789162 4c5146 70735f 919076 bbb28a',
 '10171c 172229 222f36 2d3b40 36494b 252e36 303841 333d45 37424a 3c464d 495258 5d6969 112836 183948 244e5a 346979 56898a 92bcac 4b302e 733f30 97593d c28350 4b403c 78604b a27c5b d4a36e',
 '07151c 0f2028 152932 1b343c 273f47 1c2f35 233a40 273f45 29454a 2e494e 395558 506666 092030 112f44 18435b 265d78 4387a3 7fc2c6 183939 25544b 35715c 679873 184b5b 27898d 58caba b3eee0',
 '0f1527 141b30 1f2842 293553 35425c 232c43 2a344e 303b57 36415c 3c4965 475575 5d7090 101c36 17294b 1e406a 365f87 5684af 9ac1d4 2e3459 4a4b77 6c6b95 918cb5 494968 71657b a79685 dac297',
 '18161d 201f27 34272d 493438 634741 2a2c34 36343b 3f3940 443e44 4a4447 564e50 69605e 142932 193d45 285359 347276 5da09c 93beb1 492b2a 683934 874736 af6247 4a4543 6c6260 95816e c29d76',
 '091b1b 102924 193930 234739 325644 1f3736 25433e 2c4a43 304f46 355449 436253 567965 0b3030 12433f 1c564f 2d7465 549981 a1c9a2 264332 426240 678548 a4ae5d 555032 807643 ba975c f4d396',
 '0c1021 12162b 1c233c 293250 394161 23283e 292f47 303650 343b56 3a415e 464d6b 555f7d 0c1a35 142444 1c3458 2d4a74 44749b 71b5cb 2d2a5d 4a3b78 72569d ab8ad7 41436e 666da1 969ace d2c4ef'
 ].map(s=>(s+' 58362d 8e4a30 bd612f ee8d3e ffc661 fff0b0').split(' ').map(q=>'#'+q));
 const W=512,H=360;
 function paint(i){
  const grid=new Uint8Array(W*H);
  const r=Math.round,F=Math.floor,min=Math.min,max=Math.max,cos=Math.cos,sin=Math.sin,abs=Math.abs,T=Math.PI*2;
  let seed=24681357+441*i;
  const rand=n=>(seed=seed*16807%2147483647)%n;
  function dot(x,y,n){x=r(x);y=r(y);if(x>=0&&x<W&&y>=0&&y<H)grid[y*W+x]=n}
  function box(x,y,w,h,n){
   let x0=max(0,r(x)),x1=min(W,r(x+w));
   if(x1<=x0)return;
   for(let j=max(0,r(y)),l=min(H,r(y+h));j<l;j++)grid.fill(n,j*W+x0,j*W+x1);
  }
  function line(x,y,X,Y,n){let d=max(1,abs(x-X),abs(y-Y));for(let j=0;j<=d;j++)dot(x+(X-x)*j/d,y+(Y-y)*j/d,n)}
  function path(n,...a){for(let j=2;j<a.length;j+=2)line(a[j-2],a[j-1],a[j],a[j+1],n)}
  function oval(x,y,w,h,n){for(let j=-h;j<=h;j++){const a=F(Math.sqrt(1-(j/h)**2)*w);box(x-a,y+j,a*2+1,1,n)}}
  function circle(x,y,w,h,n,st=0,en=1){let count=Math.ceil((en-st)*max(w,h)*8);for(let j=0;j<=count;j++){const a=T*(st+j*(en-st)/count);dot(x+w*cos(a),y+h*sin(a),n)}}
  function diamond(x,y,w,h,n){path(n,x-w,y,x,y-h,x+w,y,x,y+h,x-w,y)}
  function grain(x,y,w,h,b){for(let j=0;j<w*h/52;j++)box(x+2+rand(w-5),y+2+rand(h-4),1+rand(3),1,rand(4)===0?b+1:b-1)}
  function flaw(x,y,c,len=4){
   let q=rand(2)?1:-1;
   for(let j=0;j<len;j++){
    const u=x+(rand(5)-1)*q,v=y+1+rand(3);
    if(j%2===0)line(x-1,y,u-1,v,min(c+3,11));line(x,y,u,v,c);x=u;y=v
   }
  }
  function tile(x,y,w,h,n){
   box(x+1,y+1,w-1,h-1,n);box(x+1,y+1,w-2,1,n+1);box(x+1,y+1,1,h-2,n+1);
   box(x+1,y+h-1,w-1,1,n-1);box(x+w-1,y+1,1,h-2,n-1);
   if(rand(4)==1)box(x+rand(w-5)+1,y+h-2,3,1,n-1);
   dot(x+1,y+1,5);dot(x+w-1,y+h-1,5);
   grain(x,y,w,h,n);
   if(rand(8)==0)flaw(x+rand(w-8)+4,y,5,3);
  }
  function runeRing(x,y,w,h,n,m,petals=8){
   circle(x,y,w,h,n);circle(x,y,w-3,h-2,m);
   for(let z=0;z<petals;z++){
    const a=z*T/petals;
    let xy=(s,b=0)=>[x+(s*cos(a)-b*sin(a))*w,y+(s*sin(a)+b*cos(a))*h];
    let d=1.1/petals;
    path(n,...xy(.16),...xy(.52,d),...xy(.86),...xy(.52,-d),...xy(.16));
    line(...xy(.39),...xy(.66),m);
    dot(...xy(.92),11);
   }
   circle(x,y,5,4,n);
  }
  function stoneField(){
   let centers=[];
   for(let y=-1;y<=20;y++)for(let x=-1;x<18;x++)centers.push([x*32+rand(22),y*19+rand(13),7+rand(3)]);
   let map=new Int16Array(W*H);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let k=F(x/32)+1+(F(y/19)+1)*19,idx=0,d0=1e6,xx=x+sin(y*.43)*.65,yy=y+sin(x*.29)*.55;
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
     let l=k+u+19*v,q=centers[l];
     let a=xx-q[0],b=yy-q[1],d=a*a+b*b*2.65;
     if(d<d0)d0=d,idx=l;
    }
    map[y*W+x]=idx
   }
   for(let j=0;j<W*H;j++){
    let k=map[j],c=centers[k][2];
    let v=map[j-1]!==k||map[j-W]!==k?5:(map[j-2]!==k||map[j-2*W]!==k)?c+1:map[j+1]!==k||map[j+W]!==k?c-1:c;
    if(rand(63)===0&&v>6)v--;grid[j]=v;
   }
   for(let [x,y,n] of centers){
    box(x-2,y-2,2+rand(4),1,n-1);box(x,y-1,2,1,n+1);
    if(!rand(5))flaw(x-4,y-3,5,3);
   }
  }
  grid.fill(5);
  if(i===0){
   for(let j=0;j<23;j++)for(let x=-18*(j%2);x<512;x+=36)tile(x,j*16,36,16,rand(3)+7);
   for(let x of [65,447]){box(x-3,0,7,H,5);box(x-1,0,3,H,7);for(let y=12;y<H;y+=20){diamond(x,y,3,5,10);dot(x,y,11)}}
   for(let d of [41,44])circle(256,180,d,d*.75,10);
   // The central mosaic depicts a scallop shell beneath three beads.
   const shell=[[0,20],[-28,-3],[-30,-8],[-25,-13],[-21,-13],[-17,-17],[-11,-17],[-7,-20],[0,-20]];
   for(let v of [-1,1]){
     for(let j=0;j<shell.length-1;j++){
      let [u,y]=shell[j],[a,b]=shell[j+1];
      line(256+u*v,180+y,256+a*v,180+b,11);
      line(256+u*v,181+y,256+a*v,181+b,6);
     }
     for(let [u,y] of [[21,-13],[11,-17],[4,-20]]){
      line(256+u*v,181+y,256+2*v,197,10);
      line(256+u*v-v,182+y,256+v,197,6)
     }
     path(10,256+v*18,191,256+v*20,196,256+v*7,198,256,201);
     circle(256+v*13,158,1,1,10);
   }
   circle(256,155,2,2,11);circle(256,200,4,2,11)
  }
  if(i===1){
   for(let j=0;j<12;j++)for(let x=-20;x<W;x+=46){
    let y=j*32+4;tile(x,y,46,32,7+rand(2));
    for(let a of [x+4,x+42])for(let b of [y+4,y+28]){box(a-1,b-1,3,3,6);box(a-1,b,2,1,10);dot(a,b-1,11)}
    if(rand(6)===2)for(let a=0;a<4;a++){box(x+14+5*a,y+12,3,8,5);box(x+14+5*a,y+20,3,1,9)}
   }
   for(let j of [54,306]){box(0,j-4,W,9,5);box(0,j-3,W,7,8);for(let a=6;a<510;a+=8){box(a,j-2,4,5,3);box(a+1,j+3,4,1,10)}}
   for(let s of [-1,1]){
    let x=256+s*135;box(x-3,59,7,243,5);box(x-2,59,5,243,9);box(x,59,2,243,7);
    for(let j=0;j<5;j++){box(x-4,76+j*54,9,5,6);box(x-4,77+j*54,9,1,10)}
   }
   for(let a=0;a<16;a++){
    let u=a*T/16,x=256+36*cos(u),y=180+27*sin(u);
    box(x-3,y-2,7,5,10);
   }
   oval(256,180,34,26,6);circle(256,180,33,25,10);circle(256,180,27,20,9);
   for(let k=0;k<8;k++){
    let a=k*T/8;
    for(let d=0;d<20;d++){let b=a+d*.045;box(255+(d+5)*cos(b),180+(d+5)*sin(b)*.75,3,2,9)}
   }
   oval(256,180,7,5,8);circle(256,180,7,5,10)
  }
  if(i===2)stoneField();
  if(i===3){
   for(let j=-1;j<29;j++){
    for(let x=16+(j&1)*24;x<540;x+=48){
      let y=180+(j-13)*13,b=(j&1)?7:8;
      for(let q=-12;q<=12;q++){let a=F((13-abs(q))*24/13);box(x-a+1,y+q,2*a-1,1,b)}
      path(b+1,x-22,y,x,y-12,x+22,y);diamond(x,y,24,13,5);
      if(!rand(4))diamond(x,y,17,9,b+1);
      if(j%2===0)diamond(x,y,4,2,10);
      for(let n=0;n<7;n++)box(x-9+rand(17),y-4+rand(8),1+rand(3),1,b-1+rand(3));
    }
   }
   for(let x of [51,461]){box(x-4,0,9,H,6);box(x,0,1,H,10);for(let y=7;y<360;y+=26){diamond(x,y,4,7,11);diamond(x,y,2,4,8)}}
   for(let a=0;a<8;a++)circle(256+39*cos(a*T/8),180+28*sin(a*T/8),16,12,10);
   runeRing(256,180,42,31,11,6);
  }
  if(i===4){
   for(let j=0;j<21;j++)for(let x=-30*(j%2);x<512;x+=60)tile(x,j*18,60,18,rand(3)+7);
   for(let s of [-1,1])for(let a=0;a<3;a++){
    const x=256+(48+a*76)*s;for(let y=45;y<315;y+=38)tile(x-7,y,14,38,7)
   }
   for(let y of [84,276]){box(0,y-6,W,12,5);for(let l=-1;l<=1;l++)box(0,y+l*4-1,W,3,l?9:7)}
   for(let a=0;a<3;a++){
    let y=164+16*a;path(10,236,y,246,y+5,256,y,266,y-5,276,y);path(6,236,y+1,246,y+6,256,y+1,266,y-4,276,y+1);
   }
  }
  if(i===5){
   for(let j=-1;j<14;j++)for(let x=-16;x<W;x+=32) {
    let y=j*30;
    if((j+(x+16)/32)%2)for(let n=0;n<3;n++)tile(x,y+n*10,32,10,rand(3)+7);
    else for(let n=0;n<3;n++)tile(x+11*n,y,n===2?10:11,30,rand(3)+7);
   }
   for(let a=0;a<3;a++)circle(256,180,50+a*5,35+a*3,a===1?6:10);
   runeRing(256,180,45,31,10,6,6);
   for(let x of [137,375]){
     let s=x<256?-1:1;
     for(let y=0;y<130;y++)for(let v of [-1,1]){
      let u=256+s*(119-48*cos(y*.013));dot(u,180+y*v,10);dot(u+s,180+y*v,6);
      if(y%20===5)diamond(u,180+y*v,3,5,10);
     }
   }
  }
  if(i===6){
   for(let j=0;j<17;j++)for(let x=0;x<W+34;x+=32){
    let y=j*24;tile(x-16,y-12,32,24,rand(3)+7);
    for(let k=-5;k<=5;k++){let u=5-abs(k);box(x-16-u,y-12+k,u*2+1,1,6)}
    diamond(x-16,y-12,4,4,9)
   }
   for(let w of [44,48,80,85,87,138,141,195])circle(256,180,w,w*.68,10);
   for(let a=0;a<24;a++){
    let u=a*T/24;
    if(a%3===0){
     line(256+80*cos(u),180+55*sin(u),256+138*cos(u),180+94*sin(u),10);
     diamond(256+139*cos(u),180+95*sin(u),6,7,11);
    }
    diamond(256+84*cos(u),180+57*sin(u),3,3,11)
   }
   for(let a=0;a<8;a++){
    let u=a*T/8;path(10,256+16*cos(u-.4),180+11*sin(u-.4),256+41*cos(u),180+28*sin(u),256+16*cos(u+.4),180+11*sin(u+.4));
   }
   circle(256,180,13,9,10);circle(256,180,9,6,6);
  }
  // Salt efflorescence, edges worn into the joints and stains from damp walls.
  for(let n=0;n<74;n++){
   const x=rand(512),y=rand(360);if(x>62&&x<450&&y>52&&y<308&&n>26)continue;
   for(let j=0;j<12;j++)box(x+rand(14),y+rand(7),1+rand(3),1,rand(3)?7:10)
  }
  let flooded=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   let dx=min(x,511-x),dy=min(y,359-y);
   let pos=x+y*W,d=min(dx-10,dy-(y<180?20:10)),m=grid[pos];
   if(dx>94&&dy>82) continue;
   if(m>=5&&m<=11){
    let shade=0;let k=sin(x*.035+y*.021)+cos(x*.012-y*.07)+.17*sin(x*.16+y*.18);
    if(d<19+rand(4)+k*3)shade++;if(d<9+rand(3))shade++;if(d<5)shade++;
    if(k<-1.50&&m>=8&&d<49)shade++;if(k>1.65&&m<=8&&m>5&&d<49)shade--;
    grid[pos]=max(d>9?5:2,min(11,m-shade))
   }
   // These surfaces remain walkable. Narrow drains and pools are flush with the tiles.
   let z=0;
   if(i===0)z=min(dx-18,49-dx,abs(y-180)-24);
   if(i===1)z=min(dy-15,40-dy,abs(x-256)-46,141-dx);
   if(i===2||i===5)z=min((i===2?26:29)+7*sin(y*.053)+4*cos(y*.12)+2*sin(y*.56)+max(0,57-dy)*.9-dx,abs(y-180)*1.45-36)+rand(2);
   if(i===2||i===5)z=max(z,min((i===2?32:38)+4*sin(.07*x)+2*sin(.2*x)-dy,abs(x-256)-35));
   if(i===3)z=min(dx-16,43-dx,abs(y-180)-22,294-y,y-44);
   if(i===4)z=min(dy-22,61-dy,abs(x-256)-49);
   if(i===6){let a=Math.sqrt((x-256)**2+((y-180)*1.58)**2);z=min(a-284+sin(y*.085)*4,240-abs(x-256),164-abs(y-180));z=max(z,min(dx-12,27-dx,abs(y-180)-22))}
   if(z>0){
     flooded[pos]=1;
     let wave=sin(x*.14+y*.3)+.74*sin(y*.92+x*.051)+rand(6)*.18;
     grid[pos]=(z<4?12:z<8?13:wave<.2?13:14);
   }
  }
  for(let y=8;y<352;y++)for(let x=7;x<505;x++){
   let k=x+y*W;if(!flooded[k])continue;
   if((!flooded[k-W]||!flooded[k-1]||!flooded[k+1]||!flooded[k+W])&&rand(4))dot(x,y,rand(3)?11:15);
   else if(!rand(38))for(let z=rand(10)+1;z>=0;z--)if(flooded[k+z])dot(x+z,y,z>0?15:16)
  }
  function grille(x,y,w,h){
   box(x,y,w,h,2);
   for(let l=3;l<h-3;l+=4){
    box(x+2,y+l,w-4,2,4);box(x+2,y+l,w-4,1,10);
    for(let z=3;z<w-4;z+=7){box(x+z,y+l,2,3,4);dot(x+z,y+l,11);box(x+z+2,y+l+2,3,1,13)}
   }
   for(let d of [0,h-3]){box(x,y+d,w,2,9);box(x,y+d,w,1,11);for(let a=3;a<w;a+=8)dot(x+a,y+d+1,5)}
  }
  function wall(x,y,w,h){
   const c=i===4?18:2;
   box(x,y,w,h,0);box(x+1,y+1,w-1,h-1,c+rand(2));
   box(x+1,y+1,w-2,1,c+2);box(x+1,y+2,1,h-2,c+1);
   for(let j=0;j<w*h/31;j++)box(x+1+rand(w-4),y+2+rand(h-3),2,1,rand(2)?c:c+1)
  }
  for(let j=0;j<3;j++)for(let x=-16*(j%2);x<W;x+=32)wall(x,j*7,32,7);
  for(let s of [0,1]){
   for(let y=-7;y<H;y+=22)wall(s?500:0,y,12,22);
   for(let x=0;x<W;x+=32)wall(x,s?350:-4,32,10);
   let y=s?349:4;box(0,y,W,2,1);box(0,y,W,1,i===4?20:4);
   let x=s?499:10;box(x,0,2,H,1);box(x,0,1,H,i===4?20:4)
  }
  function pillar(x,y=1,w=12,b=0){
   box(x-2,y-1,w+4,25,0);box(x-1,y,w+2,23,3);box(x,y,w,21,4);
   box(x+2,y+5,w-4,14,2);box(x+3,y+5,1,13,11);box(x+5,y+5,w-8,15,4);
   for(let m of [0,17,21]){
    box(x-2,y+m,w+4,4,1);box(x-2,y+m,w+4,2,b?22:9);box(x-1,y+m,w+2,1,b?24:11);dot(x+1,y+m+1,b?25:10);
   }
  }
  function spout(x,y,w,fall){
   let h=F(w*.85);
   for(let b=0;b<4;b++){
    let n=w-b*2,t=h-b*2,ink=[1,i===4?21:11,i===4?19:4,0][b];
    oval(x,y,n,t,ink);box(x-n,y,n*2+1,h,ink)
   }
   for(let j=-4;j<=4;j++)line(x+(w-5)*sin(j*.35),y-(h-5)*cos(j*.35),x+(w-1)*sin(j*.35),y-(h-1)*cos(j*.35),1);
   for(let z=7-w;z<w-6;z+=4){box(x+z,y-3,2,13,3);line(x+z,y-3,x+z,y+4,10)}
   box(x-w,y+6,2*w+1,3,2);box(x-w,y+6,w*2+1,1,11);
   if(!fall)return;
   for(let z=7-w;z<w-6;z++){let n=rand(3)+13;box(x+z,y+4+rand(2),1,13+rand(4),n);box(x+z,y+8+rand(5),1,3,15)}
   for(let j=0;j<40;j++){let a=x+rand(2*w-7)-w+3;box(a,y+18+rand(5),1+rand(3),1,rand(3)+14)}
   circle(x,y+22,w,3,15,0,.5);
  }
  function pipe(x,y,w,h,vert=false){
   for(let u=0;u<h;u++){
    let col=[0,18,20,21,20,19,18,1][F(u*8/h)];
    if(vert)box(x+u,y,1,w,col);else box(x,y+u,w,1,col)
   }
   for(let u=4;u<w-6;u+=33){
    if(vert){box(x-1,y+u,h+2,5,1);box(x-1,y+u,h+2,3,23);box(x-1,y+u,h+2,1,24);dot(x+2,y+u+1,25)}
    else{box(x+u,y-1,5,h+2,1);box(x+u,y-1,3,h+2,23);box(x+u,y-1,1,h+2,24);dot(x+u+1,y+2,25)}
   }
  }
  function gear(x,y,r){
   for(let a=0;a<14;a++){let t=T*a/14;box(x+r*cos(t)-2,y+r*sin(t)-2,5,5,22);line(x+r*cos(t)-1,y+r*sin(t)-1,x+r*cos(t),y+r*sin(t)-1,24)}
   for(let j=0;j<4;j++)circle(x,y,r-j,r-j,[1,24,23,22][j]);
   for(let a=0;a<6;a++){let t=T*a/6;line(x,y,x+(r-3)*cos(t),y+(r-3)*sin(t),23);line(x-1,y,x-1+(r-3)*cos(t),y+(r-3)*sin(t),22)}
   oval(x,y,5,5,1);circle(x,y,4,4,24);oval(x,y,2,2,23);dot(x-1,y-1,25)
  }
  if(i===0){
   for(let j of [17,460]){
    box(j-1,20,2,326,1);box(j+34,20,2,326,1);
    for(let y=23;y<340;y+=17){for(let x of [j-3,j+34]){wall(x,y,6,17);box(x+1,y+1,1,15,11)}}
    for(let y of [73,148,247,319])grille(j-2,y,39,16);
    grille(j-3,153,41,55);spout(j+17,15,16,true);
   }
   for(let x of [83,167,345,429])spout(x,17,13,false);
   for(let x of [4,52,116,192,308,384,448,496])pillar(x);
   for(let x of [74,119,164,348,393,438]){
      box(x-19,345,39,12,1);box(x-17,346,35,7,2);box(x-16,347,33,6,3);
      for(let l=-13;l<=13;l+=4){box(x+l,347,2,6,4);box(x+l,347,1,5,9)}
      box(x-19,345,39,1,11);box(x-18,352,37,1,10);
   }
   for(let x of [8,57,179,326,455,496]){box(x-3,342,13,18,2);box(x-3,342,13,3,10);box(x-2,343,11,1,11)}
  }
  if(i===1){
   pipe(0,6,512,9);pipe(0,16,512,4);pipe(0,346,512,11);pipe(0,340,512,5);
   for(let x of [1,499])pipe(x,0,360,12,true);
   for(let x of [35,163,333,461])pillar(x,0,16,true);
   for(let s of [1,-1])for(let y of [33,326]){
    let x=256+s*215;
    gear(x,y,18);gear(x-s*26,y-5,9);
    grille(s===1?376:82,y-9,53,16)
   }
   for(let x of [0,496])for(let y of [74,251])grille(x,y,16,30);
   for(let x of [120,390])for(let y of [76,288]){box(x-5,y-4,12,8,5);box(x-4,y-3,10,6,22);box(x-4,y-3,10,1,23);box(x-3,y-2,2,2,9);box(x+3,y-2,2,2,9)}
  }
  if(i===3){
   for(let x of [28,66,102,154,188,324,358,410,446,484]){
    for(let j=0;j<3;j++){
     let k=[11,19,0][j];let w=13-j*2;
     for(let z=0;z<=18;z++){
      const h=F(w*Math.sqrt(z/18));box(x-h,z+j*2+2,h*2+1,1,k)
     }
    }
    box(x-6,15,13,7,12);box(x,10,1,12,18);diamond(x,14,3,4,20);dot(x,13,21);
    let y=353;box(x-11,y-7,23,14,1);diamond(x,y,12,6,19);diamond(x,y,9,4,21)
   }
   for(let x of [2,40,116,198,303,385,461,500])pillar(x,0,10,true);
   for(let x of [13,467])for(let y of [47,104,220,279]){
    box(x-1,y,34,3,4);box(x,y,33,1,11);diamond(x+16,y,5,4,21)
   }
   for(let x of [29,483])for(let y of [75,266]){
    circle(x,y,13,24,15);diamond(x,y,9,17,15);diamond(x,y,5,10,16);dot(x,y,17)
   }
   for(let s of [-1,1]){
    let x=256+s*249;
    box(x-2,24,5,318,1);box(x-1,24,3,318,18);
    for(let y=35;y<344;y+=28){diamond(x,y,4,7,21);diamond(x,y,2,4,19)}
   }
  }
  if(i===4){
   for(let x of [0,305])for(let y of [61,292]){
    for(let n=0;n<11;n++)wall(x+20*n,y,20,7);
    box(x,y+1,207,1,21);
    for(let n=0;n<7;n++)dot(x+30*n+8,y+2,25)
   }
   for(let x of [48,165,305,422])for(let y of [20,295])grille(x,y,38,47);
   for(let x of [23,101,411,489])spout(x,15,17,true);
   for(let x of [40,144,194,305,354,459])pillar(x,0,13,true);
   for(let x of [13,119,349,455])grille(x,328,42,25);
   for(let x of [68,202,309,441])for(let y of [115,243]){
    box(x-8,y-5,17,10,6);box(x-7,y-4,15,8,5);for(let j=-6;j<7;j+=3)box(x+j,y-4,1,8,9);
    box(x-8,y+4,17,1,10);dot(x-7,y-4,10);dot(x+7,y+3,9)
   }
   for(let x of [0,499])for(let y of [36,98,233,295]){wall(x,y,13,26);box(x+3,y+4,7,16,18);box(x+4,y+7,5,10,4);dot(x+6,y+10,24)}
  }
  function moss(x,y,d=1){
    for(let j=0;j<12;j++){
     let a=x+rand(12)-6,b=y+rand(6)-3;
     box(a,b,rand(3)+1,rand(2)+1,18);dot(a,b,rand(2)?19:20);
     if(rand(5)===0){let h=rand(7)+3;line(a,b,a-2,b+d*h,18);line(a,b,a+1,b+d*(h-1),19);dot(a-2,b+d*h,20)}
    }
  }
  function crystal(x,y,h){
    for(let j=0;j<=h;j++){
     let w=min(1+F(j/2),F(h/4)),u=x+F(j/4),v=y-h+j;
     box(u-w,v,w*2+1,1,18);box(u-w,v,w,1,19);box(u-w,v,1,1,20);if(j<5)box(u,v,1,1,21);
    }
    line(x,y-h,x+2,y-h+5,24);dot(x,y-h,25);
  }
  if(i===2||i===5||i===6){
   if(i!==5){
    for(let s of [0,1]){
     for(let x=0;x<W;x+=8){
       let y=s?358:5,w=rand(11)+7,h=rand(7)+6;
       oval(x,y+4,w+2,h+4,0);oval(x,y,w,h,2);oval(x-1,y-2,w-2,h-1,3);
       path(4,x-w+1,y,x-w*.45,y-h+2,x+3,y-h+2);
       if(!s&&rand(3)===0){
        const a=rand(12)+9;
        for(let j=0;j<a;j++){
         const size=F(5*(a-j)/a);box(x-size,y+j,2*size+1,1,1);box(x-size,y+j,size,1,3);
        }
        dot(x,y+a,15)
       }
     }
     for(let y=0;y<H;y+=10){
      let x=s?509:2,h=rand(12)+8,w=rand(6)+6;oval(x,y+3,w+2,h+1,0);oval(x,y,w,h,2);oval(x-1,y-3,w-2,h-3,3);
      path(4,x-w+1,y,x-w*.45,y-h+3,x+3,y-h+2);
     }
    }
   }
   if(i===2){
    for(let s of [0,1]){
     for(let y of [37,71,112,230,293,327]){
      let x=s?495:16;moss(x,y);
      for(let j=0;j<3;j++){
       let u=x+6*(j-1)+rand(3),v=y+rand(7)-3,h=rand(7)+4,w=rand(3)+2;
       line(u,v,u-1,v-h,22);line(u+1,v,u,v-h,23);
       oval(u-1,v-h,w+1,2,22);oval(u-1,v-h-1,w,2,23);box(u-1-w,v-h,w+1,1,24);dot(u-2,v-h-2,25);
      }
     }
     for(let j=0;j<21;j++)moss(s?506:5,rand(360));
     for(let [tx,ty] of [[47,53],[94,35],[72,318],[34,292]]){
      let x=s?W-tx:tx,y=s?H-ty:ty;
      for(let j=0;j<23;j++){
       let u=x+rand(16)-8,v=y+rand(8)-4;
       box(u,v,rand(4)+1,1,18);dot(u,v,19);
      }
      for(let j=0;j<4;j++){
       let u=x+rand(15)-8,v=y+rand(5)-2;
       line(u,v,u+1,v-3,22);box(u,v-4,3,2,23);dot(u+1,v-4,24);
      }
     }
     for(let j=0;j<28;j++)moss(rand(512),s?355:7,s?-1:1);
    }
   }else if(i===5){
    for(let x of [12,92,170,330,408,488])pillar(x,0,13,true);
    for(let x of [21,70,168,325,423,472])spout(x+8,16,13,true);
    for(let s of [0,1]){
     for(let j=0;j<50;j++){let x=rand(512);moss(x,s?352:12,s?-1:1);moss(s?502:7,rand(360))}
     for(let j=0;j<7;j++){
      let x=(s?491:9)+rand(12),y=rand(360);
      for(let a=0;a<38;a++){
       let u=x+r(sin(a*.14+j)*5);box(u,y+a,4,1,18);dot(u,y+a,19);if(a%8===4)oval(u+4,y+a,4,2,19);
      }
     }
    }
    for(let z=0;z<530;z++){
      let x=rand(W),y=rand(H);
      if(!flooded[y*W+x]||y<22||y>344||x<14||x>497)continue;
      const w=rand(5)+4,h=F(w*.57);
      oval(x,y+1,w+1,h,12);oval(x,y,w,h,19);circle(x,y,w,h,20,.35,.81);
      line(x,y,x+w,y-1,13);dot(x-1,y-1,21);
      if(!rand(5)){
       for(let j of [-1,1]){line(x,y,x+4*j,y-3,24);line(x,y,x+2*j,y-5,25);line(x,y-1,x+3*j,y-4,25)}
       line(x,y,x,y-5,24);dot(x,y-2,31);
      }
    }
   }else{
     for(let s of [0,1]){
      for(let j of [13,46,89,163,349,426,475,491]){
       let x=j,y=s?354:17;
       crystal(x,y,rand(7)+8);crystal(x+7,y,rand(7)+5);crystal(x-5,y+2,rand(6)+5);
       for(let l=0;l<12;l++)dot(x+rand(20)-10,y-rand(18),20)
      }
      for(let y of [62,107,263,318]){
       let x=s?500:8;crystal(x-3,y,17);crystal(x+3,y,10);crystal(x-8,y+2,9);
      }
     }
     for(let y of [28,335])for(let x of [31,482])for(let j=0;j<3;j++)circle(x,y,11+3*j,6+3*j,15,y<180?.07:.59,y<180?.37:.9)
   }
  }
  if(i===0){
   for(let j=0;j<26;j++){moss(rand(W),rand(2)?14:352);moss(rand(2)?506:5,rand(H))}
  }
  if(i===1||i===4||i===3){
   for(let s of [0,1]){
    for(let n=0;n<44;n++){
     let x=s?497-rand(12):13+rand(12),y=32+rand(300);
     if(abs(y-180)<37)continue;
     let k=grid[x+y*W];if(k<5||k>10)continue;
     oval(x,y,3,2,4);box(x-1,y-2,3,1,10);dot(x+3,y+2,5);
    }
   }
  }

  if(i===5){
    for(let [x,y] of [[46,36],[182,27],[401,29],[482,64],[15,119],[484,256],[100,328],[368,334],[61,323]]){
     oval(x-4,y+1,10,4,12);oval(x-4,y,9,4,19);circle(x-4,y,9,4,20,.40,.90);
     for(let j of [-1,1]){line(x,y,x+6*j,y-4,24);line(x,y,x+3*j,y-6,25);line(x,y-1,x+5*j,y-4,25);line(x,y,x+3*j,y-3,24)}
     line(x,y,x,y-6,25);dot(x,y-3,31);
    }
  }
  if(i===6){
    for(let [x,y] of [[34,40],[474,39],[37,330],[473,328]]){
     oval(x,y+2,12,4,1);crystal(x-7,y,10);crystal(x+3,y-3,19);crystal(x+5,y,11);
     for(let j=0;j<12;j++)dot(x+rand(20)-10,y-rand(25),20);
    }
  }
  // Small local lights pinned to the sconces; remap the indexed wall colors.
  for(let x of [128,384]){
    for(let v=0;v<52;v++)for(let u=x-40;u<=x+40;u++){
     let d=Math.sqrt((u-x)**2+(v-11)**2)+rand(4)-2;
     let pos=u+v*W,a=grid[pos];
     if(d<27&&a<5)grid[pos]=d<12&&a>1?(i===2?26:22):a+1;if(d<13&&a>=22&&a<25)grid[pos]=i===2?26:a+1;
     if(d<30&&a>=5&&a<=11)grid[pos]=min(11,a+(d<20?2:1));
     if(d<8&&a<4)grid[pos]=d<6?27:26;
    }
    // Bronze flange and cup.
    box(x-3,7,7,16,0);box(x-2,8,5,14,22);box(x-1,9,2,12,23);
    box(x-5,14,11,3,1);box(x-4,15,9,2,23);box(x-3,17,7,2,22);box(x-2,17,4,1,24);
    line(x-5,14,x+5,14,24);dot(x,19,25)
  }
  return grid
 }
 // Samples of water are derived once from the undisturbed cels and reused per frame.
 const movement=[],cache=[];
 function draw(ctx,i){
  const grid=cache[i]||(cache[i]=paint(i)),p=ramps[i],out=ctx.createImageData(W,H),d=out.data;
  let m=[],s=138+i,random=()=>(s=16807*s%2147483647)/2147483647;
  let ab=new Uint8ClampedArray(128);p.forEach((c,j)=>{let v=parseInt(c.slice(1),16);ab.set([v>>16,(v>>8)&255,v&255,255],j*4)});let colors=new Uint32Array(ab.buffer),pix=new Uint32Array(d.buffer);
  for(let j=0;j<grid.length;j++){
   let a=grid[j];pix[j]=colors[a];
   if(!movement[i]&&a>=13&&a<=15&&random()<.003&&grid[j+2]>=13&&grid[j+2]<=15)m.push([j%W,Math.floor(j/W),random()*10])
  }
  ctx.putImageData(out,0,0);if(!movement[i])movement[i]=m;
 }
 function animate(ctx,i,t){
   const {box,dot,line,disc}=toolkit(ctx),p=ramps[i],r=Math.round;
   let n=Math.floor(t*8);
   let flow=i===0?[34,477]:i===4?[23,101,411,489]:i===5?[29,78,176,333,431,480]:[];
   for(let u of flow)for(let j=0;j<4;j++){
     let h=(Math.floor(t*13)+u+j*3)%10;
     box(u-5+j*3,23+h,1,2,p[j===1?16:15]);
     if(h>4)box(u-6+j*4,33+(h%3),3,1,p[h>7?17:16]);
   }
   for(let [x,y,a] of movement[i]||[]){
    let l=Math.sin(a*25+n*.28);
    if(l>.18)box(x+r(Math.cos(a+n*.2)*2),y,1+r((a%3)*l),1,p[l>.86?16:15]);
   }
   for(let j=0;j<7;j++){
     let a=Math.floor(t*8)*.125+j*7,b=Math.sin(a*1.73);
     if(b<-.32)continue;
     let x=(j%2?482:31)+r(Math.cos(a*.7)*8),y=45+45*j+r(Math.sin(a*.8)*6);
     if(b>.68)disc(x,y,1.2,p[i===6?20:15]);
     dot(x,y,p[b>.68?(i===6?25:17):16]);
   }
   for(let x of [128,384]){
     let phase=n+(x===128?0:5);
     let h=9+r(Math.sin(phase*1.2)*1.8);
     for(let y=0;y<h;y++){
      let j=13-y,w=r(3.4*(1-y/h)),u=x+r(Math.sin(phase*1.5+y*.72)*y*.24);
      box(u-w,j,w*2+1,1,p[28]);if(w>=1)box(u-w+1,j,2*w-1,1,p[29]);
      if(y<h*.66)box(u-1,j,2,1,p[30]);
      if(y<3)dot(x,j,p[31]);
     }
     dot(x+3,10+(phase%3),p[29]);
     if(phase%7<5)dot(x-2+r(Math.sin(phase)*2),7-(phase%7),p[30])
   }
 }
 return {names,notes,draw,animate}
})();

const Deep=(()=>{
  const names=['엉킨 뿌리 묘역','망각의 성골당','포자의 동굴','애도의 장미원','수정의 납골묘','철쇄의 봉인지','심연의 천문대'];
  const notes=[
    '무덤 틈을 헤집은 뿌리가 붉은 셰일 위로 뻗어 나온다.',
    '아치 아래 쌓인 유골과 석회암 바닥의 날개 문장이 남은 예배당이다.',
    '동굴 벽의 푸른 발광 버섯 아래로 가느다란 균사가 흐른다.',
    '시든 장미와 석재에 새긴 꽃잎이 맞닿은 추모 정원이다.',
    '자줏빛 결정이 검은 육각 석판의 가장자리에서 자란다.',
    '황동 사슬로 봉한 벽과 검은 현무암에 새긴 봉인 문양이 이어진다.',
    '빛이 닿지 않는 낭떠러지 너머에 별처럼 작은 불씨가 떠 있다.'
  ];
  // 0-4 recess, 5-10 stone, 11-17 relief, 18-24 garden, 25-31 fire.
  const inks=[
    '110f16 1b151d 251b21 2b1f24 302228 37272b 3e2e31 443336 49383a 503d3c 59423e 624b43 725747 85634e 997658 b8956b cdaa7c e4c59e 371c2a 542135 772f43 a6404d d2675b f7ab75 81804b',
    '0b1116 14191e 192123 1e2728 242c2d 293132 30393a 353e3f 3a4243 404948 49524d 545c54 62695e 737664 88896e a79f80 c5bc95 e2d8b1 183033 1d4345 2b5552 417369 629887 95cbbb d5f6ce',
    '090e19 0f1421 131b29 17202e 182633 1d2c3b 203342 243a49 28404f 2e4757 325360 386067 48747a 58878b 6e999d 84b5c1 a2d4d6 ceeeee 102e3c 114154 185a68 198582 35b3a5 60d9b4 c0f8c5',
    '150f1a 1e1522 271b2c 302132 362738 3c2b3f 462f44 493648 503a4e 564051 624a58 71565e 826267 966e6a b88a75 d7aa89 e5c6aa f4d5bd 391b32 5b2340 792f50 a23d5d d76379 eb9692 b2a36d',
    '120e1f 171429 1d1a2f 231f37 2b2540 302c48 34304f 3a3554 3f3c5c 454163 4e4b72 56527b 655e84 757192 8b83a6 a398bd c1b6d5 dcd9eb 271c47 402764 58378f 7852bd 9b75df c1a3ef f2d9ff',
    '120e16 1e171b 252022 2a2426 302729 352d2c 3c3230 413733 473c37 50423a 5b493d 665142 765e48 8a674b a3794d bf9257 d9b673 e4d3a1 491e1c 732821 9e3924 c95829 e78337 ffa846 ffe09a',
    '070b16 0e1220 10172b 161d30 1c2437 222a3d 273147 2f364d 333e56 3b465f 44526d 525e7a 626e88 727e94 9197a6 a6b0b2 c5bfae dfdbbf 131e3c 1c3360 29528c 4476bd 6b99dd 95cff4 def8ff'
  ].map((s,i)=>(s+' '+['644039 915137 bb6b31','615142 926540 b66e3d','524249 90533e ba6235','68404a 925047 ba6048','5a465b 854c48 b15e3d','664432 925433 b16830','514145 8a5140 b56338'][i]+' e0803c ffa346 ffd875 fff2b9').split(' ').map(x=>'#'+x));
  const W=512,H=360, C=256,D=180, PI=Math.PI, T=PI*2,round=Math.round,abs=Math.abs,hyp=Math.hypot,sin=Math.sin,cos=Math.cos,max=Math.max,min=Math.min;
  const tiles=[];
  const torches=[120,148,104,136,116,156,131];
  function draw(ctx,i){
    if(tiles[i]){ctx.putImageData(tiles[i],0,0);return}
    const p=inks[i], a=new Uint8Array(W*H),rnd=toolkit(ctx).seed(256363+i*131),rn=n=>Math.floor(rnd()*n),pick=q=>q[rn(q.length)];
    function dot(x,y,k){x=round(x);y=round(y);if(x>=0&&x<W&&y>=0&&y<H)a[y*W+x]=k}
    function box(x,y,w,h,k){x=round(x);y=round(y);let u=min(W,x+w);x=max(x,0);if(u>x)for(let b=max(0,y);b<min(H,y+h);b++)a.fill(k,b*W+x,b*W+u)}
    function ln(x,y,X,Y,k){let n=max(1,abs(round(x)-round(X)),abs(round(y)-round(Y)));for(let u=0;u<=n;u++)dot(x+(X-x)*u/n,y+(Y-y)*u/n,k)}
    function path(z,k,ox=0,oy=0){for(let u=2;u<z.length;u+=2)ln(z[u-2]+ox,z[u-1]+oy,z[u]+ox,z[u+1]+oy,k)}
    function disc(x,y,w,h,k){
      h=max(1,round(h));for(let j=-h;j<=h;j++){let r=round(w*Math.sqrt(1-(j/h)**2));box(x-r,y+j,r*2+1,1,k)}
    }
    function ring(x,y,w,h,k,c=0,d=T){let last,n=max(10,Math.ceil(abs((d-c)*max(w,h)*1.8)));for(let j=0;j<=n;j++){let t=c+(d-c)*j/n;dot(x+w*cos(t),y+h*sin(t),k)}}
    function mark(x,y,rows,colors){for(let j=0;j<rows.length;j++)for(let u=0;u<rows[j].length;u++)if(rows[j][u]!=='.')dot(x+u,y+j,colors[+rows[j][u]])}
    function star(x,y,r,k,l){ln(x-r,y,x+r,y,k);ln(x,y-r-1,x,y+r+1,k);dot(x,y,l)}
    function vein(x,y,th,len,k,h,n=1){
      for(let r=0;r<len;r++){
        const u=round(x+cos(th)*(2+rn(5))),v=round(y+sin(th)*(2+rn(4)));
        if(h!==null)ln(x,y+1,u,v+1,h);ln(x,y,u,v,k);
        if(n&&rn(8)===0)vein(x,y,th+(rnd()>.5?1:-1),3+rn(3),k,h,n-1);
        x=u;y=v;th+=rnd()*1.4-.7;
      }
    }
    function plate(x,y,w,h,b,edge=5){
      box(x,y,w,h,edge);box(x+1,y+1,w-1,h-1,b);box(x+2,y+1,w-3,1,b+1);box(x+1,y+2,1,h-4,b+1);
      box(x+1,y+h-1,w-1,1,b-1);box(x+w-1,y+1,1,h-2,b-1);
      if(rn(3)===0){let l=rn(w-10)+5;path([x+l,y,x+l-2,y+3,x+l,y+5,x+l-2,y+8],edge)}
      for(let j=0;j<4;j++)box(x+3+rn(w-8),y+3+rn(h-5),rn(3)+1,1,b+pick([-1,1]));
    }
    function tileFloor(){
      if(i===0){
        for(let y=-4,j=0;y<360;y+=21,j++)for(let x=-30* (j%2);x<W;){
          let w=28+rn(9)*4;plate(x,y,w,21,7+rn(2));x+=w
        }
        for(let j=0;j<80;j++)vein(rn(W),rn(H),rnd()*T,3+rn(7),5,8);
      }
      if(i===1){
        box(0,0,W,H,5);
        for(let y=-12;y<H;y+=32)for(let x=-4;x<W;x+=40){
          let b=rn(2)+7;
          for(let j=0;j<31;j++){
            let m=max(0,6-min(j,30-j));box(x+m,y+j,39-2*m,1,b);
            if(!j||j===30)box(x+m,y+j,39-2*m,1,b+(j?-1:1));
            dot(x+m,y+j,b+1);dot(x+38-m,y+j,b-1);
          }
          for(let r=0;r<6;r++){let u=6-abs(r);box(x-u,y+r-1,u*2+1,1,6);box(x-u,y-r-1,u*2+1,1,6)}
          path([x-5,y-1,x,y-6,x+5,y-1],9);if(rn(4)===0)vein(x+rn(24)+7,y+5,PI/2,3+rn(2),5,8);
        }
        for(let f of [-1,1])for(let j=0;j<2;j++){
          let sx=C+f*(121+5*j);
          ln(sx,25,sx,344,5+j*4);
          for(let y=47;y<336;y+=32)path([sx,y-6,sx+5,y,sx,y+6,sx-5,y,sx,y-6],j?8:10)
        }
      }
      if(i===2){
        for(let y=0;y<H;y++)for(let x=0;x<W;x++){
          let u=sin(.083*x+.017*y)+sin(.13*y+2*sin(.038*x))+.7*cos(.07*y-.112*x)+.4*sin(x*.42+sin(.2*y))+.18*(rn(4)-2);
          dot(x,y,7+round(u*.64))
        }
        for(let n=0;n<410;n++){let x=rn(512),y=rn(360),r=1+rn(4);disc(x,y,r,max(1,r/2),6);box(x-r+1,y+1,r+1,1,8)}
        for(let n=0;n<124;n++){
          let v=rnd()*T,r=1-rnd()**2;vein(C+230*cos(v)*r,180+150*sin(v)*r,v+.6,6+rn(11),rn(3)===0?9:5,null,2)
        }
      }
      if(i===3){
        for(let y=-24,j=0;y<390;y+=14,j++)for(let x=-26+26*(j%2);x<550;x+=52){
          const b=(j%2?7:8);
          for(let u=-13;u<=13;u++){let r=round((14-abs(u))*26/14);box(x-r,y+u,2*r+1,1,b);dot(x-r,y+u,b+1);dot(x+r,y+u,b-1)}
          path([x-26,y,x,y-14,x+26,y,x,y+14,x-26,y],5);
          if(j%2===0)path([x-20,y,x,y-11,x+20,y,x,y+11,x-20,y],7);
          if(j%2&&rn(7)==0)vein(x,y-13,1.3,4,5,8,0)
        }
      }
      if(i===4){
        box(0,0,W,H,5);
        for(let x=-16,j=0;x<W+23;x+=27,j++)for(let y=-6+(j%2)*12;y<H+15;y+=24){
          const k=7+rn(2);
          for(let h=-11;h<12;h++){
            const r=17-round(abs(h)*.75);box(x-r,y+h,1+2*r,1,k);
            dot(x-r,y+h,k+1);dot(x+r,y+h,k-1);
            if(h===-11)box(x-r,y+h,2*r,1,k+1)
          }
          if(rn(5)==0)path([x-15,y,x-5,y-4,x-1,y-2,x+9,y-3,x+11,y-8],6);
          if(rn(8)==1)path([x-9,y+10,x+4,y+2,x+15,y],9)
        }
      }
      if(i===5){
        for(let y=-16;y<370;y+=40)for(let x=-20;x<532;x+=48){
          let q=rn(3);plate(x,y,48,40,6+rn(2),4);
          if(!q){plate(x+4,y+4,40,32,7,6);for(let f of [6,41])for(let g of [7,32]){box(x+f,y+g,2,2,5);dot(x+f,y+g,10)}}
          if(q===1)vein(x+10+rn(24),y,rnd()+1,8,4,7);
        }
        for(let y of [78,282]){
          for(let u of [-4,-2,2,4])ln(15,y+u,497,y+u,u>0?5:9);
          for(let x=40;x<500;x+=24){box(x-7,y-1,15,3,6);path([x-3,y,x,y-2,x+3,y,x,y+2,x-3,y],10)}
        }
      }
      if(i===6){
        for(let y=0;y<H;y++)for(let x=0;x<W;x++){
          let u=x-C,v=(y-D)*1.42,th=Math.atan2(v,u),d=hyp(u,v),j=Math.floor((d+1)/25);
          let pieces=[6,12,16,24,28,34,40,44,48,54,60,66,70,76,80,86][j];
          let turn=pieces*(1+th/T)+j*.43, s=turn%1*d*T/pieces,g=(d+1)%25;
          let k=7+(Math.cos(938*Math.floor(turn)+j*6)>0?1:0);
          dot(x,y,g<1.5||s<1.4?5:g<2.5||s<2.4?k+1:k);
        }
        for(let d of [82,85,184,188])ring(C,D,d,d*.705,d%2?5:9);
        for(let j=0;j<36;j++){
          let t=T*j/36;
          ln(C+184*cos(t),D+130*sin(t),C+190*cos(t),D+134*sin(t),10)
        }
      }
      for(let n=0;n<3500;n++){let x=rn(W-4),y=rn(H),b=a[y*W+x];box(x,y,rn(3)+1,1,max(4,min(10,b-1+2*rn(2))))}
    }
    function crest(){
      function starPolygon(count,rx,ry,ratio,start=-PI/2){
        const z=[];
        for(let n=0;n<=2*count;n++){let t=start+n*PI/count,f=(n%2?ratio:1);z.push(C+f*rx*cos(t),D+f*ry*sin(t))}
        return z
      }
      function carve(z,h=10,l=5){path(z,h,0,1);path(z,l)}
      function royalRing(r,col=10){ring(C,D+1,r,r*.71,col);ring(C,D,r,r*.71,5)}
      function rosette(n,r,d,w,v=0,shade=10){
        for(let j=0;j<n;j++){
          const t=T*j/n+v,pt=(a,b)=>[C+cos(t)*a-sin(t)*b,D+.71*(sin(t)*a+cos(t)*b)];
          carve([...pt(d,0),...pt(r*.63,w),...pt(r,0),...pt(r*.64,-w),...pt(d,0)],shade);
        }
      }
      if(i===0){
        for(let r of [48,52]){ring(C,D,r,r*.72,5,0,.46*T);ring(C,D,r,r*.72,9,.05*T,.47*T);ring(C,D,r,r*.72,5,.56*T,.94*T)}
        for(let s of [-1,1]){
          let tree=(k,z)=>{let q=z.map((v,j)=>j%2?D+v:C+v*s);carve(q,10,k)};
          tree(4,[2,12,0,6,3,1,1,-7,6,-10,9,-17,8,-24,14,-30]);
          tree(5,[4,14,5,7,7,3,7,-4,16,-12,24,-13,28,-18,38,-20]);
          tree(5,[7,-5,18,-6,31,-5,39,-11]);tree(5,[20,-6,27,-9,36,-9]);tree(5,[23,-13,21,-17,22,-24]);
          tree(5,[5,9,14,6,23,8,27,6,38,5]);tree(4,[0,15,14,11,20,15,31,16,39,23]);tree(4,[1,13,10,16,15,23,22,26,28,31]);
          tree(5,[5,16,7,23,4,28,8,35]);tree(5,[15,12,26,11,28,15]);
          for(let [x,y] of [[5,-22],[28,-22],[32,-11],[36,-2],[16,2],[13,-17]])tree(6,[x,y,x,y-3,x+5,y-5,x+4,y-2,x,y])
        }
        path([C,D-17,C,D+22],5);ring(C,D-21,4,5,10);star(C,D-21,2,11,12)
      }
      if(i===1){
        royalRing(38);royalRing(43);carve(starPolygon(4,44,31,.44));
        for(let f of [1,-1]){
          let wing=(z,l=5)=>carve(z.map((v,j)=>j%2?D+v:C+v*f),10,l);
          for(let j=0;j<5;j++){
            let x=77-j*9,y=-20+j*9;
            wing([12,1+j*2,30-j*2,-5+j*4,x-14,y+7,x,y,x-9,y+10,x-24,y+12,16,12+j]);
          }
          wing([12,-8,22,-15,40,-13,59,-16,81,-27,75,-18,61,-12,36,-7,19,4]);
          wing([3,7,2,15,5,23,1,28]);wing([5,7,8,15,7,23]);
        }
        disc(C,D-3,12,12,6);ring(C,D-3,12,12,10);ring(C,D-3,10,10,5);
        for(let x of [-4,4]){disc(C+x,D-3,3,2,4);ln(C+x-2,D,C+x+2,D,9)}
        box(C-6,D+4,13,6,6);for(let x=-6;x<=6;x+=3)box(C+x,D+5,2,4,10)
      }
      if(i===2){
        for(let j=0;j<8;j++){
          const t=j*PI/4,pt=(r,q)=>[C+r*cos(t)-q*sin(t),D+.73*(r*sin(t)+q*cos(t))];
          for(let s of [-1,1]){
            let z=[];for(let u=0;u<=15;u++){let R=u/15;z.push(...pt(6+R*47,(s*10-6)*sin(PI*R)+R*7))}
            carve(z,9,5)
          }
          let [x,y]=pt(39,-1);disc(x,y,3,2,6);ring(x,y,4,3,9);
          for(let n=0;n<4;n++){let [x,y]=pt(48+rn(15),rn(16)-8);dot(x,y,11)}
        }
        ring(C,D,12,9,10);ring(C,D,9,7,5);
      }
      if(i===3){
        royalRing(61);royalRing(56);royalRing(48);
        for(let j=0;j<12;j++){
          let t=j*T/12,x=C+19*cos(t),y=D+14*sin(t);
          ring(x,y,30,21,5,t-PI*.6,t+PI*.6);ring(x,y+1,29,21,10,t-PI*.6,t+PI*.6);
          let X=C+52*cos(t),Y=D+37*sin(t);disc(X,Y,2,1,11)
        }
        rosette(6,30,5,7);royalRing(9);star(C,D,3,10,13);
        for(let f of [-1,1])for(let g of [-1,1]){let x=C+f*46,y=D+g*32;ring(x,y,7,5,10);star(x,y,2,10,11)}
      }
      if(i===4){
        for(let r of [54,48,30])carve(starPolygon(3,r,r*.72,1,0));
        for(let f of [-1,1])carve(starPolygon(3,45,33,.48,f*PI/2));
        for(let x of [-38,38])carve([C+x,D-11,C+x-5,D,C+x,D+11,C+x+5,D,C+x,D-11]);
        rosette(6,29,4,5,PI/6);
      }
      if(i===5){
        for(let d of [42,47,64])carve(starPolygon(4,d,d*.72,1,PI/8));
        for(let j=0;j<8;j++){
          let t=j*PI/4,pt=(r,u)=>[C+r*cos(t)-u*sin(t),D+.72*(r*sin(t)+u*cos(t))];
          for(let s of [-1,1]){
            carve([...pt(37,0),...pt(26,6*s),...pt(17,6*s),...pt(13,0)]);
            let [x,y]=pt(51,s*5);disc(x,y,2,1,9);dot(x,y,12);
          }
          carve([...pt(39,1),...pt(51,0),...pt(57,3),...pt(61,2)],10)
        }
        royalRing(14);carve(starPolygon(4,10,7,.45,0));
      }
      if(i===6){
        royalRing(63);royalRing(60);royalRing(35);royalRing(32);
        for(let j=0;j<8;j++){
          let t=j*PI*.25;
          ring(C,D,56,19,9,t,t+PI/4);star(C+60*cos(t),D+43*sin(t),2,10,12)
        }
        rosette(8,53,23,4);rosette(8,38,22,3,PI/8);
        disc(C,D,22,16,5);royalRing(22);royalRing(24);disc(C+4,D-2,19,14,8);
        for(let [x,y] of [[7,-4],[-4,-7],[4,3]])star(C+x,D+y,1,10,12)
      }
    }
    function boundary(){
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){
        let d=min(x-13,W-x-14,y-23,H-y-17),l=max(.0,1-d/23),corner=abs((x-C)/C)*abs((y-D)/D);
        let z=round(max(0,l)*2+max(0,corner-.45)*4+.55*(rnd()-.5));if(z>0)a[y*W+x]=max(2,a[y*W+x]-z)
      }
      // Each wall has recessed stone joints, supporting the architrave.
      function row(y,h,w){for(let x=-rn(w);x<W;x+=w)plate(x,y,w,h,4+rn(3),1)}
      if(i<6){
        row(0,12,26);row(12,11,30);row(345,16,25);
        for(let x of [0,499])for(let y=17;y<355;y+=24)plate(x,y,13,24,4+rn(2),1);
        for(let y of [0,22,344,356]){box(0,y,W,1,1);box(0,y+1,W,1,y===22?3:10)}
        for(let x of [2,12,498,508]){box(x,0,1,H,1);box(x+1,0,1,H,8)}
      }
    }
    function root(x,y,ang,L,r,depth=2){
      let q=[],t=ang;
      for(let j=0;j<L;j++){
        let w=max(.1,r*(1-j/L)+.3);
        let u=x+cos(t)*(3+rn(5)),v=y+sin(t)*(4+rn(3));
        q.push([x,y,u,v,round(w)]);
        x=u;y=v;t+=(rnd()-.5)*1.15+(ang-t)*.34;
      }
      if(depth>0)for(let j=0;j<2;j++){let [x,y]=q[rn(L-1)];root(x,y,ang+(j?.8:-.8),max(3,round(L*.6)),r*.47,depth-1)}
      for(let z of [0,1,2])for(let [x,y,u,v,w] of q){
        let n=max(abs(u-x),abs(v-y));
        for(let j=0;j<n;j++){
          let X=x+(u-x)*j/n,Y=y+(v-y)*j/n;
          if(!z)disc(X+1,Y+1,w+1,w+1,1);
          if(z===1)(w?disc(X,Y,w,w,4):dot(X,Y,3));
          if(z===2){if(w>=1)dot(X-w*.58,Y+w*.48,w>1?11:7);if(w>=3){dot(X-.5*w,Y+w*.3,8);dot(X+1,Y-1,6)}}
        }
      }
    }
    function roots(){
      for(let f of [0,1]){
        for(let j=0;j<3;j++){
          let y=j===0?0:j===1?360:5;
          let x=f?511:0;
          root(x,y,(f?PI:0)+(f?-1:1)*(j===0?.65:j===1?-.53:.1),j===2?24:16,7)
        }
        for(let y of [98,264])root(f?511:0,y,(f?PI:0)+(rnd()-.5)*1.65,7,4,1);
        for(let x of [156,359])root(x,f?359:0,f?-1.52:1.56,7,3,1)
      }
    }
    function rose(x,y,tiny){
      if(tiny)return mark(x-2,y-2,['.11.','2311','1323','.12.'],[18,19,20,21]);
      mark(x-5,y-5,['...00100...','.112332110.','02312122110','03134321310','13232231230','11121312121','01221112210','.021322310.','..0111100..'],[18,19,20,21,22]);
    }
    function skull(x,y,b){
      mark(x-3,y-3,['.12221.','1232221','2101011','10.10.1','.21112.','..101..'],[1,b,b+1,b+2])
    }
    function arch(x,y,b){
      box(x-14,y,29,19,3);disc(x,y+9,12,9,1);box(x-12,y+9,25,11,1);
      for(let r of [12,13,14])ring(x,y+9,r,r-4,r===13?b+3:b,PI,T);
      for(let v of [-14,12]){box(x+v,y+10,3,10,b);box(x+v+1,y+10,1,11,b+3);box(x+v-1,y+10,5,1,b+5)}
      box(x-13,y+20,27,2,b+2);box(x-12,y+21,25,1,b+1);box(x-2,y,5,3,b+1);dot(x,y+2,b+6)
    }
    function chapel(){
      for(let x of [29,62,95,128,161,194,318,351,384,417,450,483]){
        arch(x,2,5);
        if(i===1){
          for(let j=-1;j<=1;j++)skull(x+7*j,19,8+rn(3));
          for(let j of [-4,4])skull(x+j,13,6+rn(3));
          skull(x,8,4)
        }else if(i===3){
          for(let j=0;j<6;j++){let t=j*PI/3;ring(x+6*cos(t),14+5*sin(t),3,3,19)}
          rose(x,14,false);star(x,6,1,13,16)
        }else{skull(x,15,7);box(x-5,18,11,1,6);box(x-4,19,9,2,5)}
      }
      for(let y=31;y<340;y+=29)for(let x of [6,505]){
        if(abs(y-180)<44)continue;
        box(x-5,y-5,11,16,2);box(x-4,y-4,9,14,1);
        if(i===1){skull(x,y,9);skull(x,y+6,8)}else if(i===3)rose(x,y+2,false);
        else star(x,y+2,1,7,10);
        box(x-5,y+11,11,2,9)
      }
      for(let x=12;x<504;x+=22){
        if(abs(x-C)<42)continue;
        plate(x-10,343,20,13,5,2);box(x-7,346,14,7,3);
        if(i===1)skull(x,350,8);
        else if(i===3)rose(x,349,false);
        else box(x-6,347,12,1,10);
      }
    }
    function blooms(){
      for(let n=0;n<370;n++){
        let x=rn(W),y=rn(H);
        if(n%2===0){y=(n%4?341-rn(7):26+rn(6));if(abs(x-C)<54)continue}
        else {x=(n%4===1?493-rn(8):18+rn(7));if(abs(y-D)<46)continue}
        let r=rn(4);
        path([x-3,y+3,x+1,y-1,x+2,y-5],r?3:7);
        ln(x-1,y,x-5,y-3,6);ln(x-2,y,x-4,y-2,r?8:11);
        if(!rn(5))rose(x,y,!r||r===1)
      }
      for(let r of [47,465])for(let y of [41,324]){
        for(let j=0;j<30;j++){let x=r+rn(35)-17,v=y+rn(21)-10;ln(x,v,x+5,v-3,5);ln(x+1,v,x+5,v-2,8);if(!rn(3))rose(x,v,j%2)}
      }
      for(let j=0;j<68;j++){let x=rn(W),y=rn(H);if(hyp(x-C,(y-D)*1.2)<140)continue;ln(x,y,x+2,y-1,19);dot(x+1,y,20)}
    }
    function rock(x,y,r,k){
      let ry=max(3,round(r*.78)),sx=rn(5);
      for(let j=-ry;j<=ry;j++){
        let w=round(r*(1-.65*(abs(j)/ry)**1.5)),u=x-w+round(sx*j/ry);
        box(u,y+j,w*2,1,k);box(u+1,y+j,max(1,round(w*.35)),1,k+1);
        if(j>ry*.5)box(u+1,y+j,w*2-2,1,k+2);
        if(j===ry-1)box(u+1,y+j,max(1,w),1,k+4)
      }
    }
    function mushroom(x,y,r,b){
      let h=round(r*1.7);
      path([x,y,x-1,y-3,x+1,y-h],2);
      path([x-1,y,x-2,y-3,x,y-h],b-10);
      disc(x,y-h,r,r*.55,max(18,b-2));disc(x,y-h-1,r-1,r*.48,b);
      box(x-r+2,y-h-3,3,1,b+1);box(x-r+1,y-h+1,r*2-2,1,b-1);
      dot(x+1,y-h-1,b+2);dot(x-r+1,y-h,b+2);box(x-1,y-h-2,2,1,b+2);if(r>4)dot(x+3,y-h-2,b+1)
    }
    function gem(x,y,h,ang,b){
      let w=max(2,round(h*.25));
      let pt=(s,t,k)=>dot(x+cos(ang)*s+sin(ang)*t,y+sin(ang)*s-cos(ang)*t,k);
      for(let j=0;j<h;j+=.7){
        let width=j<h*.63?w:round(w*(h-j)/(.37*h));
        for(let u=-width;u<=width;u+=.65){
          let c=u<-width*.33?b+1:u<=1?b:b-1;
          if(j>h*.63)c=u<0?b+2:b+1;
          if(j<3)c=b-2;
          pt(u,j,c)
        }
        pt(-width,j,b+1)
      }
      pt(0,h,b+2);pt(1,h-1,b+2)
    }
    function caves(){
      box(0,0,W,20,1);box(0,345,W,15,1);box(0,0,12,H,1);box(500,0,12,H,1);
      for(let j=0;j<4;j++){
        let len=j<2?W:H,horizontal=j<2;
        for(let n=0;n<len;n+=6){
          let corner=n<41||n>len-41,wall=j===0?19:12;
          if(abs(n-len/2)<39){let d=wall-6;rock(horizontal?n:(j===2?d:W-d),horizontal?(j===0?d:H-d):n,7,2);continue}
          let depth=(corner?14:0)+wall+rn(6);
          for(let q=0;q<3;q++){
            let d=depth-q*7;
            rock(horizontal?n:(j===2?d:W-d),horizontal?(j===0?d:H-d):n,6+rn(9),q===0?3:1)
          }
        }
      }
      for(let q=0;q<68;q++){
        let n=rn(4),x=rn(W),y=rn(H);
        if(n<2){y=n?353-rn(12):19+rn(12);if(abs(x-C)<40)continue}
        else{x=n===2?5+rn(13):494+rn(12);if(abs(y-D)<42)continue}
        for(let j=-1;j<=1;j++){
          if(i===2)mushroom(x+j*6,y+rn(6),3+rn(2)+(j===0?3:0),20+rn(3));
          else gem(x+j*5,y+rn(6),7+rn(8)+(j===0?7:0),.51*j+(n===2?.31:n===3?-.31:0),20+rn(2))
        }
      }
      if(i===2){
        for(let n=0;n<56;n++){
          let x=rn(W),y=rn(2)?325+rn(12):12;
          if(abs(x-C)<50)continue;
          vein(x,y,PI/2,4+rn(4),10,null,1)
        }
      }
    }
    function iron(){
      for(let x=7;x<507;x+=24){
        if(abs(x-C)<40)continue;
        box(x-9,4,18,13,1);for(let j=0;j<5;j++){
          box(x+j*3-6,16-rn(5),2,3,18+rn(3));box(x+j*3-7,5,1,11,5)
        }
        box(x-10,18,20,1,11);plate(x-12,348,24,11,4,1);box(x-8,350,16,6,2);box(x-7,352,13,1,10);
      }
      for(let y of [0,344])for(let x of [12,68,124,180,332,388,444,500]){
        let h=y?13:21;
        plate(x-8,y,16,h,5,2);plate(x-10,y+h-2,20,4,8,2);
        for(let j of [-4,4]){disc(x+j,y+6,2,2,3);box(x+j-1,y+5,2,2,11)}
        ln(x-8,y+h,x+7,y+h,12)
      }
      for(let x of [12,68,124,332,388,444]){
        for(let j=0;j<=14;j++){
          let u=x+j*4,v=11+round(sin(j*PI/14)*8);
          ring(u,v,j%2?2:3,j%2?1:2,2);if(j%2)ln(u-2,v,u+2,v,9);else {ln(u-1,v+1,u+1,v+1,12);dot(u-1,v+2,11)}
        }
      }
      for(let y=33;y<329;y+=24){
        if(abs(y-D)<44)continue;
        for(let x of [6,505]){
          box(x-4,y,9,17,2);for(let v of [3,8,13])box(x-2,y+v,5,1,19);
          box(x-6,y+17,13,2,10);dot(x,y+17,15)
        }
      }
      for(let f of [1,-1])for(let g of [1,-1]){
        let x=C+f*225,y=D+g*140;
        vein(x,y,g>0?-1.8:1.2,10,3,9,2);
        for(let j=0;j<16;j++){let u=x-f*rn(40),v=y-g*rn(19);box(u,v,2,1,18);dot(u,v,20)}
      }
    }
    function voidrim(){

      for(let y=0;y<H;y++)for(let x=0;x<W;x++){
        let d=min(x-13,W-x-14,y-22,H-y-15,min(x,W-x)+min(y,H-y)-54);
        if(d<=0){dot(x,y,d===0?12:d===-1?7:d===-2?4:d>=-5?2:0);if(d<-6&&rn(115)===0)dot(x,y,8+rn(6))}
        else if(d===3||d===7)dot(x,y,d===3?5:9)
      }
      for(let x=16;x<510;x+=37){
        if(abs(x-C)<44)continue;
        for(let y of [20,346]){
          for(let j=0;j<4;j++)rock(x+rn(25)-10,y-rn(9),3+rn(4),2+rn(3));
          star(x,y+3,2,11,17)
        }
      }
      for(let [x,y] of [[13,13],[499,13],[13,347],[499,347]]){
        for(let j=0;j<5;j++)rock(x+rn(33)-16,y+rn(25)-12,2+rn(5),2);
        star(x,y,2,20,24)
      }
      for(let x of [6,505])for(let y=35;y<320;y+=25){
        if(abs(y-D)<50)continue;rock(x,y,4,3);if(rn(2))star(x+rn(7)-3,y+7,1,12,15)
      }
    }
    tileFloor();crest();
    // Faint discoloration following the mineral seams, deliberately below combat contrast.
    const tintSeed=toolkit(ctx).seed(1630+i);
    const smudge=new Float32Array(512*360/4);
    for(let y=0;y<360;y+=2)for(let x=0;x<512;x+=2)smudge[y*128+x/2]=sin(y*.096+sin(x*.211)+x*.074)+cos(.036*x-.067*y)+sin(.21*y-.078*x)*.5;
    for(let y=10;y<350;y++)for(let x=8;x<504;x++){
      let n=y*512+x,b=a[n];
      if(b<6||b>9)continue;
      let v=smudge[(y>>1)*256+(x>>1)];
      if(v>1.55&&tintSeed()<(v-1.55)*1.2)dot(x,y,min(10,b+1));
      if(v< -1.45&&tintSeed()<(-v-1.45))dot(x,y,max(5,b-1));
    }
    boundary();
    if(i===0){
      chapel();roots();
      for(let x of [12,52,453,499])for(let y of [19,342]){
        for(let z=0;z<7;z++){
          let u=x+rn(28)-15,v=y+rn(20)-11;
          ln(u-4,v+2,u+5,v-4,3);ln(u-2,v,u-5,v-3,8);ln(u-3,v,u-5,v-2,24);
          if(z%3===0)rose(u,v,z%2);else dot(u-1,v,13)
        }
      }
    }
    if(i===1){
      chapel();
      for(let x of [17,44,470,495])for(let y of [30,334]){
        for(let j=0;j<4;j++){
          let u=x+rn(14)-7,v=y+rn(7),h=4+rn(9);
          box(u-2,v-h-1,4,h+2,2);box(u-1,v-h,3,h,10);box(u,v-h,1,h,13);box(u-2,v,5,1,11);
          box(u,v-h-4,1,4,13);box(u,v-h-3,1,2,16);
          dot(u,v-h-1,29);dot(u-1,v+1,9)
        }
      }
      for(let r=0;r<24;r++){
        let x=r%2?18:493,y=rn(2)?rn(100)+32:rn(94)+229;
        for(let j=0;j<6;j++){let u=x+rn(14)-7,v=y+rn(13);ln(u,v,u-3+rn(7),v-5,18);dot(u,v-1,20)}
      }
    }
    if(i===2||i===4)caves();
    if(i===3){chapel();blooms()}
    if(i===5){
      iron();
      for(let s of [-1,1])for(let v of [-1,1]){
        for(let j=0;j<16;j++){
          const x=C+s*(240-j*4),y=D+v*(104+j*4);
          disc(x,y,4,3,2);if(j%2===0){
            ring(x,y,4,3,10);ln(x+1,y-3,x+3,y-2,12);ln(x-3,y+1,x-1,y+3,13)
          }else{
            ln(x-3,y+s*v*3,x+3,y-s*v*3,7);ln(x-3,y+s*v*3+1,x+3,y-s*v*3+1,10)
          }
        }
        for(let j=0;j<25;j++){
          let x=C+s*(225+rn(20)),y=D+v*(140+rn(8));if(j%2)dot(x,y,21);else dot(x,y,19);
        }
      }
    }
    if(i===6){
      voidrim();
      for(let s of [-1,1])for(let v of [-1,1]){
        for(let j=0;j<4;j++){
          let x=C+s*(237-j*10),y=D+v*(106+j*12);
          ring(x,y,4,3,9);disc(x,y,2,2,3);dot(x,y,14);
          if(j>0)ln(x+s*2,y-v*2,x+s*7,y-v*9,9);
        }
        for(let j=0;j<18;j++){
          let x=C+s*(224+rn(31)),y=D+v*(145+rn(32));if(a[y*W+x]===0)dot(x,y,21);
        }
      }
      for(let n=0;n<12;n++){
        let x=rn(512),y=rn(360);
        if(hyp(x-C,(y-D)*1.43)>199)star(x,y,1,9,12)
      }
    }
    for(let x of [torches[i],W-torches[i]]){
      for(let y=0;y<53;y++)for(let u=x-35;u<=x+35;u++){
        let d=hyp(u-x,(y-12)*.86),k=a[y*W+u],strength=(35-d)/36;
        if(k<15&&d<=35){
          let n=round(6*strength*strength+.72*(rnd()-.5));dot(u,y,min(14,k+n));
          if(d<20&&k>=2&&rnd()<(20-d)/29)dot(u,y,d<=6?27:d<=11?26:25)
        }
      }
      box(x-3,14,7,12,1);box(x-2,13,5,12,5);box(x-1,14,3,10,12);box(x,16,2,8,6);
      box(x-5,14,11,4,1);box(x-4,16,9,3,6);box(x-5,14,11,1,15);
      box(x-3,17,7,1,12);dot(x,19,16);box(x-3,22,7,1,11)
    }
    const data=ctx.createImageData(W,H),out=new Uint32Array(data.data.buffer);
    const rgba=p.map(s=>0xff000000|parseInt(s.slice(5),16)<<16|parseInt(s.slice(3,5),16)<<8|parseInt(s.slice(1,3),16));
    for(let n=0;n<a.length;n++)out[n]=rgba[a[n]];tiles[i]=data;ctx.putImageData(data,0,0);
  }
  function animate(ctx,i,t){
    const p=inks[i],{dot,box,line,seed}=toolkit(ctx),rand=seed(41357+i);
    for(let x of [torches[i],W-torches[i]]){
      let u=Math.floor(t*9+x/4)%12,h=8+round(sin(u*1.9)*1.3);
      for(let j=0;j<h;j++){
        let w=max(0,round((1-j/h)*3)),cx=x+round((j/h)*sin(u*.7+j*.91)*2);
        box(cx-w,13-j,1+2*w,1,p[28]);
        if(w>0)box(cx-w+1,13-j,2*w-1,1,p[29]);
        if(j<5)box(x-(j<2),13-j,j<2?3:1,1,p[30]);
        if(j<3)dot(x,13-j,p[31]);
      }
      dot(x+3*sin(.5*u),13-u,p[30]);dot(x+4*cos(.55*u),9-(u+3)%8,p[28])
    }
    if(i===2){
      for(let j=0;j<12;j++){
        let x=rand()*480+16,y=(j%2?340:48)-8*((t*.34+j*.233)%1);
        dot(x+1.5*sin(t*.86+j),y,p[20+round(2*Math.abs(cos(t*1.7+j)))]);
      }
    }
    for(let j=0;j<6;j++){
      let x=rand()*458+27,y=rand()*35+32;if(j%2)y=H-y;
      const h=sin(t*(.8+rand())+j*2);
      x+=6*sin(.72*t+j*3);y+=4*cos(.95*t+j);
      if(h<-.4)continue;
      if(h>.73){dot(x-1,y,p[12]);dot(x+1,y,p[12]);dot(x,y+1,p[12]);dot(x,y-1,p[12])}
      dot(x,y,p[h<0?11:h<.73?15:17]);
    }
  }
  return {names,notes,draw,animate};
})();

// Hand-pixelled breakable objects. Footprints exclude the extra sixteen rows for elevated silhouettes.
const Brittle=(()=>{
const defs=[
 ['모종 상자','소나무',25,19],
 ['금이 간 장미 화분','테라코타',21,16],
 ['사과 바구니','버들가지',27,17],
 ['부러진 울타리','나무',48,14],
 ['꽃모종 화단','판재',45,18],
 ['묶어 둔 통나무','통나무',23,39],
 ['늘어선 작은 화분','토기',21,37],
 ['밀짚 벌통','볏짚',23,17],
 ['낡은 꽃수레','나무',35,22],
 ['물때 낀 나무통','참나무',23,20],
 ['두 귀 물동이','도기',23,17],
 ['그물 꾸러미','삼줄',31,18],
 ['대나무 수관','대나무',45,16],
 ['구멍 난 나룻배','목재',49,20],
 ['부식된 수문 널판','목재',22,40],
 ['갈대 통발','갈대',21,37],
 ['빈 유리병 상자','유리·나무',32,20],
 ['꽃무늬 봉안 항아리','채색 토기',23,19],
 ['버섯 그루터기','고목',29,21],
 ['엮어 둔 가시덤불','마른 가지',49,19],
 ['벌어진 목관','삼나무',23,39],
 ['시든 백합 꽃병','도자기',21,35],
 ['썩은 뿌리 더미','삭은 뿌리',43,17],
 ['곰팡이 핀 고서','종이·가죽',27,18],
 ['제기 한 쌍','토기',35,18]
];
// Separate ramps for bark, clay, fibre, verdure, petals, water glass.
const shades='201821 352129 563532 754637 905837 ae7448 d39858 f0bf77 502730 823b36 a6543e c66949 e18c62 f1b988 68483a 997149 c4965b e1bc78 f7dda0 263431 415338 62753a 8da151 54233a 923450 c45366 ee8791 f9bdad 194044 397879 78b7aa d1eac7'.split(' ').map(n=>'#'+n);
// Slight palette shifts mark water-soaked timber and the darker, old catacomb woods.
const soaked=shades.slice(),ancient=shades.slice();
soaked.splice(1,7,'#281c25','#503432','#684238','#85583e','#ac784e','#c79969','#edc993');
ancient.splice(1,7,'#2b1927','#483039','#6d423c','#845646','#a16e56','#c68c61','#dfb17a');
ancient.splice(8,6,'#422438','#6b333e','#8d4750','#b06059','#cf806a','#e6a978');
function paint(ctx,N,W,H){
 const T=H+16,M=W-1,a=Array.from({length:T},()=>new Array(W).fill(-1)),R=Math.round;
 let seed=(N+1)*1713;const rnd=(v)=>Math.floor((seed=seed*16807%2147483647)/2147483647*v);
 const p=(x,y,i)=>{x=R(x);y=R(y);if(x>=0&&y>=0&&x<W&&y<T)a[y][x]=i};
 function box(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)p(x+i,y+j,c)}
 function l(x,y,u,v,c,s=1){const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));for(let j=0;j<=n;j++)box(x+(u-x)*j/n,y+(v-y)*j/n,s,s,c)}
 function path(c,...q){for(let i=2;i<q.length;i+=2)l(q[i-2],q[i-1],q[i],q[i+1],c)}
 function oval(x,y,w,h,c){for(let j=-h;j<=h;j++){let k=R(w*Math.sqrt(1-Math.pow(j/(h+.23),2)));box(x-k,y+j,1+2*k,1,c)}}
 function ring(x,y,w,h,c){for(let i=0;i<9*w;i++){let t=6.284*i/(w*9);p(x+w*Math.cos(t),y+h*Math.sin(t),c)}}
 function beam(x,y,w,h,v=false,light=0){
  box(x,y,w,h,1);box(x+1,y+1,w-2,h-2,3+light);box(x+1,y+2,w-3,h-3,4+light);
  box(x,y+h-1,w-1,1,6+light);box(x,y+1,1,h-1,5+light);
  if(v){for(let i=0;i<h/6;i++)box(x+1+rnd(w-2),y+1+rnd(h-5),1,2+rnd(3),rnd(2)?5+light:3+light)}
  else for(let i=0;i<w/6;i++)box(x+1+rnd(w-5),y+1+rnd(h-2),2+rnd(3),1,rnd(2)?5+light:3+light);
  p(x,y+h-1,7)
 }
 function nail(x,y){box(x,y,2,2,2);p(x,y+1,17)}
 function leaf(x,y,u,v,blue=false){
  let pal=blue?[19,28,29,30]:[19,20,21,22];
  l(x,y-1,u,v,pal[0],2);l(x,y,u,v,pal[1],2);l(x,y,u,v,pal[2]);l((x+u)/2,(y+v)/2,u,v,pal[3]);p(u+1,v+1,pal[1])
 }
 function sprig(x,y,s=1,b=false){leaf(x,y,x-4*s,y+3*s,b);leaf(x,y,x+3*s,y+4*s,b);leaf(x,y,x,y+5*s,b)}
 function rose(x,y,g=0){
  let q=[[23,24,25,26,27],[19,14,16,18,31],[14,4,6,7,18],[19,28,29,30,31]][g];
  ['.1222.','123432','232012','231321','123221','.0110.'].forEach((r,j)=>[...r].forEach((d,i)=>{if(d!='.')p(x-3+i,y+3-j,q[+d])}))
 }
 function bud(x,y,g=0){let q=[[24,26,27],[14,18,31],[4,7,18],[28,30,31]][g];box(x-1,y,3,1,q[1]);box(x,y-1,1,3,q[1]);p(x,y,q[0]);p(x-1,y+1,q[2])}
 function tufts(x,y,w,s=0){for(let i=3;i<w-2;i+=4)sprig(x+i,y+rnd(3),.7,s===3);for(let i=4;i<w-2;i+=6){const q=y+4+rnd(3);if(i%4)bud(x+i,q,s);else rose(x+i,q,s)}}
 // Articulated vessel contours. Profile vertices measure a radius on the potter's wheel.
 function body(x,y,profile,pal=[8,9,10,11,12,13],f){
   for(let j=0;j<profile.length-1;j++){
    const [z,r]=profile[j],[zz,rr]=profile[j+1];
    for(let b=z;b<zz;b++){
      let w=R(r+(rr-r)*(b-z)/(zz-z)),a=x-w;
      for(let u=-w;u<=w;u++){
       let t=u/w,c=t<=-1||t>=1?0:t<-.85?2:t<-.59?4:t<-.34?3:t<.02?4:t<.46?3:t<.68?2:1;
       if(c===4&&u===-w+2&&b%11<3)c=5;if(b==0)c=0;
       p(x+u,y+b,pal[c])
      }
      if(f)f(b,w,pal)
    }
   }
 }
 function lip(x,y,r,b=0){
  const q=[[8,10,12,13],[1,4,6,7],[1,14,17,18],[19,28,29,30]][b];
  oval(x,y-1,r,2,q[0]);oval(x,y,r,2,q[2]);oval(x,y,r-1,1,q[0]);box(x-r+1,y-2,r-2,1,q[3]);box(x+2,y-2,r-2,1,q[1]);box(x-r+1,y+1,2,1,q[3])
 }
 function band(x,y,r,c=17){
  box(x-r,y,r*2+1,1,1);box(x-r,y+1,2*r+1,1,c);box(x+r-3,y+1,4,1,c===17?15:3);p(x-r,y+1,2);box(x-r+2,y+1,3,1,c===17?18:7)
 }
 function pot(x,y,s,flora){
  let r=s?9:6,h=s?15:11;
  body(x,y,[[0,r-3],[h-4,r-1],[h-3,r],[h,r]]);
  band(x,y+1,r-3,6);band(x,y+h-5,r-1,6);lip(x,y+h,r);
  path(8,x+2,y+h-2,x+1,y+h-6,x-1,y+h-7,x+1,y+h-8,x,y+h-10);p(x-1,y+h-8,13);
  if(flora!==undefined){sprig(x-2,y+h+1,.9);sprig(x+2,y+h,.75);rose(x+1,y+h+5,flora)}
 }
 function brace(x,y,u,v){
  for(let i=0;i<5;i++)l(x,y+i,u,v+i,[1,4,5,5,7][i]);nail(x+1,y+2);nail(u-1,v+1)
 }
 function fence(x,y,w,h,style=0){
  box(x,y,w,h,1);
  for(let i=0;i<h-1;i+=5)beam(x+1,y+i,w-2,Math.min(h-i,5),false,i==5?1:0);
  beam(x,y,4,h,true);beam(x+w-4,y,4,h,true);beam(x,y,w,4);beam(x,y+h-4,w,4,false,1);
  if(!style)brace(x+2,y+2,x+w-4,y+h-7);
  for(let i of [x+1,x+w-3])for(let j of [y+1,y+h-3])nail(i,j)
 }
 function weave(cx,y,profile){
  body(cx,y,profile,[1,14,15,16,17,18],(z,r)=>{
   for(let i=-r+1;i<r;i++){
    let v=((i+(z%2)*2+r)%5);
    let shade=i>r*.6?0:i<-.5*r?2:1;
    p(cx+i,y+z,z%3===0?(v===0?15:14):(v===0?14:Math.min(18,14+shade+(v<3?1:0))))
   }
  })
 }
 function log(x,y,w,h,tone=0){
   let r=R(w/2)-1;box(x-r-1,y,w,h,1);
   for(let j=-r;j<=r;j++){box(x+j,y+1,1,h-2,[3,4,5,4,6,4,3,3,4,2][R((j+r)/(r*2)*9)]);if(j%2==0)box(x+j,y+1+rnd(h-8),1,3+rnd(5),rnd(2)?5:3)}
   oval(x,y+2,r+1,2,1);oval(x,y+2,r,2,6);oval(x,y+2,r-1,1,3);p(x,y+2,7);box(x-r+1,y+1,2,1,7);
   oval(x,y+h-1,r,1,4);box(x-r,y+h-1,r,1,6)
 }
 function rope(x,y,w,h=3){
  box(x,y,w,h,1);for(let j=1;j<h;j++)for(let i=0;i<w;i++)p(x+i,y+j,((i+j)%3===0?15:((i+j)%3===1?17:16)));
  p(x+2,y+h-1,18)
 }
 function shroom(cx,y,r,teal=false){
   const q=teal?[19,28,29,30,31]:[8,9,10,12,18];
   box(cx-1,y,3,r+1,14);box(cx-1,y,2,r+1,17);
   for(let i=0;i<r;i++){let w=R(Math.sqrt(1-(i/r)**2)*r);box(cx-w,y+r+i,2*w+1,1,q[i>0?2:0]);if(i>0){box(cx-w,y+r+i,Math.ceil(w*.8),1,q[3]);p(cx+w,y+r+i,q[1])}}
   box(cx-r+1,y+r,Math.max(2,r),1,q[1]);p(cx-1,y+r+2,q[4]);p(cx+2,y+r+1,q[4])
 }
 switch(N){
 case 0:{
  box(1,17,23,7,1);
  for(let i=1;i<=23;i+=4){box(i,18,3,5,5);box(i,18,1,5,6)}
  box(1,23,23,1,7);box(1,19,2,4,5);box(22,19,2,4,4);
  box(5,19,5,1,6);box(13,20,2,1,3);box(19,22,2,1,7);
  fence(1,1,23,18);box(5,11,5,4,17);box(6,13,3,1,3);p(7,12,15);break
 }
 case 1:{
  pot(10,1,1);sprig(6,17,1);sprig(12,19,1.2);leaf(13,16,17,18);leaf(10,16,8,22);
  rose(6,21);rose(13,23);rose(10,27);bud(3,24,1);bud(17,20,1);break
 }
 case 2:{
  ring(13,13,9,13,1);ring(13,13,8,13,15);ring(13,13,7,12,16);ring(13,14,8,12,17);box(10,26,5,1,18);
  weave(13,1,[[0,8],[4,10],[11,12],[12,11]]);rope(2,2,23);lip(13,13,12,2);
  for(let [x,y] of [[9,18],[17,18],[5,14],[13,14],[20,14]]){oval(x,y,3,3,23);oval(x,y+1,3,2,24);oval(x-1,y+1,2,2,25);p(x-2,y+2,27);l(x,y+3,x+1,y+5,2);l(x+1,y+4,x+3,y+5,21);p(x+1,y+4,22)}
  rope(2,10,23,3);p(4,15,18);box(9,24,8,1,17);break
 }
 case 3:{
  beam(1,6,46,4,false);beam(1,14,46,4,false,1);
  let j=0;for(let y of [21,23,16,19,24,22]){
   let x=1+j*8;beam(x,1,6,y,true,j%2);
   if(j===2){l(x,16,x+4,13,1);box(x+1,17,1,3,5);p(x+5,17,6)}
   else{for(let z=0;z<3;z++){box(x+z,y+z,6-z*2,1,5);p(x+z,y+z,7)}}
   nail(x+2,15);nail(x+2,7);j++
  }
  path(19,3,4,9,7,10,15,14,18);leaf(9,7,5,10);leaf(10,11,14,13);leaf(9,6,13,4);bud(10,16,0);break
 }
 case 4:{
  beam(1,10,43,7,false);box(3,10,39,5,1);
  tufts(1,14,42,0);for(let x of [4,14,21,30,37]){sprig(x,16,.8);bud(x,20+rnd(4),2)}
  for(let y of [1,6,11])beam(2,y,41,5,false);
  rose(9,21,0);rose(25,21,1);rose(34,22,0);bud(16,23,2);bud(18,18,0);
  for(let x of [1,21,40]){beam(x,1,4,15,true,1);nail(x+1,12);nail(x+1,2)}
  leaf(32,15,36,11);leaf(34,13,32,8);rose(36,11);break
 }
 case 5:{
  log(5,4,9,35);log(17,5,9,36);log(11,1,9,43);
  rope(1,11,21,4);rope(1,31,21,4);
  path(2,11,31,13,28,12,24,15,21);p(14,21,3);p(12,22,6);
  for(let x of [4,11,17]){box(x,21+rnd(4),1,4,5)}
  leaf(17,32,21,35);bud(19,33,2);
  for(let y of [10,30]){l(9,y,13,y+5,14,2);l(10,y,14,y+5,17);p(12,y+4,18)}
  break
 }
 case 6:{
  pot(8,27,0,0);pot(13,14,0,2);pot(7,1,0,1);
  leaf(12,15,17,19);leaf(11,14,17,13);leaf(11,12,15,8);break
 }
 case 7:{
  beam(1,1,21,4);weave(11,4,[[0,9],[11,9],[16,7],[19,4],[20,2]]);
  for(let [k,r] of [[0,10],[4,10],[8,10],[12,9],[16,8],[19,5]])rope(11-r,4+k,2*r+1);
  oval(11,25,4,2,14);box(9,26,5,1,18);oval(11,8,3,4,15);oval(11,8,2,3,1);box(7,5,9,1,17);sprig(5,3,.6);bud(6,6,2);break
 }
 case 8:{
  beam(1,8,33,4);l(9,10,5,1,2,3);l(9,11,5,1,5,2);l(10,11,6,2,6);
  box(7,16,26,4,1);tufts(6,19,27,2);rose(21,25,0);rose(11,22,0);
  for(let y of [10,14,18])beam(15-y/2,y,8+y,4,false,y===18?1:0);
  for(let x of [10,26]){beam(x,9,4,13,true,1);nail(x+1,18)}
  path(6,3,10,4,20,6,20);box(3,12,2,7,4);box(1,17,5,2,6);leaf(26,19,30,23);rose(26,24);bud(17,26,1);
  oval(24,8,8,7,1);oval(24,8,7,6,4);oval(24,8,5,5,1);ring(24,8,7,6,6);
  for(let x of [-1,1])l(24+x*4,4,24-x*4,12,5);box(18,8,13,1,5);box(24,3,1,10,5);oval(24,8,2,2,2);p(24,9,7);break
 }
 case 9:{
  body(11,1,[[0,8],[4,9],[8,10],[15,10],[22,9],[23,9]],[1,2,3,4,5,6],(z,r)=>{
   for(let i=-2;i<=2;i++){let x=11+R(i*r*.4);p(x,z+1,2);p(x+1,z+1,i>=1?4:6)}
  });
  lip(11,23,9,1);oval(11,23,8,2,28);box(6,23,12,1,29);box(8,24,4,1,30);p(14,23,30);
  for(let y of [3,16,20]){let r=y===16?10:9;rope(11-r,y,2*r+1,3)}
  box(3,1,17,1,1);path(1,6,16,7,11,5,9,7,7);leaf(17,20,20,15,1);box(18,10,1,6,28);p(18,10,29);break
 }
 case 10:{
  for(let j of [-1,1]){let x=11+j*7;ring(x,18,3,6,8);ring(x,18,2,5,11);ring(x,18,3,5,12)}
  body(11,1,[[0,4],[3,4],[8,7],[14,8],[17,7],[20,4],[24,4]]);
  lip(11,25,6);band(11,1,5,6);
  box(4,10,15,5,28);for(let x=5;x<19;x+=4){l(x-1,11,x+1,13,30);p(x+2,11,29)}
  path(8,11,24,13,19,11,16,13,12,12,9,15,6);p(12,17,13);break
 }
 case 11:{
  oval(15,10,14,9,1);oval(15,11,13,8,2);
  for(let j=0;j<3;j++){
   const x=[8,21,15][j],y=[10,10,8][j];oval(x,y,7,7,19);
   for(let i=-7;i<=7;i++)for(let b=-7;b<=7;b++)if(i*i+b*b<=48){
    const n=(i+b+20)%5===0||(i-b+20)%5===0;
    p(x+i,y+b,n?(i<-2?17:15):(i<-3?29:28))
   }
   for(let u=-4;u<=4;u+=4){let q=y+6-Math.abs(u)/2;oval(x+u,q,2,2,2);oval(x+u,q,2,1,5);box(x+u-1,q+1,2,1,7)}
  }
  path(14,5,13,9,19,17,19,25,13,27,6);path(17,4,13,9,20,17,20,25,14,27,8);
  for(let x of [5,11,17]){let y=x===5?15:17;oval(x,y,2,2,1);oval(x,y,2,1,11);box(x-1,y+1,2,1,13);p(x+1,y-1,9)}
  path(14,21,5,24,12,27,11,28,7);p(24,10,17);p(9,3,30);break
 }
 case 12:{
  for(let j of [0,1,2,3]){
   let x=[2,5,1,3][j],w=[38,36,39,37][j],y=[4,9,14,19][j];
   box(x,y-3,w,6,1);box(x+2,y-1,w-2,3,4);box(x,y+1,w,2,5);box(x+2,y+1,w-2,1,6);
   for(let i=x+8;i<x+w-1;i+=12){box(i,y-2,1,5,2);box(i+1,y-1,1,4,7)}
   oval(x+w,y,3,3,1);oval(x+w,y,2,2,6);oval(x+w,y,1,1,2);
  }
  for(let y of [4,9,14,19]){let x=y===4?40:y===9?41:40;oval(x,y,2,2,6);oval(x,y,1,1,2);p(x-1,y+1,7);box(x-6,y,3,1,5)}
  for(let x of [10,31]){box(x,1,4,21,2);for(let j=0;j<20;j+=3){l(x,j+2,x+3,j+1,15);l(x,j+3,x+3,j+2,17)}}
  leaf(7,21,2,25);leaf(7,21,13,24);break
 }
 case 13:{
  for(let y=1;y<=17;y++){
    const w=R(15+Math.sin((y-1)/16*Math.PI)*8);box(24-w,y,2*w+1,1,1);box(25-w,y,2*w-1,1,y<=6?4:y>=14?5:2)
  }
  path(6,1,10,5,14,14,17,34,17,43,14,47,10);
  path(7,2,11,6,15,14,18,35,18,44,14);
  path(3,4,7,14,4,34,4,45,7);path(6,1,10,6,7,16,6,33,6,42,7,47,10);
  for(let i of [10,34]){beam(i,7,5,10,true,1);nail(i+2,12)}
  path(2,4,5,14,3,35,3,44,5);path(6,7,5,14,4,31,4,37,5);path(1,28,6,26,4,30,3,29,1);
  box(18,8,13,6,28);box(20,11,8,1,29);oval(26,10,4,2,1);p(22,10,7);
  l(12,6,27,21,2,2);l(12,7,27,22,6);l(25,20,30,24,4,3);l(25,21,30,25,7);break
 }
 case 14:{
  for(let [x,y,h] of [[1,4,35],[8,1,38],[15,3,37]]){
   beam(x,y,6,h,true,x===8?0:1);
   path(1,x+1,y+h-2,x+2,y+h-8,x+4,y+h-12,x+3,y+h-14);
   box(x+3,y+h,2,rnd(4)+1,5)
  }
  for(let y of [6,29]){beam(1,y,20,5,false);nail(2,y+1);nail(18,y+1);rope(6,y-1,6,3)}
  brace(3,10,17,25);for(let x of [1,5,13,15]){box(x,5,2,2+rnd(3),28);p(x,7,29)}
  leaf(11,33,13,38,1);leaf(12,34,9,37,1);break
 }
 case 15:{
  weave(10,1,[[0,6],[5,9],[27,9],[34,7],[36,6]]);
  for(let x of [3,6,14,17]){box(x,5,1,26,14);box(x+1,6,1,26,16)}
  for(let y of [5,17,29])rope(1,y,19,3);
  oval(10,35,8,4,1);oval(10,35,7,4,16);oval(10,35,6,3,14);oval(10,35,4,2,1);box(6,32,8,1,18);
  path(14,3,34,2,40,9,44,17,41,16,34);path(17,3,35,3,40,9,43,16,41,16,35);leaf(5,6,3,13,1);leaf(6,4,9,10,1);break
 }
 case 16:{
  beam(1,7,30,6);box(3,7,26,4,1);
  for(let [x,h,q] of [[8,18,0],[16,24,1],[24,16,0]]){
   body(x,7,[[0,4],[8,4],[12,2],[h,2]],q?[19,20,21,22,22,31]:[19,28,29,29,30,31]);
   box(x-1,h+7,3,3,5);box(x-1,h+9,3,1,7);box(x-3,h+5,7,2,28);box(x-2,h+6,4,1,30);box(x-2,14,1,3,31)
  }
  fence(1,1,30,12,1);p(5,16,31);p(21,12,31);box(14,24,1,5,18);box(12,4,8,6,17);box(13,8,6,1,14);box(13,6,4,1,15);break
 }
 case 17:{
  body(11,1,[[0,6],[5,6],[12,10],[17,10],[21,7],[24,6]],[1,8,9,10,11,12]);
  band(11,2,7);band(11,20,8);band(11,8,8);box(2,11,19,8,8);
  for(let x of [4,11,18]){
    const h=x===11?3:2;
    for(let y=-h;y<=h;y++){let r=h-Math.abs(y);box(x-r,14+y,2*r+1,1,x===11?17:12)}p(x,14,8)
  }
  lip(11,24,7,2);oval(11,25,6,2,10);box(7,26,6,1,13);oval(11,28,2,2,8);box(10,29,3,1,12);
  path(1,14,22,13,20,15,18,14,14,16,12);break
 }
 case 18:{
  for(let i=0;i<5;i++){let x=[1,6,13,16,21][i],q=[2,4,1,5,2][i];
   l(x,q,10+i,14,1,6);l(x+1,q+1,10+i,15,3,4);l(x,q+1,10+i,16,5,2);p(x+1,q+2,6)}
  log(14,7,19,16);oval(14,22,10,5,1);oval(14,22,9,4,6);oval(14,22,8,4,5);
  ring(14,22,7,3,7);ring(14,22,4,2,3);oval(14,22,2,1,2);path(1,7,19,11,20,10,21,14,22);
  shroom(23,7,4,true);shroom(5,6,3);shroom(19,22,4,true);shroom(11,23,3,true);leaf(9,2,7,7,1);break
 }
 case 19:{
  for(let j=0;j<4;j++){let y=3+j*4;
    const xs=[4,14,24,34,44];for(let x of xs){beam(x,y-1,3,8,true);p(x+1,y+7,5)}
    for(let i=1;i<=47;i++){
     const v=y+R(2*Math.sin(.36*i+j*3));box(i,v,1,4,1);box(i,v+1,1,2,3+(j%2));p(i,v+3,i%8===0?6:5);
     if((i+j*2)%8===1)l(i,v+2,i+2,v+6,4)
    }
  }
  for(let x of [6,39]){l(x,4,x+3,20,2,3);for(let y=6;y<=15;y+=3)l(x-1,y,x+5,y+2,17)}
  for(let x of [4,18,30,45]){leaf(x,16,x-3,22);leaf(x,17,x+1,21);bud(x,20,0)}
  break
 }
 case 20:{
  for(let j=1;j<=43;j++){
   let r=j<31?6+R(j/8):10-R((j-31)*.36);
   box(11-r,j,2*r+1,1,1);
   if(j<5){box(12-r,j,2*r-1,1,j===2?3:2);continue}
   for(let u=1-r;u<r;u++)p(11+u,j,u%4===0?2:u<0?4:3);
   p(11-r,j,6);p(12-r,j,5);p(11+r,j,4);p(10+r,j,2);
  }
  for(let y of [5,41])beam(5,y,13,3,false);
  path(6,4,31,9,39,15,39,19,31,15,8,7,8,4,31);
  path(2,5,31,9,38,14,38,18,31,14,9,8,9,5,31);
  path(1,6,31,10,30,14,30,17,32);path(1,10,41,10,34,12,32,12,24,9,20,10,17,11,10);
  l(11,13,11,28,2,2);l(7,23,15,23,2,2);l(11,14,11,28,17);l(7,24,15,24,17);p(11,24,18);
  for(let x of [4,17])nail(x,30);
  leaf(8,6,5,14,1);leaf(6,7,4,9,1);bud(7,10,1);
  leaf(15,39,19,35,1);bud(15,38,3);bud(18,36,1);break
 }
 case 21:{
  body(10,1,[[0,5],[4,4],[13,7],[18,8],[22,7],[26,4],[33,4]],[1,2,14,15,16,17]);
  for(let y of [1,5,19,22,29])band(10,y,y===19?8:y===22?7:5,6);
  lip(10,34,6,2);
  path(1,13,26,12,22,14,18,12,14,15,13,13,8);
  for(let [x,y] of [[4,39],[9,45],[13,41],[17,37]]){
   l(10,32,x,y,19);l(9,33,x-1,y,21);
   l(x,y,x-3,y+3,17);l(x,y,x+2,y+4,18);l(x,y,x,y+3,31);p(x,y,6);p(x-1,y+1,18)
  }
  leaf(10,35,4,30,1);leaf(11,36,17,32,1);leaf(8,36,4,42,1);break
 }
 case 22:{
  for(let j=0;j<4;j++){
    let y=1+j*4,u=6+rnd(5);
    for(let x=2;x<=41;x++){
      let v=R(y+3+2.25*Math.sin(.22*x+j*1.62)),r=1+R(2*Math.sin((x-1)/40*Math.PI));
      box(x,v-r,1,2*r+1,1);box(x,v-r+1,1,2*r-1,3+j%2);p(x,v+r-1,5);if((x+j*9)%11<4)p(x,v+r-2,6);
      if(x===u)l(x,v,x-7,v+4,3,2)
    }
  }
  for(let [x,y] of [[5,7],[32,5],[18,14]]){oval(x,y,4,3,2);oval(x,y,3,2,6);oval(x,y,2,1,3);p(x,y,7)}
  path(1,17,5,23,8,20,10,23,13,29,15);
  shroom(14,18,4);shroom(32,14,3,true);sprig(24,16,.8,true);break
 }
 case 23:{
  for(let [j,x,w] of [[0,1,23],[1,4,22],[2,2,20],[3,5,18]]){
   let y=1+5*j,q=[9,28,3,9][j];
   box(x,y,w,6,1);box(x+1,y+1,w-2,4,q);box(x,y+5,w-1,1,q===28?29:6);
   box(x+5,y+1,w-6,3,15);box(x+5,y+2,w-6,2,17);box(x+6+rnd(3),y+2,6,1,16);box(x+w-5,y+2,3,1,18);
   box(x+1,y+1,1,4,16);p(x+2,y+3,17)
  }
  box(6,22,16,3,9);box(7,24,14,1,11);box(10,23,8,1,17);box(16,8,2,5,24);
  for(let x of [5,8,11]){box(x,20+rnd(3),2,2,20);p(x,22,22)}
  break
 }
 case 24:{
  for(let [x,y] of [[23,5],[11,1]]){
   body(x,y,[[0,5],[3,6],[5,9],[10,10],[13,7],[15,6]],[1,8,9,10,11,12]);
   lip(x,y+15,8);band(x,y+3,7);band(x,y+10,10);box(x-4,y+7,9,1,13);box(x-1,y+5,3,5,6);p(x,y+7,18);
   path(1,x+4,y+14,x+3,y+11,x+5,y+9,x+4,y+6)
  }
  box(6,16,8,1,2);box(20,20,6,1,2);
  for(let x of [16,19,22,25,28]){box(x,12,2,2,28);p(x,13,30)}
  path(1,26,20,23,18,22,14,24,12,23,9);
  leaf(21,18,19,25,1);leaf(20,20,24,24,1);bud(21,24,1);break
 }
 }
 // One continuous dark contour, including the base. Keep all negative space transparent.
 for(let y=0;y<T;y++)for(let x=0;x<W;x++){
  let c=a[y][x];if(c<0&&[a[y]?.[x+1],a[y]?.[x-1],a[y+1]?.[x],a[y-1]?.[x]].some(v=>v>=0))c=0;
  if(c>=0){ctx.fillStyle=(N<9?shades:N<17?soaked:ancient)[c];ctx.fillRect(x,T-1-y,1,1)}
 }
}
return defs.map(([name,material,w,h],i)=>({name,material,w,h,floor:i<9?0:i<17?1:2,draw(ctx){paint(ctx,i,w,h)}}));
})();

// Opaque armour and stone silhouettes. The upper 16px of a cel are available for relief.
const Massive=(()=>{
  const palette=hex=>hex.split(' ').map(x=>'#'+x);
  const [m,i,g,b,a,d,z,moss,rose,violet] = [
    '191c28 34343d 54545a 797775 97958a bbb6a0 d9d0ae f3e5c1',
    '101622 1e2631 313d48 455760 607580 84969b a4b6b4 c6d5c8',
    '1d1920 47352f 685037 937043 b49055 d0ad70 e1c588 f1d699',
    '151a26 242f3c 354957 48626b 608081 799a95 9db2a5 c3cbb1',
    '1e1c25 402b2e 613e35 8f5940 b57c54 d89968 e6b387 f4cfa4',
    '131321 232234 373344 514a5a 6d6270 8e7f86 b29da0 d4bfaf',
    '161221 2a2134 43344d 5a4a68 72617f 8d819f b49ab7 d6bed0',
    '182523 233c35 3a5641 577446 78904d a7b568 b8c782 dce0a3',
    '341e2c 582e3b 793b4b a75260 c66b6a e58e87 fba69a f4c1ac',
    '22142f 3b284d 55376a 7a5395 9974bc b398d0 d4aee6 f5d8eb'
  ].map(palette);
  function render(ctx,index,w,h){
    const {dot,box,line,disc,poly,path,quad,shape,seed}=toolkit(ctx),rnd=seed(1337+index*111),r=Math.round;
    let H=h+16, X=Math.floor(w/2),Y=H-1;
    function slab(p,l,t,W,D,F,k=2,style=0){
      const end=t+D+F-1,R=l+W-1;
      for(let j=t;j<=end;j++){
        let dy=Math.min(j-t,end-j),inset=Math.max(0,k-dy),u=l+inset,v=R-inset,n=v-u+1;
        const top=j<t+D;
        if(n<=0)continue;
        box(u,j,n,1,p[0]);
        if(j==t||j==end||n<=2)continue;
        let shade=top?4:3;
        if(j==t+1)shade=3;
        if(j===t+D-1)shade=6;
        if(j===t+D)shade=5;
        if(j===t+D+1&&F>3)shade=2;
        if(j===end-1)shade=2;
        if(style===1&&j===end-2)shade=4;
        box(u+1,j,n-2,1,p[shade]);
        if(n>5){
          box(u+1,j,1,1,p[top?6:4]);dot(v-1,j,p[top?3:1]);
          if(j>=t+D&&n>9){dot(v-2,j,p[2]);dot(u+2,j,p[4])}
          if(j==t+D-1||j==t+D)box(u+1,j,Math.max(2,Math.floor(n*.28)),1,p[j===t+D?6:7]);
          if(j>t+1&&j<t+D-1&&n>10){
            let a=u+2+Math.floor((n-6)*rnd());box(a,j,1+Math.floor(rnd()*3),1,p[rnd()>.45?5:3])
          }
        }
      }
    }
    function plinth(p,ht=7,k=2){slab(p,0,H-ht,w,Math.ceil(ht*.5),Math.floor(ht*.5),k,1)}
    function orb(p,x,y,rx,ry){
      disc(x,y,rx+.2,p[0],ry+.2);
      for(let j=-ry+1;j<ry;j++){
        let t=Math.floor(Math.sqrt(1-(j/(ry+.2))**2)*(rx+.2))-1;
        if(t<0)continue;

        box(x-t,y+j,t*2+1,1,p[j<0?3:4]);
        if(t>1){dot(x+t,y+j,p[j<0?2:3]);dot(x-t,y+j,p[j>0?6:5])}
        if(j===ry-1)box(x-t,y+j,2*t+1,1,p[6]);
      }
    }
    function drum(p,x,y,rx,ry,f,flute=0){
      disc(x,y+f,rx+.2,p[0],ry+.2);box(x-rx,y,rx*2+1,f,p[0]);
      for(let j=1-rx;j<rx;j++){
        let y0=Math.floor(Math.sqrt(1-(j/(rx+.2))**2)*(ry+.2));
        let shade=j<-rx*.8?3:j<-rx*.48?5:j<0?4:j<rx*.55?3:j<rx*.77?2:1;
        if(flute&&j%flute===0)shade=Math.max(1,shade-2);
        box(x+j,y+y0,f?1:0,f,p[shade]);dot(x+j,y+y0+f-1,p[Math.max(1,shade-2)])
      }
      orb(p,x,y,rx,ry)
    }
    function rivet(p,x,y){box(x-1,y-1,3,3,p[1]);box(x-1,y-1,2,2,p[4]);dot(x-1,y,p[7]);dot(x+1,y,p[2])}
    function gem(p,x,y,U,V){
      for(let j=-V;j<=V;j++){
        let w=Math.round(U*(1-Math.abs(j)/V));
        line(x-w,y+j,x+w,y+j,p[1]);
        if(!w)continue;
        box(x-w+1,y+j,w,1,p[j>0?6:4]);box(x+1,y+j,w-1,1,p[j>0?4:2]);
      }
    }
    function stamp(p,x,y,rows,mirror=false){
      shape(x,y,rows,p,mirror)
    }
    function leaf(x,y,s,p=moss){
      stamp(p,x,y,['...33','..453','.3542','142.','1...'],s)
    }
    function ivy(x,y,n,p=moss,f=false){
      let dx=0;
      for(let j=0;j<n;j++){
        if(rnd()<.3)dx+=rnd()<.5?-1:1;
        let u=x+dx,v=y+j;
        dot(u,v,p[1]);
        if(j%3===0){let s=j%2===0?1:-1;box(s>0?u:u-2,v,3,2,p[2]);dot(u+s*2,v,p[4]);dot(u+s,v,p[3]);dot(u+s,v+2,p[1])}
        if(f&&j===2)stamp(rose,u-2,v-1,['.34.','4533','2432','.11.'])
      }
    }
    function rosette(p,x,y){
      stamp(p,x-5,y-5,['....111....','...14531...','.111565111.','14631513441','13542325431','.124535421.','..1435341..','.144131441.','.163151341.','..1114111..','.....1.....'])
    }
    function rock(p,x,y,W,h){
      const f=(u,v)=>[x+r((W-1)*u/14),y+r((h-1)*v/14)];
      const q=(s,col)=>{const pts=s.map(t=>f(...t));poly(pts,p[col]);path(pts.concat([pts[0]]).flat(),p[col])};
      q([[0,12],[1,7],[5,1],[10,0],[13,4],[14,11],[11,14],[2,14]],0);
      q([[1,11],[2,7],[5,2],[10,1],[12,4],[13,11],[11,13],[3,13]],2);
      q([[2,7],[6,2],[9,1],[9,5],[6,8]],4);
      q([[1,11],[2,7],[6,8],[4,12]],5);
      q([[4,12],[6,8],[9,5],[10,10],[7,12]],3);
      q([[9,1],[11,4],[9,5]],3);
      line(...f(2,7),...f(6,2),p[6]);line(...f(6,8),...f(8,6),p[5]);line(...f(4,11),...f(5,9),p[6]);dot(...f(8,9),p[4]);
      line(...f(2,13),...f(3,14),p[0])
    }
    function wheel(p,x,y,R,slots=8){
      for(let j=0;j<slots;j++){
        let t=Math.PI*2*j/slots;
        box(x+r((R-1)*Math.cos(t))-1,y+r((R-1)*Math.sin(t))-1,3,3,p[1]);
      }
      orb(p,x,y,R-1,R-1);disc(x,y,R-3,p[1]);
      for(let j=0;j<slots;j++){
        let t=Math.PI*2*j/slots,dx=Math.cos(t),dy=Math.sin(t),u=x+r((R-2)*dx),v=y+r((R-2)*dy);
        line(x,y,u,v,p[3]);line(x-1,y,u-1,v,p[5]);dot(u,v,p[6])
      }
      orb(p,x,y,3,3);box(x-1,y-1,3,3,p[2]);dot(x-1,y,p[5]);
    }
    function tube(p,x,y,L,d,horizontal=false){
      for(let j=0;j<d;j++){
        const t=j/(d-1),v=j===0||j===d-1?0:t<.13?2:t<.28?4:t<.4?6:t<.53?5:t<.7?3:t<.85?2:1;
        if(horizontal)box(x,y+d-j-1,L,1,p[v]);else box(x+j,y,1,L,p[v]);
      }
    }
    function blocks(p,x,y,W,rows,n){
      for(let j=0;j<rows;j++){
        box(x,y+6*j,W,7,p[0]);let u=x+1;
        for(let q=0;u<x+W-1;q++){
          let dw=Math.min(n+(q===0&&j%2?-Math.floor(n*.5):0),x+W-1-u);
          const v=y+6*j+1;
          if(dw>=2){
            box(u,v,dw-1,5,p[2]);box(u,v,dw-2,4,p[rnd()>.52?3:4]);box(u,v,dw-2,1,p[5]);
            if(dw>4){box(u,v+1,1,2,p[5]);box(u+1,v+3,2,1,p[3]);dot(u+dw-3,v+2,p[2])}
          }u+=dw;
        }
      }
    }
    switch(index){
    case 0:{
      plinth(m,9);slab(m,3,10,w-6,6,15,1);
      for(let x of [5,w-7]){box(x,15,2,13,m[2]);box(x,15,1,12,m[5])}
      slab(m,1,3,w-2,8,5,3,1);slab(m,4,1,w-8,6,3,1);
      rosette(m,X,22);leaf(6,28,false);ivy(4,9,11,moss,true);ivy(w-6,8,7,moss,true);break;
    }
    case 1:{
      blocks(m,1,16,w-2,3,12);slab(m,1,9,w-2,7,5,2,1);
      for(let x of [0,w-11]){
        slab(m,x,26,11,4,5,1);slab(m,x+1,7,9,6,17,1);
        slab(m,x,4,11,6,4,1,1);gem(m,x+5,20,3,5)
      }
      for(let x of [14,24,34]){box(x-1,10,1,5,m[3]);dot(x,14,m[5])}
      ivy(12,15,10);ivy(36,13,7);break;
    }
    case 2:{
      slab(m,2,8,18,32,15,2);slab(m,0,41,22,10,7,2,1);slab(m,0,4,22,10,8,2);
      slab(m,1,10,20,30,7,1);box(4,12,14,27,m[1]);box(4,12,1,27,m[2]);
      for(let j=0;j<43;j++){
        let x=5+r(rnd()*10),y=12+r(rnd()*23);
        leaf(x,y,rnd()>.7);
        if(j%5===0)stamp(rose,x-1,y,['.31','654','231'])
      }
      for(let y of [14,25,34]){ivy(4,y,8);ivy(17,y+2,7)}
      slab(m,1,1,20,6,4,2);slab(m,1,38,20,7,5,1);gem(g,10,48,3,4);break;
    }
    case 3:{
      rock(m,2,2,23,30);rock(m,15,11,17,22);rock(m,0,17,14,17);rock(m,11,24,12,11);
      leaf(13,8,true);leaf(13,7,false);leaf(9,10,false);leaf(7,13,false);leaf(11,11,false);leaf(5,14,true);ivy(7,11,5);ivy(26,20,6);leaf(24,29,true);break;
    }
    case 4:{
      slab(i,0,9,w,10,16,3,1);
      for(let x of [2,14,27,39]){
        box(x,11,4,20,i[0]);box(x+1,11,2,20,i[3]);line(x+1,11,x+1,28,i[5]);
        rivet(g,x+2,15);rivet(g,x+2,27)
      }
      box(3,20,w-6,1,g[3]);box(3,21,w-6,1,g[5]);
      for(let x of [0,w-9]){slab(i,x,6,9,7,4,1);gem(g,x+4,8,3,4)}
      orb(g,22,20,10,10);orb(i,22,20,8,8);rosette(g,22,20);
      for(let sign of [-1,1])for(let j=0;j<3;j++)line(22+sign*10,22+j*2,22+sign*(16-j),19+j*3,g[4]);
      break;
    }
    case 5:{
      slab(m,0,3,18,39,12,3);slab(m,3,7,12,31,9,2);
      for(let y of [5,19,33]){
        slab(m,1,y,16,6,6,1,1);box(6,y+2,6,3,m[3]);box(8,y+3,3,1,m[5]);
        ivy(y===19?14:4,y+2,9)
      }
      slab(m,0,0,18,6,4,2);gem(m,9,46,4,5);
      leaf(5,46,true);leaf(12,48,false);break;
    }
    case 6:{
      drum(i,X,23,13,8,5);drum(m,X,17,10,6,10,3);drum(g,X,13,12,8,6);
      orb(i,X,13,10,6);
      for(let j=0;j<12;j++){const a=j*Math.PI/6;line(X+Math.cos(a)*9,13+Math.sin(a)*5,X+Math.cos(a)*6,13+Math.sin(a)*3,g[5])}
      poly([[X,14],[X,1],[X-6,14]],g[1]);line(X-5,13,X-1,4,g[6]);line(X,4,X,13,g[3]);
      for(let x of [6,13,20])rivet(g,x,21);break;
    }
    case 7:{
      plinth(m,10);slab(m,4,16,w-8,6,9,2);slab(m,8,10,w-16,9,6,3);
      for(let f of [false,true])stamp(m,f?w-1:0,5,[
       '000','056000','045665000','035555666000','02445555566600','.014665553555600','..03545666533550','..01466444566340','...0145556345640','....0256435634530','.....024564355340','......01456545340','........025664330','.........01446530','...........012320','............0000'],f);
      stamp(m,10,3,['....000000...', '...056655400.','..0565554430.','.04564544430.','.03501501320.','..0223543220.','..0143534210.','..0354544320.','.03654534420.','.04546453410.','.04656545330.','..0546454320.','..0354534310.','...03454410..','....034320...','....02210....','.....00......']);
      gem(g,17,26,3,4);ivy(6,25,7);ivy(26,24,9);break;
    }
    case 8:{
      slab(i,0,8,w,10,17,2);
      for(let y of [12,18,24,30]){
        box(2,y,w-4,3,i[1]);box(2,y+1,w-4,1,i[4]);box(2,y+2,w-4,1,i[3])
      }
      for(let x of [0,w-9]){
        slab(b,x,5,9,8,22,1);slab(i,x,3,9,5,4);box(x+2,13,4,17,i[2]);box(x+2,13,1,17,i[4]);
        for(let y of [7,15,27])rivet(a,x+4,y);
      }
      tube(a,11,5,26,6,true);tube(i,19,3,10,8,true);
      wheel(a,23,19,10);break;
    }
    case 9:{
      slab(i,1,4,18,45,9,2);tube(b,2,6,43,16);
      for(let y of [3,20,39]){
        slab(i,0,y,20,5,6,2,1);
        for(let x of [3,16])rivet(a,x,y+5);
        box(7,y+4,6,2,i[2]);
      }
      drum(i,10,48,8,4,5);orb(b,10,52,7,5);orb(i,10,52,5,3);gem(a,10,52,3,3);
      break;
    }
    case 10:{
      drum(b,15,22,15,10,4);drum(i,15,15,13,9,10,4);orb(b,15,15,11,7);orb(i,15,15,9,6);
      disc(15,15,7,i[1],4);for(let x=-2;x<3;x++){let h=3-Math.abs(x);box(14+3*x,14-h,2,2*h+3,i[3]);box(14+3*x,14-h,1,2*h+3,i[5])}
      for(let j=0;j<8;j++){let t=Math.PI*j/4;rivet(a,15+11*Math.cos(t),15+8*Math.sin(t))}
      box(11,25,9,4,i[2]);rivet(a,15,27);ivy(5,16,8);break;
    }
    case 11:{
      plinth(i,11);slab(i,1,18,w-2,5,6,2);
      tube(a,1,6,23,10,true);tube(a,20,5,17,11);orb(i,25,7,7,4);orb(a,25,7,5,3);
      tube(b,6,15,17,12);orb(b,11,15,6,4);tube(b,10,12,24,10,true);
      for(let x of [18,27])slab(i,x,10,5,7,8,1);
      slab(i,3,23,17,4,5,2);rivet(g,7,28);rivet(g,16,28);slab(i,0,5,5,7,6,1);
      break;
    }
    case 12:{
      blocks(b,1,17,w-2,3,11);slab(b,0,26,w,6,5,1);
      for(let j=0;j<3;j++){
        let x=j*14,y=4+j*4;slab(b,x+1,y+4,15,6,8,1);slab(b,x,y,17,7,5,1,1);
        for(let t=0;t<3;t++){let dx=3+5*t;line(x+dx,y+11,x+dx,y+14+t,b[2]);dot(x+dx+1,y+14+t,b[4])}
        ivy(x+2,y+5,9);ivy(x+7,y+6,5)
      }
      for(let x of [4,40]){box(x-2,24,4,12,b[2]);box(x-2,24,4,1,b[1]);box(x-2,35,4,1,b[1]);box(x-2,24,1,12,b[5]);rivet(i,x,29)}break;
    }
    case 13:{
      plinth(b,10);slab(b,2,5,21,8,17,3);slab(b,0,3,25,7,4,2);
      for(let x of [2,20]){box(x,13,3,14,b[2]);line(x,13,x,25,b[5]);ivy(x,8,9)}
      stamp(b,5,10,[
        '...356666543...','..36554545453..','.3553456544453.','356345353453453','255651454156543','135343555343541','154101464101351','145311363113451','134455363554341','125345464534521','124534111435421','.1443100013441.','.1243100013421.','..14531113541..','...245313542...','...143545341...','....1222221....'
      ]);orb(a,12,24,4,4);disc(12,24,2,a[1]);dot(10,25,a[6]);break;
    }
    case 14:{
      slab(b,0,6,24,34,14,3);slab(b,1,4,22,12,5,1);
      for(let x of [0,16]){
        slab(b,x,3,8,31,12,2);for(let y of [4,13,22,31]){slab(b,x,y,8,5,5,1);rivet(i,x+4,y+5)}
      }
      tube(a,8,6,29,8);for(let y of [7,26])slab(i,7,y,10,4,5,1);
      for(let y of [12,16,20]){box(11,y,3,2,i[2]);dot(11,y,b[5])}
      slab(b,0,35,24,8,10,2);gem(a,12,39,3,3);for(let j=0;j<3;j++){let x=5+j*6;box(x,43,3,7,b[1]);dot(x,43,b[4]);dot(x+3,44,b[5])}
      break;
    }
    case 15:{
      slab(i,0,8,w,9,17,3);slab(i,2,12,w-4,5,15,2);box(5,17,20,11,i[1]);
      for(let f of [0,1])for(let j=0;j<4;j++)line(4,f?17+j:28-j,25,f?28-j:17+j,i[[2,4,5,3][j]]);
      for(let x of [1,24]){slab(i,x,5,5,8,19,1);for(let y of [9,16,28])rivet(g,x+2,y)}
      box(9,6,12,4,i[1]);box(10,5,10,3,i[4]);box(11,6,8,1,i[6]);
      gem(a,15,23,5,6);rivet(i,15,23);break;
    }
    case 16:{
      slab(i,0,23,w,9,6,3,1);tube(i,2,16,31,10,true);
      for(let x of [1,24]){
        slab(b,x,9,10,5,18);slab(i,x+1,6,8,5,8,1);rivet(a,x+5,10)
      }
      orb(i,17,16,14,14);wheel(b,17,15,14,12);orb(a,17,15,6,6);orb(i,17,15,4,4);rivet(a,17,15);
      for(let x=6;x<31;x+=4){box(x,29,5,3,i[1]);box(x+1,29,3,2,i[5]);dot(x+3,30,i[2])}
      break;
    }
    case 17:{
      rock(z,0,9,18,28);rock(z,11,14,13,24);
      function prism(x,y,ww,hh){
        let pts=[[x,y+4],[x+ww-4,y],[x+ww,y+6],[x+ww-3,y+hh],[x+2,y+hh-2]];
        poly(pts,z[1]);path([...pts.flat(),...pts[0]],z[0]);
        poly([[x+1,y+5],[x+ww-4,y+2],[x+ww-1,y+6],[x+3,y+9]],z[4]);
        poly([[x+1,y+6],[x+4,y+9],[x+4,y+hh-3],[x+2,y+hh-5]],z[3]);
        line(x+4,y+10,x+4,y+hh-3,z[5]);line(x+4,y+9,x+ww-2,y+6,z[6]);line(x+ww-5,y+2,x+2,y+5,z[5]);
      }
      prism(5,0,13,30);prism(2,13,8,21);prism(14,9,8,22);
      gem(violet,12,17,2,6);rock(d,6,27,13,11);break;
    }
    case 18:{
      slab(d,0,13,w,15,11,4);slab(d,2,12,w-4,8,14,4);
      slab(d,0,5,w,16,7,4);slab(d,3,4,w-6,13,6,4);
      for(let x of [6,35]){slab(g,x,4,4,16,7,1);gem(g,x+2,31,2,4)}
      box(11,8,23,8,d[2]);box(11,8,23,1,d[5]);box(11,15,23,1,d[5]);
      orb(g,16,12,5,5);orb(d,16,12,3,4);dot(15,11,d[6]);dot(15,13,d[6]);
      poly([[20,9],[31,10],[31,14],[20,15]],d[4]);line(22,10,26,13,d[6]);line(22,14,26,11,d[5]);line(24,14,31,12,d[3]);
      for(let j=0;j<5;j++)gem(d,14+j*4,30,2,3);
      ivy(3,17,10,z);break;
    }
    case 19:{
      plinth(z,14);slab(z,0,3,22,34,14,4);slab(z,2,2,18,34,11,3);
      slab(d,0,1,22,8,6,3);slab(d,1,39,20,6,7,2);
      box(5,15,12,22,z[1]);box(6,15,10,20,z[2]);
      for(let x of [5,16])line(x,16,x,35,z[5]);
      gem(violet,11,24,5,7);gem(z,11,24,3,5);line(11,15,11,34,violet[5]);dot(11,23,violet[7]);
      for(let j of [17,32]){line(8,j,14,j,violet[4]);dot(11,j,violet[6])}
      gem(g,11,7,5,5);gem(d,11,7,3,3);gem(d,11,46,4,4);break;
    }
    case 20:{
      slab(i,0,17,w,7,11,2);slab(z,2,11,w-4,8,11,2);box(3,17,27,8,i[1]);slab(i,1,9,w-2,4,6,1);
      for(let j=0;j<5;j++){
        let x=4+6*j;slab(i,x-2,12,5,6,12,1);gem(i,x,10,3,j===2?10:7);rivet(g,x,26);
      }
      slab(i,0,17,w,3,4,1);gem(g,16,20,6,7);gem(violet,16,20,4,5);break;
    }
    case 21:{
      rock(d,1,7,23,27);rock(d,13,15,15,22);
      for(let j=0;j<3;j++){
        let x=7+7*j;
        drum(d,x,7+4*j,6,4,17,3);orb(z,x,7+4*j,4,2);box(x-5,13+4*j,11,3,i[1]);box(x-5,14+4*j,11,1,i[4]);rivet(i,x-1,14+4*j);
        dot(x,7+4*j,d[6]);line(x-3,8+j*5,x-2,8+j*5,d[4]);
      }
      slab(i,0,28,28,3,6,2);rock(z,0,23,15,14);rock(d,11,28,11,9);
      ivy(5,14,10,violet);ivy(18,23,10,z);break;
    }
    case 22:{
      rock(z,0,6,29,31);rock(d,1,2,24,34);
      stamp(d,4,6,[
       '......011111100......','....0155555443100....','...015666555544310...','..01565555444444310..','.0156555544544443310.','.0155555444444443310.','015655554444444433310','015555544434444433310','014456554333444443210','014343565343444433210','013111355454433111310','011000013453310000110','010000001353100000010','014000001453100000310','015410013313310014310','.1554433310133334421.','.0145533100013444310.','..01245313331443210..','....1455434344431....','....1554143414431....','....1444143414431....','....1333132313321....','.....01111111110.....'
      ]);ivy(21,8,10,z);leaf(22,26,false,violet);ivy(6,21,7,z);break;
    }
    case 23:{
      slab(d,0,3,20,43,8,3);
      for(let j=0;j<3;j++){
        let y=2+14*j;slab(i,0,y,20,10,12,2);slab(i,2,y+1,16,6,8,2);
        for(let x of [4,15])rivet(g,x,y+5);
        box(8,y+2,4,11,i[1]);box(9,y+3,2,8,i[3]);
      }
      for(let j=0;j<5;j++){
        let y=2+j*9;
        stamp(i,6,y,[
          '..01110..','.1545431.','154131241','141141131','151141131','151131131','164111341','.1665541.','..10111..'
        ]);
        box(9,y+5,3,7,i[0]);box(10,y+5,1,7,i[6]);box(11,y+6,1,5,i[2])
      }
      gem(g,10,45,4,5);dot(10,45,g[7]);
      break;
    }
    case 24:{
      slab(d,0,10,w,15,9,2);blocks(d,1,15,w-2,3,10);
      for(let q=0;q<3;q++){
        let x=2+q*15;
        for(let j=0;j<3;j++)path([x+1,28,x+1,17+j,x+7,10+j,x+13,17+j,x+13,28],d[5-j]);
        poly([[x+2,28],[x+2,20],[x+7,14],[x+12,20],[x+12,28]],z[1]);gem(z,x+7,22,4,6);gem(violet,x+7,22,2,3);
      }
      for(let x of [9,24,39]){gem(d,x,9,4,4);dot(x,9,d[6])}for(let x of [0,15,30,44]){
        slab(d,x,5,6,6,22,1);slab(d,x,1,6,5,5,1);slab(d,x,25,6,3,6,1);
        line(x+2,13,x+2,23,d[5])
      }break;
    }
    }
  }
  return [
    ['장미 문장 석주','대리석',28,20],['성벽 난간','석회암',49,19],['매화 석조 화단','대리석',22,42],['이끼 바위','화강암',32,19],
    ['태양 방벽','주철',44,19],['층층 석축','화강암',18,38],['해시계 받침','청동·돌',27,21],['날개 달린 석상','대리석',34,21],
    ['황동 수문','주철·황동',48,19],['취수관','주철',20,42],['봉인된 우물','철·돌',31,21],['이중 곡관','주철·구리',34,19],
    ['계단식 호안','청석',45,21],['수호신 토수구','청석',25,21],['수로 격벽','돌·구리',24,38],['교차 철갑','강철',30,18],['수차 고정대','주철',35,22],
    ['검은 결정 암초','흑요석',24,22],['봉인 석관','현무암',46,23],['문양 제단','자수정·돌',22,42],['가시 철벽','연철',33,19],
    ['석화목 군락','규화목',28,21],['망자의 얼굴','현무암',29,21],['사슬 장벽','주철',20,38],['묘당 외벽','흑석',50,18]
  ].map(([name,material,w,h],n)=>({name,material,w,h,floor:n<8?0:n<17?1:2,draw(ctx){render(ctx,n,w,h)}}))
})();

// Native door threshold. Local y=0 is the outside edge of the room.
// A different material set per floor, with the same heraldry in every direction.
const GardenDoors=(()=>{
 const inks=s=>s.split(' ').map(x=>'#'+x);
 const stone=[
  inks('10171d 1c272b 2c3938 404e46 647362 87917a b5b595 d9cfaa 3c292b 694736 99633c c28e53 e3ba72 ffe3a5 1a342e 25543e 49805a 85a557 652b40 9c4151 e37b75 ffb98e'),
  inks('09151d 10242f 1a343d 284852 38626b 558686 88ac9e b8caba 36282a 624437 915c43 b4774e d8a56c f8d294 14343e 19565a 238488 61c2be 194559 216e8c 40abc4 9ce1db'),
  inks('100e1b 1a1627 282133 3b3046 513e55 786079 9c8091 c4a296 30212c 54333c 78454b a66e5b c69076 e1b694 271a29 4a293a 77414d a95a5c 512749 944463 d57889 f5a4a2')
 ];
 const rank=[
  inks('1c3f39 376453 5a987d 95cba1 c5ebc4 f4ffdc'),
  inks('12353f 245663 307f8a 4cd1c9 95eee1 eefff0'),
  inks('2d1b4e 4a3071 7a4ca0 b772e7 dea8f1 fff1ff'),
  inks('522133 8e2e3a cc4550 fa7050 ffb455 fff5bb')
 ];
 // Bloom, copper and ossuary finishes pick up local room colours.
 const finishes=[
  ['575040 968769 e2cfab fff2d8','793954 bd5b76 ec90a0 ffcfca','9d5620 d1891b f7bd28 ffe270','703f66 b55879 e88aa0 ffe8ce','3f213c 723660 b26290 f09ab0','4b3c83 746ac8 a197f1 c6e0ff','9a3425 dc5926 f38e32 fdc85c'],
  ['203e40 37665d 59907f 96c6b3','2c3e47 586a68 869a8a c2c9a4','193741 22505a 398992 69ccbf','293553 434c76 7375a2 a198be','432930 6f4940 976659 bc8769','213d36 325645 507960 7fb587','293250 394161 6f72a1 999cc4'],
  ['4e3438 805452 ae7f67 d3ae85','384344 656b5c a09a76 d0c59b','2e4450 4a747e 6797a7 89beb5','4e3041 7a4d59 a36970 d3a994','44395d 6e5e80 9681ae c2afd3','4c3c34 76583e a87e4c c8975b','354669 515e89 7e8ab2 a9b5cd']
 ].map((r,f)=>r.map(q=>{let u=stone[f].slice();u.splice([18,2,3][f],4,...inks(q));return u}));
 const names=['fight','mini','mid','boss'];
 function draw(ctx,floor,type,open,t=0,variant=0){
  const z=Math.max(0,names.indexOf(type)),a=finishes[floor][variant]||stone[floor],g=rank[z];
  const {dot,box,line,path,quad,disc,spark,shape}=toolkit(ctx);
  const T=Math.floor(t*6),sway=Math.floor(t*2)%2;
  const mirror=fn=>{fn();ctx.save();ctx.translate(80,0);ctx.scale(-1,1);fn();ctx.restore()};
  function frame(x,y,w,h,d,m,l){
   box(x,y,w,h,d);box(x+1,y+1,w-2,h-2,m);
   box(x+1,y+1,w-2,1,l);box(x+1,y+2,1,h-3,l)
  }
  function jewel(x,y,w,h,l=g,big=false){
   for(let j=-h;j<=h;j++){
    let v=Math.round((h-Math.abs(j))*w/h);
    for(let i=-v;i<=v;i++){
      const edge=(Math.abs(i)===v||Math.abs(j)===h);
      dot(x+i,y+j,edge?(big?a[0]:l[1]):l[i<=0?(j<1?4:3):(j<0?3:2)]);
    }
   }
   if(big){line(x,y-h+1,x-w+1,y,l[5]);line(x,y-h+1,x+w-1,y,l[3]);line(x-w+1,y,x,y+h-1,l[3]);line(x+w-1,y,x,y+h-1,l[4])}
   dot(x-1,y-1,l[5]);dot(x,y-1,l[5]);
  }
  // The inner path is a dark receding void, with a short flight of shallow steps.
  box(19,0,42,21,a[0]);
  if(open){
   for(let y=0;y<17;y++){
    const w=19-Math.floor(y*.48),x=40-w;
    box(x,y,2*w,1,y<6?a[0]:a[1]);
   }
   mirror(()=>{
     box(23,4,2,14,a[2]);box(24,8,1,9,a[4]);box(23,14,2,1,a[6]);
     line(25,4,29,16,a[2]);line(26,7,29,16,a[3]);line(25,11,28,17,a[4]);
     box(26,17,14,3,a[2]);box(29,16,11,1,a[3]);box(28,18,12,1,a[3]);
     box(23,20,17,1,a[4]);box(23,21,17,1,a[2]);box(25,22,15,1,a[1]);
     box(30,20,7,1,a[5]);dot(33,17,a[4]);dot(25,20,a[6]);
     for(let j=0;j<2;j++){let y=10+j*5-sway+(z===3?2:0);
      for(let i=0;i<6;i++){box(39-i,y+Math.floor(i*.66),1,2,a[0]);dot(39-i,y+Math.floor(i*.66),j?g[3]:g[5]);if(i<5&&j===0)dot(39-i,y+1+Math.floor(i*.66),g[3])}
     }
   });
  }else{
   mirror(()=>{
    if(floor===0){
     for(let x=22;x<39;x+=4){box(x,2,3,17,a[9]);box(x,4,1,13,a[10]);box(x+1,6+x%3,1,5,a[10])}
     box(24,15,15,2,a[8]);box(24,16,15,1,a[11]);
     path([24,13,30,7,34,7,38,11],a[8]);path([24,12,30,6,34,6,38,10],a[12]);
     quad(25,14,26,8,31,11,a[11]);dot(30,12,a[12]);dot(34,13,a[12]);box(37,4,2,15,a[8]);box(38,3,1,15,a[11]);
    }else if(floor===1){
     box(23,2,16,17,a[2]);
     for(let x=24;x<38;x+=4){box(x,5,2,12,a[3]);box(x,5,1,12,a[5]);box(x+2,5,1,12,a[1])}
     box(24,9,15,5,a[0]);box(24,10,15,3,a[9]);box(24,10,15,1,a[12]);
     for(let x of [25,29,33])dot(x,12,a[13]);
     box(24,17,14,1,a[5]);box(37,4,2,15,a[1]);box(37,5,1,12,a[6]);
    }else{
     box(23,3,16,16,a[2]);
     for(let x of [25,29,33]){box(x,5,3,13,a[3]);line(x,16,x,6,a[4]);dot(x+1,8,a[5])}
     path([23,7,31,15,35,11,38,15],a[0]);path([23,8,31,16,35,12,38,16],a[5]);
     path([23,9,31,17,35,13,38,17],a[1]);line(37,3,37,16,a[5]);
     for(let i=0;i<16;i++){dot(24+i,5+Math.floor(.56*i),a[0]);dot(24+i,6+Math.floor(.56*i),i%4<2?a[11]:a[5])}
    }
    box(23,19,17,3,a[0]);box(23,19,17,1,a[4]);box(24,20,15,1,a[2]);box(24,19,4,1,a[6]);
   });
   // Shared lock, deliberately separate from the rank crest.
   frame(35,11,10,8,a[0],a[9],a[11]);box(37,10,6,2,a[0]);box(38,10,4,1,a[12]);box(37,13,6,4,a[12]);box(39,13,2,2,a[0]);box(39,15,2,1,a[9]);box(38,12,4,1,a[13]);box(38,16,4,1,a[11]);dot(36,14,a[13]);dot(43,14,a[13]);
  }
  // Main portico
  const end=[21,24,27,30][z],left=[14,11,8,4][z];
  mirror(()=>{
   box(18,0,22,5,a[1]);box(19,1,21,1,a[5]);box(23,2,17,1,a[3]);box(23,3,17,1,a[4]);
   for(let x=24;x<40;x+=5)box(x,0,1,4,a[1]);
   if(floor===0){
     box(18,1,7,19,a[0]);box(19,4,4,15,a[3]);box(21,5,1,13,a[6]);
     path([21,11,27,5,30,5,35,1],a[1]);path([22,11,28,5,30,5,35,1],a[10]);path([23,11,29,5,30,5,35,1],a[12]);
     box(24,4,16,1,a[1]);box(27,3,13,1,a[15]);
    }else if(floor===1){
     frame(17,2,6,18,a[0],a[3],a[5]);line(21,4,21,18,a[8]);box(21,6,1,8,a[11]);
     box(23,1,17,4,a[8]);box(24,1,16,1,a[12]);box(23,2,17,1,a[10]);box(27,3,12,1,a[9]);
     for(let x of [25,32,38]){box(x,0,2,6,a[1]);box(x,1,1,4,a[6]);dot(x,1,a[7])}
     path([23,10,28,5,28,3],a[1]);path([23,9,27,5,27,3],a[4]);dot(24,7,a[7]);
    }else{
     box(17,1,7,18,a[0]);box(19,1,3,18,a[3]);box(21,8,1,9,a[5]);
     for(let i=0;i<5;i++){let x=22+i*3;let h=6-i;box(x,1,4,h+3,a[0]);box(x,2,3,h+1,a[4]);box(x,2,2,h,a[5]);box(x,2,1,h-2,a[6]);dot(x+1,h+3,a[5]);}
     quad(21,9,26,1,39,1,a[9]);quad(21,8,27,0,39,0,a[11])
    }
  });
  function rose(x,y){
    shape(x-3,y-3,['..aaa..','.abccba','abeabca','acdcbba','.babbc.','..bca..','...a...'],{a:a[18],b:a[19],c:a[20],d:a[21],e:a[21]})
  }
  function bush(x,y,dir){
   for(let i=0;i<3;i++){let xx=x+i*dir,yy=y+i*3;box(xx-1,yy,3,2,a[14]);box(xx-1,yy,2,1,a[15]);dot(xx+1,yy-1,a[16]);dot(xx-1,yy+1,a[17])}
  }
  function wheel(x,y,r){
   disc(x,y,r+.35,a[0]);disc(x,y,r-.5,a[11]);disc(x,y,r-1.5,a[8]);disc(x,y,r-2.2,a[1]);
   for(let j=0;j<6;j++){let th=j*Math.PI/3;line(x,y,x+Math.cos(th)*(r-1),y+Math.sin(th)*(r-1),j%2?a[9]:a[10])}
   disc(x,y,1.35,a[12]);dot(x,y,a[8]);dot(x-2,y-r+1,a[13]);dot(x+r-1,y+2,a[12])
  }
  function skull(x,y){
   shape(x-3,y-3,['.abbba.','abddcba','accccba','aboboba','.oacao.','..bcb..','..aba..'],{a:a[8],b:a[11],c:a[12],d:a[13],o:a[0]});
  }
  function root(x,y,l){
    quad(x,y,x+4,y+5,x-2,y+l,a[0]);quad(x+1,y,x+5,y+5,x-1,y+l,a[9]);quad(x+2,y,x+6,y+5,x,y+l,a[10]);line(x+2,y+2,x+5,y+1,a[11]);
    line(x+2,y+5,x+6,y+8,a[9]);
  }
  mirror(()=>{
   // Extra buttresses distinguish ranks without hue.
   if(z>=2){
    if(floor===0){
      frame(left,5,10,end-8,a[1],a[3],a[6]);box(left+1,8,3,10,a[4]);box(left+2,9,1,8,a[7]);
      frame(left-1,4,10,4,a[1],a[4],a[6]);frame(left-1,end-8,11,6,a[0],a[3],a[6]);
      if(z===3){bush(4,8,-1);bush(7,11,-1);rose(5,10);bush(5,18,-1)}
    }else if(floor===1){
      frame(left-1,1,9,end-6,a[0],a[8],a[10]);box(left+1,2,2,end-10,a[11]);box(left+2,3,1,end-12,a[12]);box(left+4,2,1,end-10,a[9]);
      for(let y of [3,14,end-9])frame(left-2,y,10,4,a[1],a[3],a[6]);
      if(z===3){wheel(6,10,5);box(2,17,1,4,a[16]);dot(3,20,a[17])}
    }else{
     for(let i=0;i<2;i++){let x=left+1+5*i,y=end-3*i;line(x,2,x+2,18,a[2]);box(x,5,4,y-10,a[1]);box(x+1,5,2,y-11,a[4]);line(x+1,6,x+1,15,a[6]);line(x+2,y-8,x,y-3,a[5]);line(x+1,y-8,x-1,y-3,a[3]);dot(x,y-2,a[6])}
     root(left,3,16);if(z===3){root(1,5,12);skull(6,6)}
    }
   }
   const x=z===0?14:12;
   if(floor===0){
    // Limestone piers, climbing stems and garden roses.
    frame(x,1,22-x,end-3,a[1],a[3],a[5]);box(x+2,5,4,end-9,a[4]);box(x+3,6,1,end-10,a[6]);box(x+5,7,1,end-11,a[2]);
    frame(x-1,1,24-x,5,a[0],a[5],a[7]);box(x+1,4,21-x,1,a[4]);
    frame(x-2,end-6,26-x,6,a[1],a[3],a[6]);box(x,end-3,22-x,1,a[5]);box(x+1,end-5,21-x,1,a[10]);
    bush(x-1,6,-1);bush(x+2,2,1);
    bush(22,1,1);bush(28,1,1);rose(21,4);
    if(z>0)rose(x-1,9);
    if(z>=2){bush(x-4,13,1);rose(x-4,17)}
    if(z===3){bush(19,18,1);rose(21,23)}
   }else if(floor===1){
    // Patinated steel collars with submerged drain tubes.
    frame(x,0,22-x,end-2,a[0],a[2],a[5]);box(x+2,1,4,end-4,a[3]);box(x+3,2,1,end-6,a[5]);
    box(x+5,1,1,end-2,a[4]);box(x,6,1,end-10,a[16]);box(x+1,5,1,7,a[15]);
    for(let y of [1,end-6]){frame(x-2,y,26-x,6,a[0],a[3],a[6]);box(x,y+2,22-x,1,a[4]);for(let u of [x,20]){box(u,y+2,2,2,a[1]);dot(u,y+2,a[7])}}
    if(z===0)wheel(17,10,5);else wheel(17,6,5);
    if(z>0){box(x-2,10,3,end-13,a[8]);box(x-2,10,1,end-14,a[11])}
    if(z>1){box(6,18,1,5,a[16]);dot(6,19,a[17]);box(8,18,1,3,a[15])}
    const drop= (T+4)%9;if(drop<6&&end+drop<32)box(x,end+drop,1,Math.min(32-end-drop,2),a[20]);else if(end+6<32)box(x-2,end+6,5,1,a[19]);
   }else{
    // Split obsidian ribs with roots bound over the capstones.
    frame(x,1,22-x,end-3,a[0],a[2],a[4]);
    for(let i of [0,4]){let u=x+1+i;line(u,3,u,end-8,a[5]);line(u+1,4,u+1,end-5,a[4]);line(u+2,6,u+2,end-5,a[3]);line(u+1,end-7,u+3,end-4,a[5]);dot(u,4,a[6])}
    for(let y of [1,end-7]){frame(x-2,y,26-x,5,a[0],a[3],a[5]);box(x+1,y+2,4,1,a[6]);dot(x-1,y+2,a[10])}
    root(x-3,3,end-6);root(x+5,0,10);
    skull(x+3,z?6:11);if(z===3)skull(x+3,21);
    for(let i=0;i<3;i++)line(x-2+i*4,end-4,x+i*4,end,a[i===1?6:4]);
    dot(22,10,a[20]);dot(10,17,a[20]);dot(12,16,a[18]);
   }
   if(z){
    // One, two or three raised fins. Their points mark the threshold from a distance.
    for(let i=0;i<z;i++){
      let x=17-i*6,y=end-i*2;
      for(let j=-3;j<=3;j++){let l=3-Math.abs(j);box(x+j,y-7,1,6+l,a[0]);box(x+j,y-6,1,4+l,g[j===-3?2:0]);if(l>0)dot(x+j,y-3+l,g[3]);}
      line(x-2,y-5,x,y-3,g[2]);line(x+2,y-5,x,y-3,g[1]);line(x-1,y-5,x,y-4,a[11]);dot(x+1,y-5,a[10]);dot(x,y-1,g[4]);dot(x,y+1,g[3]);
    }
    const y=z===3?13:z===2?12:11;
    jewel(17,y,z===3?5:4,z===3?6:5,g,true);
    if(z===1){line(16,y-2,16,y+2,g[3]);dot(17,y,g[5]);}
    if(z===2){line(17,y-2,17,y+2,g[2]);dot(17,y,g[5]);}
    if(z===3){box(16,y-1,3,3,g[1]);dot(17,y-1,g[5]);dot(17,y,g[4]);dot(17,y+1,g[3])}
    if(z>=2)jewel(9,5,2,3);
    if(z===3)jewel(4,17,2,3);
    if(T%12===0)spark(16,y-2,2,g[4],g[5],2);
   }
  });
  // A centred heraldic seal reads identically on every rotated wall.
  if(z===0){
   if(floor===0){rose(39,3)}
   if(floor===1){box(36,1,8,3,a[2]);box(37,1,6,2,a[5]);box(39,2,2,2,a[17])}
   if(floor===2){skull(39,3)}
  }else if(z<3){
   let w=z===1?9:13;
   mirror(()=>{for(let y=0;y<=6;y++){let x=40-w+Math.max(0,y-2);box(x,y,40-x,1,a[0]);if(y<6){box(x+1,y,39-x,1,g[0]);dot(x+1,y,g[2]);if(y===5)box(x+2,y,38-x,1,g[2])}}});
   if(z===1){jewel(39,4,5,5,g,true);dot(39,0,g[5]);line(39,2,39,6,g[2]);dot(39,3,g[5]);dot(39,4,g[4])}
   else {jewel(34,4,4,5,g,true);jewel(45,4,4,5,g,true);for(let x of [34,45]){line(x,2,x,6,g[2]);dot(x,3,g[5]);dot(x,4,g[4])}}
  }else{
   // Crown with three gold-cut stones, a bright band and swept tips.
   const legend={b:a[0],s:g[0],d:g[1],r:g[2],o:g[3],y:g[4],w:g[5],a:a[11],q:a[12],m:a[13]};
   const rows=[
    '...........bw',
    'bw........bwm',
    'bmyb.....bwyq',
    '.bqyb...byysd',
    '.bqsyb.bwysry',
    '.byrrybyysryy',
    '..byooyyysryy',
    '..byyyysyysry',
    '...bqqqqqqqqq',
    '...bwmyyyyyyy',
    '....bssssssss',
    '.....bbbbbbbb'
   ];
   mirror(()=>shape(27,0,rows,legend));
   for(let x of [32,39,47]){diamondCut(x,5)}
   function diamondCut(x,y){box(x-2,y,5,1,g[0]);box(x,y-2,1,5,g[0]);box(x-1,y-1,3,3,g[1]);box(x-1,y,3,1,g[3]);dot(x,y-1,g[4]);dot(x,y,g[5]);dot(x,y+1,g[3])}
  }
 }
 return {draw}
})();

// The floor renderer shares each zone background and door phase across visits.
const floors=[Sun,Water,Deep], list=[...Brittle,...Massive], images=new Map(),gates=new Map();
const canvas=(w,h,draw)=>{
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;draw(c);return cv
};
function prop(id,cracked=false,relic=false){
 const n=id+(cracked?100:0)+(relic?200:0);
 if(!images.has(n)){
  const a=list[id], w=a.w,h=a.h+16;
  images.set(n,canvas(w,h,c=>{
   c.save();a.draw(c);c.restore();
   const {path,box,dot}=toolkit(c);
   c.globalCompositeOperation='source-atop';
   if(cracked&&id<25){
    const image=c.getImageData(0,0,w,h).data;
    let top=0;while(top<h-2&&!image[(top*w+Math.floor(w*.51))*4+3])top++;
    top=Math.min(top,h-10);
    const x=Math.floor(w*.5),y=Math.round((h-top)*.46)+top;
    path([x+2,top,x-1,y-3,x+2,y,x-2,y+5,x-1,h-1],'#271d24');
    path([x+2,y,x+4,y-1,x+6,y-1],'#271d24');dot(x+2,y+1,'#e7b679');dot(x+1,y+2,'#e7b679')
   }
   if(relic){let m=Math.floor(w/2);box(m-1,h-11,3,6,'#4c3028');box(m-2,h-10,5,3,'#5a3227');box(m,h-11,1,5,'#ffd879');box(m-1,h-9,3,1,'#fff1c4')}
  }))
 }
 return images.get(n)
}
const floorIds=Array.from({length:3},(_,f)=>list.map((a,i)=>i).filter(i=>list[i].floor===f));
const groups=floorIds.map(ids=>[ids.filter(i=>i<25).sort((a,b)=>list[a].w*list[a].h-list[b].w*list[b].h),ids.filter(i=>i>=25)]);
function fit(props,level,compact=false,plan=[]){
 let slot=0;
 const count=new Uint8Array(50);
 for(const b of props){
   const planned=plan[slot++],artwork=list[planned];
   if(artwork&&artwork.floor===level&&(planned>=25)===(b.kind==='stone')){
     b.artId=planned;b.w=artwork.w;b.h=artwork.h;count[planned]++;continue
   }
   const solid=b.kind==='stone', choices=groups[level][+solid];
   const pool=compact?choices.filter(i=>list[i].w<=40&&list[i].h<=23):choices;
   const expected=b.kind==='pot'?.12:b.kind==='root'?.85:b.kind==='crate'?.5:.5;
   let best=Infinity,choice;
   for(let j=0;j<pool.length;j++){
    const id=pool[j];
    const u=((Math.imul(b.seed+id*1103515245,2654435761)>>>0)%997)/997;
    const score=(solid?0:Math.abs((j+.5)/pool.length-expected))+.53*u+count[id]*.94;
    if(score<best){best=score;choice=id}
   }
   count[choice]++;const art=list[choice];
   b.artId=choice;b.w=art.w;b.h=art.h;
 }
}
function drawProp(c,b){
 if(!Number.isInteger(b.artId))return false;
 c.drawImage(prop(b.artId,b.hp<b.max,b.content==='relic'),Math.round(b.x),Math.round(b.y)-16);
 return true
}
function index(game){return game.room.gardenIndex??0}
let cachedFloor=-1,backs=[];function base(f,i){if(f!==cachedFloor){cachedFloor=f;backs=[]}return backs[i]??=canvas(512,360,c=>floors[f].draw(c,i))}
function animate(c,f,i,t){c.save();floors[f].animate(c,i,t);c.restore()}
const marks={
 start:['...1...','..111..','.11.11.','11...11','.1...1.','.11.11.','.11.11.'],
 store:['..111..','.11.11.','11.1.11','11.1.11','11.1.11','.11.11.','..111..'],
 rest:['.11.11.','1111111','1111111','.11111.','..111..','...1...','.......'],
 vault:['.11111.','11...11','1111111','...1...','1111111','1.....1','1111111'],
 smith:['.....11','..11111','111111.','.11111.','...11..','..1111.','.111111']
};
function door(f,type,open,t,v=0){
 const baseType=['mini','mid','boss'].includes(type)?type:'fight';
 const phase=Math.floor(t*6)%12;
 const key=[f,type,+open,v,phase].join(',');
 if(!gates.has(key)){
   if(gates.size>256)gates.clear();
   const cv=canvas(80,32,c=>{
    c.save();GardenDoors.draw(c,f,baseType,open,phase/6,v);c.restore();
    const emblem=marks[type];
    if(emblem){
     const {box,shape}=toolkit(c);
     const ink=({rest:'#ffadbb',smith:'#abedff',store:'#ffe28c',vault:'#cbbeff',start:'#b6efbf'})[type];
     for(let x of [17,62]){box(x-5,7,11,11,'#221d29');box(x-4,8,9,9,'#3b3244');shape(x-3,9,emblem,{'1':ink})}
    }
   });gates.set(key,cv)
 }
 return gates.get(key)
}
function entrance(c,f,type,side,open,t,v=0){
 const x=[256,512,256,0][side],y=[0,180,360,180][side];
 c.save();c.translate(x,y);c.rotate(side*Math.PI/2);c.drawImage(door(f,type,open,t,v),-40,0);c.restore()
}
// Keep locks and room emblems above the HUD. The open passage already has
// its direction on the door itself, so leave the floor in front of it bare.
function southSeal(c,f,type,open,t,v){
 const cap=type==='boss'||type==='mid'||type==='mini';
 if(open&&!cap&&!marks[type])return;
 const {box}=toolkit(c),tile=door(f,type,open,t,v);
 const dark=['#10171d','#09151d','#100e1b'][f],rim=['#87917a','#558686','#786079'][f];
 c.save();c.translate(256,318);
 const w=cap?16:10;
 for(let n=0;n<17;n++){
  const hw=w-Math.max(0,5-n);box(-hw,n,hw*2,1,dark);
  if(n<15&&n>0){box(1-hw,n,1,1,rim);box(hw-2,n,1,1,rim)}
 }
 box(5-w,0,2*w-10,1,rim);
 if(cap)c.drawImage(tile,27,0,26,12,-13,1,26,12);
 else if(marks[type])c.drawImage(tile,12,7,11,11,-5,2,11,11);
 else {box(-3,6,7,6,'#99633c');box(-2,3,5,1,'#e3ba72');box(-2,4,1,2,'#e3ba72');box(2,4,1,2,'#e3ba72');box(0,7,1,3,'#ffe3a5')}
 c.restore()
}
// All ordinary and special rooms already have a position when the floor is made.
// Only the two late guardian rooms are unplaced. Use door links, never creation order.
function partition(rooms,start,count,rng){
 const active=rooms.filter(r=>r.x!=null);
 const all=active.reduce((m,r)=>m|(1<<r.id),0);
 const links=active.map(r=>Object.values(r.doors).reduce((m,id)=>m|(1<<id),0));
 const index=b=>31-Math.clz32(b);
 function size(m){let n=0;for(;m;m&=m-1)n++;return n}
 function neighbors(m){
   let out=0;for(let t=m;t;t&=t-1)out|=links[index(t&-t)];
   return out&~m;
 }
 // Cover the entire graph with connected pieces. Penalize a split at a fork, a
 // door cut inside a loop, or a room with exits into multiple other zones.
 function solve(low,high){
   let layer=active.map(r=>1<<r.id);
   const options=active.map(()=>[]);
   for(let n=1;n<=high;n++){
     const extended=new Set();
     for(const part of layer){
       if(n>=low){
         let score=(n-4)**2*3+rng()*.7;
         for(let a=part;a;a&=a-1){
           const id=index(a&-a),b=size(links[id]&~part);
           score+=b*12+Math.max(0,b-1)*16+(id===start?b*75:0)
         }
         const piece={part,score};
         for(let a=part;a;a&=a-1)options[index(a&-a)].push(piece)
       }
       if(n<high)for(let s=neighbors(part);s;s&=s-1)extended.add(part|(s&-s))
     }
     layer=extended
   }
   const memo=new Map(),empty={cost:0};
   function cover(left,k){
     if(!k)return left?null:empty;
     const n=size(left);if(n<low*k||n>high*k)return null;
     const key=left*8+k;if(memo.has(key))return memo.get(key);
     let anchor=-1,least=5,firstSize=Infinity,min=0,max=0;
     // Independent components cannot share a zone. A cut-off single room or
     // insufficient remaining groups is rejected before exploring more cuts.
     for(let remaining=left;remaining;){
       let frontier=remaining&-remaining,component=0;
       while(frontier){component|=frontier;frontier=neighbors(frontier)&remaining&~component}
       remaining&=~component;
       const len=size(component);
       if(len<low)return null;
       min+=Math.ceil(len/high);max+=Math.floor(len/low);
       if(len<firstSize){
         firstSize=len;least=5;
         for(let a=component;a;a&=a-1){
           const i=index(a&-a),degree=size(links[i]&component);
           if(degree<least){anchor=i;least=degree}
         }
       }
     }
     if(min>k||max<k)return null;
     let winner=null;
     for(const {part,score} of options[anchor]){
       if((part&left)!==part)continue;
       const tail=cover(left^part,k-1);
       if(tail&&(!winner||score+tail.cost<winner.cost))winner={part,cost:score+tail.cost,tail}
     }
     memo.set(key,winner);return winner;
   }
   return cover(all,count)
 }
 // Sparse forks can force a longer run or a pair. Never produce a one-room zone.
 let path=solve(3,5)||solve(3,6)||solve(2,6);
 const sections=[];
 if(path){
   for(;path.part;path=path.tail)sections.push(path.part);
   return sections;
 }
 // Guaranteed fallback for this 26-room graph (degree at most three). Root a
 // spanning tree at a tip. Cutting a parent together with its remaining children
 // leaves clusters of 2-3. Join any leftover root, then merge adjacent clusters.
 const tip=active.find(r=>size(links[r.id])===1)?.id??start;
 const order=[tip],parent=[],parts=active.map(r=>1<<r.id);
 let seen=1<<tip;
 for(let i=0;i<order.length;i++){
   const v=order[i];
   for(let m=links[v]&~seen;m;m&=m-1){
     const bit=m&-m,w=index(bit);parent[w]=v;seen|=bit;order.push(w)
   }
 }
 for(const v of order.reverse()){
   if(size(parts[v])>=2)sections.push(parts[v]);
   else if(v!==tip)parts[parent[v]]|=parts[v];
   else sections[sections.findIndex(m=>m&links[tip])]|=parts[v]
 }
 while(sections.length>count){
   let best=Infinity,pair;
   for(let i=0;i<sections.length;i++)for(let j=i+1;j<sections.length;j++){
     if(!(neighbors(sections[i])&sections[j]))continue;
     const s=size(sections[i]|sections[j]);
     if(s<best){best=s;pair=[i,j]}
   }
   sections[pair[0]]|=sections.splice(pair[1],1)[0]
 }
 return sections
}
function assign(rooms,f,seed,seeded,shuffled){
 const names=floors[f].names,start=rooms.find(r=>r.type==='start');
 const bag=shuffled(names.map((_,i)=>i),seeded(seed^0x52dce729^f));
 const parts=partition(rooms,start.id,names.length,seeded(seed^0xa85b37e1^f));
 for(const r of rooms){
   const index=r.x==null?start.gardenIndex:bag[parts.findIndex(p=>p&(1<<r.id))];
   r.gardenIndex=index;r.zoneName=names[index].replace(/ 묘역$/,'')+' 구역';
 }
}
function extend(from,approach,guardian){
 for(const r of [approach,guardian]){
   r.gardenIndex=from.gardenIndex;r.zoneName=from.zoneName;
 }
}
// Shared by the brief arrival marker and the discovered-room map.
const zoneInk=[
 ['#cfdfa0','#ffafbf','#ffda77','#86d9e5','#ec986e','#a3b4fc','#f37d71'],
 ['#89dacf','#ebae71','#97c4fc','#c6a2f3','#fa8f87','#a8d67f','#e79fd3'],
 ['#ed966e','#cce0ad','#74d9d6','#f58fa8','#ce9afa','#efca7b','#9cb7ff']
];
// Rotate each material pool independently of room discovery order. A dry pass
// reads the existing room RNG. Drops and durability still belong to the slot.
function planArt(rooms,level,seed,seeded,shuffled,slots){
 const rng=seeded(seed^0x3467f28d^level);
 const seen=new Uint16Array(list.length);
 for(const room of shuffled(rooms.filter(r=>r.x!=null),rng)){
   const here=new Uint8Array(list.length),plan=[];
   for(const b of slots(room,level).props){
     const solid=b.kind==='stone',pool=groups[level][+solid];
     const expected=b.kind==='pot'?.12:b.kind==='root'?.85:.5;
     let choice,low=Infinity;
     for(let j=0;j<pool.length;j++){
       const id=pool[j];
       const score=here[id]*16+seen[id]*2+(solid?0:Math.abs((j+.5)/pool.length-expected))+rng()*.65;
       if(score<low){low=score;choice=id}
     }
     seen[choice]++;here[choice]++;plan.push(choice)
   }
   room.gardenArt=plan
 }
}
return {floors,list,groups,canvas,fit,drawProp,prop,base,animate,door,entrance,southSeal,index,assign,extend,planArt,zoneInk,toolkit};

})();
if(typeof module!=='undefined')module.exports=Abyss;
