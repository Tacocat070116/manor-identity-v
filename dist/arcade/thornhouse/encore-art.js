'use strict';
const EncoreArt=(()=>{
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

// Work on the un-inked, posed body once per cached cel. Only actual surface
// pixels can emit a contour. Opposing edges cannot fill a one/two-dot opening.
function finishBody(ctx,base,edge){
 const dirs=[-32,1,32,-1],rim=new Uint8Array(1024);
 for(let y=1;y<29;y++)for(let x=1;x<31;x++){
   const p=x+y*32;if(base[p])continue;
   let side=0,pinched=false;
   for(const d of dirs)if(base[p+d]){
     if(base[p-d]||base[p-2*d]){pinched=true;break}
     side++
   }
   if(!pinched&&side&&side<3)rim[p]=1
 }
 // Keep light between adjacent limbs. A diagonal notch should stay open to
 // the floor, even in a compressed attack pose.
 const outside=p=>!base[p]&&!rim[p];
 const trim=[];
 for(let p=33;p<928;p++)if(rim[p]){
   if(!dirs.some(d=>outside(p+d)))trim.push(p);
 }
 for(const p of trim)rim[p]=0;
 for(let p=33;p<928;p++){
   if(rim[p]&&rim[p+1]&&rim[p+32]&&rim[p+33]){
     for(const j of [p,p+1,p+32,p+33])rim[j]=0
   }
 }
 for(let p=0;p<928;){
   const color=base[p]||(rim[p]?edge:null);
   if(!color){p++;continue}
   let end=p+1;
   while(end%32&&(base[end]||(rim[end]?edge:null))===color)end++;
   ctx.fillStyle=color;ctx.fillRect(p%32,p>>5,end-p,1);p=end
 }
}

// Florabyss • living garden. Local native coordinates; each species has articulated cels.
// One dark ink, one ivory glint and up to five five-step material ramps.
const SunMob=(c,i,phase,attack)=>{
 const {box}=toolkit(c);
 const colors=[
 '1c3640 25524b 38704b 72a443 b6d760', // green leaf
 '352337 654040 9d6145 d7945d f8c987', // bark
 '49213b 923552 de4e61 ff8890 ffc5ac', // rose
 '542638 9f4932 e68132 ffc34b fff39d', // lantern
 '292340 464164 66698e a9afc7 e4dbd6', // midnight
 '152c45 22526a 38909e 74d8cb cafcf0', // glass
 '402447 763e79 af62ad e495ce ffd9f5', // plum
 '342032 462438 663346 945053 be8176', // umber
 '382541 67546c af8f88 e2c5a1 fff1cd', // bone
 '19203e 2f3872 5465aa 869bdf bad9ff', // twilight
 '27223e 544168 8871a4 c4a7d8 f8d4fc', // dusk
 '153246 226052 389765 72ce93 c2f9b2', // mint
 '362134 6a313b ba5031 f88a46 ffd58a', // copper
 '33203a 5b3256 916089 d7969e ffc595', // wine
 '252341 396078 7196ae b0cbd3 f4f7ea' // silver
 ];
 const ink='#322437',hi='#fffbe4';
 const [G,B,R,A,D,T,P,U,O,N,L,M,F,V,W]=colors.map(s=>s.split(' ').map(hex=>'#'+hex));
 const px=new Array(1024);
 const dot=(x,y,col)=>{x=Math.round(x);y=Math.round(y);if(x>=2&&x<=29&&y>=2&&y<=27)px[32*y+x]=col};
 const rect=(x,y,w,h,col)=>{for(let j=0;j<h;j++)for(let k=0;k<w;k++)dot(x+k,y+j,col)};
 const ln=(x,y,u,v,col,w=1)=>{let n=Math.max(1,Math.abs(u-x),Math.abs(v-y));for(let j=0;j<=n;j++)rect(x+(u-x)*j/n,y+(v-y)*j/n,w,w,col)};
 const line=(col,...v)=>{for(let j=2;j<v.length;j+=2)ln(v[j-2],v[j-1],v[j],v[j+1],col)};
 const fill=(col,...v)=>{
   for(let y=2;y<=27;y++){
     const cuts=[];
     for(let j=0;j<v.length;j+=2){
       const k=(j+2)%v.length,dy=v[k+1]-v[j+1];
       if((v[j+1]<=y&&y<v[k+1])||(v[k+1]<=y&&y<v[j+1]))cuts.push(v[j]+(v[k]-v[j])*(y-v[j+1])/dy)
     }
     cuts.sort((a,b)=>a-b);
     for(let j=0;j<cuts.length;j+=2)for(let x=Math.round(cuts[j]);x<=Math.round(cuts[j+1]);x++)dot(x,y,col)
   }
   line(col,...v,v[0],v[1])
 };
 const orb=(x,y,w,h,p,up=0)=>{
   for(let j=-h;j<=h;j++)for(let k=-w;k<=w;k++){
     const a=k/(w+.32),b=j/(h+.32),r=a*a+b*b;
     if(r<=1){
       const f=r>.78?0:r>.42&&a+b>.27?1:a+b<-.64?4:a+b<-.1?3:a+b<.67?2:1;
       dot(x+k,y+j,typeof p==='string'?p:p[Math.min(4,f+up)])
     }
   }
 };
 const sym=fn=>{for(const s of [-1,1])fn(s,v=>s>0?16+v:15-v)};
 const p=phase%4,up=[0,-1,0,1][p],walk=[-1,0,1,0][p],glow=attack?hi:A[p===2?4:3];
 const eyes=(x,y,dist=2,col=glow)=>{
   for(const s of [-1,1]){
     const v=x+(s>0?dist:-1-dist);
     rect(v-1,y-1,3,3,ink);
     dot(v-1,y+1,D[1]);dot(v+1,y-1,D[1]);
     rect(v,y,1,2,col===ink?'#211924':col);if(attack)dot(v+s,y-1,col)
   }
 };
 const leaf=(x,y,dx,dy,g=G)=>{
   const s=Math.sign(dx)||1;
   fill(g[0],x,y,x+dx*.22-s,y+dy*.62,x+dx,y+dy,x+dx*.78+s,y+dy*.32,x+s,y+1);
   fill(g[2],x+s,y,x+dx*.38,y+dy*.55,x+dx,y+dy,x+dx*.68+s,y+dy*.36);
   line(g[3],x,y,x+dx*.5,y+dy*.6,x+dx,y+dy);dot(x+dx*.5,y+dy*.6-1,g[4])
 };
 const blossom=(x,y,r=R)=>{
   for(const [a,b] of [[-2,0],[0,-2],[2,0],[0,2]])orb(x+a,y+b,1,1,r);
   orb(x,y,2,2,r);line(r[4],x-2,y,x-1,y-1,x+1,y-1);dot(x+1,y,r[1]);dot(x,y,A[4])
 };
 const bell=(x,y)=>{
   orb(x,y,2,3,A);rect(x-3,y+2,7,2,A[1]);rect(x-2,y+2,5,1,A[4]);
   dot(x,y+4,A[3]);dot(x-1,y-1,hi)
 };
 const boots=(x,y,s,col=B,lift=0)=>{
   const h=y-lift;
   rect(x-1,h-3,3,4,col[0]);rect(x-1,h-3,2,3,col[2]);rect(x+(s<0?-2:0),h-1,3,2,col[1]);dot(x+s,h-1,col[4])
 };
 const tuft=(x,y,u,v,m=G)=>{
   line(m[1],x,y,u,v);line(m[3],x-1,y-1,u,v);dot(u,v,m[4])
 };
 switch(i){
 case 0:{ // 이끼벌레 • a ripple moves along the back and lifts the sprouts
   for(let j=0;j<4;j++){
     const x=7+4*j,y=21+([0,-2,0,1][(p+j)%4])-(j===2?2:0);
     boots(x,27,-1,B,(p+j)%2);orb(x,y,4,4,G);
     tuft(x,y-2,x-2+walk,y-6);tuft(x+2,y-2,x+1+walk,y-7);dot(x-2,y-1,M[4]);
     dot(x,y+2,A[4]);
     if(j===1){leaf(x,y-4,-4,-5+walk);leaf(x,y-5,4,-6-walk);dot(x,y-6,A[3])}
   }
   const h=attack?17:20+up;
   for(let x of [20,24]){line(B[1],x,h-2,x+(x===20?-2:2),h-7+walk);orb(x+(x===20?-2:2),h-7+walk,1,1,A)}
   orb(21,h,6,5,G);orb(22,h+1,4,3,B);orb(22,h,4,3,G[1]);line(G[2],20,h+2,22,h+3,24,h+2);eyes(23,h,2,M[4]);
   dot(22,h+2,B[3]);leaf(20,h-3,-5,-4);leaf(20,h-3,3,-4);
   boots(20,27,1,B);boots(24,27,1,B,p===1?1:0);break
 }
 case 1:{ // 가시딱정벌레 • opening wing cases and serrated bronze horns
   sym((s,X)=>{
     for(let j=0;j<3;j++){
       const y=13+4*j,dy=(j===2?3:1)+(p%2===j%2?1:0);
       line(B[1],X(5),y,X(9),y-1,X(11),y+dy);dot(X(9),y-1,B[4]);
     }
     boots(X(6),27,s,B,Math.max(0,s*walk));
   });
   orb(15,17,7,8,B[1]);orb(15.5,15,5,6,G[1]);
   line(G[2],13,11,15,10,18,11);line(G[3],15,10,16,10);
   sym((s,X)=>{
     const shift=attack?2:p===2?1:0;
     orb(X(3+shift),17,4,7,G);line(G[4],X(4+shift),12,X(6+shift),14,X(7+shift),17);
     line(B[3],X(2+shift),12,X(1+shift),16,X(2+shift),20);
     for(let j=0;j<2;j++){
       const v=X(5+j*2+shift),y=13+j*4;
       fill(O[1],v-s,y,v+3*s,y-4,v+s,y+1);line(O[4],v,y-1,v+3*s,y-4)
     }
     const a=attack?3:walk;
     line(B[0],X(3),13,X(5),8,X(3+a),4);line(O[2],X(3),13,X(6),8,X(4+a),4);line(O[4],X(5),9,X(3+a),5);
     line(O[2],X(6),8,X(8),6)
   });
   orb(15.5,21,5,4,B);rect(12,20,8,3,B[1]);eyes(16,20);
   sym((s,X)=>line(O[3],X(3),23,X(2),26,X(1),24));orb(16,14+up,1,2,A);dot(16,13+up,hi);break
 }
 case 2:{ // 등불나방 • translucent window-like panels and a swaying lamp
   sym((s,X)=>{
     const end=[11,13,10,8][p],h=attack?3:[7,4,9,13][p];
     fill(V[0],X(0),15,X(5),h+2,X(end),h,X(end-1),16,X(5),19,X(7),24,X(2),22,X(0),19);
     fill(V[2],X(2),15,X(6),h+2,X(end-1),h+2,X(end-2),15,X(5),18);
     line(V[4],X(3),14,X(7),h+2,X(end-1),h+1);
     line(A[3],X(2),17,X(end-3),h+5,X(end-2),h+3);
     orb(X(6),15,2,2,A);dot(X(6),15,hi);
     line(V[3],X(3),19,X(5),22,X(3),21);line(O[2],X(1),12,X(3),7,X(6),6);dot(X(6),6,hi)
   });
   orb(15.5,14,3,4,D);eyes(16,13,1,A[4]);
   const x=15+walk;
   orb(x,21,3,5,A);rect(x-3,17,7,1,B[3]);rect(x-3,25,7,1,B[2]);rect(x-1,19,2,5,hi);dot(x,27,A[3]);
   if(attack){rect(x-2,20,5,3,hi)}break
 }
 case 3:{ // 씨앗포대 • hollow calyx recoils independently of the root base
   const x=17+walk,y=attack?15:12+up;
   sym((s,X)=>{leaf(X(0),25,s*10,-6+up);leaf(X(3),23,s*6,-11-up);line(G[1],X(0),25,X(5),27,X(9),26)});
   orb(15,21,7,6,G);orb(15,21,5,4,G[1]);eyes(16,21,2,A[4]);
   for(let j=0;j<3;j++){orb(x-6+j*5,y+1+(j===1?-4:0),2,3,B);dot(x-6+j*5,y+(j===1?-4:0),O[4])}
   orb(x,y+3,6,4,G);orb(x+1,y,6,4,B);orb(x+1,y,4,3,O);orb(x+1,y,3,2,B[0]);line(B[1],x-1,y+1,x+1,y+2,x+3,y+1);
   orb(x+1,y,attack?2:1,attack?2:1,A);dot(x+1,y,glow);
   if(attack){line(A[4],x-2,y,x+5,y);eyes(16,22+up,2,A[4])}else{line(G[3],9,20,12,23,15,24);line(G[2],19,24,21,23,22,21)}break
 }
 case 4:{ // 갈퀴뿌리 • bifurcated talons pull apart
   const y=16+up;
   sym((s,X)=>{
     const d=6+Math.max(0,s*walk),a=attack?6:12+s*walk;
     line(B[1],X(1),21,X(d),24,X(d+2),27);line(B[3],X(1),20,X(d+1),24,X(d+3),26);
     line(B[1],X(1),22,X(3),27,X(6),27);
     ln(X(3),19,X(8),a+5,B[1],2);
     for(let j=0;j<3;j++){
       const v=X(7+j*2);
       line(B[2],X(7),a+6,v,a+3,v+s,a-j);line(O[3],v+s,a+1,v+s,a-j,v,a-j-1);
     }
   });
   fill(B[1],10,y-5,14,y-2,20,y-7,21,y+1,18,23,14,24,10,19);
   fill(B[3],10,y-5,12,y-2,16,y,19,y-5,19,y+1,15,y+6,11,y+1);
   line(B[0],11,y,14,y+2,20,y-1);eyes(16,y+1,2,M[4]);
   line(B[0],13,y+4,15,y+3,16,y+5,19,y+2);dot(15,y+4,O[3]);dot(17,y+4,O[3]);
   leaf(15,y-2,-3,-7);leaf(16,y-3,5,-6+walk);dot(16,y-2,A[3]);break
 }
 case 5:{ // 유리달팽이 • the shell's rolling caustic
   const x=13+walk;
   orb(15,25,11,2,M);
   orb(x,17,8,8,T);orb(x,17,6,6,N);
   line(T[4],x+3,22,x+5,19,x+5,15,x+2,12,x-2,12,x-5,15,x-5,18,x-2,21,x+1,21,x+3,18,x+2,15,x-1,15,x-2,17,x,18);
   line(T[2],x-6,13,x-3,10,x+2,10);
   for(let j=0;j<2;j++){const u=x-5+p*2+j*2;line(hi,u,14,u+2,12)}
   const y=attack?16:20+up;
   ln(21,24,23,y,M[2],3);orb(23,y,4,3,M);
   for(let j=0;j<2;j++){const a=21+4*j,b=y-6+j*walk;line(M[3],a,y,a+j,b);orb(a+j,b,2,2,T[1]);orb(a+j,b,1,1,T[0]);dot(a+j-1,b-1,T[3]);dot(a+j,b,glow)}
   line(T[0],22,y+1,24,y+2,26,y+1);dot(26,y,M[4]);break
 }
 case 6:{ // 바늘말벌 • side-on striped carapace and glancing sting
   const h=attack?4+up:[7,4,10,13][p];
   fill(W[1],13,18,6,h+2,8,h,14,h+3,17,16,22,h+1,27,h,25,h+5,18,20);
   line(W[4],14,16,8,h+2,13,h+4,15,12);line(W[4],18,16,22,h+2,26,h+1,21,h+7);
   const a=attack?19:17+up;
   fill(O[2],7,a-1,2,a+5,10,a+1);line(O[4],3,a+4,8,a-1);
   orb(11,a,6,4,A);for(let j of [8,12]){ln(j,a-3,j+2,a+2,U[1],2);ln(j,a-3,j+2,a+2,U[0]);dot(j,a-3,O[2])}
   orb(17,18,4,4,U);orb(22,18,5,5,A);orb(23,18,4,3,U[0]);eyes(24,17,2,T[3]);
   line(U[1],21,15,20,11,18,10);line(U[1],24,15,26,11,28,11);
   for(let j of [13,17,21]){line(U[1],j,21,j+1,24,j+3+walk,27);dot(j+1,24,A[2])}line(O[3],23,22,24,25,26,22);
   break
 }
 case 7:{ // 포자갓 • spotted cap breathes and sheds spores
   const h=attack?10:13+up;
   for(let j of [9,14,20]){line(O[2],14,24,j,27,j-2,27);leaf(j,26,-3,-3)}
   orb(16,20,5,6,O);orb(16,20,4,3,V[1]);rect(15,19,2,3,O[1]);eyes(16,19,2,R[3]);line(O[1],14,22,16,23,18,22);
   orb(16,h+3,10,3,O);for(let x=9;x<=24;x+=3)line(V[1],x,h+4,16+(x-16)*.7,h+1);
   orb(16,h,9,5,R);orb(15,h-3,6,5,R);
   fill(R[2],7,h,13,h-5,19,h-4,24,h,17,h+2,9,h+1);
   line(R[4],8,h-2,13,h-6,16,h-6);
   for(let [x,y,r] of [[11,-1,1],[15,-4,1],[20,-2,1],[16,0,1],[22,0,0]])orb(x,h+y,r,r,O[4]);
   line(R[0],6,h+1,10,h+2,16,h+3,22,h+2,26,h+1);
   for(let j=0;j<4;j++){const x=[4,8,23,27][j],y=4+((j*3-p*2+12)%11);dot(x,y,glow);dot(x+1,y+1,O[3])}
   break
 }
 case 8:{ // 버들인형 • a cracked mask with a willow fringe
   const h=13+up;
   sym((s,X)=>{
     const a=attack?10:18+s*walk*2;
     for(let j of [4,6,8]){line(G[1],X(j-1),h-3,X(j+1),h,X(j+walk),h+6);dot(X(j+walk),h+6,G[4])}
     line(O[2],X(9),a,X(8),h-6,X(3),h-8);
     ln(X(3),18,X(8),a,B[1],2);orb(X(6),a,1,1,B);orb(X(9),a,2,2,B);
     boots(X(3),27,s,B,Math.max(0,s*walk)*2);
   });
   orb(15.5,20,4,5,G);line(B[4],12,20,18,23);line(B[3],19,20,13,23);
   orb(15.5,h,6,6,B);orb(15.5,h,5,5,O);eyes(16,h,2,ink);dot(13,h,glow);dot(18,h,glow);
   line(B[1],16,h-5,15,h-2,17,h,16,h+1);line(B[0],14,h+3,17,h+3);
   leaf(15,h-4,-6,-2);leaf(16,h-4,5,-4);blossom(12,h-5,R);break
 }
 case 9:{ // 장미사마귀 • alternate folded scythes
   const h=14+up;
   orb(16,21,3,5,G);
   sym((s,X)=>{
     line(G[2],X(1),21,X(6),23,X(7+s*walk),27,X(9),27);
     line(G[1],X(1),22,X(4),24,X(2),27);
     const v=attack?6:12+s*walk*2;
     ln(X(2),18,X(7),21,G[2],2);ln(X(7),20,X(11),v,G[1],2);
     fill(M[2],X(10),v-1,X(12),v,X(10),v+5,X(7),v+6);
     line(O[4],X(11),v,X(9),v+3,X(7),v+5);
     line(G[3],X(2),h-3,X(6),h-8);
   });
   fill(G[2],9,h-2,13,h-4,21,h-3,22,h,16,h+5,10,h);
   line(G[4],10,h-2,15,h,21,h-2);
   eyes(16,h,3,R[4]);line(G[1],12,h+1,15,h+3,19,h+1);line(G[3],13,h+4,15,h+6,18,h+4);dot(15,h+6,G[4]);dot(15,h+8,G[4]);leaf(15,h-3,-5,-3);leaf(16,h-3,5,-3);blossom(16,h-6);break
 }
 case 10:{ // 방울박쥐 • scalloped wings fold against a brass chime
   sym((s,X)=>{
     const h=[9,5,11,14][p],u=[12,13,12,9][p];
     fill(D[0],X(2),17,X(7),h+2,X(u),h,X(u-1),h+5,X(u),22,X(u-4),19,X(u-5),23,X(5),21,X(3),23);
     fill(P[1],X(3),17,X(7),h+4,X(u-1),h+1,X(u-3),h+6,X(u-1),20,X(8),18,X(6),20);
     line(L[3],X(3),17,X(7),h+3,X(u),h);line(P[3],X(7),h+4,X(8),18);
     line(P[2],X(7),h+5,X(5),19);dot(X(u),h,O[4]);
     fill(D[1],X(1),13,X(5),7,X(5),15);line(P[3],X(4),10,X(3),14)
   });
   orb(15.5,17,4,5,L);orb(15.5,16,4,3,D[0]);eyes(16,15,2,R[3]);
   for(let x of [14,17])rect(x,18,1,attack?3:2,hi);
   bell(15+walk,23);break
 }
 case 11:{ // 잎사귀 의태충 • a folded leaf glides on six skates
   const y=19+up;
   for(let j=0;j<3;j++){
     const x=9+j*5;
     line(G[2],x,y,x-3,24,x-5+walk,27,x-7+walk,27);dot(x-3,24,G[3]);
     line(M[2],x+2,y+2,x+4,24,x+3-walk,27,x+5-walk,27);dot(x+4,24,M[3])
   }
   const tip=attack?11:5+walk;
   fill(G[0],6,tip,12,tip+5,18,11,18,13,22,14,21,20,18,22,13,23,12,20,8,21,8,17,6,16);
   fill(G[2],7,tip+2,13,tip+6,17,12,17,14,21,15,20,18,17,21,12,19,9,19,9,16,7,15);
   fill(G[3],7,tip+2,13,tip+6,17,12,17,14,21,15,20,18,17,17);
   line(G[4],6,tip,12,14,21,20);
   line(G[1],12,14,13,10);line(G[1],15,16,9,16);line(G[1],17,18,18,14);
   if(!attack){line(G[3],11,16,9,14,7,14);line(G[3],13,18,12,19,9,19);dot(15,14,G[4]);dot(18,17,G[4])}
   line(M[2],11,y+2,9,24,8+walk,25);line(M[2],16,y+1,17,24,17+walk,25);
   orb(22,y+2,4,3,M);eyes(23,y+1,2,A[4]);
   for(let j of [21,25]){line(M[2],j,y,j+1,y-4,j+3+walk,y-6);dot(j+3+walk,y-6,A[3])}
   break
 }
 case 12:{ // 도토리뿔벌레 • an acorn carapace and a single lifting horn
   const v=12+up;
   sym((s,X)=>{
     for(let j=0;j<2;j++){line(U[2],X(4),17+j*4,X(9),16+j*5,X(10),19+j*4);dot(X(9),16+j*5,O[3])}
     boots(X(5),27,s,B,Math.max(0,s*walk))
   });
   orb(15.5,17,8,9,B);
   for(let x of [10,13,17,20]){line(B[1],x,13,x,20);line(B[4],x+1,14,x+1,18)}
   orb(15.5,v,8,5,U);
   for(let j=-3;j<=2;j++)for(let x=9+Math.abs(j);x<=21-Math.abs(j);x+=3)line(B[j<0?3:2],x,v+j,x+1,v+j+1);
   rect(7,v+2,18,2,B[0]);rect(8,v+2,15,1,B[3]);
   leaf(15,v-4,-5,-3);line(B[3],15,v-4,16,v-7,19,v-8);
   orb(16,22,6,4,U);eyes(16,21,3,A[4]);
   const tip=attack?11:16+walk;
   fill(O[1],14,22,15,tip,18,tip-2,17,tip+2,17,22);
   line(O[4],14,21,15,tip,18,tip-2);dot(15,22,hi);
   break
 }
 case 13:{ // 꽃가루 요정 • floating pollen trails and petal dress
   sym((s,X)=>{
     const h=[10,7,12,15][p],u=[10,12,10,9][p];
     fill(T[2],X(3),18,X(5),h+2,X(u),h,X(u-1),15,X(6),18,X(9),21,X(6),22);
     line(T[4],X(3),18,X(6),h+4,X(u-1),h+1,X(u-2),h+5);
     line(M[3],X(5),18,X(8),20,X(6),21);line(O[2],X(1),22,X(1),26,X(2),27);
     const a=attack?12:17+s*walk*2;
     line(O[3],X(2),17,X(7),a);dot(X(7),a,hi);
     const d=8+((s>0?p:3-p)*5)%16;
     dot(X(12),d,A[3]);rect(X(11),d+1,2,1,A[4]);dot(X(10),d-3,hi)
   });
   fill(A[2],12,15,19,15,20,20,22,23,18,22,16,25,13,22,9,23,12,19);
   fill(A[4],14,16,17,17,17,22,16,23,14,20);orb(15.5,12+up,4,4,O);
   orb(15.5,9+up,5,3,A);eyes(16,13+up,1,ink);dot(14,13+up,hi);dot(17,13+up,hi);
   line(B[1],11,20,14,21,16,23,18,21,20,20);dot(16,19,A[1]);dot(16,20,hi);
   for(const x of [12,19]){dot(x,14+up,R[3]);dot(x,23,A[3])}
   line(A[3],12,18,15,16,17,16,19,18);
   leaf(15,8+up,-4,-4+walk);leaf(16,8+up,4,-4-walk);dot(16,8+up,hi);
   break
 }
 case 14:{ // 찔레거미 • two sets of barbed thorn legs and berry-red abdomen
   sym((s,X)=>{
     for(let j=0;j<4;j++){
       const q=j%2===0?walk:-walk,v=X(9+q*s),y=12+4*j;
       const t=attack&&j===0?4:j===0?9:Math.min(27,y+3+j-1);
       line(G[0],X(4),15+2*j,v,y,X(12-j),t);
       line(G[2],X(4),14+2*j,v,y-1,X(12-j),t-1);
       line(O[3],v,y-1,v+s,y-3);
       if(j===3)dot(X(9),27,G[2])
     }
   });
   orb(15.5,14+up,6,7,R);
   sym((s,X)=>{
     fill(R[0],X(0),13,X(2),9+up,X(5),12+up,X(3),15);
     dot(X(2),11+up,R[4]);line(G[2],X(4),16,X(7),13);
     line(O[3],X(3),22,X(3),25,X(1),26)
   });
   orb(15.5,20,5,4,D);eyes(16,20,2,R[3]);
   for(let x of [12,15,16,19])dot(x,18,R[4]);
   if(attack)rect(14,20,4,1,R[4]);
   leaf(15,10+up,-4,-6);leaf(16,9+up,4,-5);break
 }
 case 15:{ // 덩굴왜가리 • coiled neck unbends and drives the beak forward
   const x=attack?21+walk:18+walk,y=attack?15+up:9+up;
   line(B[3],12,20,12,24,10,27,13,27);line(B[4],17,19,17,26,21,27);
   line(G[3],9,16,5,21,7,26);line(G[2],11,17,7,21,9,25);
   leaf(10,18,-6,-2);leaf(11,19,-7,5);
   orb(14,17,7,5,W);
   fill(G[1],7,15,11,13,17,16,18,20,12,20,7,22,9,19,5,19);
   for(let j=0;j<3;j++)line(G[j+2],9+j*3,16+j,5+j*3,19+j);
   ln(17,17,x-4,y+3,W[2],4);ln(18,16,x-3,y+2,W[4],2);
   line(M[2],18,18,x-2,y+5,x-1,y+2);
   line(M[3],x-2,y+2,x-7,y+5,x-5,y+8);
   for(let j=0;j<2;j++)line(W[3],x,y-1,x-5,y-4,x-9,y-3+j*2);
   orb(x,y,4,3,W);fill(A[2],x+2,y,x+10,y+2,x+2,y+2);line(A[4],x+2,y,x+9,y+2);
   orb(x+1,y-1,1,1,ink);dot(x+1,y-1,glow);dot(x-2,y-2,M[4]);
   break
 }
 case 16:{ // 접목 사냥개 • grafts, wooden ribs and spined tail
   const h=attack?18+up:15+up;
   for(let [x,s] of [[10,-1],[14,1],[19,-1],[22,1]])boots(x+s*walk,27,s,B,Math.max(0,s*walk)*2);
   ln(10,18,5,14+walk*2,B[1],2);leaf(6,15+walk*2,-3,-5);leaf(6,15+walk*2,1,-6);
   orb(14,19,8,5,U);orb(19,18,5,5,B);
   for(let j=0;j<3;j++){line(O[2],10+j*3,16,11+j*3,19,10+j*3,21);dot(10+j*3,16,O[4])}
   for(let j=0;j<3;j++)leaf(10+4*j,15,-3,-5-j%2);
   line(B[3],18,h,17,h-6,15,h-8);line(B[3],22,h,25,h-6,24,h-9);
   line(O[3],24,h-5,27,h-7);line(O[4],17,h-6,18,h-9);
   fill(U[1],15,h-4,21,h-1,26,h-4,24,h+5,19,h+5);
   orb(21,h,5,5,B);line(U[0],17,h-2,22,h+1,25,h-2);
   eyes(22,h,2,R[3]);
   orb(23,h+3,3,2,O);rect(24,h+2,2,2,ink);if(attack)rect(21,h+4,6,2,ink);
   dot(21,h+5,hi);dot(25,h+5,hi);blossom(16,h-3);
   break
 }
 case 17:{ // 끈끈이꽃 • carnivorous jaws, long filaments, a bead of nectar
   const x=16+walk,y=13+up;
   ln(14,24,x,y,G[1],3);line(G[4],14,24,x,y);
   sym((s,X)=>{
     leaf(X(1),26,s*10,-5+up);leaf(X(2),25,s*6,-6-up);
     line(B[1],X(0),26,X(5),27,X(8),26);
     line(M[2],X(7),17,X(10),14,X(11),10+up);orb(X(11),9+up,1,1,A)
   });
   orb(x,y,8,7,R);leaf(x-1,y-5,-5,-4);leaf(x,y-6,5,-4);
   const mouth=attack?4:2+(p===1?1:0);
   orb(x,y+1,6,mouth,R[0]);
   line(R[1],x-5,y+1,x-3,y+mouth,x+2,y+mouth,x+5,y+1);
   if(mouth>2)line(V[2],x-3,y+mouth,x,y+mouth-1,x+3,y+mouth);
   for(let j=-4;j<=4;j+=2){let m=mouth-(Math.abs(j)===4?1:0);dot(x+j,y+1-m,O[4]);dot(x+j+1,y+m,O[3])}
   orb(x,y+1,1,1,glow);rect(x-5,y+mouth,1,3,A[3]);dot(x-5,y+mouth+3+(p%3),A[4]);line(R[4],x-5,y-3,x,y-4,x+4,y-3);
   break
 }
 case 18:{ // 방울꽃여우 • a scarf of lily bells and a waving silver-tipped brush
   const y=14+up;
   const ty=attack?4:8+walk*2;
   fill(F[1],14,23,8,24,4,21,3,15,6,ty,10,14,10,19);
   fill(F[3],12,21,8,23,5,20,4,16,6,ty+2,8,14,7,18);
   fill(O[4],4,15,5,ty,7,ty-2,8,14,6,12);
   boots(16,27,1,F,Math.max(0,walk)*2);boots(22,27,1,F,Math.max(0,-walk)*2);
   orb(18,21,6,5,F);orb(20,21,4,4,O);
   for(const [x,k] of [[13,-1],[24,1]]){
     fill(F[3],x-k*4,y-2,x+k,y-9,x+k*2,y-1);
     line(V[2],x+k,y-6,x,y-2);line(O[4],x+k,y-8,x+k*2,y-3)
   }
   orb(19,y,7,5,F);fill(O[4],11,y,17,y+2,20,y,23,y+2,27,y,22,y+5,17,y+5);
   eyes(20,y,3,ink);dot(16,y,T[3]);dot(23,y,T[3]);rect(19,y+3,2,1,ink);line(O[4],19,y-4,19,y-2);
   for(const x of [14,25]){dot(x,y+1,F[3]);dot(x,y+2,F[4])}
   line(F[2],5,18,6,21,9,23);dot(7,17,F[4]);dot(8,18,F[2]);
   line(G[2],13,y+4,18,y+7,24,y+4);
   for(let x of [15,21]){
     const a=x+walk,b=y+(x===15?7:8);
     orb(a,b,2,2,T);rect(a-2,b+1,5,1,O[4]);dot(a,b+3,A[4])
   }
   break
 }
 case 19:{ // 민들레비행선 • clockwork wicker cabin, seed balloon, moving propeller
   const y=12+up;
   for(const x of [11,20])line(B[2],x,y+3,x+Math.sign(16-x),24);
   orb(15.5,y,8,7,A);orb(15.5,y,5,7,O);orb(15.5,y,2,7,A);
   line(B[1],7,y,13,y+2,19,y+2,24,y);dot(16,y+2,hi);
   for(const t of [-3,-2,-1,0,1,2,3]){
     const a=15+t*4+walk,b=4+t*t;
     line(O[3],15+t*2.6,y-4+Math.abs(t)*2,a,b);rect(a-1,b,3,1,O[4]);rect(a,b-1,1,3,W[4]);dot(a,b,hi)
   }
   const a=attack?5:[1,4,3,1][p];
   rect(7,23,5,1,B[3]);ln(7-walk,23-a,7+walk,23+a,G[3],2);dot(7,23,O[3]);
   orb(16,23,5,4,B);rect(12,21,9,4,U[0]);eyes(17,22,2,T[4]);rect(11,25,10,1,B[3]);
   rect(20,22,4,3,B[1]);rect(23,21,2,5,A[2]);if(attack)rect(25,22,2,3,hi);
   leaf(12,21,-4,-3);leaf(20,21,5,-3);break
 }
 }
 finishBody(c,px,'#171424')
};

// B1 / 잠긴 수로. Stamp the anatomy onto a 1:1 grid before inking the silhouette.
// A shared 31-ink ledger keeps the entire pose cycle within the sprite budget.
const WaterMob = (() => {
 const inks={
  '#':'#282338',k:'#213047',n:'#293254',b:'#3a5276',B:'#748fb2',I:'#bfd6dc',W:'#fff8d9',
  t:'#163941',u:'#206368',T:'#338e8c',m:'#65cebc',M:'#b9f8da',
  a:'#343458',v:'#61508b',V:'#a482c1',l:'#e2b1e6',
  d:'#42253a',r:'#783e48',R:'#b45a41',o:'#e58b4b',y:'#ffcb6d',Y:'#fff6af',
  p:'#9f406c',P:'#ed708b',L:'#ffb7b7',
  g:'#39544b',G:'#68864e',h:'#a0bb5c',H:'#dbee8e',e:'#65dbf6',E:'#daffff'
 };
 return (c,i,phase,attack)=>{
  const grid=Array(32*32).fill(null),f=phase&3,j=[0,1,0,-1][f],k=[-1,0,1,0][f],w=+!!attack;
  const {dot}=toolkit(c);
  const d=(x,y,col)=>{if(x<2||x>29||y<2||y>27) throw Error([i,f,x,y,col].join());grid[(y<<5)+x]=col};
  function stamp(x,y,rows,dir=1){
   let t=y;
   for(let row of rows){
    for(let p=0;p<row.length;p++){const a=row[p];if(inks[a])d(x+dir*p,t,a)}
    t++
   }
  }
  const sym=(x,y,rows)=>{stamp(x,y,rows);stamp(31-x,y,rows,-1)};
  function path(col,...a){
   for(let q=2;q<a.length;q+=2){
    const u=a[q-2],v=a[q-1],dx=a[q]-u,dy=a[q+1]-v,n=Math.max(1,Math.abs(dx),Math.abs(dy));
    for(let r=0;r<=n;r++)d(u+Math.round(r*dx/n),v+Math.round(r*dy/n),col)
   }
  }
  function disk(x,y,r,ry,col){
    for(let z=-ry;z<=ry;z++){
     const span=Math.round(Math.sqrt(1-(z/(ry+.25))**2)*r);
     for(let q=-span;q<=span;q++)d(x+q,y+z,col)
    }
  }
  const eye=(x,y,col='y')=>{
   stamp(x-1,y-1,['.n#.','####','n###','.#n.']);d(x,y,w?'P':col);d(x+1,y,w?'Y':'W');d(x,y+1,w?'P':col)
  };
  const gem=(x,y,col='m')=>{stamp(x-1,y-1,['.W.',col+(w?'P':'Y')+col,'.'+col+'.'])};
  const rivet=(x,y)=>stamp(x-1,y-1,['.y.','oWd','.r.']);
  const bubble=(x,y)=>stamp(x-1,y-1,['.M.','Wbe','.T.']);
  function waterwheel(x,y,r,tone){
   disk(x,y,r,r,'d');disk(x,y,r-1,r-1,'o');disk(x,y,r-2,r-2,'t');
   for(let q=0;q<6;q++){
    const a=(q+f/4)*Math.PI/3,dx=Math.round(Math.cos(a)*(r-1)),dy=Math.round(Math.sin(a)*(r-1));
    path(tone,x,y,x+dx,y+dy);d(x+dx,y+dy,'Y');
   }
   rivet(x,y)
  }
  switch(i){
   case 0:{ // 관로거머리 — rings bunch behind the rasping mouth
    const y=12+k-2*w,x=20+j;
    stamp(4,22,['....yoo','..omTTuTr','Yombuutun','rTtntuunk','.rttunkk','..kkdk']);
    for(let z=0;z<6;z++){
     const cx=[11,14,16+j,16+j,17+j,19+j][z],cy=[23,22,20,18,16+k-w,14+k-w][z];
     disk(cx,cy,4,3,'n');disk(cx,cy-1,3,2,'u');path('T',cx-3,cy-1,cx-2,cy-2,cx,cy-2);d(cx-2,cy-2,z%2?'y':'m');d(cx+2,cy,'b');path('b',cx+1,cy+1,cx,cy+2,cx-1,cy+2)
    }
    disk(x,y,6,6,'d');disk(x,y,6,5,'r');
    stamp(x-5,y-5,['...oyyoo','..yYyyoooR','.yYorrrdroR','yYorIdIddro','ooddddIdWdr','yrIdddd#drR','ord#dd##Wdr','oordI#Wdrr','RorrrdddrR','.RoRrrrrR','...RRrr']);
    disk(x+1,y,2+w,2+w,'d');disk(x+1,y,1+w,1+w,'#');
    path('r',x-1-w,y+1,x,y+2+w,x+2,y+2+w,x+3+w,y+1);d(x+1,y,w?'P':'p');d(x+1,y-1,'L');d(x-4,y-1,'I');
    for(const q of [[-2,-2],[1,-3],[3,-1],[2,2],[-1,3],[-3,1]])d(x+1+q[0],y+q[1],w?'Y':'I');
    path('B',8,24,10,25,13,25,15,24);path('T',12,21,12,23,14,24);d(12,22,'M')
    break
   }
   case 1:{ // 청동집게 — the two pincers snap out of phase
    for(const dir of [1,-1]){
     let u=dir===1?9:22,z=(dir===1?j:k)-2*w;
     for(let p=0;p<3;p++){
      let x=u-dir*p,y=25+p;
      path('r',u+dir*4,21+p,x,22+p,x-dir,y);
      d(x,22+p,p%2?'y':'o');
     }
     path('o',u+dir*2,20,u-dir*2,17,u-dir*3,13+z);
     stamp(u-dir*6,9+z,['..yo...o','.yYo..yo','yooR..or','oyrR.orR','RooorrRr','rRooRRr','.rorrR','..rrr'],dir)
    }
    sym(8,15,['..yoo..y','..yyRrro','.oyyoooR','oyYyorru','RooRmmmT','rottTuuu','rrtttTuT','.knttuuT','..knnRRo','...knryy','....krrR']);
    eye(12,20);eye(18,20);gem(15,17);break
   }
   case 2:{ // 거품해파리 — alternating umbrella and tendril contractions
    const y=11+k-2*w;
    for(let t=0;t<5;t++){
     const z=t%2?k:j,x=8+4*t,v=(t===2?27:t%2?24:25);
     path(t%2?'V':'T',x,y+4,x-z,20,x+z*2,23,x+z,v);
     path(t%2?'l':'m',x+1,18,x-z+1,20,x+z*2+1,23);
     d(x+z,v,'M');
    }
    disk(15,y+1,10-k,6,'u');disk(15,y,9-k,6,'T');disk(14,y-1,8-k,5,'m');
    sym(6,y-6,['.......mmM','.....mMMMM','....mWMMMM','...mWMMMmm','..mMMmmTTT','..mmTmTTuu','.mTmmTTunu','mTTmmTunnn','mTTTTuunnv','TTuTVuuVVa','uumbVlvllV','.Mn.lV..lm']);
    eye(11,y+1,'e');eye(18,y+1,'e');gem(15,y-3,'e');bubble(26+j,6-k);d(4,8+j,'e');break
   }
   case 3:{ // 전류뱀장어 — the tail whips and conducts the charge
    const n=20+j,m=12+k-w;
    path('e',7,20,5+j,16,3,17,4-j,12,3,10);
    path('M',8,20,6+j,16,5,13);
    const seg=[[7+j,20],[8+j,23],[11,25],[15,24],[16-j,21],[15-j,18],[15,15],[17,m]];
    for(const [x,y] of seg){
     disk(x,y,2,2,'n');disk(x-1,y,1,1,'b');d(x-2,y,'T');d(x,y+1,'y');
    }
    stamp(n-6,m-6,['....e..m','..eMTemM','.MeTuuTTu','mTTbbbbTTTT','uTbbBnknuTTTm','bBBbnkkkbnnuT','bnnbnnnbbbbnn','nnnkbYyyIyo','.keuk#k#kk#','..kemIyyoyI','.meuTTubn']);
    eye(n+1,m-1,'y');path(w?'W':'e',n-2,m+5,n-1,m+8,n-3,m+7,n-2,m+10);path('B',9+j,24,12,26,14,26);d(7+j,21,'Y');break
   }
   case 4:{ // 갈대궁수 — a reed archer draws a split reed bow
    const x=12+j-w,y=13+k-w;
    for(const dir of [-1,1]){
     let u=12+dir*2;
     path('g',u,19,u+dir,25,u+dir*4,27);
     path('h',u+dir,21,u+dir*2,25,u+dir*5,26);
     path('G',u,21,u+dir*4,22,u+dir*6,25);
    }
    path('h',x,y+2,x-3,y-7);stamp(x-4,y-9,['.y','yo','or','or']);
    path('G',x,y+2,x+3,y-6);stamp(x+2,y-8,['.H','yo','oo','oR']);
    stamp(x-6,y-4,['......Hh','....HHhhG','..HhhGGGGg','.hhGGgggGgg','hGGgggttgggg','Gggtkkkkkkkt','.gttWmkkWm','.ggtmmkkmm','..ggtuuuu','...yoorro','...gHGgg','..hgGGggg','.HggGgGggg','ggggGg.ggGg']);
    path('G',x-4,y+6,x+1-w*3,19,x+7,17);
    path('y',20,6,24,9,24,12,26,15,25,19,23,21,22,24,19,26);
    path('I',20,6,17-j-w*4,16,19,26);
    path('o',19-w*4,16,27-w*2,16);stamp(26-w*2,14,['W','II','IIW','IB','B']);
    if(w){d(x-2,y+2,'P');d(x+2,y+2,'P')}
    else {d(x-2,y+2,'Y');d(x+2,y+2,'Y')}
    rivet(x,y+5);path('H',x-4,y+7,x-5,y+8,x-6,y+10)
    break
   }
   case 5:{ // 밸브달팽이 — the valve ratchets as the feelers bend
    const x=13+k,y=15+j;
    path('m',23,20,21,12+j,21+k,10+j);path('T',24,20,26,13-j,26+k,10-j);
    disk(21+k,10+j,1,1,'y');disk(26+k,10-j,1,1,'o');
    stamp(4,20,['.....Tmmmmmmmmmmuummmmm','...mmmTTTTTTTTTTuuTTTTT','..mmmTuuuuuuuuuuuuTuuuu','.TTTTuuttTuuutTTTuutTuu','mTuuuuuTuuTuuuuuuuuuut','mTTmmTTmmTTmmTTmmTTmT','uTTTTTTTTTTTTTTTTTTu','..uuuuuuuuuuuuuuuu']);
    disk(x,y,8,8,'r');disk(x-1,y-1,7,7,'o');
    waterwheel(x,y,7,'R');path('y',x-5,y-4,x-2,y-6,x+1,y-6);rivet(x,y);d(x+3,y+5,'y');
    stamp(20,16,['..mmMm','.mMMMMm','mMMmTTmm','mTTTTTTm','mTTuTTTu','muuuuuu','Tuutuu']);
    eye(22,19);eye(26,19);break
   }
   case 6:{ // 물결소금쟁이 — long skates scull against the surface
    for(let l of [-1,1]){
     const x=15+(l>0),z=l*j;
     for(const a of [[5,11,10,7+k*l,12,9],[8,15+z,13,17+z,13,17+z],[6,21,10,26,12-z,27]]){
      const [dx,y,du,yy,dv,yv]=a;
      path('b',x,17,x+l*dx,y,x+l*du,yy,x+l*dv,yv);
      path('m',x+l,16,x+l*dx,y-1,x+l*du,yy-1);
      d(x+l*du,yy,'y');d(x+l*dv,yv,'e')
     }
    }
    stamp(12,6+j,['...my','..mTom','..TuuT','..motu','..TyTu','..nunb','.mtuntT','mTTBuTmm','TtmMmutu','utTTTutu','nkuutnkb','knnnnbnk','ntTmmTtn','.ttTTtt','..tuut','..mTTm','...mm']);
    eye(13,16+j);eye(17,16+j);gem(15,13+j,'e');break
   }
   case 7:{ // 잠수종 — a riveted diver vents air as the inner eye opens
    const y=10+k-w;
    sym(5,21,['...yyoorrtt','..yoooRrnuu','..oRrrdknuT','.oRrrdk.knn','.oorrd...kn','.rrrd','yyorrd']);
    sym(6,y-5,['........yYo','.......yoor','.......o..r','.....yyoorr','....yYyyoor','...oyyooRrr','..oyoRRrrrd','..oRruTTTTu','.yoruTmMMmm','.oRuTMMTuuT','yoRummTuuut','yoruTTutttk','orruututkkk','Rrrttunnnnn','rRRrtunnnbB','.roortrrnnb','..RooorrRrr','...rrrRrrdd','..oyyyoorrR','.oyyyooRRrr','..rrRrrddd']);
    disk(15,y+6,5,4,'t');disk(15,y+6,4,3,'n');
    disk(15+j,y+6,2,w?3:2,w?'P':'e');d(16+j,y+5,'E');path('o',12,y+6,19,y+6);path('o',15,y+3,15,y+9);
    bubble(25,9-f);d(23,4+j,'e');bubble(6+j,9+f);break
   }
   case 8:{ // 구리도롱뇽 — copper gills unfurl behind a call
    const x=17+j,y=16+k-w;
    path('o',12,23,9,24,5,22,4,18+j,5+k,16);
    path('R',14,25,9,25,5,23,4,20);
    for(const l of [-1,1]){

     path('R',16+l*2,22,16+l*7,23,16+l*(8+j),26);
     path('o',16+l*2,23,16+l*5,25,16+l*6,27);
     path('y',16+l*5,27,16+l*8,27)
    }
    disk(15,22,5,4,'r');disk(16,22,3,4,'o');stamp(14,21,['yyoy','oooo','oyyR','RoRo','Rrrr']);
    for(const l of [-1,1]){
     for(let p=0;p<3;p++){
      let u=15+(l===1?1:0)+l*(8+p+w),v=y-8+p*4+j*l;
      path('R',x+l*5,y,u,v);path('o',x+l*6,y-1,u,v-1);d(u,v-1,'m');d(u-l,v,'y')
     }
    }
    sym(9,y-5,['..yyo','.yYyyoo','oyyoooo','yooRRoo','ooRRooy','RRRoooy','rrroooo','rrooyyo','.oyyyyo','..ooyyy','...RRRo']);
    eye(11,y-1,'m');eye(19,y-1,'m');path('d',13,y+2,15,y+3,18,y+2);d(14,y-1,'R');d(17,y-2,'y');gem(16,23,'T');break
   }
   case 9:{ // 수련포대 — petals part to reveal a seed cannon
    const y=15+k-w;
    sym(4,21,['.....ggggggg','...HhhGGgggg','.HhhGGGgthhh','hGGGgthhhGGG','GGggggGGgGGg','.ggggggggggg','...ttttttttt']);
    for(const l of [-1,1]){
     const x=l===1?16:15;
     stamp(x+11*l,y-2+j*l,['L','PP','PLP','PPPL','pPPPL','pPPLLL','pPPLLLL','.pPPPpPp','..pPpppp','...dppppp'],-l);
     stamp(x+7*l,y-5-j*l,['.W','LL','LPL','LLPP','LPPL','LPPLL','PPpPPp','PpPpppp','.PPPPp'], -l)
    }
    disk(15,y+2,5,5,'p');disk(15,y,4,4,'y');disk(15,y-2-w,4,3,'o');disk(15,y-2-w,3,2,'d');d(15,y-2-w,w?'W':'P');
    sym(9,y+2,['.LL...L','WLLL.LL','LPPPLWL','PpPLLLL','pPPPLLL','dpPPPPL','.ppPPPP','..ddppp']);
    eye(12,y+5);eye(18,y+5);
    if(attack)gem(15,5,'y');d(10,25,'h');d(21,25,'h');path('h',14,26,16,26,18,25);break
   }
   case 10:{ // 잠긴 등롱 — chain handle, watery wick and wet tassels
    const y=11+j-(w&&j>=0?1:0);
    for(let q=-2;q<=2;q++){
     let x=15+q*3;
     path(q%2?'m':'T',x,y+8,x-k,y+11,x+j,25-Math.abs(q));
     d(x+j,27-Math.abs(q),'M');
    }
    sym(4,y-8,['..........yo','.........or','.........r','......gGrorr','.....hGgoyyo','....gGoyyooo','...GgyyooRRR','..ggoRRrooyy','.hgGRroYyooo','GGyoorRRrrrr','g.rrruTTTTTT','...ortmmTuuu','...orTmmTutu','...orTmmTutu','...ortmmTuuu','...RrtTmTTTT','...oryyooooo','..oyyooRrrrr','..rrrRrryooR','...rrrRrrRRr','.....rtuuuuu']);
    let a=15+k,b=y+5;
    stamp(a-3,b-3,['....e','...Me','..mME.','..eWEe','.MEWEMm','..WWEm','...mM']);
    if(w)gem(15,b-2,'P');
    bubble(26,8+k);d(6,19+k,'e');break
   }
   case 11:{ // 양수두꺼비 — throat swells between the paired pumps
    const y=13+j-w;
    for(let l of [-1,1]){
     const x=l<0?6:25;
     disk(x,22,3,4,'g');disk(x-l,21,3,3,'G');d(x,20,'H');
     stamp(x+2*l,25,['.ggGG','hHHhGG','.tggggg'],-l);
     stamp(x+l,y-5,['yyoRR','oorrr','.oRr','.oRr','.yyo','.orr','.orr','.orr'],-l);
    }
    sym(7,y-3,['..hHhG','..GGghHHh','..GgggGhh','.hGgttttG','.hGttYYtt','hGgttYYtt','GGggttttG','GggggGGGh','gggGhGGGG','.HHHHHHHH','.Gggttttt','..gGhHHHH','..tgGhhhG','...tggggg']);
    let r=5+k+w;
    disk(15,21,r,4+w,'t');disk(15,21,r-1,3+w,'T');disk(14+k,20,3,2,'m');d(13+k,19,'M');
    sym(7,20,['.Gg','hGGg','gGGg','gGhG','.GGg','.gGGg','..hhGg','.hhgggg']);
    eye(11,y+1);eye(19,y+1);d(14,y+3,'t');d(17,y+3,'t');break
   }
   case 12:{ // 쇠사슬고기 — loose links run down the spine, jaw opens
    const y=17+k;
    stamp(3,y-6+j,['I','BI','BBI','bBBI','bBBBI','nnbBBB','.nbBBB','..nbB','.nnbBB','nnbBB','bBBI','BBI','BI','I']);
    stamp(9,y-10,['......I','.....II','....IIB.I','...IBBBII','..IBnnBBbB','.BbnBBBBBbb','bnIBBbbnnBbb','nIBbnnnnbbBbbb','nBnnnnbbbBnbbbb','bbnbbBBbbBnnnnnn','bnnbBIbbnbBbooyy','nnBBBbnnnnnndddd','.nBBbnnnbBbnIIII','..nBBnnbbbbnW..I','....nnnnbbnn']);
    stamp(21,y+3,['nddnn','nrrdd']);stamp(21,y+3,['WddI']);
    stamp(14,y+4+w,['.....IW..W..I','....bIIIIIIII','...nnBBBBBBbb','..nnnnbbbbn','nnnbI..nnn']);
    for(let q=0;q<3;q++){
     const x=6+q*3,u=y+q-1;
     stamp(x,u,['.BBb','BI.n','n.bB','.bn'])
    }
    d(14+j,27,'B');path('b',14+j,27,15,y+7);eye(21,y-3,'P');rivet(15,y-3);break
   }
   case 13:{ // 진주조개 — rainbow flutes and a floating pearl
    const y=8+k-2*w;
    sym(5,y,['........lWW','.....lWVWll','..lWVlWVVll','.lWlWVlVVlV','lWlVlVllVVV','VlVvVlVVlVv','.vVvVvVVvVv','.vavvvvVvVa','..vavavvava','..avavaaaaa','...aaaaaaak','....akkkkkk','....knnnnnn','.....nnnnnn','.....nnnnnn']);
    disk(15,22,10,3,'v');disk(15,21,9,3,'p');
    disk(15,18+j-2*w,5,5,'v');disk(15,18+j-2*w,4,4,'I');disk(14,17+j-2*w,3,3,'M');
    stamp(12,15+j-2*w,['.EE','EE']);d(17,20+j-2*w,'V');
    sym(5,21,['lVV...p...p','VlVllVl..Vl','.VvVllVllWV','..vVvVlVllV','..avVvVvVvV','....nvavvvv','.......nnbb']);
    eye(15,18+j-2*w,'P');d(7,11+j,'W');d(25,10-j,'W');
    break
   }
   case 14:{ // 수문갈매기 — staggered elbow, wrist and hand feathers
    const y=15+k-w;
    for(const dir of [1,-1]){
     const x=dir===1?2:29,v=8+j*3+w*3;
     stamp(x,v,['W','IBW','bBIWI','.nBIWWI','.nnbIWWI','..nbBIWWI','...nbBIWWI','....nbBIWWI','.....nBbIWWI','......nBBbII','........nBBb'],dir);
     path('I',x+dir*8,v+6,15,18);path('B',x+dir*7,v+7,15,19);
     path('b',x+dir*7,v+8,15,20);
    }
    sym(10,17,['...IWI','..IWII','.IIIIW','IBBIII','bBBIIB','.bBBBb','..bbbn','..onbn','.oI.nB','yy..BI','...bIB']);
    stamp(11,y-6,['....WWW','..WWWWWI','.WWIIIIII','WWIIIBBBII','IIBBBnnBBIn','IBnnnknnnbb','BBnooyYyoBb','.BRoyyyyoB','..IRorRoo','...IorrR','....IBb']);
    eye(12,y-1,'P');eye(18,y-1,'P');
    path('y',15,y+1,15,y+5+w);break
   }
   case 15:{ // 물먹은 꼭두각시 — strings tug the waterlogged limbs
    const y=12+j-w;
    path('b',4,3+k,9,17+j);path('b',27,3-k,23,17-j);path('b',16,3,16,y-3);
    path('o',4,3+k,14,5,27,3-k);
    for(const l of [-1,1]){
     let x=l<0?12:19;
     path('r',x,18,x+4*l,18+j*l,x+7*l,14+2*l*j);
     path('o',x,17,x+4*l,17+j*l,x+7*l,13+2*l*j);
     rivet(x+4*l,17+j*l);disk(x+7*l,14+2*l*j,1,1,'m');
     path('o',x,20,x-1*l,24,x+l,27);
     path('R',x-l,20,x-2*l,24,x,27);
     rivet(x-l,24);path('T',x,27,x+l*3,27)
    }
    stamp(11,16,['ooRTTTuuuR','yooTTTuurR','.TrmmTooR','..umTooR','..uuRRoR','.urRRruu','TtuRuTttu']);
    sym(9,y-6,['..uTmmm','..mmTmT','.TTTuuT','muuBBBb','muBIonn','TuInkkk','utTnkkk','uunbnnB','tuIbIIB','.uRooor','..tRRRr','...rrrd']);
    eye(12,y);eye(18,y);stamp(14,y+3,['.##','#W#','##']);
    path('m',9,y-2,8,y+3,9,y+5);
    break
   }
   case 16:{ // 이끼물레 — rolling paddles and drifting moss
    const x=15+j,y=17;
    for(let q=0;q<8;q++){
      const a=(q+f/4)*Math.PI/4,dx=Math.round(10*Math.cos(a)),dy=Math.round(9*Math.sin(a));
      disk(x+dx,y+dy,2,1,'g');path('G',x+dx-1,y+dy,x+dx+1,y+dy-1);d(x+dx,y+dy-1,'h')
    }
    disk(x,y,10,10,'g');disk(x,y,9,9,'G');
    waterwheel(x,y,8,'y');
    stamp(x-9,y-10,['......HhHHh','...HhHGhhHHhG','..hhGhggGtggg','.hGggGtgTg..g','hGgggTg.T','gGGg.g..T','ggg..t','gg','gG','g']);
    stamp(x+4,y+2,['....HhG','....hGG','..hGgg','.hGgGg','hGggG','gGgg','ggG','g']);
    disk(x,y,4,3,'r');disk(x,y,3,2,'k');eye(x,y,'P');path('G',x-5,25,x-4,27,x-2,27);d(x-4,27,'m');
    break
   }
   case 17:{ // 밀물난초 — crest flags sweep outwards in a tidal swell
    const y=13+k-w;
    for(let l of [-1,1]){
     const x=l<0?14:17;
     path('u',x,y+2,x+l*3,21,x+l*7,26);
     path('m',x-l,y+4,x+l*2,22,x+l*6,27);
     stamp(x+10*l,y-5+l*j-w,['..E','.MM','eMe','eTTm','TTTmM','uTTemM','uTummME','.uueMemM','..nummTT','...nTuuu'],-l);
     stamp(x+11*l,y+5-l*j,['...TTmMe','..mMeeeT','.TMeTuuu','mTTunb','Tuu.nb','un','n'],-l);
     stamp(x+4*l,y-8-l*j,['..lW','.lWV','lWlV','VlVV','VvVl','vvlV','avvV','..vV'],-l);
    }
    sym(11,y-2,['..Wll','.lWWV','llVVv','lVvaa','.Vaap','.aVpo','..lPy','.lWWL','.lVlL','..vVP','...vv']);
    eye(15,y+1);path('l',14,y+4,11,23,8,23+k);path('V',17,y+4,20,23,23,23-k);
    stamp(13,23,['..uTTu','.uumTTu','uTtutTuu','TgTt.uTT','t.u...uu']);
    break
   }
   case 18:{ // 수차해마 — spinning wheel and an uncoiling tail
    const x=18+j,y=11+k-w;
    stamp(8,17,['....TTuTTuu','...TuuTuTu','..mTuuTuu','..TuuTuu','.TTuTuT','.TTuTT..mm','..TTTm.Tuum','..uTTm.u.mT','..TuuTTTmmT','...uTummTu','....uuTuu']);
    waterwheel(10,16-k,6,'o');
    stamp(x-6,y-7,['...yy..Y','...yyoYo','..yooyoR','..yRmrRR','.omMTmmTT','oTmmTuuTTm','RummTTTTTmT','oTuTuuuTmmmT','RuTttuTTuTTTmmm','oTuuttuTTTTTuuu','RuTutTToorryyy','oTmTTooRR','.TmuTyooR','.TuTTooR','..uTuuR','..uuTR','..uur']);
    eye(x+1,y-1);path('o',x+6,y+1,x+8,y+1);
    bubble(26,y-4-j);break
   }
   case 19:{ // 소라등게 — whorled carapace and a lopsided guard claw
    const x=15+k,y=15+j-w;
    for(let l of [-1,1]){
     for(let n=0;n<3;n++){
       path('R',15+l*4,21+n,15+l*(9-n),21+n*2,15+l*(11-n+j),24+n);
       d(15+l*(9-n),21+n*2,'y')
     }
     path('o',15+l*4,24,15+l*6,27);
    }
    stamp(x-7,y-10,['......yyY','.....yYyoy','.....yooRoR','....yIYYoyo','...yYyoRRroR','...yoroorrrr','..yYYyyooRooR','.YIyorrrrroooR','yIyorYYyoorooor','yoooyIooRroRoor','yoRoyoRYyorRorr','oRrRoorrroRorrd','RoRrrRoooRrrrd','rrrRRRRRrrdd','...rrd']);
    disk(16,22,7,4,'r');disk(16,21,5,3,'o');stamp(13,22,['RRroorr','.ryyyr','.rrrr']);
    eye(13,20);eye(19,20);
    stamp(3,17+j-2*w,['..ooy...y','.yYoy..yo','yoooR.yor','yoRr.oor','oooRorr','RoRRRr','.Rrrrr','..ddd']);
    stamp(21,19-j,['.yo..o','.yoR.oy','..orooR','...Rrrr','...rr']);
    break
   }
  }
  finishBody(c,grid.map(k=>inks[k]),'#141a29')
 }
})();

// B2 cemetery: hand-painted articulated cels. The final contour is grown one
// native texel from the silhouette. Parts that meet use a darker seam instead.
const DeepMob=(()=>{
 const K='#332641',H='#fffae1';
 const [iron,ash,bone,gold,rose,fire,violet,green,wood,tide,wine,night,opal]=[
 '30314a 474b65 62647b 9198b3 c9d4dc f1efe2',
 '2c2437 504456 776974 a09496 cdbdb4 f3e1cb',
 '493040 865e59 b99376 dfbd94 f1dbb5 fff3d6',
 '4a2631 8f4938 c57a43 e8ac59 f7d682 fff1a0',
 '481836 892744 cf3d55 fa6173 ff9a96 ffdcc7',
 '542039 a73437 e9512e ff8c36 ffca4d fff5b1',
 '352452 563476 8a51a9 c179da e4a7ef fce5ff',
 '143435 31524c 518258 89af5f b8da7c e5f7ae',
 '301c2e 5f3541 92534a bc7558 d99e6c f2ca8d',
 '112839 225365 308797 52bfbd 8debd7 d6ffee',
 '311432 5b1f45 9d325d c95875 e47f8a f4b69a',
 '2d2549 433863 54448a 7665ae a897da d2bded',
 '252140 4c4569 807c9d adadca d1d2e0 f8efee'
 ].map(p=>p.split(' ').map(x=>'#'+x));
 return (c,i,phase,attack)=>{
 const {box}=toolkit(c),p=phase&3,z=[0,1,0,-1][p],j=[-1,0,1,0][p],b=attack?1:0;
 const a=Array(1024).fill(null);let flip=false;
 function d(x,y,k){x=Math.round(x);y=Math.round(y);if(flip)x=31-x;if(x>1&&x<30&&y>1&&y<28)a[x+y*32]=k}
 function r(x,y,w,h,k){for(let u=0;u<w;u++)for(let v=0;v<h;v++)d(x+u,y+v,k)}
 function l(k,...t){
   for(let n=2;n<t.length;n+=2){
    const x=t[n-2],y=t[n-1],u=t[n]-x,v=t[n+1]-y,m=Math.max(1,Math.abs(u),Math.abs(v));
    for(let s=0;s<=m;s++)d(x+s*u/m,y+s*v/m,k)
   }
 }
 function poly(k,...t){
   const xy=[];for(let n=0;n<t.length;n+=2)xy.push([t[n],t[n+1]]);
   for(let y=2;y<28;y++){
    const xs=[];
    for(let m=0;m<xy.length;m++){
      const [x1,y1]=xy[m],[x2,y2]=xy[(m+1)%xy.length];
      if((y1<=y&&y2>y)||(y1>y&&y2<=y))xs.push(x1+(y-y1)*(x2-x1)/(y2-y1))
    }
    xs.sort((a,b)=>a-b);for(let q=1;q<xs.length;q+=2)for(let x=Math.ceil(xs[q-1]);x<=xs[q];x++)d(x,y,k)
   }
   l(k,...t,t[0],t[1])
 }
 function oval(k,x,y,w,h=w){
   for(let n=-h;n<=h;n++){
    let w2=Math.round(Math.sqrt(1-(n/(h+.23))**2)*w);
    r(x-w2,y+n,w2*2+1,1,k)
   }
 }
 function shell(v,x,y,w,h=w){
   oval(v[0],x,y,w,h);oval(v[1],x,y,w-1,h-1);
   oval(v[1],x,y-1,w-1,h-2);
   if(w>=3&&h>=3){oval(v[2],x-1,y-1,w-2,h-2);oval(v[3],x-1,y-2,w-3,h-3)}
   r(x-Math.max(1,Math.floor(w*.5)),y-h+2,Math.max(1,Math.floor(w*.55)),1,v[4]);d(x-1,y-h+1,v[5])
 }
 function gem(v,x,y,q=2){oval(v[0],x,y,q,q);oval(v[2],x,y,q-1,q-1);r(x,y-q+1,1,q,v[4]);d(x,y,H);d(x+1,y,v[4])}
 function both(fn){flip=false;fn(1);flip=true;fn(-1);flip=false}
 function vein(v,...t){
   let f=t.map((n,i)=>i%2?n+1:n);l(v[0],...f.map((n,i)=>i%2?n+1:n));l(v[1],...f);l(v[3],...t);d(t[0],t[1],v[5]);
 }
 function legs(v,x,y,u,w,t,e){
   vein(v,x,y,u,w,t,e);r(u-1,w,2,2,v[2]);d(u,w,v[4]);d(t,e+1,v[1])
 }
 function eyes(v,x,y,h=1){
   r(x-1,y-1,5,h+2,v[0]);d(x-1,y,v[1]);d(x+3,y+h,v[1]);r(x,y,3,h,v[2]);r(x+1,y,2,h,v[4]);d(x+1,y,H)
 }
 function gemFlame(v,x,y,t){
  poly(v[1],x-3,y-1,x-1,y-4,x-1+t,y-8,x+2,y-5,x+3,y-1,x,y+1);
  poly(v[3],x-2,y,x,y-4,x+t,y-6,x+2,y-1,x,y+1);
  l(v[5],x-1,y,x,y-3,x+1,y);r(x-1,y-1,2,2,H)
 }
 function twig(v,x,y,f=0){
   poly(v[0],x,y,x-4,y-1,x-6,y-5+f,x-2,y-4+f);
   poly(v[2],x-1,y-1,x-4,y-2,x-6,y-5+f,x-2,y-4+f);
   l(v[4],x-5,y-5+f,x-2,y-4+f,x-1,y-2);l(v[1],x,y,x-4,y-3+f)
 }
 function boot(v,x,y,step=0){
   r(x-1,y,4,4,v[0]);r(x,y,2,4,v[2]);r(x-2+step,26,5,2,v[1]);r(x-1+step,26,3,1,v[4]);d(x+step,25,v[1])
 }
 switch(i){
 case 0:{ // 잿빛진드기 · hooked legs alternate under a mottled thorax
   both(s=>{
    const k=s*z;
    legs(ash,12,15,8,9-k,5,13-k);legs(iron,12,17,6,14+k,3,19+k);
    legs(ash,10,19,6,20-k,5,25-k);legs(iron,13,22,9+k,24,9+k,26)
   });
   shell(ash,16,15-j,8,8);
   both(()=>{
    l(ash[1],15,9-j,13,12-j,11,14-j,10,17-j);l(ash[4],10,13-j,13,10-j);
    l(ash[0],10,16-j,13,15-j,15,13-j);d(12,14-j,ash[5]);r(12,17-j,2,2,ash[1]);
    r(13,11-j,1,2,ash[5])
   });
   l(ash[0],15,8-j,15,16-j);gem(rose,16,12-j);
   shell(iron,16,21+b,6,4);
   both(()=>{eyes(rose,12,21+b);l(bone[4],11-b,23+b,12-b,25+b,14-b,26+b,14-b,24+b);d(11,23,rose[2])});
   break
 }
 case 1:{ // 뼈날개나방 · finger bones lift the ribbed membranes
   const u=z*2-2*b;
   both(()=>{
    poly(wine[0],14,15,10,10+u,2,6+u,3,14+u,6,18,5,22-u,7,25-u,12,22,15,18);
    poly(night[2],13,16,9,12+u,3,8+u,5,15+u,9,18,7,22-u,12,20);
    l(bone[3],14,14,10,10+u,3,6+u,2,7+u,3,12+u);
    l(bone[5],4,6+u,9,9+u);l(bone[1],13,15,8,14+u,4,10+u);
    vein(bone,12,16,7,15+u,4,11+u);l(bone[4],12,17,8,18,6,21-u,7,24-u,10,22-u);
    l(bone[1],10,20,8,22-u,10,25,9,27);
    d(9,21,rose[4]);d(6,11+u,bone[5]);d(4,13+u,rose[3]);
    l(iron[0],14,12,13,8,10,6+j);d(10,6+j,bone[5])
   });
   shell(iron,16,18,3,7);r(14,21,4,1,bone[3]);r(15,23,2,1,bone[3]);r(15,25,2,3,rose[3]);
   shell(bone,16,13,4,4);both(()=>{r(13,13,2,2,K);d(14,14,b?H:rose[3])});
   gem(rose,16,18,3);both(()=>{d(14,13,H);d(13,14,rose[3])});break
 }
 case 2:{ // 관뚜껑새싹 · a luminous shoot peeks through a split lid
   both(s=>{boot(wood,11,23,z*s);vein(wood,10,18,7,20,5+s*z,24,7,25);d(6,21,green[4])});
   const y=9-b;
   poly(wood[0],12,y,19,y,23,y+4,21,24,10,24,8,y+4);
   poly(wood[2],12,y+1,19,y+1,22,y+4,20,23,11,23,9,y+4);
   both(()=>{
    l(gold[3],15,y,12,y,8,y+4,10,23,13,24);
    l(wood[0],13,y+1,12,14,13,23);l(wood[3],11,y+3,12,22);
    d(10,y+4,gold[5]);r(10,20,2,1,gold[4])
   });
   l(wood[4],12,10,15,10,14,12);
   poly(wood[0],9,14-b,21,13-b,22,17+b,18,19+b,15,18,10,19);
   poly(green[0],11,15-b,19,14-b,20,17+b,17,18+b,13,18,10,17);
   l(wood[1],10,18,12,19,15,18,18,19+b,21,17+b);l(wood[3],10,18,12,19);
   both(()=>{r(12,15,2,2+b,green[2]);d(13,15,H);d(13,16,green[4])});
   l(gold[0],11,22,20,22);gem(gold,16,22);
   vein(green,16,12,15,8,16+z,6);both(s=>twig(green,16,8,s*z+b));d(17,6,green[5]);d(15,10+j,green[4]);break
 }
 case 3:{ // 불씨개미 · coal plated abdomen, mandibles in profile
   const y=14+z-b;
   for(let k=0;k<3;k++)legs(wood,13+k*3,20,13+k*4,22,10+5*k+(k===1?-z:z),26);
   shell(wine,22,y,6,6);
   l(fire[2],18,y+3,21,y-3,24,y-4,26,y-3);l(fire[3],21,y+4,24,y-1,26,y-2);
   l(fire[5],23,y,25,y-2);l(fire[4],19,y+1,21,y-2);d(25,y+2,fire[4]);
   gemFlame(fire,25,y-4,j);shell(iron,16,19,4,4);
   vein(wood,12,17,10,10+j,6,8+j);d(6,8+j,fire[4]);
   vein(wood,9,17,6,13-j,3,12-j);d(3,12-j,fire[4]);
   shell(wood,9,19+b,6,5);l(wood[0],5,17,10,18,13,17);
   eyes(fire,6,19+b,b+1);d(12,19,fire[4]);
   l(bone[3],5,21,3,23,4,25+b,7,25+b);l(bone[4],10,23,8,25,6,24);
   legs(iron,14,21,11,23,8-z,26);legs(wood,16,20,19,21,20+z,26);
   break
 }
 case 4:{ // 대리석 눈동자 · corbel and articulated gaze
   both(()=>{
    poly(ash[1],15,20,10,20,13,23,8,26,8,27,15,27);
    r(9,25,7,1,opal[3]);r(11,24,5,1,opal[2]);l(bone[4],12,23,9,26);
    poly(opal[1],10,19,6,18,4,15,4,9+z,7,12+z,12,13);
    l(opal[4],5,11+z,6,15+z,10,17);l(opal[3],9,16,8,12+z);
    l(gold[3],15,4,10,6,7,10);d(11,5,gold[5]);d(15,2,gold[4])
   });
   shell(opal,16,15,9,7);
   const y=15,h=b?5:p===3?2:4;
   oval(iron[0],16,y,8,h+1);oval(bone[5],16,y,7,h);
   oval(tide[0],16+z,y,4,h);oval(tide[3],16+z,y,3,h-1);
   r(15+z,y-h+1,2,2*h-1,tide[1]);r(16+z,y-h+1,1,2*h-1,night[0]);r(14+z,y-2,2,2,H);d(18+z,y+1,H);
   l(opal[5],9,11,12,9,17,9,20,10);l(ash[3],20,14,22,13,22,15);
   gem(gold,16,7);l(gold[2],17,20,17,23);gem(tide,16,24);d(18,22+j,H);break
 }
 case 5:{ // 밀랍거미 · melting mantle, dark legs, candle flame
   both(s=>{
    legs(iron,14,19,8,12+z*s,5,17);legs(bone,11,19,5,16,3,22+z*s);
    legs(iron,12,20,6,20+z*s,5+s*z,25);legs(bone,13,21,9-s*z,22,8-s*z,26)
   });
   shell(bone,16,16,7,6);r(12,10,8,5,bone[2]);r(13,10,4,6,bone[4]);r(18,10,1,6,bone[3]);
   oval(bone[5],16,11,4,1);r(15,8,1,4,wood[1]);gemFlame(fire,16,10,j+b);d(19,5+z,fire[3]);
   shell(wine,16,21,6,4);
   both(s=>{
     const end=18+(s===1?1:-1)+s*z;
     l(bone[5],10,15,12,14,15,15);r(11,15,2,end-14,bone[4]);d(12,end,bone[5]);
     d(13,18,fire[4]);d(10,20,bone[3]);eyes(fire,12,21,1+b);l(bone[3],13,24,14,26,14,24);
   });
   r(15,14,2,4,bone[3]);d(15,18,bone[5]);break
 }
 case 6:{ // 뿌리사슴
   both(s=>{
     boot(wood,10,22,s*z);boot(wood,13,23,-s*z);
     vein(wood,13,14,8,9+j,8,4+j,6,2+j);vein(wood,9,10+j,5,8+j,3,5+b);
     l(wood[3],7,6+j,11,5+j,12,3);l(wood[4],6,9+j,4,8+j,4,5+j);d(4,6+b,green[4]);r(8,3+j,2,1,green[3]);
     twig(wood,11,16,s*z)
   });
   shell(wood,16,21,6,5);shell(bone,16,15+b,6,5);
   both(()=>{
    l(wood[0],10,12+b,14,16+b,12,19+b,11,16+b);
    eyes(green,11,16+b,1+b);r(13,19+b,3,3,bone[3]);d(13,20+b,bone[5])
   });gem(gold,16,12+b);
   r(14,21+b,4,2,K);r(15,20+b,2,1,bone[5]);r(15,23+b,2,1,green[3]);break
 }
 case 7:{ // 수의박쥐
   const u=3*z-b;
   both(()=>{
    poly(wine[0],14,15,8,10+u,2,7+u,4,13+u,4,19+u,7,17+u,9,22,13,19);
    poly(wine[2],13,16,4,10+u,7,15+u,9,18,11,18);
    vein(opal,13,13,9,10+u,4,7+u,3,5+u);l(night[1],9,11+u,6,15+u,5,17+u);l(rose[3],11,14,8,13+u,9,16+u);
    d(4,19+u,bone[4]);r(9,20,1,3,opal[2])
   });
   poly(opal[1],11,16,19,14,22,24,18,22,18+j,27,14,23,10,26);
   both(()=>{poly(iron[0],11,14,10,7+j,15,10+j,16,15);l(wine[3],11,9+j,13,12);l(opal[4],15,18,11,24,13,19)});
   shell(night,16,15,5,4);r(12,14,8,3,wine[0]);both(()=>eyes(rose,12,15,b+1));
   l(opal[5],12,17,18,21,19,18);l(opal[3],11,20,16,23,16+j,26);d(17,20,rose[4]);break
 }
 case 8:{ // 납골항아리
   both(()=>{boot(gold,11,23);vein(gold,12,14,6,13,5,16,8,20)});
   shell(night,16,18,9,8);r(10,10,12,4,wine[1]);r(9,10,14,2,gold[2]);
   r(10,10,10,1,gold[4]);r(14,9,4,1,K);
   const u=8-b*2-j;r(9,u,14,2,gold[1]);r(10,u-1,12,2,iron[2]);r(11,u,7,1,opal[4]);
   gem(gold,16,u-1);d(11,6+z,tide[4]);d(20,3-z,tide[4]);
   both(()=>{l(gold[3],9,16,11,15,14,16,15,18);l(gold[2],9,19,12,22,15,22);d(11,20,gold[5]);eyes(tide,11,18,1+b)});
   r(15,13,2,10,gold[0]);r(15,14,1,8,gold[3]);gem(tide,16,21);r(11,24,9,1,gold[3]);break
 }
 case 9:{ // 묘지백합
   both(s=>{
     twig(green,16,25,0);twig(green,11,25,z*s);vein(wood,15,24,10,26,7+j*s,26);
     poly(opal[2],15,17,10,14,6,8+z,11,9,14,12,13,4-z,16,7);
     l(opal[5],7,9+z,12,11,14,15);l(rose[3],13,8,15,13);
     poly(opal[4],15,16,9,13,5,14-z,3,17-z,9,16,13,19);
     l(opal[2],6,16-z,9,15,12,17);l(opal[5],5,15-z,7,14-z,11,15)
   });
   r(14,18,4,8,green[1]);r(15,19,1,6,green[4]);
   shell(wine,16,16,5,5);gem(fire,16,16,3+b);
   both(()=>{l(opal[5],14,17,11,20,11-z,22,13,21,14,19);l(bone[3],15,15,13,11,12,7-j);r(11,6-j,2,2,gold[4])});break
 }
 case 10:{ // 철문지기
   both(s=>{boot(iron,10,22,z*s);shell(iron,7,18+z*s,3,5);gem(gold,7,18+z*s)});
   poly(iron[0],7,24,7,12,10,7,15,5,20,7,24,12,24,24);
   both(()=>{
     l(iron[4],8,22,8,11,11,8,15,6);l(iron[2],10,21,10,12,13,9,15,9);
     vein(gold,10,10,7,7,7,4+b);d(8,7,gold[5]);
     eyes(fire,12,14,1+b);
     for(let x of [11,14]){r(x,16-j,2,8,iron[2]);r(x,16-j,1,6,iron[4]);d(x,23-j,gold[4])}
   });
   r(8,16-j,16,2,iron[1]);r(9,16-j,14,1,gold[2]);r(8,23,16,2,iron[1]);r(9,23,14,1,iron[3]);
   gem(gold,16,10,3);gem(fire,16,20-j);break
 }
 case 11:{ // 잿불살무사
   shell(wine,17,23,10,4);l(fire[3],10,23,15,24,23,23,27,20,27,17-z);
   for(let x=11;x<=21;x+=4)l(gold[3],x,22,x+1,24,x,25);
   const y=11-b;
   poly(wine[0],18,23,20+j,19,17+j,16,13,14,17,10,23+j,15,24+j,19,21,23);
   vein(fire,15,13,20+j,16,21+j,19,18,22);
   poly(fire[1],6,y+2,9,y-3,18,y-5,20,y-7,20,y+1,12,y+5,6,y+4);
   poly(fire[3],7,y,12,y-3,18,y-4,14,y,10,y+1);
   l(fire[5],10,y-2,13,y-3,16,y-3);l(K,6,y+3,13,y+3,17,y+1);
   eyes(gold,11,y,2);d(12,y,K);r(9,y+4,1,2,bone[4]);d(8,y+1,K);
   l(rose[3],8,y+4,6,y+5,3,y+4+z,2,y+3+z);d(2,y+6+z,rose[3]);gemFlame(fire,26,18-z,z);break
 }
 case 12:{ // 창백한 종
   const x=16+z;
   both(s=>{vein(opal,13,9,7,13,7+s*j,21,5+s*j,23);d(5+s*j,24,tide[4]);l(gold[2],10,12,8,10,9,6,11,5)});
   shell(tide,16,7,4,4);r(15,5,3,4,tide[1]);d(15,4,H);
   poly(opal[1],x-10,21,11,12,14,8,18,8,21,12,x+10,21);
   poly(opal[3],x-8,20,12,12,15,9,17,9,x+3,19);
   l(opal[5],x-6,18,13,13,14,11);r(12,10,8,1,gold[3]);
   oval(opal[1],x,21,10,3);oval(tide[1],x,21,8,2);oval(night[0],x,22,7,1);
   l(gold[4],x-9,20,x-4,19,x+4,19,x+9,20);
   eyes(tide,x-4,15,1+b);eyes(tide,x+1,15,1+b);
   l(gold[2],x,21,x+j*2,25);gem(violet,x+j*2,25);d(x-8,21,H);d(x-6,21,tide[4]);d(x-3,21,tide[3]);break
 }
 case 13:{ // 유물좀벌레
   for(let k=-1;k<2;k++)vein(gold,20,16,24,12+k*3+j,26+k,7+z+3*k);
   for(let k=2;k>=0;k--){
     const x=12+k*4,y=21-k*3+z*(k-1);
     legs(gold,x,y,x+5,y+1,x+6-k,y+4);shell(tide,x,y,6-k,5-k);
     l(gold[3],x-2,y-2,x+1,y-1,x+3,y+2);d(x,y-1,H)
   }
   shell(gold,15,13,5,5);gem(violet,15,13,3);
   vein(gold,10,21,6,16,3,15+j);vein(gold,11,20,9,13,5,11-j);
   shell(iron,10,22,5,4);eyes(tide,7,22,1+b);d(13,22,tide[3]);l(bone[4],6,24,6,26,8,25);l(bone[3],11,25,10,27);break
 }
 case 14:{ // 장막거미
   both(s=>{
    legs(violet,13,17,8,6+s*z,5,14+s*z);legs(iron,11,17,6,11-s*z,2,20);
    legs(iron,12,18,6,17+s*j,4,25-s*z);legs(violet,13,21,8+s*z,22,7+s*z,26)
   });
   shell(violet,16,13,6,7);gem(wine,16,11,3);
   poly(night[0],11,13,20,13,22,25,17,23,16,26,12,23,9,25);
   both(()=>{
     l(night[3],15,13,11,15,10,22-z,13,20);l(violet[2],11,24,13,22,15,24);
     l(gold[3],10,16,14,14,15,14);d(10,17,gold[5]);eyes(rose,12,18,1+b);d(12,20,rose[3])
   });
   gem(gold,16,15);r(15,23,2,3,violet[3]);d(16,26,gold[5]);break
 }
 case 15:{ // 황혼까마귀
   const q=3*z;
   l(gold[2],13,21,11+j,24,9,25);l(gold[2],16,22,16,26,14,27);
   poly(night[1],14,16,28,9+q,25,15+q,20,18,28,24,24,26,16,22);
   l(wine[3],17,20,25,23,27,23);l(night[3],18,17,24,13+q);
   shell(night,15,18,7,6);
   poly(night[1],14,17,18,11+q,24,5+q,28,4+q,25,9+q,28,8+q,25,14+q,17,20);
   l(night[4],15,16,19,11+q,26,5+q);l(wine[3],18,17,24,13+q,27,9+q);l(night[3],19,15,25,10+q);
   shell(night,11,12+b,6,5);poly(gold[1],8,13+b,3,13,2,17+b,5,15+b,9,15+b);l(gold[4],2,16,4,13,8,13);
   eyes(rose,8,12+b,1+b);l(night[2],10,8,15,4+j,14,8);l(wine[3],11,16,12,19,16,19);gem(gold,12,20);
   break
 }
 case 16:{ // 빈 갑옷
   both(s=>{boot(iron,10,22,s*z);shell(iron,7,19+z*s,4,4);r(5,22+s*z,4,3,iron[1]);d(6,22+s*z,opal[4])});
   shell(iron,16,20,7,6);both(()=>{l(gold[3],11,20,15,22,15,24);d(12,22,iron[4])});
   poly(wine[1],14,9,12,4,16,2,22+z,3,23+z,6,21+z,5,19,8);
   l(rose[3],15,6,16,3,21+z,4);d(17,2,rose[4]);
   shell(iron,16,13+b,7,6);r(10,12+b,12,3,night[0]);
   r(12,13+b,8,1,tide[1]);d(14,13+b,H);d(17,13+b,H);
   r(15,9+b,2,9,iron[2]);r(15,10+b,1,7,iron[4]);
   both(()=>{r(11,15+b,3,2,iron[2]);d(12,16+b,K);l(gold[3],5,19,9,17);d(8,17,gold[5])});
   gem(tide,16,20);d(20+j,4,rose[4]);break
 }
 case 17:{ // 일식화
   both(s=>{
    vein(green,15,21,12,25,7+s*z,26);twig(violet,14,25,s*j);twig(green,11,23,-s*j)
   });
   r(14,17,4,8,green[1]);r(15,21,1,5,green[3]);
   for(let k=0;k<12;k++){
    const angle=k*Math.PI/6+z*.06,rx=Math.cos(angle),ry=Math.sin(angle);
    const len=10+(k%2?j:-j)+b;
    const x=16+Math.round(rx*len),y=13+Math.round(ry*len);
    const u=16+Math.round(rx*7),v=13+Math.round(ry*7);
    poly(k%2?wine[3]:gold[3],16,13,u-Math.round(ry*2),v+Math.round(rx*2),x,y,u+Math.round(ry*2),v-Math.round(rx*2));d(x,y,gold[5]);
    l(k%2?rose[4]:gold[5],u,v,x,y)
   }
   oval(gold[1],16,13,7);oval(gold[4],16,13,6);oval(wine[0],16,13,5);
   oval(night[0],15,12,4);l(night[1],12,13,13,15,16,16,18,15);d(14,10,night[3]);l(gold[5],13,18,16,19,19,18,21,15);
   r(13,13,7,1,rose[1]);gem(rose,16,13,2+b);break
 }
 case 18:{ // 초혼등가오리
   const q=2*z;
   vein(tide,15,16,15,9,18+j,7,19+j,4,16+j,2);
   both(()=>{
    poly(tide[1],16,13,12,11,7,11+q,2,7+q,5,17-q,12,20,15,21);
    poly(tide[3],14,14,11,12,6,12+q,3,9+q,6,15-q,11,17);
    l(tide[5],14,14,8,11+q,3,9+q);l(night[2],5,15-q,10,17,13,16);
    d(8,14,tide[5]);d(10,15,tide[5]);
    l(gold[2],6,17-q,6,20-q);gem(gold,6,21-q)
   });
   shell(tide,16,16,5,6);r(11,15,10,3,night[0]);both(()=>{eyes(gold,12,16,1+b);vein(tide,13,19,11,21+j,9,20+j)});
   r(15,20,2,7,gold[2]);shell(gold,16,24,3,3);r(15,23,2,3,gold[5]);d(16,24,H);break
 }
 case 19:{ // 가시석룡
   boot(iron,10,23,z);boot(ash,20,23,-z);
   vein(ash,22,21,26,19,28,14+j);d(28,13+j,violet[4]);
   for(let k=0;k<4;k++){
    const x=10+4*k,y=8+(k===1?0:2)+j+(k===3?2:0);
    poly(night[1],x-3,15,x+1,y-3,x+3,16);l(violet[3],x-2,14,x+1,y-3,x+1,y+2);d(x+1,y-3,opal[5])
   }
   shell(ash,17,18,8,6);
   both(s=>{shell(iron,9,22+s*z,4,3);r(7,25,5,2,iron[1]);for(let x of [7,9,11])r(x,26,1,2,bone[4])});
   l(iron[1],16,14,19,17,23,16);l(ash[4],17,16,19,18,22,17);d(20,14,opal[5]);
   shell(iron,10,16+b,6,5);poly(ash[2],5,15,4,15+b,2,20+b,10,21+b,12,18+b);
   l(ash[4],3,17+b,6,15+b,9,15+b);l(K,3,20+b,8,20+b,10,19+b);
   l(bone[3],12,12+b,17,9+b,14,14+b);d(4,18+b,K);eyes(violet,8,16+b,1+b);d(7,21+b,bone[4]);break
 }
 }
 finishBody(c,a,'#191426')
 };
})();

// Only the chosen designs ship. Indices are zero-based.
const DropDesigns=Object.freeze({coin:'별각 금화',heart:'이슬 심장',shard:'빛의 파편',relic:'봉인의 화관',well:'돌샘'});
const drawDrop=(c,kind,i=0,phase=0)=>{
 const {dot,box,shape,spark}=toolkit(c);
 const f=phase&3, step=[0,1,2,1][f];
 const p={
  '#':'#211522',K:'#463045',k:'#73576b',s:'#ab8c94',S:'#dec5bb',W:'#ffffef',
  a:'#60312a',b:'#9c5129',d:'#d28430',e:'#ffbd46',g:'#ffe183',h:'#fff4bd',
  r:'#721c40',u:'#b1254c',v:'#ec405c',w:'#ff7974',x:'#ffb3a4',y:'#ffe2ce',
  j:'#322455',l:'#5852a4',m:'#9b82ee',n:'#dfa3ff',o:'#ffe2fd',
  D:'#17353f',E:'#1a6564',F:'#29aba0',G:'#62e4c0',H:'#c7ffda',
  B:'#265782',C:'#258dbe',A:'#4dcfeb',I:'#a7f8ff',J:'#eaffff'
 };
 const art=(x,y,rows,flip=false)=>shape(x,y,rows.split('/'),p,flip);
 const twins=(x,y,rows)=>{art(x,y,rows);art(23-x,y,rows,true)};
 const shine=(x,y,col='h')=>{
  if(f===1)dot(x,y,p.W);
  if(f===3)dot(x+1,y,p[col]);
  if(step===2)spark(x,y,1,p[col],p.W,1);
 };
 const pulse=(x,y,colors)=>dot(x,y,p[colors[f]]);
 if(kind==='coin'){
   art(1,1,
    '....######/..##gWWhgg##/.#gWgeeeeggg#/.#hgdbbbbdge#/#hgdddegedbdg#/#geddeghgebde#/#gebdghWhgdbe#/#gebdeghgebdg#/#egbddggebdeg#/.#ggdbbbbdeg#/.#beghggghgb#/..#bddeeedb#/...##bbbb##/.....####');
   shine(4,3);pulse(8,7,'hWWh');
 }else if(kind==='heart'){
   art(1,2,
    '..####..####/.#xwwx##xwwx#/#xWyxvwxxwvwv#/#wWwwvwvvvuvv#/#wxwvvvvvvvvu#/#wvvvvvvvvvur#/.#vvvvvvvuuw#/..#uvvvvuuw#/...#uvvuuw#/....#uuuw#/.....#ur#/......##');
   shine(4,4,'y');pulse(10,3,'xyWy');
 }else if(kind==='shard'){
   art(0,0,
    '.......#/......#I#/......#J#/.....#IJA#/.....#IJAB#/....#IWWJA#/..##IJWWJIA##/#IJIJWWWWWJIAB#/.###AIWWJIAB##/....#AJWIA#/.....#AJIB#/.....#AJA#/......#I#/......#A#/.......#');
   shine(3,3,'I');shine(12,11,'A');pulse(7,7,'IWWJ');
 }
 else if(kind==='relic'){
   twins(1,4,'..##/.#he#/.#gd#.....#/.#ed#....#h/.#eb#...#hg/.#ga#..#edb/.#ga#.#gdb#/.#eg##gd#/..#gdgh#/..#dbdb##/..#gedeggg/...#hebdege/...#daxaggg/...#dbvbdab/..#ebarabbg/..#hggggeee/...##ddbbba/.....######');
   twins(4,1,'......##/.....#yx/.##..#xw/.#y##xvv/.#wxvuvr/..#wurrw/##xvvrvx/#yxwurwx/.#wwvurg/..#ruvgh/...##uge/.....##a');
   art(8,14,'...##/..#he#/.#ghgd#/#heggeb#/.#dgdb#/..#bd#/...##');
   shine(3,6);shine(11,16);pulse(10,7,'xyWy');
 }else if(kind==='well'){
  const heart=(x,y)=>art(x,y,'.##..##/#xw##ww#/#Wwvvvu#/#wvvvvu#/.#vvvu#/..#uu#/...##');
  const pool=()=>{
   twins(1,13,'......#####/...###SIISS/..#sskkkBBB/.#SKKBBCAAI/#SKBAIJJJJI/#SSIIACCCAA/#kSSSSSSSSS/#KkkkKskkkk/.#KKK#kKKKK/..#########');
   box(15-step,17,3,1,p.W);box(6+step,18,3,1,p.I);
  };
  const flow=(x,y,length,flip=false)=>{
   for(let j=0;j<length;j++){
    const a=(j+f)%4;
    for(let k=0;k<3;k++)dot(x+(flip?-k:k),y+j,p[['AII','CJA','ACI','CIA'][a][k]]);
   }
  };
   pool();
   twins(3,7,'....#####/..##SsSSS/.#SkkKkkK/#SIJAAAAA/#kSJIIIII/.#kSSSSSS/..#KKkkkK/...###SsK/.....#skK/.....#skK/....#SKsk');
   flow(4,11,7);flow(19,11,7,true);
   art(2,16,'I..I../.JACII/..IIJAA');
   art(21,16,'I..I../.JACII/..IIJAA',true);
   heart(8,1);
   shine(5,14,'I');shine(18,11,'I');pulse(12,7,'wxyw');
 }
};
const cache=new Map();
function cel(key,w,draw){
 if(cache.has(key))return cache.get(key);
 const el=document.createElement('canvas');el.width=el.height=w;
 const ctx=el.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;draw(ctx);
 cache.set(key,el);return el
}
function monster(id,phase,attack){
 const k=Math.floor(id/20),fn=[SunMob,WaterMob,DeepMob][k];
 return cel('m'+id+'-'+(phase&3)+'-'+Number(!!attack),32,c=>fn(c,id%20,phase&3,!!attack))
}
function drop(kind,i,phase){
 if(i!==defaults[kind])return;
 return cel(kind+i+'-'+(phase&3),kind==='relic'||kind==='well'?24:16,c=>drawDrop(c,kind,i,phase&3))
}
const defaults=Object.freeze({coin:0,heart:0,shard:0,relic:4,well:0});
return {monster,drop,designs:DropDesigns,defaults};
})();
