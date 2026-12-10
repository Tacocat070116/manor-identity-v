'use strict';
const ThornRoomWalls=(()=>{
  // Everything is painted into the cached background, within the existing wall bands.
  function box(c,x,y,w,h,ink){
    c.fillStyle=ink;c.fillRect(x,y,w,h);
  }
  function line(c,x,y,x1,y1,ink){
    const dx=Math.abs(x1-x),dy=-Math.abs(y1-y),sx=x<x1?1:-1,sy=y<y1?1:-1;
    let err=dx+dy;
    c.fillStyle=ink;
    while(true){
      c.fillRect(x,y,1,1);
      if(x===x1&&y===y1)return;
      const d=2*err;
      if(d>=dy){err+=dy;x+=sx}
      if(d<=dx){err+=dx;y+=sy}
    }
  }
  function pane(c,x,y,w,h,bright){
    const frame='#273d3b',glass=bright?'#a3aa91':'#526c69',edge=bright?'#c4c3a2':'#84998a';
    box(c,x,y,w,h,frame);box(c,x+1,y+1,w-2,h-3,glass);
    // The recessed glass picks up the surrounding frame at its edges.
    box(c,x+2,y+2,w-4,2,bright?'#949e86':'#4b635f');
    box(c,x+w-3,y+3,2,h-6,bright?'#8c9982':'#49605d');
    box(c,x+1,y+1,w-2,1,edge);box(c,x+1,y+2,1,h-4,edge);
    // Two broad, stepped reflections read as glass even in a narrow side view.
    for(let k=0;k<h-4;k++){
      const start=x+3+(h-5-k);
      if(start+3<x+w-1){
        box(c,start-1,y+2+k,1,1,bright?'#adb49a':'#5a7570');
        box(c,start,y+2+k,3,1,bright?'#b9bda0':'#688380');
      }
      if(start+6<x+w-1)box(c,start+5,y+2+k,1,1,bright?'#c4c3a2':'#77918a');
    }
    box(c,x+1,y+h-3,w-2,1,bright?'#818d7d':'#49605f');
  }
  function windowX(seed){return 31+(seed>>>0)%11}
  function greenhouse(c,game,W,H){
    const iron='#334a47',mid='#62786b',rim='#94a091';
    box(c,0,0,W,22,'#2e4140');
    for(let x=3;x<W;x+=38){
      pane(c,x+2,3,16,14,false);pane(c,x+18,3,16,14,false);
      line(c,x+2,14,x+12,4,iron);line(c,x+33,14,x+23,4,iron);
      box(c,x+16,4,3,13,iron);box(c,x+16,4,1,13,mid);
      box(c,x-1,2,3,17,iron);box(c,x-1,3,1,15,rim);
      box(c,x-2,16,6,3,mid);box(c,x-1,17,3,1,'#b0a382');
    }
    box(c,0,0,W,2,iron);box(c,0,2,W,1,mid);
    box(c,0,18,W,2,iron);box(c,0,20,W,1,rim);box(c,0,21,W,1,mid);
    box(c,0,H-15,W,15,iron);
    for(let x=4;x<W;x+=38){
      box(c,x,H-12,32,7,'#455b53');box(c,x+1,H-12,30,1,mid);
      box(c,x+2,H-7,28,1,'#344b46');box(c,x-2,H-12,2,11,mid);
      box(c,x+5,H-9,10,1,'#51675c');
    }
    const sill=windowX(game.room.seed);
    box(c,sill-2,H-15,54,13,'#4c5d53');
    for(let i=0;i<3;i++)pane(c,sill+i*17,H-14,16,11,true);
    box(c,sill-2,H-3,54,1,'#a8a88a');
    box(c,0,H-2,W,2,'#293b39');
    for(const x of [0,W-13]){
      box(c,x,17,13,H-29,iron);
      const inner=x===0?x+11:x+1;
      for(let y=20;y<H-17;y+=24){
        box(c,x+3,y,7,21,'#4c655e');
        line(c,x+3,y+14,x+9,y+8,'#648178');
        box(c,x+3,y+20,7,1,'#2a4340');box(c,x+1,y-1,11,2,mid);
      }
      box(c,inner,21,1,H-38,rim);
    }
    box(c,14,22,W-28,3,'#2d393b');
    box(c,13,H-17,W-26,2,mid);
  }
  function course(c,y,h,width,offset,W,rand,palette){
    for(let left=-offset;left<W;){
      const w=width+Math.floor(rand()*8);
      const color=palette[3+Math.floor(rand()*(palette.length-3))];
      box(c,left+1,y,w-1,h-1,color);
      box(c,left+1,y,1,h-2,palette[1]);box(c,left+2,y,w-3,1,palette[0]);
      box(c,left+w-2,y+1,1,h-2,palette[2]);box(c,left+3,y+h-2,w-4,1,palette[2]);
      // Break the unbroken bevel with softer stone shoulders. Reuse the
      // existing dimensions to keep seeded walls and all fixture positions.
      c.save();c.globalAlpha=.32;
      const run=4+(w%7),cut=left+3+(w%3)*3;
      box(c,cut,y+1,run,1,palette[0]);box(c,cut+2,y+2,run-2,1,palette[1]);
      box(c,left+w-run-4,y+h-3,run,1,palette[2]);
      c.restore();
      if(rand()<.40){
        const chip=left+5+Math.floor(rand()*(w-12));
        box(c,chip,y+1,4,1,color);box(c,chip+2,y+2,3,1,palette[1]);
      }
      left+=w;
    }
  }
  function pipeCollar(c,x,y){
    box(c,x,y,5,7,'#2b393e');box(c,x+1,y,3,6,'#70857d');
    box(c,x+2,y+1,1,4,'#52676a');box(c,x,y+4,2,1,'#abb0a1');
  }
  function canal(c,W,H,r){
    const stone=['#647674','#526767','#34454b','#445958','#4a5e60','#485d60','#415758'];
    box(c,0,0,W,22,'#28393e');
    course(c,1,10,26,10,W,r,stone);course(c,11,10,30,26,W,r,stone);
    box(c,3,4,W-6,6,'#2f3f44');box(c,3,4,W-6,1,'#8a9a92');box(c,3,5,W-6,2,'#62787a');
    box(c,3,7,W-6,1,'#4e676c');
    for(let x=19;x<W-8;x+=49)pipeCollar(c,x,3);
    for(const x of [110,W-158]){
      // A short blind branch with a bolted flange remains well clear of the door.
      box(c,x,6,5,9,'#283d43');box(c,x,6,2,8,'#70867c');
      box(c,x-2,13,9,3,'#516769');box(c,x-1,13,7,1,'#a2a897');
      box(c,x-2,14,2,1,'#c0b29b');box(c,x+5,14,1,1,'#93a099');
    }
    box(c,0,20,W,2,'#6c7c79');box(c,14,22,W-28,3,'#304348');
    box(c,0,H-15,W,15,'#26393f');course(c,H-14,12,27,13,W,r,stone);
    box(c,0,H-4,W,2,'#384d50');box(c,13,H-17,W-26,2,'#6c7d79');
    for(let x=25;x<W-18;x+=59){
      box(c,x,H-12,12,5,'#36494d');box(c,x+1,H-12,10,1,'#7b8a81');
      box(c,x+1,H-10,2,1,'#97a297');box(c,x+8,H-10,2,1,'#97a297');
    }
    for(const x of [0,W-13]){
      box(c,x,17,13,H-29,'#314449');
      for(let y=19;y<H-17;y+=21){
        box(c,x+2,y+1,9,18,'#465e61');box(c,x+1,y,11,1,'#75857f');
        box(c,x+2,y+14,9,4,'#42565a');
      }
      box(c,x+3,17,5,H-32,'#2c4248');box(c,x+4,17,2,H-32,'#668184');
      for(let y=30;y<H-18;y+=47){
        box(c,x+2,y,7,4,'#3e5357');box(c,x+2,y,7,1,'#889995');box(c,x+3,y+1,1,2,'#92a193');
      }
    }
  }
  function relief(c,x,y){
    // A flat chisel-cut thorn on a blind stone face.
    line(c,x-7,y+3,x+6,y-2,'#514d55');line(c,x-7,y+2,x+6,y-3,'#877779');
    line(c,x-2,y+1,x-3,y-3,'#867678');line(c,x+2,y-1,x+3,y+2,'#8f7b78');
  }
  function crypt(c,W,H,r){
    const stone=['#72686c','#625961','#37323b','#514750','#4c444e','#584d54','#534950'];
    box(c,0,0,W,22,'#29262f');
    course(c,0,7,34,0,W,r,stone);course(c,7,14,43,19,W,r,stone);
    for(let x=39;x<W-10;x+=95){
      // Mortised buttress caps carry the lintel. The stone face beneath is solid.
      box(c,x-6,3,14,4,'#4e454e');box(c,x-6,2,13,1,'#897a7a');
      box(c,x-5,7,12,2,'#76696a');box(c,x-4,7,10,11,'#544951');box(c,x-4,7,1,10,'#847477');
      box(c,x+4,8,1,9,'#37313b');box(c,x-6,17,14,3,'#665b63');
      box(c,x-6,17,13,1,'#8a7a79');box(c,x-7,20,16,1,'#403a44');
      relief(c,x+22,12);
    }
    for(const x of [88,346]){
      // Shallow joints describe a row of wedge stones, closed by the lintel below.
      for(let i=-2;i<=2;i++){
        const from=x+i*6,to=x+i*8;
        line(c,from,6,to,1,'#3b343e');line(c,from+1,6,to+1,1,'#75696b');
      }
    }
    for(const x of [7,W-105]){
      line(c,x,2,x+8,4,'#7e695f');line(c,x+8,4,x+17,4,'#6c5856');
      line(c,x+8,4,x+11,8,'#6b5754');line(c,x+11,8,x+16,10,'#4a3d43');
      line(c,x+16,10,x+20,15,'#473b41');line(c,x+17,4,x+26,7,'#504146');
    }
    box(c,0,21,W,1,'#887778');box(c,14,22,W-28,3,'#342f39');
    box(c,0,H-15,W,15,'#302a34');course(c,H-14,12,40,19,W,r,stone);
    for(let x=28;x<W-10;x+=87){
      line(c,x,H-11,x+6,H-9,'#352e39');line(c,x+6,H-9,x+15,H-10,'#352e39');
      line(c,x+9,H-9,x+11,H-6,'#493d42');
      line(c,x+7,H-8,x+12,H-9,'#73605d');
    }
    box(c,13,H-17,W-26,2,'#6e6268');
    for(const x of [0,W-13]){
      box(c,x,17,13,H-29,'#312c36');
      for(let y=18;y<H-17;y+=29){
        box(c,x+1,y+1,11,26,'#534951');box(c,x+1,y,10,1,'#796a6d');
        box(c,x+2,y+2,1,23,'#695d65');box(c,x+1,y+24,11,2,'#403943');
        if(y%2===0){box(c,x+2,y+9,9,3,'#655860');box(c,x+2,y+9,8,1,'#877778')}
      }
    }
  }
  function draw(c,game){
    const {width:W,height:H}=c.canvas;
    const r=ThornDungeon.seeded((game.room.seed>>>0)^0x6d3bc75);
    if(game.floor===0)greenhouse(c,game,W,H);
    else if(game.floor===1)canal(c,W,H,r);
    else crypt(c,W,H,r);
  }
  return {draw,windowX};
})();
