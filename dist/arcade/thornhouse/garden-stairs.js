'use strict';
/* The flight begins at the near lip. Preserve the walkable centre of the
   boss room and let the masonry and ornaments project outside it. */
const ThornGardenStairs=(()=>{
  // Paving, relief and botanical / mineral colours taken from the local gardens.
  // Each index follows the matching Abyss.floors[floor].names entry.
  const inks=[
    // Surface
    '192126 333b3f 555a52 787c6d 9f9b80 c7ba98 edddba 284536 537b46 8ba750 fff1da',
    '241825 422631 663537 9f4a3f c47354 e69165 f1c388 793954 bd5b76 ec90a0 ffcfca',
    '271d1b 482f25 684535 935e3c b5834c eab86c ffdb92 7e431e d1891b f7bd28 ffe270',
    '10202e 193343 28505c 42787f 79a6a5 b4c8b6 e3e4c7 793f66 b55879 e88aa0 ffe8ce',
    '251b2a 3e2830 684033 936040 b18450 e2af63 ffdb92 3f213c 723660 b26290 f09ab0',
    '111926 222d43 374763 52688a 798daa a4b2c9 d5e8e1 4b3c83 746ac8 a197f1 c6e0ff',
    '1c1e2b 38303a 534b47 766157 997954 d1974b eec275 752631 c23d1b f38e32 fdc85c',
    // Canals
    '09161e 112930 223d40 375558 5d7770 99a587 ccc49b 103c46 23777f 54a1a2 9feed3',
    '10171c 38262c 633b30 97593d c28350 e9a65f ffda8d 252e36 475258 899480 d3c79d',
    '07151c 0f2230 1c3d47 2e5965 4b7e84 7db1b5 b3eee0 1e4058 2762a3 61abe1 c9edff',
    '0f1527 222840 393b59 56577c 797ba3 a8a3ae dac297 4c2d78 7651ac c6a2f3 fce8fe',
    '18161d 34272d 572e2e 854535 af6247 d6875a edb87f 232630 424243 726e64 b69774',
    '091b1b 18302c 294739 4b6951 76945d a4ae75 e0d899 7e375b b35b74 ee958e ffe1b5',
    '0c1021 1c233c 333b56 515475 777caa a7a2cf d2c4ef 573473 975aae e79fd3 ffe4fa',
    // Ossuary
    '110f16 251b21 442e2f 704c3f 996749 c38e60 e6be89 542135 99363f d2675b f7ab75',
    '0b1116 192123 303939 555c54 858570 a79f80 e2d8b1 1d4345 417369 95cbbb d5f6ce',
    '090e19 131b29 213443 355566 578083 84b5c1 ceeeee 114154 198582 60d9b4 c0f8c5',
    '150f1a 271b2c 4a3041 71505a 966e6a c0907e f4d5bd 5b2340 a23d5d d76379 f5a496',
    '120e1f 231f37 373452 524c74 757192 a398bd dcd9eb 402764 7852bd b399fa f2d9ff',
    '120e16 2a2426 443630 684d3b 957245 bf9257 e4d3a1 732821 c95829 ffa846 ffe09a',
    '070b16 161d30 2a3551 455674 727e94 a6b0b2 dfdbbf 1c3360 4476bd 95cff4 def8ff'
  ].map(row=>row.split(' ').map(hex=>'#'+hex));
  // Keep one static cel per visited variant. Only the cue changes over time.
  const cache=new Map(),lip=[-6,-4,-1,3,7,12];
  function carve(c,id){
    c.translate(28,26);
    const {box,dot,line,path,disc,shape,spark,seed,quad}=Abyss.toolkit(c);
    const p=inks[id], [ink,deep,shade,body,mid,light,white,dark,dye,bright,gleam]=p;
    const rnd=seed(id*781+346),roll=n=>Math.floor(rnd()*n);
    const side=draw=>{draw(1);c.save();c.scale(-1,1);c.translate(-1,0);draw(-1);c.restore()};
    const stamp=(x,y,rows)=>shape(x,y,rows,{o:ink,a:deep,b:shade,c:body,d:mid,e:light,f:white,k:dark,m:dye,n:bright,w:gleam,g:'#294430',v:'#558342',l:'#acc16b'});
    const wood=id===1||id===2||id===4,round=[3,5,7,9,12,13,16,20].includes(id);
    const chamfered=id===10||id===15||id===18;
    const width=y=>round?Math.round(16+4*Math.sqrt(1-((y+1)/15)**2)):17+Math.floor((y+14)/8);
    // Darken the contact edge. The corners overlap the ground by one dot.
    for(let y=-14;y<=14;y++){
      const w=width(y)-(round?Math.max(0,Math.abs(y)-11):0);
      box(-w-2,y+2,w*2+5,2,'#0809144a');
      box(-w-1,y+1,w*2+3,1,'#08091492');
      box(-w,y,2*w+1,1,ink)
    }
    function slab(x,y,w,h){
      box(x,y,w,h,ink);box(x+1,y+1,w-2,h-2,body);box(x+1,y+1,w-2,1,light);
      box(x+1,y+2,1,h-3,mid);dot(x+1,y+1,white);box(x+w-2,y+2,1,h-3,shade)
    }
    function arch(peak){
      const a=peak?[1,2,4,6,8,10,12,14,15,16]:[3,7,10,12,13,14,15,15,16,16];
      for(let j=0;j<a.length;j++){
        const x=a[j],y=j-19;box(-x,y,x*2+1,1,ink);
        if(j>0)box(1-a[j-1],y,a[j-1]*2-1,1,j%3?mid:body);
        if(j>2)box(-a[j-3],y,2*a[j-3]+1,1,shade);
        if(j>4)box(-a[j-5],y,2*a[j-5]+1,1,ink)
      }
      side(()=>{for(let j=0;j<9;j++)dot(a[j]-1,j-18,light)})
    }
    if(round||id===10||id===15)arch(id===10||id===15);
    else {
      slab(-16,-15,33,6);
      for(let x=-10;x<15;x+=7){box(x,-14,1,3,shade);dot(x+1,-14,white)}
    }
    // The far wall and each riser go darker and narrower with depth.
    for(let y=-10;y<=12;y++){
      const w=width(y),v=9+Math.floor((y+10)*.27);
      box(1-w,y,w*2-1,1,shade);box(-v,y,v*2+1,1,'#080b15');
      side(s=>{
        box(w-4,y,4,1,y%5||wood?body:shade);
        dot(w-4,y,y%5||wood?light:body);dot(w-1,y,s>0?shade:mid);
        if(y%5===1&&!wood)box(w-3,y,2,1,mid);
        if(w>v+5)box(v+1,y,w-v-5,1,y%4?deep:ink);
        if(y%4===1&&v<w-6)dot(v+2,y,shade);
        if(roll(8)===0)dot(w-2,y,mid)
      });
    }
    lip.forEach((y,i)=>{
      const w=[6,8,9,11,13,15][i],h=[1,1,2,2,2,3][i];
      // Curved wells, squared landings and chamfered temple steps.
      for(let x=-w;x<=w;x++){
        const edge=w-Math.abs(x);
        let rise=0;
        if(round&&i>1&&edge<w*.36)rise=i>3&&edge<w*.11?2:1;
        else if(chamfered&&edge<2)rise=1;
        const v=y-rise;
        box(x,v-h+1,1,h,p[Math.max(1,i-1)]);
        dot(x,v,p[edge===0?Math.max(0,i-1):edge<3?i:i+1]);
        if(edge>2&&i>1&&roll(8)===0)dot(x,v-1,p[i]);
        if(i<3)continue;
        if(wood){
          if(edge===2){dot(x,v-1,ink);dot(x,v,mid)}
          if(edge>4&&roll(9)===0)box(x-1,v-1,2,1,p[i]);
        }else if(id===8||id===11||id===19){
          if(edge%3===0)dot(x,v-1,deep);
          if(edge===1)dot(x,v,bright)
        }else if(id===3||id===10||id===13||id===20){
          if(edge===3){dot(x,v-1,bright);dot(x,v,gleam)}
          if(x%5===0)dot(x,v,p[i]);
        }else if(x===(i%2?4:-2)){
          dot(x,v,p[i-1]);dot(x+1,v-1,deep)
        }
      }
    });
    box(-13,13,27,1,body);box(-11,14,23,1,shade);box(-10,13,6,1,mid);
    if(round){box(-15,13,7,1,ink);box(9,13,7,1,ink)}
    disc(0,-9,7,Abyss.zoneInk[Math.floor(id/7)][id%7]+'13',4);
    const rose=(x,y)=>stamp(x-3,y-3,['..kkk..','.knwnmk','kmnnwmk','knmkmnk','kmnwmmk','.kmmmk.','..kkk..']);
    const leaf=(x,y)=>stamp(x-2,y-2,['...gll','gvglvg','glvvg.','.gvgg.','..gg..']);
    const lily=(x,y)=>{
      disc(x,y+2,6,ink,2);disc(x,y+1,5,'#538354',2);box(x-3,y+2,4,1,'#34573d');
      stamp(x-4,y-4,['....k....','..kmnmk..','k.knwnk.k','knmnwnmnk','.knwwwnk.','..kmmmk..'])
    };
    const spire=(x,y,h,r)=>{
      for(let j=0;j<h;j++){
        const w=Math.min(j,r,h-j),u=x+Math.floor((h-j)*.28);
        box(u-w,y-h+j,w*2+1,1,ink);
        if(w){box(u-w+1,y-h+j,w,1,j<h/2?bright:dye);box(u+1,y-h+j,w-1,1,j<h/2?dye:dark);dot(u-w+1,y-h+j,j<h/2?gleam:bright)}
      }
    };
    const fungus=(x,y,r)=>{
      box(x-1,y-r,3,r+2,ink);box(x,y-r,1,r+1,bright);
      disc(x,y-r-1,r+1,ink,r-1);disc(x,y-r-2,r,dye,r-2);
      box(x-r,y-r,2*r+1,1,bright);box(x-1,y-r*2+1,2,1,gleam);dot(x-r+1,y-r-1,gleam);dot(x+2,y-r-2,bright)
    };
    const wheel=(x,y,r)=>{
      for(let a=0;a<8;a++){
        const u=Math.round(x+r*Math.sin(a*Math.PI/4)),v=Math.round(y+r*Math.cos(a*Math.PI/4));
        box(u-1,v-1,3,3,ink);box(u-1,v-1,2,2,mid)
      }
      disc(x,y,r,ink);disc(x,y,r-1,light);disc(x,y,r-2,deep);
      line(x-r+2,y,x+r-2,y,body);line(x,y-r+2,x,y+r-2,mid);disc(x,y,1,white);dot(x,y,body)
    };
    const water=(x,y)=>{
      box(x-2,y,4,6,'#194659');box(x-1,y+1,2,4,'#4c9fa5');dot(x,y+3,'#a3ded0');
      box(x-3,y+6,7,1,'#326b72');box(x-1,y+6,3,1,'#acd8c1')
    };
    const chain=(x,y)=>{
      for(let i=0;i<4;i++)stamp(x-i*3-1,y+i*2-1,['..ooo.','.oeeeo','oeboao','odcao.','.ooo..'])
    };
    side(s=>{
      const tall=s===1;
      switch(id){
        case 0: // Limestone balustrade and white climbing roses
          slab(13,-18,8,10);slab(12,-19,10,5);slab(15,6,8,9);
          for(let i=0;i<3;i++){leaf(18,-11+i*3);leaf(20,8+i*2)}
          stamp(13,-15,['..bbdb..','.bffefb.','bfebeefb','befebfeb','.bfeefb.','..bddb..']);
          stamp(15,6,['.bdeb.','befefb','bfeefb','.bddb.']);break;
        case 1: // Bridge pilings, lacquered railings and cherry blossoms
          slab(14,-21,6,17);slab(13,-19,8,5);slab(16,4,6,11);slab(15,3,8,5);
          box(15,-13,4,2,mid);box(17,9,4,2,light);
          path([13,-17,19,-14,23,-15],deep);path([13,-18,19,-15,23,-16],white);
          for(const [x,y] of [[12,-14],[17,-10],[19,3],[8,-15]])stamp(x-2,y-2,['.m.m.','mnwnm','.nfn.','mnwnm','.m.m.']);
          dot(9,5,bright);box(6,10,2,1,gleam);break;
        case 2: // Timber braces, ripened wheat and sunflowers
          for(const y of [-12,5]){slab(14,y,8,6);dot(17,y+2,ink)}
          for(let i=0;i<3;i++){const y=i*3+4;leaf(20,y);line(22,y,23-i,y-6,mid);dot(23-i,y-7,gleam)}
          leaf(17,-6);leaf(21,-11);
          stamp(12,-18,['..n.n.n..','.mnwnwnm.','nwnkkknwn','.nkccckn.','nwkcbckwn','.nkccckn.','nwnkkknwn','.mnwnwnm.','..n.n.n..']);
          break;
        case 3: // Tiled pool with floating lotus
          for(let i=0;i<6;i++)box(12+(i%2)*2,-8+i*3,2,2,i%2?white:'#468f92');
          water(20,-2);lily(15,-12);lily(17,9);break;
        case 4: // Wine cellar trellis and trailing fruit
          slab(14,-17,6,13);slab(16,7,7,8);line(19,-11,16,10,light);
          for(let i=0;i<4;i++){leaf(8+i*4,-15+i%2*2);leaf(19,9+i)}
          for(const [x,y] of [[13,-13],[18,5]])stamp(x,y,['..gv...','knmknmk','kmkmmmk','.knmnk.','.kmkmk.','..kmk..','...k...']);
          break;
        case 5: // Moonlit ruined circle and blue field flowers
          slab(14,-10,7,8);slab(16,8,6,6);
          for(let i=0;i<4;i++){leaf(17+i,10-i);spark(17+i*2,9-i*2,1,bright,gleam,1)}
          for(let j=0;j<3;j++)dot(6+j*3,-16+j,gleam);
          break;
        case 6: // Palace eaves, gilded tips and maple leaves
          slab(11,-17,11,7);slab(15,7,8,8);
          stamp(10,-22,['............f','...oooo...oef','..oefffeeeeo.','.oecbbcbcbo..','oeedddddedo..','oooooooooo...']);
          for(const [x,y] of [[15,-9],[17,9]])stamp(x-3,y-3,['...m...', 'n.kmk.n','.mnnnm.','kmnwnmk','.mmnmm.','..k.k..','...k...']);
          break;
        case 7: // Stone runnels descending into the flooded corridor
          slab(12,-14,9,6);slab(15,7,8,7);
          for(const y of [-9,5]){box(14,y,5,3,ink);water(16,y+1)}
          box(20,-1,3,1,bright);box(16,3,4,1,dye);break;
        case 8: // Pump room, oxidised pipes and brass gears
          box(17,-14,5,28,ink);box(18,-13,3,26,body);box(18,-13,1,26,light);
          for(const y of [-4,1])slab(16,y,7,4);
          wheel(16,-12,tall?6:5);wheel(17,10,4);break;
        case 9: // Blue toadstools on damp, crumbling stone
          leaf(16,-7);leaf(19,10);fungus(14,-8,tall?5:4);fungus(20,-5,3);
          fungus(17,12,tall?3:4);dot(21,-13,bright);dot(16,0,gleam);break;
        case 10: // Gothic tracery
          slab(13,-15,8,25);slab(12,6,10,8);
          stamp(13,-22,['...f...','..fef..','.feddf.','.edcde.','feacaef','eabobae','aabobaa','obmbmbo','obnbnbo','obwbwbo','obnbnbo','obmbmbo','obooobo','cdddddc']);
          box(16,-6,1,11,white);spark(16,9,2,bright,gleam,2);break;
        case 11: // Riveted red brick sluice
          for(let i=0;i<5;i++)slab(14+i%2,-15+i*6,8,7);
          box(18,-14,3,28,dark);box(18,-14,1,28,bright);
          for(const y of [-13,7]){box(13,y,10,5,dark);box(13,y+1,10,1,bright);dot(16,y+2,gleam);dot(20,y+2,gleam)}
          water(19,-3);break;
        case 12: // Lily pads and twisted roots
          for(let j=0;j<4;j++)quad(10+j,-14,26+j,-3,13+j,12,p[j+1]);
          for(const [x,y] of [[17,-9],[20,3],[18,11]])disc(x,y,5,'#355f3f',3);
          lily(13,-12);lily(19,8);break;
        case 13: // Well of stars
          for(let i=0;i<4;i++)box(9+i*2,-13+i*2,2,2,i%2?white:mid);
          spire(16,-5,12,3);spire(21,-4,8,2);spire(18,13,7,3);spark(11,-15,2,bright,gleam);break;
        case 14: // Ancient roots splitting shale
          for(let j=0;j<5;j++)path([20+j,-18,14+j,-10,19+j,-4,15+j,5,19+j,11,18+j,16],p[j+1]);
          for(let i=0;i<4;i++){line(17,-11+7*i,11,-16+7*i,dark);dot(18,-9+7*i,bright)}
          line(17,11,10,15,mid);break;
        case 15: // Winged reliquary and carved skulls
          stamp(11,-17,['............f','..........ffe','........fffe.','.....fffeee..','...ffeeefffee','.ffedffffee..','ffdeeeeeeffe.','edffffffee...','ddeeeeffe....','ccceee.......']);
          slab(14,4,8,11);stamp(14,5,['.bdddb.','befffeb','beeeeeb','beooeob','bdoeodb','.beoeb.','..ede..','..bcb..']);break;
        case 16: // Luminous spore colonies and mycelium
          for(let i=0;i<5;i++)quad(13,-9,14+roll(11),0,15+roll(8),11,i%2?dark:dye);
          fungus(15,-9,5);fungus(20,1,3);fungus(16,11,4);
          for(let i=0;i<6;i++)dot(11+roll(13),roll(26)-13,i%3?bright:gleam);break;
        case 17: // Memorial rose vines
          quad(19,-17,11,0,22,13,dark);quad(18,-17,10,0,21,13,dye);
          for(let i=0;i<5;i++){leaf(17,-10+i*5);dot(14,-10+i*5,bright)}
          rose(9,-14);rose(17,-11);rose(17,5);rose(20,11);break;
        case 18: // Amethyst hexagons
          spire(17,-4,17,4);spire(13,-5,9,3);spire(21,-5,10,3);
          spire(15,13,9,3);spire(21,14,7,2);break;
        case 19: // Chains, open seal and bronze hooks
          slab(15,-16,7,29);slab(14,6,9,8);chain(19,-17);chain(21,3);
          spark(18,10,2,bright,gleam);break;
        case 20: // Celestial meridian over the abyss
          quad(0,-21,16,-21,21,-5,light);quad(0,-20,16,-20,20,-5,body);
          for(let i=0;i<5;i++)spark(20-i*2,11-i,1,bright,gleam,1);
          spark(14,-14,3,bright,gleam);spark(19,2,2,dye,white);break;
      }
    });
    if(id===5)stamp(-4,-23,['...www..','..ww....','.wnm....','.wnm....','.wnn...w','..wnwww.','...nwn..']);
    if(id===6)spark(0,-15,3,light,white,2);
    if(id===13||id===20)spark(0,-18,3,bright,gleam,4);
  }

  function draw(c,game,still){
    const f=game.floor,i=Abyss.index(game),id=f*7+i;
    if(!cache.has(id))cache.set(id,Abyss.canvas(56,48,ctx=>carve(ctx,id)));
    const x=ThornGame.W/2,y=ThornGame.H/2;
    c.drawImage(cache.get(id),x-28,y-26);
    const phase=still?0:Math.floor(game.clock*3)%6;
    const {dot,box}=Abyss.toolkit(c),j=y-11+(phase>=2&&phase<=4?1:0);
    const ink=Abyss.zoneInk[f][i];
    c.save();
    // A short reflected glint travels away from the player along the steps.
    if(!still&&phase<5)box(x-2,y+lip[5-phase],5,1,ink+'7d');
    for(let u=-4;u<=4;u++){
      const v=j+3-Math.floor(Math.abs(u)*.75);
      box(x+u,v-1,1,3,'#0b0d18');dot(x+u,v,ink);
      if(Math.abs(u)===phase||u===0)dot(x+u,v,'#fffee9')
    }
    c.restore()
  }
  return {draw}
})();
if(typeof module!=='undefined')module.exports=ThornGardenStairs;
