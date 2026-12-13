'use strict';
const ThornRoomFinish=(()=>{
  // These keys belong to the existing paving. Inlays, cracks, roots, masonry
  // joints, corner plants, pools and room markers retain their painted outlines.
  const stoneTones=[
    [0x44434b,0x45454d,0x49474e,0x42434a],
    [0x34484d,0x384b50,0x3b4e53,0x35464e],
    [0x463c43,0x4a4047,0x423b42,0x4d4148]
  ];
  const canalTones=[
    [0x45424a,0x49454e,0x49434b,0x49464c],
    [0x3e484e,0x414951,0x434b50,0x444b51],
    [0x33494d,0x394f51,0x374d50,0x3a4e52]
  ];
  const daylight=[252,232,186];
  function isCanal(game){
    return game.floor===2&&game.room===game.rooms.find(r=>r.type==='fight'&&r.depth===1&&!r.smith&&!r.hoard);
  }
  function channel(c){
    // Seven-pixel grate slots and a clipped cross-brace follow the original
    // pilot's passable drain. The 34-pixel framing follows the paving courses.
    const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const span=c.canvas.width-28;
    c.save();c.translate(0,c.canvas.height-300);
    box(14,207,span,16,'#4b555a');box(14,207,span,2,'#596367');
    box(14,209,span,11,'#233d44');box(14,220,span,1,'#849089');
    c.beginPath();c.rect(14,207,span,16);c.clip();
    for(let x=16;x<span+14;x+=8){
      box(x,209,3,11,'#506268');box(x,213,1,7,'#798382');box(x+3,210,1,9,'#293d42');
      box(x+4,212+(x%3),2,1,'#456669');box(x+4,217,3,1,'#3a585b');
    }
    for(let x=20;x<span+14;x+=34){
      box(x+7,207,2,16,'#2f3c40');box(x+5,208,2,13,'#7c8580');box(x+4,219,3,1,'#b2aaa0');
    }
    c.restore();
  }
  function slabTone(data,W,H,x,y,palette){
    // The original relief, decorations and water reflections are excluded
    // from the sample. Isolated grain inherits the stone it was painted on.
    for(const v of [6,10,3,13]){
      for(const u of [6,15,24,30]){
        const xx=x+u,yy=y+v;
        if(xx<14||xx>=W-14||yy<25||yy>=H-16)continue;
        const i=(yy*W+xx)*4;
        const color=(data[i]<<16)|(data[i+1]<<8)|data[i+2];
        if(palette.includes(color))return color;
      }
    }
    return palette[0];
  }
  function tileSurfaces(game,pilot,data,W,H){
    const tiles=[];
    const rand=ThornDungeon.seeded(game.room.seed^0x312cc75);
    for(let row=0;row*17-5<H;row++){
      const course=[];
      for(let col=-1;col*34<W;col++){
        const x=col*34+(row%2)*16,y=row*17-5;
        const bank=19+8*Math.sin(x*.034)+4*Math.sin(x*.091);
        const distance=pilot?Math.abs(y+8-(H-86)):Math.min(Math.abs(y+8-71),Math.abs(y+8-(H-77)));
        course.push({x,y,chipX:4+Math.floor(rand()*24),chipY:4+Math.floor(rand()*8),
          length:4+Math.floor(rand()*15),face:rand()>.46,grain:rand()>.44,
          wet:distance<bank?2:distance<bank+17?1:0,
          patina:rand(),tone:Math.floor(rand()*4),base:slabTone(data,W,H,x,y,stoneTones[game.floor])});
      }
      tiles.push(course);
    }
    return tiles;
  }
  function surface(floor,tile,u,v){
    // Build low, interlocking planes within a stone; no added joints.
    const dx=u-tile.chipX,dy=v-tile.chipY;
    const cut=dy+Math.floor(dx*(floor===1?.16:.28));
    let depth=0;
    if(tile.face&&v>10&&u+v*1.7>39)depth-=3;
    if(tile.grain&&dx>=-4&&dx<tile.length){
      if(cut===0)depth+=floor===1?7:5;
      else if(cut===1&&dx<tile.length-2)depth-=3;
      else if(cut===-1&&dx>2&&dx<tile.length-4)depth+=2;
    }
    if(v===15&&u>=3&&u<tile.length+4)depth+=5;
    if(u===32&&v>3&&v<13)depth-=5;
    return depth;
  }
  function apply(c,game){
    const W=c.canvas.width,H=c.canvas.height,floor=game.floor;
    const pilot=isCanal(game);
    if(pilot)channel(c);
    const pixels=c.getImageData(0,0,W,H),data=pixels.data;
    const tiles=tileSurfaces(game,pilot,data,W,H);
    const stone=new Set(stoneTones[floor]);
    const seed=game.room.seed>>>0;
    const origin=ThornRoomWalls.windowX(seed),span=162+seed%24;
    for(let y=25;y<H-16;y++){
      const row=Math.floor((y+5)/17),shift=(row%2)*16;
      const height=H-16-y,progress=height/span;
      const beamX=origin+height*1.13;
      const strength=floor===0&&progress<1?.20*(1-progress)*(1-progress):0;
      for(let x=14;x<W-14;x++){
        const i=(y*W+x)*4;
        let r=data[i],g=data[i+1],b=data[i+2];
        const base=(r<<16)|(g<<8)|b;
        const fleck=base===0x4d4c53||base===0x404149;
        if(stone.has(base)||fleck){
          const col=Math.floor((x-shift)/34),tile=tiles[row][col+1];
          const u=x-tile.x,v=y-tile.y;
          const depth=surface(floor,tile,u,v);
          if(pilot||fleck){
            const color=pilot?canalTones[tile.wet][tile.tone]:tile.base;
            r=color>>16;g=(color>>8)&255;b=color&255;
          }
          r+=depth;g+=depth;b+=depth;
          // Capillary staining clusters on the stone ends beside water;
          // weathering on dry levels follows the existing garden and root edges.
          const rim=u<4||v>13;
          if(floor===1&&tile.wet){
            const wet=tile.wet*(rim?2:1.3)*(tile.patina*.5+.7);
            r-=wet*2;g+=wet*.7;b+=wet*1.1;
          }else if(!pilot&&floor!==1){
            const fromCorner=Math.min(x,W-x)+Math.min(y,H-y)*1.35;
            const creep=Math.max(0,1-fromCorner/140)*tile.patina*(rim?1:.55);
            if(floor===0){r-=creep*12;g+=creep*13;b-=creep*5}
            else{r+=creep*13;g+=creep*3;b-=creep*7}
          }
        }
        // Three adjacent panes share a wide, feathered envelope. Their dark
        // mullions dissolve with distance as the source becomes less distinct.
        const across=x-beamX;
        if(strength>0&&across>=-2&&across<51){
          const feather=1+3*progress;
          const edge=Math.max(0,Math.min(1,(across+2)/feather,(51-across)/feather));
          const pane=((across%17)+17)%17;
          const cross=Math.min(1,(Math.min(pane,17-pane)+progress*3)/4);
          const a=strength*edge*(.22+.78*cross);
          r+=(daylight[0]-r)*a;g+=(daylight[1]-g)*a;b+=(daylight[2]-b)*a;
        }
        data[i]=r;data[i+1]=g;data[i+2]=b;
      }
    }
    c.putImageData(pixels,0,0);
  }
  return {apply,isCanal};
})();
