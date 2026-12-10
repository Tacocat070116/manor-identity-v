'use strict';
const ThornHealth=(()=>{
  // Existing combat values and upgrade tables use one unit per original heart.
  const pointsPerHeart=25;
  function points(hearts){return Math.round(hearts*pointsPerHeart*10000)/10000}
  return {points};
})();
if(typeof module!=='undefined')module.exports=ThornHealth;
