'use strict';
const ThornBossPhrasing=(()=>{
  // Each letter selects one of this particular animal's two drawn gestures
  // for one scored release. For example the angler's B works its lure, while
  // its A snaps the jaw. The last gesture carries through an extended finale.
  const phrases={
    '움직이는 해시계침':'AAAA','비어 있는 시각':'BBB','한낮의 그림자':'ABB',
    '시침질':'ABABA','접힌 옷단':'BABA','되돌아오는 북':'AB',
    '종 속으로':'BBB','금 사이로 새는 울림':'AAA','엇박 쇳소리':'AABBAA',
    '닫히는 집게턱':'AA','눈금 재기':'BA','걸쇠 세 칸':'BBBA',
    '열린 벌집':'AAAAA','촛농 고임':'BBB','벌방을 떠나는 침':'AABB',
    '우산살 빗방울':'ABB','뒤집힌 우산':'AAB','비 사이의 통로':'BA',
    '가위 날 모으기':'AA','세 걸음 토끼뜀':'ABBABA','십자 재단':'BAB',
    '벽치기 구슬':'AA','구슬 구멍':'BBAA','흩어지는 구슬치기':'ABB',
    '굴뚝 세 개':'BBA','꺼진 숯의 속불':'AABB','검댕 역분사':'BB',
    '팽팽한 연줄':'BBA','마름모 접기':'AAA','바람을 탄 꼬리':'BABB',
    '거울 맞댄 뿔':'ABA','반사 도약':'BABA','겹친 반사광':'AAB',
    '날실 고르기':'AAA','북이 오가는 길':'ABABABAB','직조 틀 조이기':'BB',
    '발건반 음계':'AAAAA','끊긴 화음':'ABB','잔음의 합창':'BABABA',
    '엇갈린 물받이':'ABA','수문 넘치기':'AAAB','물동이 쏟기':'BBBA',
    '책장 접기':'AA','등매듭 박기':'BBB','책갈피 뽑기':'ABB',
    '세 걸음 왈츠':'AABBAA','발끝의 소용돌이':'BBB','무너지는 커튼콜':'BBA',
    '분기 선로':'AABB','완충기 반동':'AABB','건널목 신호':'BBA',
    '가짜 등불':'BAAA','부레 기포':'BBB','벌어진 턱':'AAA',
    '윗알과 아랫알':'ABABAB','자리 올림':'BBBA','한 줄 비우기':'AAAB',
    '서서히 펴는 살':'AAAAA','되감기는 부챗살':'ABBA','합죽선 찌르기':'BBBB',
    '쌍성의 공전':'ABAB','황도의 틈':'BB','중력 돛':'AAB',
    '장미창의 파편':'BBB','버팀벽 행렬':'AAA','닫히는 제단문':'AAB',
    '잘록한 모래목':'ABB','뒤집힌 낙사':'AAAAABBBBB','모래폭포':'ABB',
    '꼭두각시의 세 줄':'AAAB','무대 횡단':'ABAB','매듭 바꿔치기':'BABA',
    '성벽의 룩':'AAA','도약하는 기사':'BABA','흑백 반전':'ABB',
    '풀무의 숨':'ABB','가마바닥의 균열':'BAA','잿불 끌기':'BBB',
    '터지는 적재함':'BBBB','뿌리 닻':'AAAB','갈라지는 발아점':'ABBBB',
    '달그림자 사이':'BBB','달을 딛는 발':'AABAAB','차고 기우는 달':'BBAAB',
    '전철기 분기':'ABA','차단기가 내리면':'BAA','끊어진 객차':'BBAB',
    '갈라진 번개 지휘봉':'AAAB','쉼표 뒤의 속주':'BAAAA','폭풍의 합주':'ABBA',
    '껍질의 파열선':'ABA','엇물린 쇠사슬':'AB','녹각의 가지치기':'ABBA',
    '낫날의 빈틈':'ABA','감전 수차':'ABBBA','향로의 세 숨':'ABAB',
    '접목 자국':'AAB','월류 수문':'ABAB','뿌리 심박':'AAABB'
  };
  // The original nine guardians also have named engine attacks which predate
  // the scored patterns above. Route each action through that guardian's body.
  const classic={
    '온실의 갑각왕':{dash:'A',ring:'B',mortar:'A',fork:'B',trail:'A'},
    '사슬집게 대장':{pincer:'A',hook:'A',mine:'B',rail:'A',recoil:'B'},
    '뿌리뿔 군주':{trail:'B',cross:'B',hop:'A',flare:'B',ring:'A'},
    '전정의 사마귀':{hook:'A',fork:'B',rail:'A',burst:'B',drift:'A'},
    '수차뱀장어':{bank:'B',spiral:'A',trail:'B',pincer:'A',dash:'B'},
    '잿불 향로지기':{flare:'B',mortar:'A',pincer:'B',cross:'A',recoil:'B'},
    '접목지기':{fan:'B',charge:'A',ring:'B',scissors:'A',furrow:'A'},
    '수로의 파수꽃':{ring:'B',bloom:'B',fan:'A',wheel:'B',scissors:'A',charge:'A'},
    '온실의 심장':{bloom:'A',ring:'A',charge:'B',furrow:'B',wheel:'A',scissors:'B',lattice:'B'}
  };
  function pick(e,frame){
    const cast=e.cast;
    if(!cast){
      if(frame<0)return frame;
      if(e.stepping&&(e.charge>0||e.slide>0)&&e.age-(e.legacyStrikeAge??-Infinity)>.13)return -1;
      const action=classic[e.court.name]?.[e.action];
      return action?frame%7+(action==='B'?7:0):frame;
    }
    const beats=cast.beats;
    if(!beats?.length||cast.replied)return frame;
    let next=beats.findIndex(at=>at>cast.time+1e-8);
    if(next<0)next=beats.length;
    const prev=next-1;
    // Hooves, wheels and wings still work during a traversing attack. Restore
    // the scored body at both departure and landing so contact stays readable.
    if(e.stepping&&cast.motion&&cast.time-(beats[prev]??-Infinity)>.13&&
      (beats[next]??Infinity)-cast.time>.13)return -1;
    const sequence=phrases[cast.name];
    if(!sequence||frame<0)return frame;
    const phase=frame%7,beat=phase<4?next:prev;
    const gesture=sequence[Math.max(0,Math.min(sequence.length-1,beat))];
    return phase+(gesture==='B'?7:0);
  }
  return {pick};
})();
