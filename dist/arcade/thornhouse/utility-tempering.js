'use strict';
const ThornUtilityTempering=(()=>{
  const rows=[
    ['동시에 감정하는 장애물','개',1,1],
    ['돌 해체 거리','px',32,8],
    ['예금 이자','코인',2,1],
    ['항아리당 진열 교체','회',1,1],
    ['방마다 배달할 코인','개',1,1],
    ['책갈피까지 안내할 경로','칸',1,1],
    ['연쇄 개봉 거리','px',85,10],
    ['물건을 꺼낸 뒤 공구 대기시간','초',.32,-.04],
    ['층당 표본 종류','종',6,1],
    ['층당 특성 회수 횟수','회',1,1],
    ['첫 제작 조각 절약량','개',1,1],
    ['증원 경고 후 준비 시간','초',.95,.2],
    ['선발대 위험 수당','코인',2,1],
    ['층당 재추첨 횟수','회',1,1],
    ['한 번 증류해 얻는 조각','개',1,1],
    ['조각 회수 반경','px',140,15],
    ['예약이 유지되는 유물 선택','회',1,1],
    ['층당 지름길 개설','회',1,1],
    ['상자 밀기 조작 거리','px',31,6],
    ['씨방 항아리의 상품','개',2,1],
    ['향씨 지속시간','초',2.4,.4],
    ['뿌리 엄폐물 내구도','',4,1],
    ['발자국 되감기 시간','초',1.5,.25],
    ['귀환을 쓸 수 있는 방의 최대 출구','개',1,1],
    ['재방문 이동 속도 증가','%',30,5],
    ['외상으로 받는 금액','코인',4,1],
    ['순찰 임무 특성 보상','점',1,1],
    ['모종삽 작업 거리','px',35,6],
    ['짐칸 용량','개',3,1],
    ['층당 주문 횟수','회',1,1],
    ['항아리당 교환 횟수','회',1,1],
    ['층당 후퇴 횟수','회',1,1],
    ['층당 문패 이동 횟수','회',2,1],
    ['방마다 조사할 수 있는 문','개',1,1],
    ['동시에 관찰하는 적','기',1,1],
    ['층당 잔돈 교환','회',3,1],
    ['해체로 얻는 조각','개',3,1],
    ['샘물을 뜨는 거리','px',40,10],
    ['장애물 측정 거리','px',90,12],
    ['남은 유물까지 안내할 경로','칸',1,1],
    ['무피격 성공 지급액','코인',4,1],
    ['탈곡 범위','px',80,10],
    ['표본 하나의 판매액','코인',2,1],
    ['받침 하나의 환급액','코인',1,1],
    ['편지로 받는 추가 후보','개',1,1],
    ['마름자 재사용 시간','초',6,-.65],
    ['방마다 적 위치 교환','회',1,1]
  ];
  const id=n=>typeof n==='string'?n:'utility'+String(n).padStart(2,'0');
  const specs=Object.fromEntries(rows.map(([label,unit,base,step],index)=>[id(index+1),{label,unit,base,step}]));
  const rank=(g,key)=>Math.max(0,Math.min(3,g.smithRanks?.[key]||0));
  const shared={
    utility30:['utility31','층당 맞교환 주문'],utility31:['utility30','층당 맞교환 주문'],
    utility32:['utility33','층당 대피소 후퇴'],utility33:['utility32','층당 대피소 후퇴']
  };
  const liveObservation={label:'날갯짓 관찰 거리',unit:'px',base:45,step:8};
  function specFor(g,input){
    const key=id(input),pair=shared[key];
    // Both components of these fusions improve the same pool of charges.
    if(pair&&g.inventory[key]&&g.inventory[pair[0]]){
      return {label:pair[1],unit:'회',base:1+rank(g,pair[0]),step:1};
    }
    if(key==='utility35'&&g.inventory.utility43)return liveObservation;
    if(key==='utility03'&&g.inventory.utility36)return {...specs[key],label:'적립 한 번당 만기 조각',unit:'개'};
    if(key==='utility36'&&g.inventory.utility03)return {...specs[key],label:'층당 적립 또는 잔돈 교환'};
    if(key==='utility38'&&g.inventory.utility15)return {...specs[key],label:'증류통에 담는 거리'};
    return specs[key];
  }
  function value(g,input){
    const key=id(input),s=specFor(g,key);
    return Math.round((s.base+s.step*rank(g,key))*1000)/1000;
  }
  return {specs,specFor,value};
})();
if(typeof module!=='undefined')module.exports=ThornUtilityTempering;
