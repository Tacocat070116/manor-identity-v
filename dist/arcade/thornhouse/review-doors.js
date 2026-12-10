'use strict';
// The atlas contains three established sets of jambs per floor. Rows pair
// the shut leaf with the open recess at the exact same threshold.
const ThornDoorFinish=(()=>{
  const atlas=new Image();
  atlas.src='art/review-door-details.png';
  const jambs=[
    {shadow:'#192824',edge:'#728376',latch:'#b59b6a'},
    {shadow:'#19292f',edge:'#76868a',latch:'#b7a079'},
    {shadow:'#25232d',edge:'#817a80',latch:'#ae9a7c'}
  ];
  const marks={
    start:['..#..','.###.','#.#.#','..#..','..#..'],
    rest:['..#..','.###.','#####','#...#','.###.'],
    vault:['.###.','#...#','#.#.#','#...#','.###.'],
    store:['.###.','..#..','.###.','#####','.###.'],
    smith:['#.#..','####.','.##..','..#..','..#..']
  };
  function stamp(c,key,top,p){
    const form=marks[key];
    if(!form)return;
    // Destination emblems sit on the pillars, apart from the open/closed leaf.
    for(const x of [-23,18]){
      c.fillStyle=p.shadow;c.fillRect(x-1,top+5,7,7);
      c.fillStyle=p.latch;
      for(let y=0;y<5;y++)for(let col=0;col<5;col++){
        if(form[y][col]==='#')c.fillRect(x+col,top+y+6,1,1);
      }
    }
  }
  function draw(c,floor,room,other,side,clear,t){
    const p=jambs[floor],w=70,h=22,top=side===0?-17:-10;
    const seed=(room.seed^other.seed)>>>0;
    const variant=seed%3;
    const sx=variant*w,sy=(floor*2+Number(!!clear))*h;
    if(atlas.complete&&atlas.naturalWidth){
      c.drawImage(atlas,sx,sy,w,h,-35,top,w,h);
      if(clear&&Math.floor(t*2)%2){
        // Shift only the arrow by one native pixel inside the doorway.
        c.drawImage(atlas,sx+27,sy+4,1,10,-6,top+4,12,10);
        c.drawImage(atlas,sx+29,sy+5,12,8,-6,top+6,12,8);
      }
    }else{
      c.fillStyle=p.shadow;c.fillRect(-18,top,36,19);
      c.fillStyle=p.edge;c.fillRect(-24,top,6,22);c.fillRect(18,top,6,22);
      if(!clear){c.fillStyle=p.latch;c.fillRect(-17,top+9,34,2)}
    }
    stamp(c,other.smith?'smith':other.type,top,p);
  }
  return {draw};
})();
