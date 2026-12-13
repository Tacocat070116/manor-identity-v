'use strict';
const ThornWallTorches=(()=>{
  const width=77,height=42,center=38;
  // Both flames clear the minimap and coin counter in portrait view.
  const cels=[null,[],[]];
  // The outer edge (o), body (+) and yellow core (*) are painted together so
  // each tongue changes silhouette as it curls over and burns away.
  const flames=[
    ['.....o.','....o..','..o.o..','..o+o..','.o+o+o.','.o++*o.','o++**+o','.o***+o','..+++.'],
    ['....o..','...o...','...+o..','.o.o+..','.o++oo.','o++o+o.','o++**+o','.o***+.','..+++.'],
    ['...o...','...o...','..o+...','..+o.o.','.o++o+.','.o+*++o','o+***+o','.o**++.','..+++.'],
    ['.......','..o....','...o.o.','...+o+.','.oo+oo.','o+o++o.','o++**+o','.o***+.','..+++.'],
    ['..o....','...o...','...o...','.o.+o..','.o+o.o.','o++*o+o','.o+**+o','.o**++.','..+++.'],
    ['.o.....','..o....','..o+...','...+o..','.o.++o.','.+o+*+o','o++**+o','.o***+.','..+++.'],
    ['.......','.o.o...','..o+...','..++o..','.o+o.o.','o++*o+o','o++**+.','.o***+.','..+++.'],
    ['.....o.','..o.o..','..o.o..','...+o..','.o+o+o.','o++o+o.','o++**+o','.o***+.','..+++.']
  ];
  const heat=[.92,.96,1.02,.86,.91,1.05,.95,1.01];
  const fireColors=[null,{o:'#bd6e3f','+':'#eda856','*':'#ffe4a1'},
    {o:'#aa6039','+':'#e49a4b','*':'#ffdc8a'}];

  function reflectedLight(c,floor,frame){
    const out=c.createImageData(width,height),px=out.data;
    const intensity=heat[frame],damp=floor===1;
    for(let y=0;y<height;y++){
      // The wall and the floor are different surfaces. The light picks up
      // the raised sill, then pools more faintly on the walkable side.
      const ground=y>=24,dxScale=(ground?36:34)*(damp?1:.91);
      const dy=ground?(y-21)/(damp?20:17):(y-10)/24;
      for(let x=0;x<width;x++){
        const dx=(x-center)/dxScale;
        const radius=Math.sqrt(dx*dx+dy*dy);
        if(radius>=1)continue;
        const weight=(1-radius)*(1-radius);
        const a=(ground?(damp?49:38):(y>=19?73:91))*weight*intensity;
        const i=(y*width+x)*4;
        px[i]=ground?232:245;px[i+1]=ground?(damp?183:163):168+Math.round(43*weight);
        px[i+2]=ground?(damp?107:91):91+Math.round(33*weight);px[i+3]=Math.round(a);
      }
    }
    c.putImageData(out,0,0);
  }

  function makeCel(floor,frame){
    const cv=document.createElement('canvas');cv.width=width;cv.height=height;
    const c=cv.getContext('2d'),iron=floor===1;
    reflectedLight(c,floor,frame);
    const dot=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(center+x,y,w,h)};
    if(iron){
      // Riveted plate, curled brace, and the charred base of a resin torch.
      dot(-5,10,10,9,'#2e383a');dot(-4,9,8,1,'#73817d');
      dot(-4,11,8,6,'#526166');dot(-4,11,1,6,'#83908a');
      dot(-4,10,1,1,'#c5b596');dot(3,16,1,1,'#928d7f');
      dot(-1,15,4,6,'#263139');dot(1,16,2,3,'#977756');
      dot(-2,17,4,2,'#b38b5b');dot(-2,19,3,1,'#6a6358');
      dot(-2,11,4,5,'#8e5639');dot(-1,12,2,3,'#d19154');
    }else{
      // The funerary corbel has a pointed heel and a bronze fire bowl.
      dot(-5,10,10,7,'#3d353a');dot(-4,9,8,1,'#9a8371');
      dot(-4,11,8,5,'#746267');dot(-3,16,6,2,'#66545a');
      dot(-2,18,4,2,'#56464c');dot(-1,20,2,1,'#453940');
      dot(-4,11,1,3,'#a78a74');dot(-2,17,1,2,'#ae8b6d');
      dot(-1,11,3,6,'#48383b');dot(0,13,1,4,'#b17b46');
    }
    const colors=fireColors[floor],shape=flames[frame];
    for(let row=0;row<shape.length;row++)for(let col=0;col<shape[row].length;col++){
      const color=colors[shape[row][col]];
      if(color)dot(col-3,row+(iron?3:4),1,1,color);
    }
    if(iron){
      dot(-4,10,1,3,'#a08762');dot(3,10,1,3,'#735b43');
      dot(-4,12,8,1,'#e2b680');dot(-3,13,6,2,'#64554d');
      dot(-2,14,4,1,'#a79775');
    }else{
      dot(-6,11,2,2,'#a58c75');dot(4,11,2,2,'#9e7757');
      dot(-5,13,10,1,'#e3b578');dot(-4,14,8,2,'#93674e');
      dot(-3,15,6,1,'#6e5050');dot(-2,16,4,1,'#be9366');
    }
    return cv;
  }
  function draw(c,floor,seed,time,still){
    if(floor!==1&&floor!==2)return;
    const frames=cels[floor],mounts=[124,c.canvas.width-170];
    for(let i=0;i<mounts.length;i++){
      const offset=((seed>>>5)+i*(3+((seed>>>11)&1)))&7;
      const beats=floor===1?8:6;
      const frame=still?2:(Math.floor(time*beats)+offset)&7;
      if(!frames[frame])frames[frame]=makeCel(floor,frame);
      c.drawImage(frames[frame],mounts[i]-center,0);
    }
  }
  return {draw};
})();
