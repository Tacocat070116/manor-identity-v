'use strict';
// The simulation and renderer share the same segments. Coordinates are relative to the aim axis.
const ThornPaths=(()=>{
  const pi=Math.PI,tau=2*pi;
  function segment(x,y,tx,ty,head=true){return {x,y,tx,ty,head}}
  function point(x,y){return segment(x,y,x,y)}
  function arc(x,y,r,start,end,count){
    return Array.from({length:count},(_,i)=>{
      const a=start+(end-start)*i/count,b=start+(end-start)*(i+1)/count;
      return segment(x+r*Math.cos(a),y+r*Math.sin(a),x+r*Math.cos(b),y+r*Math.sin(b),false);
    });
  }
  function geometry(s,t){
    const r=s.reach,k=s.spin,spread=Math.min(35,r*.24),x=t*r,sine=Math.sin(pi*t),turn=t*tau;
    switch(s.shape){
      case 'beam':{
        if(!['spiral','pinch','orbit'].includes(s.accent))return [segment(0,0,r,0)];
        const bend=u=>{
          if(s.accent==='pinch')return -(s.offset||8)*2*Math.sin(u*pi);
          const cycles=s.accent==='spiral'?2.5:.75;
          return spread*s.scale*Math.sin(u*tau*cycles)*k;
        };
        return Array.from({length:18},(_,i)=>segment(r*i/18,bend(i/18),r*(i+1)/18,bend((i+1)/18),i===17));
      }
      case 'fork':return [point(x,0)];
      case 'lance':return [segment(Math.max(0,x-r*.20),0,x,0)];
      case 'wave':return [point(x,spread*Math.sin(turn)*k)];
      case 'sickle':return [point(r*sine,spread*Math.sin(turn)*k)];
      case 'helix':return [-1,1].map(i=>point(x,i*spread*Math.sin(turn*1.5)));
      case 'orbit':{
        const a=(t*1.25-.25)*tau*k,rad=r*(.10+.47*t);
        return [point(r*.40+rad*Math.cos(a),rad*Math.sin(a))];
      }
      case 'fan':return [-.32,0,.32].map(a=>point(x*Math.cos(a),x*Math.sin(a)));
      case 'scissors':return [-1,1].map(i=>segment(x,spread*i*(1-2*t),x+r*.12,spread*i*(.75-2*t)));
      case 'hammer':return t<.42?[point(r*t/.42*.70,-r*.22*Math.sin(t/.42*pi)*k)]:
        arc(r*.70,0,r*.29*(t-.42)/.58,0,tau,14);
      case 'ring':return arc(0,0,r*t,0,tau,24);
      case 'rake':return [-1,0,1].map(i=>segment(Math.max(0,x-r*.13),i*spread*.63,x,i*spread*.63));
      case 'shuttle':return [point(r*(1-Math.abs(2*t-1)),0)];
      case 'mine':return t<.52?[point(r*.62*t/.52,0)]:arc(r*.62,0,r*.35*(t-.52)/.48,0,tau,16);
      case 'spiral':return [point(x*.53+x*.47*Math.cos(turn*1.55),x*.47*Math.sin(turn*1.55)*k)];
      case 'chain':return [point(x,0)];
      case 'hourglass':return [-1,1].map(i=>point(x,i*spread*Math.cos(pi*t)));
      case 'zigzag':return [point(x,spread*2/pi*Math.asin(Math.sin(turn*2))*k)];
      case 'cross':return [-1,1].map(i=>point(r*(.23+.74*t),i*spread*(2*t-1)));
      case 'whip':{
        const a=(1.65-2.9*t)*k,len=r*(.40+.60*sine);
        return [segment(len*.32*Math.cos(a+.23*k),len*.32*Math.sin(a+.23*k),len*Math.cos(a),len*Math.sin(a))];
      }
      case 'saw':return [point(x,spread*.24*Math.sin(turn*2)*k)];
      case 'twin':return [-1,1].map(i=>point(x,i*spread*.42));
      case 'fountain':return [-1,0,1].map(i=>point(x,spread*1.4*sine*i));
      case 'ribbon':return [segment(Math.max(0,x-r*.08),spread*Math.sin(turn*1.3-.45)*k,x,spread*Math.sin(turn*1.3)*k)];
      default:throw Error('Unknown attack path '+s.shape);
    }
  }
  function world(s,x,y,t){
    let dx=x,dy=y+s.offset;
    if(s.shape!=='beam'&&s.accent==='spiral')dy+=Math.sin(t*tau*1.5)*Math.min(21,s.reach*.16)*s.scale;
    if(s.shape!=='beam'&&s.accent==='pinch')dy=dy*(.2+.8*Math.abs(2*t-1))+Math.sin(t*tau)*Math.min(18,s.reach*.16)*s.scale;
    if(s.shape!=='beam'&&s.accent==='orbit'){
      const a=Math.sin(t*tau)*.42*s.scale;
      dx=x*Math.cos(a)-dy*Math.sin(a);dy=x*Math.sin(a)+dy*Math.cos(a);
    }
    const cos=Math.cos(s.angle),sin=Math.sin(s.angle);
    return {x:s.x+dx*cos-dy*sin,y:s.y+dx*sin+dy*cos};
  }
  function frame(s,t){return geometry(s,t).map(l=>{
    const a=world(s,l.x,l.y,t),b=world(s,l.tx,l.ty,t);
    return {...a,tx:b.x,ty:b.y,head:l.head};
  })}
  function fraction(l,x,y){
    const dx=l.tx-l.x,dy=l.ty-l.y;
    return Math.max(0,Math.min(1,((x-l.x)*dx+(y-l.y)*dy)/(dx*dx+dy*dy||1)));
  }
  function intersects(l,e,w){
    const u=fraction(l,e.x,e.y);
    return Math.hypot(e.x-l.x-(l.tx-l.x)*u,e.y-l.y-(l.ty-l.y)*u)<=w+e.r?u:null;
  }
  // Slab intersection also returns the normal for a reflected ray.
  function box(l,b){
    let lo=0,hi=1,axis='x';
    for(const [v,d,min,max,key] of [[l.x,l.tx-l.x,b.x,b.x+b.w,'x'],[l.y,l.ty-l.y,b.y,b.y+b.h,'y']]){
      if(Math.abs(d)<1e-9){if(v<min||v>max)return null;continue}
      let a=(min-v)/d,z=(max-v)/d;if(a>z)[a,z]=[z,a];
      if(a>lo){lo=a;axis=key}hi=Math.min(hi,z);if(lo>hi)return null;
    }
    return {u:lo,axis};
  }
  const toolboxArc=Math.PI*70/180;
  function inSwing(origin,heading,e,reach){
    const dx=e.x-origin.x,dy=e.y-origin.y,d=Math.hypot(dx,dy);
    if(d>reach+e.r)return false;
    if(d<=e.r)return true;
    const relative=Math.atan2(dy,dx)-heading;
    return Math.abs(Math.atan2(Math.sin(relative),Math.cos(relative)))<=toolboxArc/2+Math.asin(e.r/d);
  }
  return {frame,intersects,box,inSwing,toolboxArc};
})();
if(typeof module!=='undefined')module.exports=ThornPaths;
