'use strict';
const ThornSurvivalTempering=(()=>{
  const setting=(label,unit,base,step)=>({label,unit,base,step});
  const seconds=(label,base,step)=>setting(label,'초',base,step);
  const range=(label,base,step)=>setting(label,'px',base,step);
  const health=(label,base,step)=>setting(label,'칸',base,step);
  const cooldown=(base,step)=>seconds('재사용 시간',base,step);

  const specs={
    survival01:cooldown(6,-.4),
    survival02:seconds('매듭 지속시간',3,.3),
    survival03:seconds('쳐내기 가능 시간',.35,.04),
    survival04:range('가시밭 제거 반경',42,4),
    survival05:seconds('덧문 지속시간',2.5,.3),
    survival06:seconds('몸통 통과 시간',.5,.05),
    survival07:range('포효 반경',53,5),
    survival08:range('돌진 감지 반경',33,3),
    survival09:health('비상약 회복량',.5,.125),
    survival10:range('적탄 감지 반경',45,4),
    survival11:seconds('지면 회피 시간',.8,.08),
    survival12:cooldown(6,-.4),
    survival13:seconds('적탄 동결 시간',.8,.08),
    survival14:seconds('서명 지속시간',3,.3),
    survival15:seconds('부활 무적 시간',1.2,.15),
    survival16:seconds('허물 지속시간',2,.25),
    survival17:cooldown(5,-.35),
    survival18:seconds('속박 시간',.9,.1),
    survival19:seconds('석류석 회수 시간',2.4,.3),
    survival20:range('묘상 성장 반경',47,4),
    survival21:seconds('올가미 지속시간',1.5,.15),
    survival22:health('세 잎 완성 회복량',1,.25),
    survival23:seconds('연기 지속시간',2.2,.25),
    survival24:seconds('충돌 예측 시간',.8,.1),
    survival25:seconds('공격 기억 시간',6,.5),
    survival26:range('뱃삯 대상 반경',31,3),
    survival27:seconds('가시 예고 연장 시간',.45,.05),
    survival28:setting('방마다 연사 차단 횟수','회',1,1),
    survival29:seconds('그루터기 지속시간',3,.3),
    survival30:cooldown(3,-.2),
    survival31:seconds('붕대 감는 시간',.9,-.07),
    survival32:range('퍼티 감지 반경',94,8),
    survival33:cooldown(7,-.5),
    survival34:seconds('적 사격 지연 시간',.5,.05),
    survival35:health('하트 회수 발동 체력',1,.25),
    survival36:cooldown(7,-.5),
    survival37:cooldown(6,-.4),
    survival38:health('방명록 회복량',.75,.125),
    survival39:health('안감 발동 체력',1.5,.25),
    survival40:cooldown(3,-.2),
    survival41:range('퇴로 탐색 반경',68,5),
    survival42:setting('안전한 틈의 각도','°',60,6),
    survival43:range('반사탄 감지 반경',40,3),
    survival44:range('뜰채 포획 반경',64,5),
    survival45:seconds('쐐기 속박 시간',.8,.08),
    survival46:seconds('적 도주 시간',.75,.08),
    survival47:seconds('차를 식히는 시간',12,-1),
    survival48:range('빗물받이 감지 반경',72,5),
    survival49:seconds('구명줄 지속시간',2,.2)
  };
  const fused={
    survival13:['survival24',seconds('추적탄 동결 시간',1.2,.08)],
    survival09:['survival31',health('압박대 회복량',.75,.125)],
    survival30:['survival10',cooldown(4,-.3)],
    survival31:['survival09',seconds('압박대 감는 시간',.7,-.06)],
    survival36:['survival42',cooldown(5,-.35)],
    survival42:['survival36',range('안전한 물길 폭',8,1)]
  };
  function specFor(g,id){
    const pair=fused[id];
    return pair&&g.inventory?.[pair[0]]?pair[1]:specs[id];
  }
  function value(g,id){
    const spec=specFor(g,id);
    const rank=Math.max(0,Math.min(3,Math.trunc(g.smithRanks?.[id])||0));
    return Math.round((spec.base+spec.step*rank)*1000)/1000;
  }
  return {specs,specFor,value};
})();
if(typeof module!=='undefined')module.exports=ThornSurvivalTempering;
