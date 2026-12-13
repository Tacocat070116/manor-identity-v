'use strict';
const ThornHealth=(()=>{
  // Existing combat values and upgrade tables use one unit per original heart.
  const pointsPerHeart=25;
  function points(hearts){return Math.round(hearts*pointsPerHeart*10000)/10000}

  // Five-by-nine digits from the field HUD. Fractional HP uses the same precision as the meter.
  const glyphs={
    0:[14,27,27,27,27,27,27,27,14],1:[4,12,28,12,12,12,12,12,30],2:[14,27,3,3,6,12,24,24,31],
    3:[30,3,3,3,14,3,3,3,30],4:[6,6,14,14,22,22,31,6,6],5:[31,24,24,30,3,3,3,27,14],
    6:[14,24,24,30,27,27,27,27,14],7:[31,3,3,6,6,12,12,24,24],8:[14,27,27,27,14,27,27,27,14],
    9:[14,27,27,27,27,15,3,3,14],'/':[1,1,2,2,4,8,8,16,16],'.':[0,0,0,0,0,0,0,3,3],' ':[]};
  const advance=ch=>ch===' '?3:ch==='.'?4:7;
  function label(c,text){
    c.clearRect(0,0,172,11);
    const width=[...text].reduce((sum,ch)=>sum+advance(ch),0)-1;
    for(const pad of [1,0]){
      let x=Math.round(86-width/2);
      c.fillStyle=pad?'#221635':'#fff1d6';
      for(const ch of text){
        const rows=glyphs[ch];
        for(let y=0;y<rows.length;y++)for(let i=0;i<5;i++){
          if(rows[y]&(16>>i))c.fillRect(x+i-pad,1+y-pad,1+pad*2,1+pad*2);
        }
        x+=advance(ch);
      }
    }
  }

  // Paint only the four rows of fill on an animation tick. Keep a single pixel buffer.
  const mint=Array.from({length:101},(_,i)=>{
    const mid=[123,214,170],end=i<50?[92,195,164]:[161,237,193];
    return [...mid.map((v,j)=>Math.round(v+(end[j]-v)*Math.abs(i/50-1))),255];
  });
  function fieldMeter(meter){
    const canvas=document.createElement('canvas');
    canvas.width=172;canvas.height=18;canvas.className='field-health';
    canvas.setAttribute('aria-hidden','true');
    meter.append(canvas);
    const c=canvas.getContext('2d'),w=158,fill=c.createImageData(w,4),pixels=fill.data;
    const edge=[18,19,27,255],empty=[80,81,95,255],stride=w*4;
    c.fillStyle='#12131b';
    c.fillRect(8,11,156,6);c.fillRect(7,12,158,4);c.fillRect(6,13,160,2);
    let previous,previousTime;
    return (current,max,time)=>{
      const text=current+' / '+max;
      if(text!==previous){label(c,text);previous=text}
      else if(time===previousTime)return;
      previousTime=time;
      const count=Math.max(0,Math.min(w,Math.round(w*current/max)));
      const center=.5-.47*Math.cos(2*Math.PI*(time%8)/8);
      for(let x=0;x<w;x++){
        if(x>=count){pixels.set(empty,x*4);continue}
        const distance=Math.abs((x+.5)/count-center);
        const level=.5+.5*Math.cos(Math.PI*Math.min(1,distance/.66));
        pixels.set(mint[Math.round(level*100)],x*4);
      }
      pixels.copyWithin(stride,0,stride);
      pixels.copyWithin(2*stride,0,stride);
      // Recess both ends of the first and last rows by a single pixel.
      pixels.set(edge,0);pixels.set(edge,stride-4);
      pixels.copyWithin(3*stride,0,stride);
      c.putImageData(fill,7,12);
    };
  }
  return {points,fieldMeter};
})();
if(typeof module!=='undefined')module.exports=ThornHealth;
