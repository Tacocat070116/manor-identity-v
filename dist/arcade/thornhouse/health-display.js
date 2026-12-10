'use strict';
const ThornHealth=(()=>{
  // Existing combat values and upgrade tables use one unit per original heart.
  function points(hearts){return Math.round(hearts*100*10000)/10000}
  return {points};
})();
if(typeof module!=='undefined')module.exports=ThornHealth;
