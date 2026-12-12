'use strict';
const ThornControls=(()=>{
  const rows=[
    ['이동','이동 패드',['KeyW','KeyA','KeyS','KeyD']],
    ['조준 공격','전투 화면을 누르는 동안 해당 방향 조준',['ArrowUp','ArrowLeft','ArrowDown','ArrowRight']],
    ['상호작용','제거·구매 버튼',['KeyE']],
    ['기술','캐릭터 기술 버튼',['Space']],
    ['일시 정지','일시 정지 버튼',['Escape']]
  ];
  const keyLabels={ArrowUp:'↑',ArrowLeft:'←',ArrowDown:'↓',ArrowRight:'→',Escape:'Esc'};
  const shortcuts=new Set(rows.flatMap(row=>row[2]));
  function guide(){
    const list=document.createElement('dl');list.className='control-list';
    for(const [action,hint,codes] of rows){
      const row=document.createElement('div'),label=document.createElement('dt'),inputs=document.createElement('dd');
      const keys=document.createElement('span');keys.className='control-keys';
      for(const code of codes){
        const key=document.createElement('kbd');key.textContent=keyLabels[code]??code.replace(/^Key/,'');keys.append(key);
      }
      const pointer=document.createElement('span');pointer.textContent=hint;
      label.textContent=action;inputs.append(pointer,keys);row.append(label,inputs);list.append(row);
    }
    return list;
  }

  // Undo the clockwise CSS fallback for pointer events and sprite alignment.
  function rotated(){
    return getComputedStyle(document.documentElement).getPropertyValue('--play-rotated').trim()==='1';
  }
  function logicalRect(element,turned){
    const box=element.getBoundingClientRect();
    if(!turned)return box;
    return {left:box.top,top:-(box.left+box.width),width:box.height,height:box.width};
  }
  function localPoint(element,event){
    const turned=rotated(),box=logicalRect(element,turned);
    const x=turned?event.clientY:event.clientX;
    const y=turned?-event.clientX:event.clientY;
    return {x:x-box.left,y:y-box.top,width:box.width,height:box.height};
  }
  // A native range can keep tracking the screen's X axis after a CSS quarter-turn.
  // Keep its keyboard and accessibility behavior, but map drags to the visible track.
  function bindVolume(slider){
    let pointer=null,initial;
    function adjust(e){
      const {x,width}=localPoint(slider,e);
      if(!width)return;
      const next=Math.round(100*Math.max(0,Math.min(1,x/width)));
      if(next===slider.valueAsNumber)return;
      slider.valueAsNumber=next;
      slider.dispatchEvent(new Event('input',{bubbles:true}));
    }
    slider.addEventListener('pointerdown',e=>{
      if(pointer!==null||e.button!==0)return;
      e.preventDefault();
      pointer=e.pointerId;initial=slider.valueAsNumber;
      slider.setPointerCapture(pointer);
      slider.focus({preventScroll:true});
      adjust(e);
    });
    // Suppress the browser's second, unrotated range drag on touch devices.
    slider.addEventListener('touchstart',e=>{if(pointer!==null&&e.cancelable)e.preventDefault()},{passive:false});
    slider.addEventListener('pointermove',e=>{if(e.pointerId===pointer)adjust(e)});
    function finish(e){
      if(e.pointerId!==pointer)return;
      if(e.type==='pointerup')adjust(e);
      pointer=null;
      if(slider.hasPointerCapture(e.pointerId))slider.releasePointerCapture(e.pointerId);
      if(initial!==slider.valueAsNumber)slider.dispatchEvent(new Event('change',{bubbles:true}));
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])slider.addEventListener(type,finish);
  }
  function bind({world,stick,skill,interact,playing,pause,focusField}){
    const held=new Set(),move={x:0,y:0};
    let aimAt=null,skillQueued=false,interactionQueued=false;
    function drag(element,update,reset){
      let pointer=null;
      function release(){
        const id=pointer;pointer=null;reset();
        if(id!==null&&element.hasPointerCapture(id))element.releasePointerCapture(id);
      }
      element.addEventListener('pointerdown',e=>{
        if(pointer!==null||e.button!==0||!playing())return;
        e.preventDefault();focusField();pointer=e.pointerId;element.setPointerCapture(pointer);update(e);
      });
      element.addEventListener('pointermove',e=>{if(e.pointerId===pointer)update(e)});
      for(const type of ['pointerup','pointercancel','lostpointercapture']){
        element.addEventListener(type,e=>{if(e.pointerId===pointer)release()});
      }
      return release;
    }
    const resetMove=drag(stick,e=>{
      const b=localPoint(stick,e),r=b.width*.4;
      if(!r)return;
      const x=(b.x-b.width/2)/r,y=(b.y-b.height/2)/r;
      const n=Math.hypot(x,y);
      move.x=n<.15?0:x/Math.max(1,n);move.y=n<.15?0:y/Math.max(1,n);
      stick.firstElementChild.style.transform='translate('+move.x*r*.73+'px,'+move.y*r*.73+'px)';
    },()=>{move.x=move.y=0;stick.firstElementChild.style.transform=''});
    const resetAim=drag(world,e=>{
      const box=localPoint(world,e);
      if(box.width&&box.height)aimAt={x:box.x*world.width/box.width,y:box.y*world.height/box.height};
    },()=>{aimAt=null});
    function queue(button){
      if(!playing()||button.disabled||button.hidden)return;
      if(button===skill)skillQueued=true;else interactionQueued=true;
    }
    for(const button of [skill,interact]){
      button.addEventListener('pointerdown',e=>{if(e.button===0&&playing()){e.preventDefault();focusField();queue(button)}});
      button.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType)queue(button)});
    }
    window.addEventListener('keydown',e=>{
      if(!playing()||!shortcuts.has(e.code)||e.metaKey||e.ctrlKey||e.altKey)return;
      const target=e.target;
      if(target instanceof Element&&(target.closest('input,select,textarea')||target.isContentEditable))return;
      if(e.code==='Escape'){e.preventDefault();pause();return}
      if(e.code==='Space'&&target instanceof HTMLButtonElement&&target!==skill)return;
      e.preventDefault();
      if(!e.repeat&&!held.has(e.code)){
        if(e.code==='Space')queue(skill);
        else if(e.code==='KeyE')queue(interact);
      }
      held.add(e.code);
    });
    window.addEventListener('keyup',e=>held.delete(e.code));

    function read(player){
      let ax=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
      let ay=Number(held.has('ArrowDown'))-Number(held.has('ArrowUp'));
      if(!ax&&!ay&&aimAt){
        const dx=aimAt.x-player.x,dy=aimAt.y-player.y;
        if(Math.hypot(dx,dy)>=2){
          // Pointing and arrow keys share the eight existing manual aim directions.
          const angle=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4);
          ax=Math.round(Math.cos(angle));ay=Math.round(Math.sin(angle));
        }
      }
      const input={x:move.x+Number(held.has('KeyD'))-Number(held.has('KeyA')),
        y:move.y+Number(held.has('KeyS'))-Number(held.has('KeyW')),ax,ay,dash:skillQueued,tool:interactionQueued};
      skillQueued=interactionQueued=false;return input;
    }
    function clear(){held.clear();skillQueued=interactionQueued=false;resetMove();resetAim()}
    return {read,clear};
  }
  return {guide,bind,bindVolume,rotated,logicalRect};
})();
