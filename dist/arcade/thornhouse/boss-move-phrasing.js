'use strict';
const ThornBossPhrasing=(()=>{
  // Each letter selects one of this particular animal's two drawn gestures
  // for one scored release. For example the angler's B works its lure, while
  // its A snaps the jaw. A dash leaves a travelling effect to resolve on its
  // own. The last character repeats for any extended or enraged finale.
  const phrases={
    '움직이는 해시계침':'AAAA','비어 있는 시각':'BBB','한낮의 그림자':'A-',
    '시침질':'ABABA','접힌 옷단':'B-B-','되돌아오는 북':'AB',
    '종 속으로':'BBB','금 사이로 새는 울림':'A-','엇박 쇳소리':'A-B-A-',
    '닫히는 집게턱':'AA','눈금 재기':'BA','걸쇠 세 칸':'BBBA',
    '열린 벌집':'A-','촛농 고임':'BBB','벌방을 떠나는 침':'AA--',
    '우산살 빗방울':'A-','뒤집힌 우산':'AAB','비 사이의 통로':'B-',
    '가위 날 모으기':'AA','세 걸음 토끼뜀':'ABBABA','십자 재단':'BA-',
    '벽치기 구슬':'AA','구슬 구멍':'BB--','흩어지는 구슬치기':'A-',
    '굴뚝 세 개':'BBA','꺼진 숯의 속불':'AA--','검댕 역분사':'BB',
    '팽팽한 연줄':'BB-','마름모 접기':'AAA','바람을 탄 꼬리':'BABB',
    '거울 맞댄 뿔':'AB-','반사 도약':'BABA-','겹친 반사광':'AAB',
    '날실 고르기':'AAA','북이 오가는 길':'ABA-A---','직조 틀 조이기':'BB-',
    '발건반 음계':'AA-A-A-A--','끊긴 화음':'A-','잔음의 합창':'B-B-B-',
    '엇갈린 물받이':'ABA','수문 넘치기':'AAAB','물동이 쏟기':'B-B-A-A-',
    '책장 접기':'AA','등매듭 박기':'BBBBB-','책갈피 뽑기':'ABB-',
    '세 걸음 왈츠':'AABBAA-','발끝의 소용돌이':'BBB','무너지는 커튼콜':'BBA',
    '분기 선로':'AABB','완충기 반동':'AABB','건널목 신호':'BB-',
    '가짜 등불':'BAAA','부레 기포':'BBB','벌어진 턱':'AA-',
    '윗알과 아랫알':'AB-B--B','자리 올림':'B-B-A','한 줄 비우기':'AAAB',
    '서서히 펴는 살':'AAAAA','되감기는 부챗살':'ABBA','합죽선 찌르기':'BBBB',
    '쌍성의 공전':'A-','황도의 틈':'BB','중력 돛':'AAB-B',
    '장미창의 파편':'B-B--','버팀벽 행렬':'AAA','닫히는 제단문':'AA--',
    '잘록한 모래목':'AB--','뒤집힌 낙사':'AAAAA-','모래폭포':'A-',
    '꼭두각시의 세 줄':'AAA--','무대 횡단':'ABAB','매듭 바꿔치기':'BA---',
    '성벽의 룩':'AAA','도약하는 기사':'BABA','흑백 반전':'ABB',
    '풀무의 숨':'ABB','가마바닥의 균열':'B-','잿불 끌기':'B-',
    '터지는 적재함':'B-B-B--','뿌리 닻':'AAA--','갈라지는 발아점':'A-',
    '달그림자 사이':'BBB','달을 딛는 발':'AABAAB','차고 기우는 달':'BBAAB',
    '전철기 분기':'A-','차단기가 내리면':'BA-','끊어진 객차':'BBAB',
    '갈라진 번개 지휘봉':'A-','쉼표 뒤의 속주':'BAAAA','폭풍의 합주':'ABBA',
    '껍질의 파열선':'A-','엇물린 쇠사슬':'A-','녹각의 가지치기':'ABBA',
    '낫날의 빈틈':'AB-','감전 수차':'ABBBA','향로의 세 숨':'ABA-',
    '접목 자국':'A-','월류 수문':'ABAB','뿌리 심박':'AAAB-'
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
  // Keep the original score index when a remote impact falls between two
  // releases. Health can change during playback; the cast's scheduled beats
  // already include the enraged extensions, if any.
  const tracks=new WeakMap();
  function bodyTrack(cast){
    const cached=tracks.get(cast);
    if(cached)return cached;
    let phrase=phrases[cast.name];
    if(!phrase)return null;
    // In the longer score each buttress throws debris before the next rises.
    if(cast.name==='버팀벽 행렬'&&cast.beats.length===8)phrase='A-A-A-A-';
    const beats=[];
    let gestures='';
    for(let i=0;i<cast.beats.length;i++){
      const gesture=phrase[Math.min(i,phrase.length-1)];
      if(gesture==='-')continue;
      beats.push(cast.beats[i]);
      gestures+=gesture;
    }
    const track={beats,gestures};
    tracks.set(cast,track);
    return track;
  }
  function pick(e,frame){
    const cast=e.cast;
    if(!cast){
      if(frame<0)return frame;
      if(e.stepping&&(e.charge>0||e.slide>0)&&e.age-(e.legacyStrikeAge??-Infinity)>.13)return -1;
      const action=classic[e.court.name]?.[e.action];
      return action?frame%7+(action==='B'?7:0):frame;
    }
    if(!cast.beats?.length||cast.replied||frame<0)return frame;
    const track=bodyTrack(cast);
    const beats=track?.beats||cast.beats;
    let next=0;
    while(next<beats.length&&beats[next]<=cast.time+1e-8)next++;
    const prev=next-1;
    // Hooves, wheels and wings still work during a traversing attack. Restore
    // the scored body at both departure and landing so contact stays readable.
    if(e.stepping&&cast.motion&&cast.time-(beats[prev]??-Infinity)>.13&&
      (beats[next]??Infinity)-cast.time>.13)return -1;
    if(!track)return frame;
    const phase=frame%7,beat=phase<4?next:prev;
    const gesture=track.gestures[Math.max(0,Math.min(beats.length-1,beat))];
    return phase+(gesture==='B'?7:0);
  }
  return {pick,bodyTrack};
})();
