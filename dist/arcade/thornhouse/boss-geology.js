'use strict';
// Faults are built in room coordinates. Each loose flagstone keeps the actual
// floor painting from beneath it, including courtyard inlays and water channels.
const ThornBossGeology=(()=>{
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const point=(x,y)=>[Math.round(x),Math.round(y)];
  const shifted=(p,x,y)=>point(p[0]+x,p[1]+y);
  const between=(a,b,t)=>point(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
  const beds=new WeakMap(),layers=new WeakMap(),floorPixels=new WeakMap(),colors=new Map();
  const basalt={deep:'#10121c',shadow:'#35333f',ground:'#585360',cut:'#877881',face:'#514854',band:'#70636d',light:'#b4a097',vein:'#ae846f',heart:'#d8b58e'};
  const warm={...basalt,deep:'#20131c',shadow:'#402b36',face:'#663e43',band:'#8f5750',vein:'#ea854e',heart:'#ffe59a'};
  const flooded={...basalt,deep:'#0d1c28',shadow:'#293a47',face:'#405363',band:'#66727a',vein:'#62aead',heart:'#c3f2d9'};
  const rooted={...basalt,deep:'#171522',shadow:'#41353c',face:'#604a48',band:'#826958',vein:'#a78350',heart:'#e0c07e'};
  const crystal={...basalt,deep:'#171424',shadow:'#373247',face:'#504961',band:'#716783',vein:'#9d98cb',heart:'#e4deff'};
  function mineral(s){
    switch(s?.motion){
      case 'cinder':case 'lava':case 'lantern':return warm;
      case 'tide':return flooded;
      case 'wood':case 'petal':return rooted;
      case 'spark':case 'shard':case 'orbit':return crystal;
      default:return basalt;
    }
  }
  // All silhouettes, contour pixels and texture patches land on the world's 1px grid.
  function solid(c,vertices,color){
    let lo=Infinity,hi=-Infinity;
    for(const v of vertices){lo=Math.min(lo,v[1]);hi=Math.max(hi,v[1])}
    c.fillStyle=color;
    for(let y=Math.round(lo);y<Math.round(hi);y++){
      const intersections=[];
      for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
        const a=vertices[j],b=vertices[i],scan=y+.5;
        if((a[1]<=scan&&b[1]>scan)||(b[1]<=scan&&a[1]>scan))
          intersections.push(a[0]+(scan-a[1])*(b[0]-a[0])/(b[1]-a[1]));
      }
      intersections.sort((a,b)=>a-b);
      for(let i=0;i+1<intersections.length;i+=2){
        const x=Math.ceil(intersections[i]-.5),end=Math.ceil(intersections[i+1]-.5);
        if(end>x)c.fillRect(x,y,end-x,1);
      }
    }
  }
  function edge(c,a,b,color){
    let x=a[0],y=a[1];const dx=Math.abs(b[0]-x),dy=Math.abs(b[1]-y),sx=x<b[0]?1:-1,sy=y<b[1]?1:-1;
    let err=dx-dy;c.fillStyle=color;
    for(;;){
      c.fillRect(x,y,1,1);if(x===b[0]&&y===b[1])break;
      const d=err*2;if(d>-dy){err-=dy;x+=sx}if(d<dx){err+=dx;y+=sy}
    }
  }
  function tilePaint(c,bg,p){
    if(!bg)return p.ground;
    let sampled=floorPixels.get(bg);
    if(!sampled){
      const rgba=bg.getContext('2d').getImageData(0,0,bg.width,bg.height);
      sampled={pixels:new Uint32Array(rgba.data.buffer),width:bg.width,height:bg.height};floorPixels.set(bg,sampled);
    }
    return sampled;
  }
  // A cel can contain hundreds of single-pixel strata and grit clusters. Rasterise
  // directly once at native resolution instead of issuing individual GPU draws.
  class RockCel{
    constructor(x,y,w,h){
      this.img=document.createElement('canvas');this.img.width=w;this.img.height=h;
      this.context=this.img.getContext('2d');this.rgba=this.context.createImageData(w,h);
      this.pixels=new Uint32Array(this.rgba.data.buffer);this.width=w;this.height=h;
      this.x=x;this.y=y;this.dx=0;this.dy=0;this.globalAlpha=1;this.stack=[];
    }
    save(){this.stack.push([this.dx,this.dy,this.globalAlpha])}
    restore(){[this.dx,this.dy,this.globalAlpha]=this.stack.pop()}
    translate(x,y){this.dx+=x;this.dy+=y}
    set fillStyle(color){
      if(typeof color!=='string'){this.tile=color;return}
      this.tile=null;
      let ink=colors.get(color);
      if(ink===undefined){
        const rgb=parseInt(color.slice(1,7),16),alpha=color.length===9?parseInt(color.slice(7),16):255;
        ink=((rgb>>16)|rgb&0xff00|(rgb&255)<<16|alpha<<24)>>>0;colors.set(color,ink);
      }
      this.ink=ink;
    }
    fillRect(px,py,w,h){
      const x=Math.round(px+this.dx-this.x),y=Math.round(py+this.dy-this.y);
      const left=Math.max(0,x),right=Math.min(this.width,x+w),top=Math.max(0,y),bottom=Math.min(this.height,y+h);
      if(right<=left||bottom<=top)return;
      const pixels=this.pixels,tile=this.tile,color=this.ink;
      if(tile){
        for(let row=top;row<bottom;row++){
          const sy=row+this.y-this.dy;
          if(sy<0||sy>=tile.height)continue;
          const l=Math.max(left,this.dx-this.x),r=Math.min(right,this.dx-this.x+tile.width);
          if(r<=l)continue;
          const i=sy*tile.width+l+this.x-this.dx;
          pixels.set(tile.pixels.subarray(i,i+r-l),row*this.width+l);
        }
        return;
      }
      const a=Math.round((color>>>24)*this.globalAlpha);
      for(let row=top;row<bottom;row++){
        const end=row*this.width+right;
        let i=row*this.width+left;
        if(a===255){pixels.fill(color,i,end);continue}
        for(;i<end;i++){
          const under=pixels[i],oldAlpha=under>>>24;
          if(!oldAlpha){pixels[i]=(color&0xffffff)|(a<<24);continue}
          const alpha=a+Math.round(oldAlpha*(255-a)/255),weight=a/(alpha||1),inv=1-weight;
          pixels[i]=(alpha<<24)|(Math.round((color>>>16&255)*weight+(under>>>16&255)*inv)<<16)|
            (Math.round((color>>>8&255)*weight+(under>>>8&255)*inv)<<8)|Math.round((color&255)*weight+(under&255)*inv);
        }
      }
    }
    flush(){this.context.putImageData(this.rgba,0,0)}
  }
  function random(seed){
    return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  }
  function rockSeed(h){
    return (Math.imul(Math.round(h.x*13+h.y*47),48271)^Math.imul(Math.round((h.x2||0)*71+(h.y2||0)*73),32957)^((h.owner||0)*199))>>>0;
  }
  function getFault(h){
    let data=beds.get(h);if(data)return data;
    const dx=h.x2-h.x,dy=h.y2-h.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
    const rand=random(rockSeed(h)),nodes=[],plates=[],chips=[],width=clamp(h.width||14,7,23);
    const n=Math.max(4,Math.ceil(len/8.5)),world=(d,v)=>point(h.x+ux*d+nx*v,h.y+uy*d+ny*v);
    let wander=0;
    for(let i=0;i<=n;i++){
      const d=i===0?0:i===n?len:(i-.34+.68*rand())*len/n;
      const taper=Math.max(0,Math.sin(Math.PI*d/len))**.48;
      wander=clamp(wander*.4+(rand()-.5)*width*.67,-width*.34,width*.34);
      const off=wander*taper,aperture=(.31+rand()*.36)*width*taper;
      nodes.push({d,mid:world(d,off),off,aperture,taper});
    }
    // Irregular pentagons share edges in the undisturbed state. Their torn
    // outer corners terminate in short tributaries rather than parallel outlines.
    for(const sign of [-1,1])for(let i=0;i<n;){
      const end=Math.min(n,i+1+(rand()>.48?1:0)),a=nodes[i],b=nodes[end];
      const betweenNodes=nodes.slice(i,end+1);
      const tip=world(a.d+(b.d-a.d)*(.25+.48*rand()),(a.off+b.off)/2+sign*(6+rand()*8)*Math.max(.3,a.taper));
      const outerEnd=world(b.d-1,b.off+sign*(3+rand()*4)*b.taper);
      const outerStart=world(a.d+1,a.off+sign*(3+rand()*4)*a.taper);
      const pts=[...betweenNodes.map(q=>q.mid),outerEnd,tip,outerStart];
      const center=betweenNodes[Math.floor(betweenNodes.length/2)];
      plates.push({pts,lip:betweenNodes,outerEnd,tip,outerStart,sign,
        opening:betweenNodes.reduce((sum,q)=>sum+q.aperture,0)/betweenNodes.length,dist:(a.d+b.d)/(2*len),mass:(.48+rand()*.59)*Math.max(.24,center.taper),tone:rand()});
      if(i!==0&&rand()>.3){
        const origin=between(a.mid,tip,.37),speed=.62+rand()*.75;
        chips.push({origin,dx:(nx*sign*12+ux*(rand()-.5)*13)*speed,dy:(ny*sign*10+uy*(rand()-.5)*11)*speed,
          lift:8+rand()*15,dist:a.d/len,size:1+Math.floor(rand()**1.45*4),dust:rand()>.37,side:rand()>.5?1:-1,jitter:rand()});
      }
      i=end;
    }
    plates.sort((a,b)=>a.tip[1]-b.tip[1]);
    data={nodes,plates,chips,len,nx,ny,width};
    beds.set(h,data);return data;
  }
  function bounds(h){
    const pad=32;
    return [Math.floor(Math.min(h.x,h.x2??h.x)-pad),Math.floor(Math.min(h.y,h.y2??h.y)-pad),
      Math.ceil(Math.abs((h.x2??h.x)-h.x)+pad*2+1),Math.ceil(Math.abs((h.y2??h.y)-h.y)+pad*2+1)];
  }
  // Redraw only when an animation cel changes. A settled fracture is a single blit.
  function cel(c,key,frame,draw){
    let cache=layers.get(key);
    if(!cache){cache=new RockCel(...bounds(key));layers.set(key,cache)}
    if(cache.frame!==frame){cache.pixels.fill(0);draw(cache);cache.flush();cache.frame=frame}
    c.drawImage(cache.img,cache.x,cache.y);
  }
  function paintVein(c,a,b,p,amount,richness){
    if(amount<.23||richness<.42)return;
    const v=between(a,b,.25),w=between(a,b,.67);
    edge(c,v,w,p.vein);
    if(amount>.64&&richness>.62){c.fillStyle=p.heart;c.fillRect(w[0]-1,w[1],2,1)}
    if(p===rooted){const tip=shifted(w,3,-3);edge(c,w,tip,p.band);c.fillStyle=p.light;c.fillRect(tip[0],tip[1],1,1)}
    if(p===crystal&&amount>.75&&richness>.7){
      solid(c,[v,shifted(v,2,-3),shifted(v,2,0)],p.vein);c.fillStyle=p.heart;c.fillRect(v[0]+2,v[1]-3,1,1);
    }
  }
  function gravel(c,x,y,size,p,flip){
    const k=size;
    solid(c,[point(x-k*1.4,y),point(x-k*.5,y-k),point(x+k*.8,y-k*.6),point(x+k,y),point(x,y+k*.7)],p.shadow);
    solid(c,[point(x-k,y-.4),point(x-k*.45,y-k),point(x+k*.7,y-k*.6),point(x,y)],p.cut);
    c.fillStyle=p.light;c.fillRect(Math.round(x-k*.6),Math.round(y-k),Math.max(1,k-1),1);
    if(k>=2){c.fillStyle=p.band;c.fillRect(Math.round(x+flip),Math.round(y),1,1)}
  }
  // Small hand-pixelled clouds; highlights sit on rolling upper lobes and the
  // underside fractures into isolated clusters before evaporating.
  const dustCels=[
    ['    aa   ','  aabbba ',' abbcccba','abbcddcba',' abbccbaa','  aabbaa '],
    ['    aa     ','  aabbbaa  ',' aabbccbaaa','abbcccdbcba','abccdcccbaa',' aabbbccaa ','   aabba   '],
    ['    aa     ','   abba  a ',' aabbcbaabba','abbcccbaaaba','  abbcbaa   ','   abba   aa',' a        a '],
    ['    ab    ','   aba   a',' aa   a  a','  a       ','       aa ']
  ];
  function dust(c,x,y,t,p,side){
    const frame=clamp(Math.floor(t*4),0,3),rows=dustCels[frame];
    const inks={a:p.shadow,b:p.band,c:p.cut,d:p.light};
    for(let row=0;row<rows.length;row++)for(let col=0;col<rows[row].length;col++){
      const ink=inks[rows[row][col]];if(!ink)continue;
      c.fillStyle=ink;c.fillRect(Math.round(x)+(col-5)*side,Math.round(y)+row-4,1,1);
    }
  }
  function breakFloor(c,f,data,p,age,bg,still){
    const {nodes,plates,chips,nx,ny}=data;
    const live=f.duration??.33,force=still?.72:Math.max(0,1-age/live);
    const phase=d=>still?.65:.09+.91*clamp((age-d*.115)/.105);
    const aperture=d=>{
      const open=phase(d);
      const settle=still?(age<live?1:.19):1-.84*clamp((age-live)/.42);
      return open*settle;
    };
    const edges=[-1,1].map(sign=>nodes.map(q=>{
      const k=aperture(q.d/data.len);return shifted(q.mid,nx*sign*q.aperture*k,ny*sign*q.aperture*k);
    }));
    // A broken near wall occludes the lower part of the far wall. Narrow
    // shelves of underbed run down that wall into the black recess.
    for(const q of plates){
      const k=aperture(q.dist);
      if(k<.15)continue;
      const seam=q.lip[0].mid,elbow=between(q.tip,q.outerStart,.24);
      solid(c,[seam,q.tip,elbow,between(q.outerStart,seam,.23)],p.shadow);
      if(q.tone>.60){
        const tip=shifted(q.tip,Math.round(nx*q.sign*8),Math.round(ny*q.sign*8));
        const kink=between(q.tip,tip,.65),fork=shifted(kink,Math.round(-ny*3),Math.round(nx*3));
        edge(c,q.tip,fork,p.shadow);edge(c,fork,tip,p.shadow);
      }
    }
    solid(c,[...edges[0],...edges[1].slice().reverse()],p.deep);
    for(let i=0;i<nodes.length-1;i++){
      const u=aperture(nodes[i].d/data.len),a=edges[0][i],b=edges[0][i+1],d=edges[1][i],e=edges[1][i+1];
      if(u<.15){edge(c,nodes[i].mid,nodes[i+1].mid,p.shadow);continue}
      const far=a[1]+b[1]<d[1]+e[1]?[a,b,d,e]:[d,e,a,b];
      const [l,r,L,R]=far;
      const l1=between(l,L,.18),r1=between(r,R,.29),l2=between(l,L,.41),r2=between(r,R,.35);
      solid(c,[l,r,r2,l2],p.shadow);solid(c,[l,r,r1,l1],p.face);
      if(i%3!==1)edge(c,l1,between(l1,r1,.65),p.band);
      if(i%3===2)edge(c,between(l,r,.55),r2,p.deep);
      if(p===rooted&&i%5===1&&u>.3){
        const root=between(l,L,.26),elbow=between(l,R,.58),tip=between(l,R,.85);
        edge(c,root,elbow,p.face);edge(c,shifted(root,0,-1),elbow,p.cut);
        edge(c,elbow,tip,p.band);edge(c,elbow,shifted(elbow,1,3),p.shadow);
      }
      paintVein(c,between(l,L,.72),between(r,R,.72),p,force*u,Math.abs(Math.sin(i*29.8+data.len)));
    }
    const floorInk=tilePaint(c,bg,p);
    for(const plate of plates){
      const k=aperture(plate.dist),bounce=still?0:Math.sin(Math.PI*clamp((age-plate.dist*.115)/.40));
      const slip=k*(plate.opening+plate.mass*2.3),z=plate.mass*(k*2+bounce*5.5);
      const sx=Math.round(nx*plate.sign*slip),sy=Math.round(ny*plate.sign*slip-z);
      if(!sx&&!sy)continue;
      // Offset the world texture with its slab so a tile joint visibly moves as well.
      c.save();c.translate(sx,sy);
      solid(c,plate.pts,floorInk);
      solid(c,plate.pts,plate.tone>.4?'#b2a09830':'#65647124');
      const lip=plate.lip.map(q=>q.mid);
      // A loose slab has a polished top and a freshly spalled outer edge.
      const v=between(plate.lip[0].mid,plate.outerStart,.65),w=between(plate.tip,plate.outerEnd,.48);
      solid(c,[v,plate.tip,w,between(w,v,.22)],plate.tone>.5?'#baaca427':'#282d4a24');
      if(plate.tone>.62)edge(c,between(plate.tip,w,.27),between(plate.tip,w,.48),'#938892');
      for(let i=1;i<lip.length;i++){
        const a=lip[i-1],b=lip[i],A=shifted(a,-sx*.43,z),B=shifted(b,-sx*.43,z);
        if(plate.sign*ny<.12){
          solid(c,[a,b,B,A],p.shadow);solid(c,[a,b,between(b,B,.6),between(a,A,.44)],p.face);
          if(z>=3)edge(c,between(a,A,.53),between(b,B,.43),p.band);
        }
        edge(c,a,b,plate.sign*ny>.4?p.shadow:p.cut);
        if(z>1&&plate.tone>.50)edge(c,between(a,b,.17),between(a,b,.43),p.light);
      }
      const toe=plate.pts[0],spur=between(plate.tip,plate.outerStart,.45);
      edge(c,plate.tip,spur,p.shadow);
      if(plate.tone>.58&&k>.35){
        const fault=between(plate.tip,toe,.61),back=between(fault,plate.outerStart,.37);
        edge(c,between(plate.tip,toe,.24),fault,p.face);edge(c,fault,back,p.shadow);
      }
      c.restore();
    }
    for(const chip of chips){
      const t=clamp((age-chip.dist*.115)/(.38+chip.jitter*.2));
      if(t<=0&&!still)continue;
      const fwd=still?.95:Math.min(1,t*1.2),x=chip.origin[0]+fwd*chip.dx,y=chip.origin[1]+fwd*chip.dy;
      const z=still?0:4*t*(1-t)*chip.lift;
      if(z>2){c.fillStyle='#201c2890';c.fillRect(Math.round(x-2),Math.round(y+1),chip.size+2,1)}
      gravel(c,x,y-z,chip.size,p,chip.side);
      const mist=clamp((age-chip.dist*.115-.05)/(.51+chip.jitter*.16));
      if(!still&&chip.dust&&mist>0&&mist<1){
        c.save();c.globalAlpha=.70*(1-mist);
        dust(c,chip.origin[0]+chip.dx*mist*.75,chip.origin[1]+chip.dy*mist*.45-mist*11,mist,p,chip.side);
        c.restore();
      }
    }
  }
  function fissure(c,f,t,still,bg){
    const age=Math.max(0,t-f.at),data=getFault(f),p=mineral(ThornBossEffects.style(f.design));
    c.save();c.globalAlpha*=Math.min(1,(2.6-age)*1.8);
    const fresh=age<(f.duration??.33);
    const frame=still?(fresh?'stillOpen':'stillSpent'):Math.min(17,Math.floor(age*20));
    cel(c,f,frame,ctx=>breakFloor(ctx,f,data,p,still?(fresh?.18:.85):frame/20,bg,still));
    c.restore();
  }
  function warn(c,h,s,t,still){
    const p=mineral(s),progress=still?.64:clamp(t);
    if(h.terrain==='lift'){
      for(const [x,y,dx,dy] of [[-6,4,-1,0],[4,2,1,1],[0,-5,0,-1]]){
        const d=3+(still?2:Math.floor(progress*3)),a=point(h.x+x,h.y+y),b=shifted(a,dx*d,dy*d);
        edge(c,a,b,p.shadow);edge(c,b,shifted(b,dx+d%2,dy-2),p.cut);
        if(progress>.5){c.fillStyle=p.light;c.fillRect(b[0],b[1]-1,1,1)}
      }
      return;
    }
    const data=getFault(h),{nodes,plates}=data;
    const end=Math.max(2,Math.min(nodes.length,Math.ceil((.54+progress*.46)*nodes.length)));
    for(let i=1;i<end;i++){
      const a=nodes[i-1].mid,b=nodes[i].mid;
      edge(c,a,b,p.deep);
      if(i%3!==0)edge(c,shifted(a,0,-1),shifted(between(a,b,.6),0,-1),p.band);
      if(progress>.72&&i%3===1)edge(c,between(a,b,.24),between(a,b,.4),p.light);
    }
    for(let j=0;j<plates.length;j+=2){
      const q=plates[j];if(q.dist>progress+.2)continue;
      edge(c,q.lip[0].mid,between(q.lip[0].mid,q.tip,.46),p.shadow);
    }
  }
  function liftImpact(c,h,s,t,still){
    const p=mineral(s),reach=h.r*.77;
    for(let i=0;i<7;i++){
      const angle=i*2.41+rockSeed(h)%11,travel=reach*(.45+.52*t);
      const x=h.x+Math.cos(angle)*travel,y=h.y+Math.sin(angle)*travel*.75;
      gravel(c,x,still?y:y-3*Math.sin(t*Math.PI),1+(i%2),p,i%2?1:-1);
    }
  }
  // The raised block is a triplet of sheared flagstones. The original tile
  // surface rises on their upper faces; chipped granite and veins are visible below.
  const escarpment=[
    {top:[[1,1],[4,-4],[12,-6],[16,-3],[12,1],[6,4]],height:9,side:0},
    {top:[[7,0],[10,-5],[17,-6],[22,-2],[18,2],[12,3]],height:15,side:1},
    {top:[[13,6],[16,1],[22,0],[24,4],[20,7],[15,8]],height:7,side:2}
  ];
  function inclusion(c,x,y,k,p,side){
    const at=(a,b)=>point(x+a*side,y+b*k);
    const facet=(coordinates,ink)=>solid(c,coordinates.map(([a,b])=>at(a,b)),ink);
    if(p===rooted){
      // An uprooted section of heartwood, with a split end, an elbow and ringed bark.
      facet([[-8,4],[-6,0],[-3,-1],[-1,-7],[-6,-13],[-7,-16],[-4,-15],[-1,-12],[0,-18],
        [2,-19],[3,-12],[6,-15],[5,-9],[2,-7],[2,-2],[5,1],[3,4]],'#302a34');
      facet([[-7,3],[-3,-1],[0,-7],[-4,-13],[0,-10],[1,-16],[2,-10],[4,-11],[1,-6],[1,-1]],'#885d42');
      edge(c,at(-5,2),at(-1,-1),'#c5a176');edge(c,at(0,-8),at(-3,-12),'#d1b589');
      edge(c,at(1,-13),at(1,-16),'#caab7f');edge(c,at(-2,1),at(3,2),'#695046');
    }else if(p===crystal){
      for(const [ox,oy,h,w] of [[-5,0,6,2],[0,1,11,3],[4,3,5,2]]){
        facet([[ox-w,oy],[ox-w,oy-h*.65],[ox+1,oy-h],[ox+w,oy-h*.55],[ox+w,oy-1],[ox,oy+2]],'#423c60');
        facet([[ox-w,oy-h*.65],[ox+1,oy-h],[ox,oy+1],[ox-1,oy]],'#938ab2');
        edge(c,at(ox+1,oy-h),at(ox,oy-h*.48),'#e5e6fa');
      }
    }else if(p===warm){
      facet([[-7,2],[-5,-3],[-3,-2],[0,-6],[3,-4],[2,-1],[6,-1],[7,3],[0,5]],'#352730');
      facet([[-4,0],[0,-4],[2,-3],[-1,1],[3,1],[4,3],[0,2],[-3,3]],'#aa6251');
      edge(c,at(-3,1),at(0,-1),'#f6ae70');edge(c,at(0,2),at(2,2),'#ffce87');
    }else if(p===flooded){
      facet([[-7,-1],[-3,-3],[1,-2],[4,-3],[7,-2],[4,0],[1,1],[-3,0],[-3,3],[-5,2]],'#4b7f83');
      edge(c,at(-4,-2),at(-1,-2),'#a0d8cd');edge(c,at(4,-2),at(6,-2),'#c4e9cf');
      edge(c,at(-4,1),at(-4,5),'#97c7c1');
    }
  }
  function drawShelf(c,b,t,still,bg){
    const p=mineral(b.design&&ThornBossEffects.style(b.design)),age=4.2-(b.until-t),left=b.until-t;
    const rise=still?1:clamp(age/.23),fall=still?1:clamp(left/.35);
    const x=Math.round(b.x),y=Math.round(b.y+7);
    const shadow=[[0,3],[3,-2],[15,-5],[25,-1],[28,7],[17,13],[4,11]].map(([a,d])=>point(x+a,y+d));
    solid(c,shadow,'#201b277a');
    for(const slab of escarpment){
      const amount=still?1:clamp((rise-.09*slab.side)/(1-.09*slab.side))*fall;
      const z=Math.max(1,Math.round(slab.height*(1-(1-amount)**2)));
      const pts=slab.top.map(([a,d])=>point(x+a,y+d));
      const roof=pts.map(q=>shifted(q,0,-z));
      for(let i=2;i<pts.length;i++){
        const j=(i+1)%pts.length,a=roof[i],d=roof[j],A=pts[i],D=pts[j];
        solid(c,[a,d,D,A],i%3===0?p.shadow:p.face);
        const l=between(a,A,.42),r=between(d,D,.29);
        solid(c,[l,r,between(d,D,.49),between(a,A,.61)],i%3===0?p.face:p.band);
        edge(c,between(a,A,.77),between(l,r,.6),p.shadow);
        if(i===3&&z>5)paintVein(c,l,r,p,1,.92);
        edge(c,A,D,p.deep);
      }
      c.save();c.translate(0,-z);solid(c,pts,tilePaint(c,bg,p));solid(c,pts,'#c3afa34c');c.restore();
      solid(c,[roof[0],roof[1],roof[2],between(roof[0],roof[4],.4)],'#c4b9ab39');
      edge(c,roof[0],roof[1],p.cut);edge(c,roof[1],roof[2],p.light);
      edge(c,roof[2],between(roof[2],roof[3],.55),p.cut);
      edge(c,roof[4],roof[5],p.band);const split=between(roof[2],roof[5],.46);
      edge(c,roof[2],split,p.shadow);edge(c,split,shifted(split,2,1),p.face);
    }
    const centralRise=Math.max(.12,Math.min(rise,fall));
    inclusion(c,x+14,y-2-Math.round(15*centralRise),centralRise,p,((b.x+b.y)&1)?1:-1);
    if(!still&&(age<.47||left<.34)){
      const k=age<.47?clamp(age/.47):clamp(1-left/.34);
      c.save();c.globalAlpha=.65*(1-k);
      dust(c,x+5-k*5,y+7-k*5,k,p,-1);dust(c,x+18+k*6,y+9-k*4,k,p,1);c.restore();
    }
  }
  function shelf(c,b,t,still,bg){
    const age=4.2-(b.until-t),left=b.until-t;
    let frame=still?'still':'settled';
    if(!still&&age<.47)frame=Math.floor(age*20);
    else if(!still&&left<.35)frame=100+Math.floor(left*20);
    cel(c,b,frame,ctx=>drawShelf(ctx,b,t,still,bg));
  }
  return {warn,liftImpact,fissure,shelf};
})();
