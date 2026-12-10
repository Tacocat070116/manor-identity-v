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
  // The body of a slab, the narrow bevel and the mortar take different
  // amounts of the same mineral tint. Keep them on the original pixel grid.
  const mortar=[0x35343e,0x273b41,0x352e38];
  function isCanal(game){
    return game.floor===2&&game.room===game.rooms.find(r=>r.type==='fight'&&r.depth===1&&!r.smith&&!r.hoard);
  }
  function channel(c){
    // Seven-pixel grate slots and a clipped cross-brace follow the original
    // pilot's passable drain. The 34-pixel framing follows the paving courses.
    const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    box(14,207,452,16,'#4b555a');box(14,207,452,2,'#596367');
    box(14,209,452,11,'#233d44');box(14,220,452,1,'#849089');
    c.save();c.beginPath();c.rect(14,207,452,16);c.clip();
    for(let x=16;x<466;x+=8){
      box(x,209,3,11,'#506268');box(x,213,1,7,'#798382');box(x+3,210,1,9,'#293d42');
      box(x+4,212+(x%3),2,1,'#456669');box(x+4,217,3,1,'#3a585b');
    }
    for(let x=20;x<466;x+=34){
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
    for(let row=0;row<18;row++){
      const course=[];
      for(let col=-1;col<15;col++){
        const x=col*34+(row%2)*16,y=row*17-5;
        const bank=19+8*Math.sin(x*.034)+4*Math.sin(x*.091);
        const distance=pilot?Math.abs(y+8-214):Math.min(Math.abs(y+8-71),Math.abs(y+8-223));
        course.push({x,y,chipX:4+Math.floor(rand()*24),chipY:4+Math.floor(rand()*8),
          length:4+Math.floor(rand()*15),face:rand()>.46,grain:rand()>.44,
          wet:distance<bank?2:distance<bank+17?1:0,
          patina:rand(),tone:Math.floor(rand()*4),base:slabTone(data,W,H,x,y,stoneTones[game.floor])});
      }
      tiles.push(course);
    }
    return tiles;
  }
  function windowLight(W,H,seed){
    const light=new Float64Array(W*H);
    const origin=ThornRoomWalls.windowX(seed),span=162+seed%24;
    for(let y=Math.max(25,H-15-span);y<H-16;y++){
      const height=H-16-y,progress=height/span,beamX=origin+height*1.13;
      const strength=.20*(1-progress)*(1-progress),feather=1+3*progress;
      const stop=Math.min(W-14,Math.ceil(beamX+51));
      for(let x=Math.max(14,Math.ceil(beamX-2));x<stop;x++){
        const across=x-beamX,edge=Math.min(1,(across+2)/feather,(51-across)/feather);
        const pane=((across%17)+17)%17;
        const cross=Math.min(1,(Math.min(pane,17-pane)+progress*3)/4);
        light[y*W+x]=strength*edge*(.22+.78*cross);
      }
    }
    return light;
  }
  // Each band is a native-pixel step in a stain that crosses mortar joints.
  const canalRamp=Array.from({length:4},(_,tone)=>Array.from({length:13},(_,level)=>{
    const wet=level/6,mix=wet%1;
    const from=canalTones[Math.floor(wet)][tone],to=canalTones[Math.ceil(wet)][tone];
    return [16,8,0].map(bits=>{
      const a=(from>>bits)&255,b=(to>>bits)&255;
      return a+(b-a)*mix;
    });
  }));
  function apply(c,game){
    const W=c.canvas.width,H=c.canvas.height,floor=game.floor;
    const pilot=isCanal(game),canal=floor===1,seed=game.room.seed>>>0;
    if(pilot)channel(c);
    const pixels=c.getImageData(0,0,W,H),data=pixels.data;
    const tiles=tileSurfaces(game,pilot,data,W,H);
    const [stone0,stone1,stone2,stone3]=stoneTones[floor];
    const join=mortar[floor],jr=join>>16,jg=(join>>8)&255,jb=join&255;
    const banks=pilot||canal?Array.from({length:W},(_,x)=>19+8*Math.sin(x*.034)+4*Math.sin(x*.091)):null;
    const light=floor===0?windowLight(W,H,seed):null;
    const distance=Array.from({length:H},(_,y)=>pilot?Math.abs(y-214):Math.min(Math.abs(y-71),Math.abs(y-223)));
    const cornerY=Array.from({length:H},(_,y)=>Math.min(y,H-y)*1.35);
    const marginY=Array.from({length:H},(_,y)=>Math.min(y-25,H-17-y));
    // Work down one column of a slab at a time. The facet, vein, mortar lip
    // and moisture geometry of that column are shared by up to 17 dots.
    for(const course of tiles)for(const tile of course){
      const x0=Math.max(14,tile.x),x1=Math.min(W-14,tile.x+34);
      const y0=Math.max(25,tile.y),y1=Math.min(H-16,tile.y+17);
      const {chipX,chipY,length,patina,face,grain}=tile;
      const slope=face?1:-1,grainSpan=4+length*.4,rise=canal&&tile.wet?7:5;
      const wetColor=canalRamp[tile.tone],lowerFace=38+patina*10;
      const baseR=tile.base>>16,baseG=(tile.base>>8)&255,baseB=tile.base&255;
      for(let x=x0;x<x1;x++){
        const u=x-tile.x,dx=u-chipX;
        const offset=Math.floor((dx+length)*slope/(canal?9:6))-chipY;
        const side=Math.abs(dx)*.55,crown=3+Math.floor((u+chipY)/8);
        const vein=patina>.64&&dx>=-4&&dx<length-4;
        const veinRow=chipY-Math.floor(dx*(canal?.12:.26)*slope);
        const lip=u>chipX&&u<chipX+length;
        const wetBank=banks?banks[x]+21:0;
        const cornerX=Math.min(x,W-x),marginX=Math.min(x-14,W-15-x);
        for(let y=y0,pos=y0*W+x;y<y1;y++,pos+=W){
          const i=pos*4;
          let r=data[i],g=data[i+1],b=data[i+2];
          const base=(r<<16)|(g<<8)|b;
          const fleck=base===0x4d4c53||base===0x404149;
          const seam=base===0x292a32,bevel=base===0x55515a||base===0x4e4c54;
          if(fleck||seam||bevel||base===stone0||base===stone1||base===stone2||base===stone3){
            const v=y-tile.y;
            const band=banks?Math.max(0,Math.min(12,Math.floor((wetBank-distance[y]+patina*3)/3))):0;
            if(pilot){
              const rgb=wetColor[band];r=rgb[0];g=rgb[1];b=rgb[2];
            }else{r=baseR;g=baseG;b=baseB}
            let depth=0;
            if(seam){
              const wear=v===0&&u>=chipX&&u<chipX+length?.45:.18;
              r=jr*(1-wear)+r*wear;g=jg*(1-wear)+g*wear;b=jb*(1-wear)+b*wear;
              if(u<=2||u===33)depth=-4;
            }else if(bevel){
              depth=base===0x55515a?(lip?3:7):(v>chipY?4:7);
            }else{
              if(grain){
                const d=v+offset,edge=side+Math.abs(d)*1.8-grainSpan;
                if(edge<2)depth+=edge< -3?rise:edge<0?rise-2:2;
                if(edge< -2&&d===-1&&dx> -5&&dx<7)depth+=3;
              }
              if(face&&v<=crown)depth-=v<crown-1?4:2;
              if(!face&&u+v*1.6>lowerFace)depth-=3;
              if(v===15&&u>2&&u<length+4)depth+=5;
              if(u===32&&v>3&&v<13)depth-=4;
              if(vein){
                if(v===veinRow)depth+=canal?8:6;
                else if(v===veinRow+1&&dx<length-7)depth-=2;
              }
              if(fleck)depth+=base===0x4d4c53?3:-2;
            }
            const inset=Math.min(marginX,marginY[y]);
            if(inset<5)depth-=inset<2?6:3;
            r+=depth;g+=depth;b+=depth;
            const rim=u<4||v>13;
            if(canal&&band){
              const wet=band/6*(rim?2:1.3)*(patina*.5+.7);
              r-=wet*2;g+=wet*.7;b+=wet*1.1;
            }else if(!pilot&&!canal&&cornerX+cornerY[y]<140){
              const creep=(1-(cornerX+cornerY[y])/140)*patina*(rim?1:.55);
              if(floor===0){r-=creep*12;g+=creep*13;b-=creep*5}
              else{r+=creep*13;g+=creep*3;b-=creep*7}
            }
          }
          if(light&&light[pos]){
            const a=light[pos];
            r+=(daylight[0]-r)*a;g+=(daylight[1]-g)*a;b+=(daylight[2]-b)*a;
          }
          data[i]=r;data[i+1]=g;data[i+2]=b;
        }
      }
    }
    c.putImageData(pixels,0,0);
  }
  return {apply,isCanal};
})();
