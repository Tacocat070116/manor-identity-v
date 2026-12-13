'use strict';
// Shapes are sampled at the centres of cells in world space. Only
// their coverage is binary: paint, transparency, lighting and clipping still
// composite through Canvas2D. DOM canvas drawing outside the game is untouched.
const ThornPixels=(()=>{
  const prepared=new WeakSet(),tau=2*Math.PI;
  function point(m,x,y){return [m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]}
  function coordinate(a,b){return a[0]===b[0]&&a[1]===b[1]}

  function silhouette(contours,height,evenOdd=false){
    const mask=new Path2D(),edges=[];
    let top=height,bottom=0;
    for(const points of contours){
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        const a=points[j],b=points[i];if(a[1]===b[1])continue;
        const up=a[1]<b[1],lo=up?a:b,hi=up?b:a;
        const start=Math.ceil(lo[1]-.5),stop=Math.ceil(hi[1]-.5);
        if(stop<=start||stop<=0||start>=height)continue;
        edges.push({start,stop,x:lo[0],y:lo[1],slope:(hi[0]-lo[0])/(hi[1]-lo[1]),wind:up?1:-1});
        top=Math.min(top,start);bottom=Math.max(bottom,stop);
      }
    }
    const cuts=[];
    for(let y=Math.max(0,top);y<Math.min(height,bottom);y++){
      cuts.length=0;
      for(const e of edges)if(y>=e.start&&y<e.stop)cuts.push([e.x+(y+.5-e.y)*e.slope,e.wind]);
      cuts.sort((a,b)=>a[0]-b[0]);
      let winding=0,left=0;
      for(const [x,step] of cuts){
        const old=winding;winding=evenOdd?(winding^1):winding+step;
        if(!old&&winding)left=Math.ceil(x-.5);
        else if(old&&!winding){const w=Math.ceil(x-.5)-left;if(w>0)mask.rect(left,y,w,1)}
      }
    }
    return mask;
  }

  // Bresenham fixes the thickness of a one-dot stroke, even as a weapon turns.
  // Wider strokes stamp a circular brush. Their cell spans share one fill so a
  // transparent stroke never doubles in opacity where two segments meet.
  function segment(mask,a,b,brush){
    let x=Math.floor(a[0]),y=Math.floor(a[1]);
    const x1=Math.floor(b[0]),y1=Math.floor(b[1]);
    const dx=Math.abs(x1-x),sx=x<x1?1:-1,dy=-Math.abs(y1-y),sy=y<y1?1:-1;
    let error=dx+dy;
    if(brush.length===1){
      if(y===y1){mask.rect(Math.min(x,x1),y,dx+1,1);return}
      if(x===x1){mask.rect(x,Math.min(y,y1),1,1-dy);return}
    }
    for(;;){
      for(const [left,row,width] of brush)mask.rect(x+left,y+row,width,1);
      if(x===x1&&y===y1)break;
      const twice=error*2;
      if(twice>=dy){error+=dy;x+=sx}
      if(twice<=dx){error+=dx;y+=sy}
    }
  }
  const brushes=new Map();
  function brushFor(size){
    if(!brushes.has(size)){
      const rows=[],radius=size/2,mid=(size-1)/2,offset=Math.floor(size/2);
      for(let row=0;row<size;row++){
        const half=Math.sqrt(radius*radius-(row-mid)**2);
        const left=Math.max(0,Math.ceil(mid-half)),right=Math.min(size-1,Math.floor(mid+half));
        rows.push([left-offset,row-offset,right-left+1]);
      }
      brushes.set(size,rows);
    }
    return brushes.get(size);
  }
  function outline(contours,width,dash,offset){
    const mask=new Path2D(),brush=brushFor(Math.max(1,Math.round(width)));
    const cycle=dash.reduce((sum,n)=>sum+n,0);
    for(const path of contours){
      let index=0,phase=cycle?((offset%cycle)+cycle)%cycle:0;
      if(cycle)while(phase>=dash[index]){phase-=dash[index];index=(index+1)%dash.length}
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i];
        if(!cycle){segment(mask,a,b,brush);continue}
        const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
        for(let d=0;d<len;){
          const step=Math.min(len-d,dash[index]-phase);
          if(step>0&&index%2===0){
            const end=d+step;
            segment(mask,[a[0]+dx*d/len,a[1]+dy*d/len],[a[0]+dx*end/len,a[1]+dy*end/len],brush);
          }
          d+=step;phase+=step;
          if(phase>=dash[index]){phase=0;index=(index+1)%dash.length}
        }
      }
    }
    return mask;
  }

  // Affine animation (a turning shard, a mime's sleeve) samples a destination
  // cell once. Partly transparent source ink survives without coverage fringes.
  const immutable=new WeakSet(),sourceCels=new WeakMap();
  let reader,stamp,stampData,stampInk;
  function surface(w,h){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    return canvas.getContext('2d',{willReadFrequently:true});
  }
  // A lone painted fleck has its own world-cell position. Transform the backing
  // material, then place the original ink once; a diagonal made of several
  // same-colour texels remains a contour, not a collection of separate marks.
  function isolatedInk(padded,w,h){
    const stride=w+2,colors=new Uint32Array(w*h),marks=[];
    const offsets=[-1,1,-stride,stride,-stride-1,-stride+1,stride-1,stride+1];
    const flagged=new Uint8Array(padded.length);
    // Read the neighbouring art, even when a moving limb is drawn in slices.
    // Detaching accents at a crop boundary must not invent a new highlight.
    for(let y=0;y<h;y++){
      const row=(y+1)*stride+1;
      colors.set(padded.subarray(row,row+w),y*w);
      for(let x=0;x<w;x++){
        const k=row+x,ink=padded[k];if(!ink)continue;
        if(offsets.some(d=>padded[k+d]===ink))continue;
        const alpha=ink>>>24,detached=offsets.every(d=>padded[k+d]===0);
        if(!detached&&!offsets.every(d=>(padded[k+d]>>>24)===alpha))continue;
        // A smoothly painted gradient can have eight distinct neighbours.
        // A repeated backing colour distinguishes a fleck from such paint.
        if(!detached&&!offsets.some((d,i)=>offsets.some((e,j)=>j>i&&padded[k+d]===padded[k+e])))continue;
        flagged[k]=1;marks.push(y*w+x);
      }
    }
    if(!marks.length)return {colors,base:colors,marks};
    const base=colors.slice();
    for(const i of marks){
      const x=i%w+1,y=Math.floor(i/w)+1,k=y*stride+x;
      let material=0,best=0;
      for(const d of offsets){
        if(flagged[k+d])continue;
        const candidate=padded[k+d];
        let votes=0;
        for(const e of offsets)if(!flagged[k+e]&&padded[k+e]===candidate)votes++;
        if(votes>best){material=candidate;best=votes}
      }
      // An eye and a neighbouring rivet can both be one-cell marks. Restore
      // nearby material rather than copying one mark into the other's base.
      if(!best){
        for(let dy=-2;dy<=2&&!best;dy++)for(let dx=-2;dx<=2&&!best;dx++){
          const xx=x+dx,yy=y+dy;
          if(xx<0||xx>=stride||yy<0||yy>=h+2)continue;
          const j=yy*stride+xx;
          if(!flagged[j]&&(padded[j]>>>24)===(colors[i]>>>24)){material=padded[j];best=1}
        }
      }
      base[i]=best?material:colors[i];
    }
    return {colors,base,marks};
  }
  function cel(source,x,y,w,h){
    const cacheable=source.naturalWidth||immutable.has(source);
    let cache,key;
    if(cacheable){
      cache=sourceCels.get(source);
      if(!cache){cache=new Map();sourceCels.set(source,cache)}
      key=[x,y,w,h].join(',');
      if(cache.has(key))return cache.get(key);
    }
    const pw=w+2,ph=h+2;
    if(!reader||reader.canvas.width<pw||reader.canvas.height<ph)reader=surface(Math.max(pw,reader?.canvas.width||0),Math.max(ph,reader?.canvas.height||0));
    reader.clearRect(0,0,pw,ph);reader.drawImage(source,x-1,y-1,pw,ph,0,0,pw,ph);
    const data=isolatedInk(new Uint32Array(reader.getImageData(0,0,pw,ph).data.buffer),w,h);
    if(cacheable)cache.set(key,data);
    return data;
  }
  // Quantize magnification before rasterization. Retain the projected centre
  // of each cel so rotation, mirroring and actor movement keep their anchors.
  function integerFactor(length){
    const step=length>=1?Math.round(length):1/Math.round(1/length);
    return step/length;
  }
  function transformedImage(c,original,m,image,args){
    const iw=image.naturalWidth??image.width,ih=image.naturalHeight??image.height;
    if(!iw||!ih)return;
    const [sx,sy,sw,sh]=args.length===8?args:[0,0,iw,ih];
    const pos=args.length===8?4:0;
    const dx=args[pos],dy=args[pos+1],dw=args[pos+2]??sw,dh=args[pos+3]??sh;
    if(!sw||!sh||!dw||!dh)return;
    let ox=m.a*dx+m.c*dy+m.e,oy=m.b*dx+m.d*dy+m.f;
    let a=m.a*dw/sw,b=m.b*dw/sw,cc=m.c*dh/sh,d=m.d*dh/sh;
    if(b===0&&cc===0&&Math.abs(a)===1&&Math.abs(d)===1){
      if(Number.isInteger(ox)&&Number.isInteger(oy)){original.drawImage(image,...args);return}
      original.setTransform(a,0,0,d,Math.round(ox),Math.round(oy));
      original.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
      original.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);return;
    }
    if(!(a*d-b*cc))return;
    const fx=integerFactor(Math.hypot(a,b)),fy=integerFactor(Math.hypot(cc,d));
    ox+=(a*sw*(1-fx)+cc*sh*(1-fy))/2;
    oy+=(b*sw*(1-fx)+d*sh*(1-fy))/2;
    a*=fx;b*=fx;cc*=fy;d*=fy;
    const determinant=a*d-b*cc;
    if(sw===1&&sh===1){
      const x=Math.floor(ox+(a+cc)/2),y=Math.floor(oy+(b+d)/2);
      original.setTransform(1,0,0,1,0,0);original.drawImage(image,sx,sy,1,1,x,y,1,1);
      original.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);return;
    }
    // All atlas rectangles have integer texel bounds. An arbitrary source
    // crop can still use the browser's native nearest sampler.
    if(![sx,sy,sw,sh].every(Number.isInteger)||sw<0||sh<0){
      original.drawImage(image,...args);return;
    }
    const left=Math.max(0,Math.floor(ox+Math.min(0,a*sw)+Math.min(0,cc*sh)));
    const top=Math.max(0,Math.floor(oy+Math.min(0,b*sw)+Math.min(0,d*sh)));
    const right=Math.min(c.canvas.width,Math.ceil(ox+Math.max(0,a*sw)+Math.max(0,cc*sh)));
    const bottom=Math.min(c.canvas.height,Math.ceil(oy+Math.max(0,b*sw)+Math.max(0,d*sh)));
    const w=right-left,h=bottom-top;
    if(w<=0||h<=0)return;
    const {colors,base,marks}=cel(image,sx,sy,sw,sh);
    if(!stamp||stamp.canvas.width<w||stamp.canvas.height<h){
      stamp=surface(Math.max(w,stamp?.canvas.width||0),Math.max(h,stamp?.canvas.height||0));
      stampData=stamp.createImageData(stamp.canvas.width,stamp.canvas.height);
      stampInk=new Uint32Array(stampData.data.buffer);
    }
    const ux=d/determinant,vx=-b/determinant,uy=-cc/determinant,vy=a/determinant;
    for(let y=0;y<h;y++){
      const px=left+.5-ox,py=top+y+.5-oy;
      let u=ux*px+uy*py,v=vx*px+vy*py,i=y*stampData.width;
      for(let x=0;x<w;x++,u+=ux,v+=vx,i++){
        stampInk[i]=u>=0&&v>=0&&u<sw&&v<sh?base[Math.floor(v)*sw+Math.floor(u)]:0;
      }
    }
    for(const i of marks){
      const u=i%sw+.5,v=Math.floor(i/sw)+.5;
      const x=Math.floor(ox+a*u+cc*v)-left,y=Math.floor(oy+b*u+d*v)-top;
      if(x<0||x>=w||y<0||y>=h)continue;
      const dest=y*stampData.width+x;
      if(!base[i]||(stampInk[dest]>>>24)===(colors[i]>>>24))stampInk[dest]=colors[i];
    }
    stamp.putImageData(stampData,0,0,0,0,w,h);
    original.setTransform(1,0,0,1,0,0);
    original.drawImage(stamp.canvas,0,0,w,h,left,top,w,h);
    original.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);
  }

  // Signs and combat counters use the game's font at its intended size. Cache
  // only its covered cells and a one-cell edge for the moving duel counter.
  const labels=new Map();
  function text(c,label,x,y,ink,edge){
    const key=[label,c.font,c.textBaseline,ink,edge].join('|');
    let glyph=labels.get(key);
    if(!glyph){
      const size=Number(c.font.match(/([\d.]+)px/)?.[1])||15,pad=2,baseline=Math.ceil(size*1.5);
      const width=Math.ceil(c.measureText(label).width)+pad*2,height=Math.ceil(size*3);
      const bitmap=surface(width,height);
      bitmap.font=c.font;bitmap.textBaseline=c.textBaseline;bitmap.fillStyle='#fff';
      bitmap.fillText(label,pad,baseline);
      const source=bitmap.getImageData(0,0,width,height).data;
      const shape=new Path2D(),border=new Path2D();
      for(let yy=0;yy<height;yy++)for(let xx=0;xx<width;xx++){
        if(source[(yy*width+xx)*4+3]<104)continue;
        shape.rect(xx,yy,1,1);
        if(edge){border.rect(xx-1,yy,3,1);border.rect(xx,yy-1,1,3)}
      }
      bitmap.clearRect(0,0,width,height);
      if(edge){bitmap.fillStyle=edge;bitmap.fill(border)}
      bitmap.fillStyle=ink;bitmap.fill(shape);
      glyph={bitmap:bitmap.canvas,pad,baseline};
      if(labels.size>=128)labels.delete(labels.keys().next().value);
      labels.set(key,glyph);
    }
    c.drawImage(glyph.bitmap,Math.round(x)-glyph.pad,Math.round(y)-glyph.baseline);
  }

  function context(canvas,options){
    const c=canvas.getContext('2d',options);
    if(prepared.has(c))return c;
    prepared.add(c);c.imageSmoothingEnabled=false;
    const original={};
    for(const name of ['save','restore','setTransform','getTransform','fill','stroke','clip','fillRect','drawImage','translate','rotate','scale','transform','resetTransform']){
      if(c[name])original[name]=c[name].bind(c);
    }
    let matrix=original.getTransform(),contours=[],active=null;
    const stack=[];
    function current(){return matrix||(matrix=original.getTransform())}
    c.save=()=>{stack.push(matrix);original.save()};
    c.restore=()=>{original.restore();matrix=stack.length?stack.pop():null};
    for(const name of ['translate','rotate','scale','transform','resetTransform','setTransform']){
      if(original[name])c[name]=(...args)=>{original[name](...args);matrix=null};
    }
    function move(p){if(Number.isFinite(p[0])&&Number.isFinite(p[1])){active=[p];contours.push(active)}}
    function add(p){if(!active)move(p);else if(Number.isFinite(p[0])&&Number.isFinite(p[1])&&!coordinate(active[active.length-1],p))active.push(p)}
    c.beginPath=()=>{contours=[];active=null};
    c.moveTo=(x,y)=>move(point(current(),x,y));
    c.lineTo=(x,y)=>add(point(current(),x,y));
    c.closePath=()=>{
      if(!active?.length)return;
      const first=active[0];add(first);move(first);
    };
    function corners(m,x,y,w,h){return [point(m,x,y),point(m,x+w,y),point(m,x+w,y+h),point(m,x,y+h)]}
    c.rect=(x,y,w,h)=>{
      const box=corners(current(),x,y,w,h);box.push(box[0]);contours.push(box);move(box[0]);
    };
    c.ellipse=(x,y,rx,ry,rotation,start,end,counter=false)=>{
      const m=current(),cs=Math.cos(rotation),sn=Math.sin(rotation);
      let sweep=end-start;
      if(!counter)sweep=sweep>=tau?tau:((sweep%tau)+tau)%tau;
      else sweep=sweep<=-tau?-tau:-(((-sweep%tau)+tau)%tau);
      const radius=Math.max(rx*Math.hypot(m.a,m.b),ry*Math.hypot(m.c,m.d));
      // Keep the approximation inside a quarter-pixel chord error.
      const step=radius>0?2*Math.acos(Math.max(-1,1-.18/radius)):tau;
      const count=Math.max(1,Math.ceil(Math.abs(sweep)/step));
      for(let i=0;i<=count;i++){
        const angle=start+sweep*i/count,dx=rx*Math.cos(angle),dy=ry*Math.sin(angle);
        add(point(m,x+dx*cs-dy*sn,y+dx*sn+dy*cs));
      }
    };
    c.arc=(x,y,r,a,b,back=false)=>c.ellipse(x,y,r,r,0,a,b,back);
    function curve(points){
      if(!active)move(points[0]);
      const p=active[active.length-1],all=[p,...points];
      let length=0;
      for(let k=1;k<all.length;k++)length+=Math.hypot(all[k][0]-all[k-1][0],all[k][1]-all[k-1][1]);
      const n=Math.max(2,Math.ceil(length/3));
      for(let i=1;i<=n;i++){
        const t=i/n,s=1-t;
        if(points.length===2){
          add([s*s*p[0]+2*s*t*points[0][0]+t*t*points[1][0],s*s*p[1]+2*s*t*points[0][1]+t*t*points[1][1]]);
        }else{
          const [a,b,d]=points;
          add([s**3*p[0]+3*s*s*t*a[0]+3*s*t*t*b[0]+t**3*d[0],s**3*p[1]+3*s*s*t*a[1]+3*s*t*t*b[1]+t**3*d[1]]);
        }
      }
    }
    c.quadraticCurveTo=(x,y,ex,ey)=>{const m=current();curve([point(m,x,y),point(m,ex,ey)])};
    c.bezierCurveTo=(cx,cy,dx,dy,ex,ey)=>{const m=current();curve([point(m,cx,cy),point(m,dx,dy),point(m,ex,ey)])};
    function paint(mask,kind){
      const m=current();
      // CanvasGradient and CanvasPattern use the active coordinate system.
      // Put the integer world mask back into that system before applying ink.
      const ink=kind==='stroke'?c.strokeStyle:c.fillStyle;
      const localInk=kind!=='clip'&&typeof ink!=='string'&&(m.a!==1||m.b||m.c||m.d!==1||m.e||m.f);
      if(localInk){
        if(m.a*m.d===m.b*m.c)return;
        const local=new Path2D();local.addPath(mask,m.inverse());mask=local;
      }else original.setTransform(1,0,0,1,0,0);
      if(kind==='clip')original.clip(mask);
      else if(kind==='stroke'){
        const old=c.fillStyle;c.fillStyle=c.strokeStyle;original.fill(mask);c.fillStyle=old;
      }else original.fill(mask);
      if(!localInk)original.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);
    }
    c.fill=(path,rule)=>{if(path&&typeof path!=='string')original.fill(path,rule||'nonzero');else paint(silhouette(contours,canvas.height,path==='evenodd'),'fill')};
    c.clip=(path,rule)=>{if(path&&typeof path!=='string')original.clip(path,rule||'nonzero');else paint(silhouette(contours,canvas.height,path==='evenodd'),'clip')};
    c.stroke=path=>{if(path)original.stroke(path);else paint(outline(contours,c.lineWidth,c.getLineDash(),c.lineDashOffset),'stroke')};
    c.fillRect=(x,y,w,h)=>{
      if(!w||!h)return;
      const m=current(),axis=m.b===0&&m.c===0;
      if(axis&&m.a===1&&m.d===1&&Number.isInteger(m.e)&&Number.isInteger(m.f)&&Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(w)&&Number.isInteger(h)){
        original.fillRect(x,y,w,h);return;
      }
      if(Math.abs(w)===1&&Math.abs(h)===1){
        if(m.a*m.d===m.b*m.c)return;
        const [px,py]=point(m,x+w/2,y+h/2);
        if(typeof c.fillStyle==='string'){
          original.setTransform(1,0,0,1,0,0);
          original.fillRect(Math.floor(px),Math.floor(py),1,1);
          original.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);
        }else{
          const cell=new Path2D();cell.rect(Math.floor(px),Math.floor(py),1,1);paint(cell,'fill');
        }
        return;
      }
      if(axis){
        if(!m.a||!m.d)return;
        const left=m.a*x+m.e,top=m.d*y+m.f;
        const rw=Math.max(1,Math.abs(Math.round(left+w*m.a)-Math.round(left))),rh=Math.max(1,Math.abs(Math.round(top+h*m.d)-Math.round(top)));
        const px=Math.round(Math.min(left,left+w*m.a)),py=Math.round(Math.min(top,top+h*m.d));
        original.fillRect((px-m.e)/m.a,(py-m.f)/m.d,rw/m.a,rh/m.d);
      }else if(Math.abs(w*m.a)+Math.abs(w*m.b)<=1.42&&Math.abs(h*m.c)+Math.abs(h*m.d)<=1.42){
        const mid=point(m,x+w/2,y+h/2);
        original.setTransform(1,0,0,1,0,0);original.fillRect(Math.floor(mid[0]),Math.floor(mid[1]),1,1);original.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);
      }else paint(silhouette([corners(m,x,y,w,h)],canvas.height),'fill');
    };
    c.drawImage=(image,...args)=>transformedImage(c,original,current(),image,args);
    return c;
  }
  // Shared 4 × 7 counters stay sharp at the native pixel pitch.
  const digitMasks=[
    [6,9,9,9,9,9,6],[2,6,2,2,2,2,7],[6,9,1,2,4,8,15],[14,1,1,6,1,1,14],
    [2,6,10,10,15,2,2],[15,8,8,14,1,1,14],[6,8,8,14,9,9,6],
    [15,1,2,2,4,4,4],[6,9,9,6,9,9,6],[6,9,9,7,1,1,6]
  ];
  function digits(c,value,x,y){
    for(const char of String(value)){
      const mask=digitMasks[Number(char)];
      for(let row=0;row<7;row++)for(let col=0;col<4;col++){
        if(mask[row]&(8>>col))c.fillRect(x+col,y+row,1,1);
      }
      x+=5;
    }
  }
  return {context,text,digits,freeze:canvas=>immutable.add(canvas)};
})();
