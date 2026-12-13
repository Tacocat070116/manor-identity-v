'use strict';
const ThornSurvivors=(()=>{
  const roster={},upcoming={};
  const isPlayable=id=>typeof id==='string'&&Object.hasOwn(roster,id);
  return {defaultId:null,roster,upcoming,isPlayable};
})();
if(typeof module!=='undefined')module.exports=ThornSurvivors;
