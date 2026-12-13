'use strict';
// One compiler serves combat, codex, offline playback and the route tests.
// The immutable source geometry is sampled with elapsed time, never frame count.
const FlorabyssReview=(()=>{
  // Use the room's native grid for both damage geometry and indexed terrain.
  const {W,H}=typeof ThornDungeon==='undefined'?{W:512,H:360}:ThornDungeon;
  const CX=W/2,CY=H/2;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
  const score={
  "boss": [
    [
      "심연의 꽃왕",
      "왕관 개화",
      "옥좌의 가시",
      "닫히는 화관"
    ],
    [
      "일식의 성녀",
      "빛의 가림막",
      "백색 성흔",
      "마지막 날갯짓"
    ],
    [
      "향로의 집행관",
      "추의 왕복",
      "참회의 사슬",
      "향불의 메아리"
    ],
    [
      "산호 대공",
      "산호초 융기",
      "쌍집게",
      "밀려오는 산호"
    ],
    [
      "유리나방 황후",
      "겹눈의 환영",
      "깨어진 날개",
      "유리비"
    ],
    [
      "천년의 묘목",
      "뿌리 회수",
      "속 빈 심재",
      "꽃등의 길"
    ],
    [
      "흑조의 지휘자",
      "검은 지휘봉",
      "깃털 협주곡",
      "끝마디"
    ],
    [
      "침몰한 종탑",
      "파문이 번진 자리",
      "가라앉는 종",
      "물속 종지부"
    ],
    [
      "백야의 망루",
      "탑의 시선",
      "회전 백광",
      "하늘의 낙인"
    ],
    [
      "장막의 거미",
      "장막 짜기",
      "얽힌 장막",
      "쌍실 봉합"
    ],
    [
      "달을 낚는 자",
      "초승달 갈고리",
      "뒤틀린 낚싯줄",
      "달빛의 물결"
    ],
    [
      "화산의 정원사",
      "분화구의 균열",
      "불씨 파종",
      "용암 쇄도"
    ],
    [
      "별무덤의 사제",
      "별자리 매장",
      "별의 공전",
      "새벽의 문"
    ]
  ],
  "mid": [
    [
      "수문직조자",
      "수문 개방",
      "엇갈린 물실",
      "물시계의 매듭"
    ],
    [
      "서리등대",
      "삼각 조명",
      "회전 탐조등",
      "결빙선"
    ],
    [
      "월식나방",
      "초승달의 틈",
      "밤비늘",
      "겹친 일식"
    ],
    [
      "회전초 사제",
      "회전 성흔",
      "구르는 가시",
      "태양의 잔상"
    ],
    [
      "자개잠수종",
      "진주 물결",
      "잠수종의 울림",
      "자개 틈새"
    ],
    [
      "유리온상",
      "반사된 꽃망울",
      "유리 기둥",
      "분홍 균열"
    ],
    [
      "용광로지기",
      "달아오른 집게",
      "용탕 수로",
      "화구의 숨결"
    ],
    [
      "형광포자군",
      "군락 번식",
      "포자 사슬",
      "야광 고리"
    ],
    [
      "침묵의 종탑",
      "첫 번째 정적",
      "두 탑의 추",
      "종루의 그림자"
    ],
    [
      "철쭉가면",
      "갈래 꽃뿔",
      "나이테",
      "가면의 이면"
    ],
    [
      "매듭가오리",
      "꼬리 매듭",
      "너울의 날개",
      "조수의 방향"
    ],
    [
      "백야의 눈",
      "빛의 십자",
      "눈부신 실금",
      "동공 수축"
    ],
    [
      "심해우물",
      "닻의 무게",
      "심해 소용돌이",
      "해저의 틈"
    ]
  ],
  "mini": [
    [
      "종꽃지기",
      "첫 종소리",
      "갈라진 종구",
      "꽃잎의 반향"
    ],
    [
      "유리나방",
      "접힌 비늘",
      "유리 가루",
      "쌍날개"
    ],
    [
      "촛농수녀",
      "세 개의 심지",
      "흰 밀랍의 길",
      "마지막 불씨"
    ],
    [
      "이끼뿔사슴",
      "녹각 돋이",
      "엉킨 숲길",
      "이끼 울타리"
    ],
    [
      "골무버섯",
      "포자 무리",
      "갓의 그늘",
      "기울어진 고리"
    ],
    [
      "수련무희",
      "꽃잎 부채",
      "물결 걸음",
      "연못의 달"
    ],
    [
      "가시집게",
      "양날 협공",
      "가시질",
      "물린 자리"
    ],
    [
      "황금해시계",
      "움직이는 시침",
      "정오의 그림자",
      "해넘이"
    ],
    [
      "고사리문어",
      "말린 촉수",
      "잎맥의 갈림길",
      "엇갈린 흡반"
    ],
    [
      "석류심장",
      "터진 과육",
      "석류의 맥동",
      "붉은 씨앗"
    ],
    [
      "서리부엉이",
      "빙결 깃",
      "밤의 눈",
      "눈보라"
    ],
    [
      "향로지기",
      "청동 잔향",
      "향의 자취",
      "재의 물결"
    ],
    [
      "검은접목사",
      "절단 마디",
      "뒤집힌 장미",
      "검은 접목"
    ]
  ]
};
  const scripts={mini:[],mid:[],boss:[]};
  function spec(rank,row,slot,description,dodge,action){
    const set=scripts[rank][row]??=[];
    if(set[slot])throw Error('Duplicate move '+rank+row+slot);
    const t=(100+4*(row%4)-['mini','mid','boss'].indexOf(rank)*5+2*slot)/100;
    const name=score[rank][row][slot+1];
    const cast=api=>{
      const a={...api,t};
      a.run=(x,y,u,v,r,at,live,bend=0)=>api.disc(x,y,r,at,live,undefined,{mode:'run',x,y,u,v,bend});
      a.crest=(x,y,from,to,width,at,live)=>api.ring(x,y,from,width,at,live,undefined,{mode:'crest',from,to});
      a.sweep=(x,y,length,angle,delta,width,at,live)=>api.stroke(x,y,x+length*Math.cos(angle),y+length*Math.sin(angle),width,at,live,undefined,{mode:'sweep',x,y,length,angle,delta});
      a.slide=(x,y,u,v,dx,dy,width,at,live)=>api.stroke(x,y,u,v,width,at,live,undefined,{mode:'slide',x,y,u,v,dx,dy});
      a.zone=(kind,x,y,w,h,on,off,rest={})=>api.zone?.({kind,x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h),on,off,...rest});
      action(a);
    };
    set[slot]={name,description,dodge,cast,t,kind:rank+'-'+row+'-'+slot};
  }
// Miniature court. Positions are locked when a tell first appears.
{
  const tau=2*Math.PI, sides=[-1,1];
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const at=(x,y,r,q)=>[Math.round(x+r*Math.cos(q)),Math.round(y+r*Math.sin(q))];
  const local=(a,f,b)=>[
    Math.round(a.px+f*Math.cos(a.aim)-b*Math.sin(a.aim)),
    Math.round(a.py+f*Math.sin(a.aim)+b*Math.cos(a.aim))
  ];
  const reach=a=>Math.hypot(a.px-a.x,a.py-a.y);

  // 종꽃지기 · 잔향은 처음 울린 자리, 갈라진 추는 보스의 위치를 기준으로 한다.
  spec('mini',0,0,'발밑에서 종이 울리고 멀찍이 떨어진 고리가 바깥으로 번집니다.','첫 원만 벗어나 고리 안쪽에서 멈추세요.',a=>{
    a.disc(a.px,a.py,18,a.t);
    a.crest(a.px,a.py,57,97,10,a.t+.49,.68);
  });
  spec('mini',0,1,'종추가 둘로 갈라져 양쪽으로 휘었다가 표적에서 부딪힙니다.','두 궤적이 만나는 자리를 지나 앞으로 가세요.',a=>{
    for(const s of sides)a.run(a.x,a.y,a.px,a.py,10,a.t,.91,s*44);
    a.disc(a.px,a.py,25,a.t+.91,.28);
  });
  spec('mini',0,2,'한쪽이 열린 꽃잎 세 겹이 바깥부터 안쪽까지 차례로 울립니다.','같은 방향으로 열린 틈을 따라 걸으세요.',a=>{
    const r=Math.max(53,reach(a));
    for(let i=0;i<3;i++)a.arc(a.x,a.y,r+36-i*36,a.aim+Math.PI+a.turn*.38,tau-1.01,12,a.t+i*.45);
  });

  // 유리나방 · 닫히는 비늘, 낙진, 교차 비행
  spec('mini',1,0,'양쪽 비늘이 접히며 중앙에 한 사람 폭의 틈을 남깁니다.','두 비늘 사이에 서서 접힐 때까지 기다리세요.',a=>{
    for(const s of sides){
      const x=a.px+76*s;
      a.slide(x,a.py-61,x,a.py+61,-58*s,0,12,a.t,.92);
    }
  });
  spec('mini',1,1,'유리 가루가 비스듬히 떨어집니다. 바닥에 박힌 조각은 한동안 남습니다.','첫 조각을 피해 흩뿌리는 방향의 반대로 가세요.',a=>{
    for(let k=0;k<3;k++){
      const x=a.px+k*37*a.turn, t=a.t+k*.32;
      a.run(x-34*a.turn,a.py-104,x,a.py,9,t,.57);
      a.disc(x,a.py,14,t+.57,.92-k*.19);
    }
  });
  spec('mini',1,2,'양 날개가 표적을 가로질러 반대편에서 둥글게 돌아옵니다.','날개가 지나간 다음 중앙으로 돌아오세요.',a=>{
    for(const s of sides){
      const left=local(a,0,-71*s),right=local(a,0,71*s);
      a.run(...left,...right,11,a.t,.81);
      a.run(...right,...left,11,a.t+.81,1.02,52);
    }
  });

  // 촛농수녀 · 불이 옮겨붙을 때 직전의 흔적은 잠시 남는다.
  spec('mini',2,0,'첫 심지에서 양옆으로 불이 옮겨붙고 가운데부터 꺼집니다.','불길과 직각으로 움직이고 꺼진 자리로 가세요.',a=>{
    a.disc(a.px,a.py,15,a.t,.44);
    for(const s of sides){
      const [x,y]=local(a,0,s*57);
      a.stroke(a.px,a.py,x,y,7,a.t+.23,.25);
      a.disc(x,y,18,a.t+.47,.92);
    }
  });
  spec('mini',2,1,'흐르는 촛농이 발밑에서 직각으로 꺾이며 바닥에 굳습니다.','촛농이 꺾이는 모서리 바깥으로 피하세요.',a=>{
    const {px:x,py:y,t}=a,bx=x+(x>CX?-112:112),by=y+(y>CY?-92:92);
    a.run(bx,y,x,y,10,t,.62);
    a.stroke(bx,y,x,y,10,t+.62,.87);
    a.run(x,y,x,by,10,t+.62,.58);
    a.stroke(x,y,x,by,10,t+1.2,.53);
  });
  spec('mini',2,2,'작은 불씨가 꺼진 뒤 같은 자리에 더 큰 불길이 솟습니다.','잔불이 꺼져도 한 걸음 더 멀어지세요.',a=>{
    a.disc(a.px,a.py,10,a.t,.18);
    a.disc(a.px,a.py,36,a.t+1.16,.4);
  });

  // 이끼뿔사슴 · 뿔은 갈라지고 숲길은 꺾이며 울타리는 측면으로 밀린다.
  spec('mini',3,0,'곧게 자란 뿔이 둘로 갈라지고 가지마다 짧은 뿔이 더 돋습니다.','줄기를 옆으로 피한 뒤 가지 사이로 들어가세요.',a=>{
    a.stroke(a.x,a.y,a.px,a.py,12,a.t,.26);
    for(const s of sides){
      a.stroke(a.px,a.py,...local(a,55,s*59),10,a.t+.44,.38);
      a.stroke(...local(a,26,28*s),...local(a,64,s*24),8,a.t+.81,.32);
    }
  });
  spec('mini',3,1,'숲길이 두 번 꺾입니다. 마지막에 양 끝이 연결됩니다.','먼저 사라진 구간 쪽으로 건너가세요.',a=>{
    const step=local(a,-23,a.turn*50),end=local(a,65,a.turn*24);
    a.stroke(a.x,a.y,...step,10,a.t,.45);
    a.stroke(...step,a.px,a.py,10,a.t+.38,.45);
    a.stroke(a.px,a.py,...end,10,a.t+.76,.45);
    a.stroke(...end,a.x,a.y,10,a.t+1.41,.26);
  });
  spec('mini',3,2,'울타리 한 쌍이 빈 통로를 남긴 채 방을 옆으로 가로지릅니다.','두 울타리 사이의 빈 통로에 맞춰 서세요.',a=>{
    const s=a.px>CX?1:-1,gap=clamp(a.py+24*a.turn,63,H-63),x=a.px-90*s;
    a.slide(x,16,x,gap-30,126*s,0,12,a.t,1.34);
    a.slide(x,gap+30,x,H-13,126*s,0,12,a.t,1.34);
  });

  // 골무버섯 · 퍼지는 홀씨의 착지점, 갓 아래의 그늘, 겹쳐진 두 개의 테두리
  spec('mini',4,0,'포자 세 개가 발밑에서 흩어지고 닿은 곳마다 작은 버섯이 핍니다.','세 갈래 사이로 빠졌다가 중앙으로 돌아오세요.',a=>{
    for(let i=0;i<3;i++){
      const p=at(a.px,a.py,62,a.aim+i*tau/3);
      a.run(a.px,a.py,...p,8,a.t,.76);
      a.disc(...p,17,a.t+.76,.54);
    }
  });
  spec('mini',4,1,'버섯대가 솟고 그 위로 반원형 갓이 펼쳐집니다. 아래쪽은 비어 있습니다.','버섯대를 비켜 갓이 없는 쪽으로 가세요.',a=>{
    const s=a.py>CY?1:-1;
    a.stroke(a.px,a.py-11*s,a.px,a.py+50*s,15,a.t,.65);
    a.arc(a.px,a.py,49,-s*Math.PI/2,Math.PI,24,a.t+.46,.56);
  });
  spec('mini',4,2,'두 고리가 겹치며 양쪽 교차점에 포자 주머니를 남깁니다.','고리 가운데를 지키고 두 교차점을 피하세요.',a=>{
    for(const s of sides){
      a.ring(...local(a,0,s*23),46,9,a.t,.39);
      a.disc(...local(a,s*40,0),15,a.t+.52,.86);
    }
  });

  // 수련무희 · 활짝 펴는 부채, 꺾이는 춤선, 수면에 뒤집힌 달
  spec('mini',5,0,'꽃잎을 한 장씩 부채처럼 펼쳐 던집니다.','꽃잎이 떠난 쪽으로 돌아서세요.',a=>{
    const dist=Math.max(90,reach(a)+50);
    for(let i=0;i<5;i++){
      const q=a.aim+a.turn*(i-2)*.31;
      a.run(a.x,a.y,...at(a.x,a.y,dist,q),9,a.t+.2*i,.88,a.turn*14);
    }
  });
  spec('mini',5,1,'수면을 번갈아 밟은 뒤 마지막 발자국에서 첫 자리까지 미끄러집니다.','발자국 사이를 잇는 귀환 경로를 비우세요.',a=>{
    const p=local(a,-49,34*a.turn),q=local(a,45,31*a.turn);
    a.disc(...p,15,a.t);
    a.disc(a.px,a.py,15,a.t+.34);
    a.disc(...q,15,a.t+.68);
    a.run(...q,...p,13,a.t+.95,.78,-18*a.turn);
  });
  spec('mini',5,2,'표적에 뜬 달이 방의 가로 중앙선을 기준으로 반대편 물결에 비칩니다.','첫 원을 옆으로 피하고 반대편 물결을 보세요.',a=>{
    a.disc(a.px,a.py,23,a.t);
    a.crest(a.px,H-a.py,34,83,11,a.t+.73,.85);
  });

  // 가시집게 · 턱과 가시는 여닫히는 방향이 다르다.
  spec('mini',6,0,'서로 어긋난 두 집게가 양옆에서 표적을 향해 맞물립니다.','집게가 짧은 쪽의 대각선으로 빠지세요.',a=>{
    for(const s of sides){
      const x=a.px+s*83,y=a.py+24*s*a.turn;
      a.slide(x,y-38,x,y+38,-83*s,0,14,a.t,.72);
    }
    a.disc(a.px,a.py,16,a.t+.81,.32);
  });
  spec('mini',6,1,'가시를 곧게 찌르고 끝이 한쪽으로 휘어지며 되돌아옵니다.','직선 옆으로 피하고 굽은 길을 피해 돌아가세요.',a=>{
    const tip=local(a,35,0);
    a.run(a.x,a.y,...tip,12,a.t,.71);
    a.run(...tip,a.x,a.y,10,a.t+.84,.72,51*a.turn);
  });
  spec('mini',6,2,'집게 자국 네 곳이 먼저 패이고 모여 있던 중앙이 뒤늦게 터집니다.','네 이빨 사이의 상하좌우 틈으로 나오세요.',a=>{
    for(const x of sides)for(const y of sides)a.disc(a.px+x*29,a.py+y*29,13,a.t,.95);
    a.disc(a.px,a.py,24,a.t+.73,.32);
  });

  // 황금해시계 · 연속 회전, 시각이 고정된 정오, 일몰의 포물선
  spec('mini',7,0,'시침이 표적을 지나 한쪽으로 천천히 돌아갑니다.','시침 끝을 벗어나거나 회전 방향으로 도세요.',a=>{
    const r=clamp(reach(a)+19,72,164);
    a.sweep(a.x,a.y,r,a.aim-1.19*a.turn,1.56*a.turn,10,a.t,1.36);
  });
  spec('mini',7,1,'정오의 그림자가 위에서 내려와 발밑에서 양옆으로 갈라집니다.','표적 아래로 피하거나 그림자 뒤로 가세요.',a=>{
    a.stroke(a.px,10,a.px,a.py,12,a.t,.41);
    for(const s of sides)a.run(a.px,a.py,a.px+s*136,a.py,12,a.t+.36,.94);
  });
  spec('mini',7,2,'해가 지평선을 따라 둥글게 넘어가고 내려앉은 자리에서 터집니다.','해가 그리는 곡선 안쪽으로 파고드세요.',a=>{
    const x=clamp(a.px,112,W-112),y=clamp(a.py+47,85,H-42),s=a.turn;
    a.run(x-89*s,y,x+89*s,y,16,a.t,1.42,-47*s);
    a.disc(x+89*s,y,29,a.t+1.42,.3);
  });

  // 고사리문어 · 갈고리, 잎맥, 번갈아 붙는 흡반
  spec('mini',8,0,'갈고리 모양의 촉수가 표적 둘레를 감아 안으로 파고듭니다.','촉수가 감기기 전에 열린 쪽으로 빠지세요.',a=>{
    a.arc(a.px,a.py,45,a.aim+Math.PI,4.24,11,a.t,.95);
    a.run(...at(a.px,a.py,45,a.aim+Math.PI+2.12*a.turn),a.px,a.py,12,a.t+.31,.88,-18*a.turn);
  });
  spec('mini',8,1,'긴 잎맥 양옆에서 빗살 모양의 잔가지가 번갈아 미끄러집니다.','줄기를 비키고 빗살 사이의 빈 곳을 찾으세요.',a=>{
    a.stroke(...local(a,-112,0),...local(a,93,0),10,a.t,.82);
    for(let i=0;i<4;i++){
      const f=i*42-75,s=(i%2===0?1:-1)*a.turn;
      const p=local(a,f,0),q=local(a,f+27,39*s),v=local(a,f,43*s);
      a.slide(...p,...q,v[0]-p[0],v[1]-p[1],9,a.t+.16+i*.19,.65);
    }
  });
  spec('mini',8,2,'위아래와 좌우에 흡반이 번갈아 붙은 뒤 중앙을 덮습니다.','옆으로 비킨 뒤 먼저 떨어진 흡반 쪽으로 가세요.',a=>{
    for(const s of sides){
      a.disc(a.px,a.py+s*38,18,a.t,.51);
      a.disc(a.px+s*38,a.py,18,a.t+.47,.58);
    }
    a.disc(a.px,a.py,22,a.t+.95,.31);
  });

  // 석류심장 · 금이 가는 열매, 박동의 엇박, 줄지어 튀어나오는 씨앗
  spec('mini',9,0,'껍질이 갈라진 뒤 조각 여섯 개가 방사형으로 퍼집니다.','금이 간 자리를 비우고 조각 사이로 빠지세요.',a=>{
    a.disc(a.x,a.y,33,a.t,.23);
    for(let i=0;i<6;i++){
      const q=a.aim+i*tau/6;
      a.run(...at(a.x,a.y,30,q),...at(a.x,a.y,148,q),9,a.t+.24,.94);
    }
  });
  spec('mini',9,1,'표적이 짧게 두 번 뛰고 한 박자 쉰 뒤 넓은 테두리가 울립니다.','두 번 뛸 동안 원 옆에서 기다리세요.',a=>{
    a.disc(a.px,a.py,13,a.t,.17);
    a.disc(a.px,a.py,21,a.t+.34,.17);
    a.ring(a.px,a.py,56,15,a.t+1.26,.36);
  });
  spec('mini',9,2,'씨앗이 한 줄로 튀어나와 차례로 땅에 박힙니다.','씨앗이 날아오는 방향과 직각으로 피하세요.',a=>{
    for(let i=0;i<3;i++){
      const p=local(a,(i-1)*32,0),hit=a.t+i*.36;
      a.run(a.x,a.y,...p,8,hit,.73);
      a.disc(...p,12,hit+.73,.72-i*.16);
    }
  });

  // 서리부엉이 · 깃이 반사되는 지점과 눈보라의 빈 칸을 읽는다.
  spec('mini',10,0,'빙결 깃 두 개가 비스듬히 교차한 뒤 끝에 얼음 기둥이 돋습니다.','교차점의 위나 아래로 피하세요.',a=>{
    for(const s of sides){
      const x=a.px+s*59,y=a.py+49*a.turn;
      a.run(a.px-s*59,a.py-49*a.turn,x,y,9,a.t,.72);
      a.stroke(x,y-39,x,y+39,14,a.t+.79,.64);
    }
  });
  spec('mini',10,1,'눈꺼풀이 위아래로 닫히고 다시 뜨면서 동공이 빛납니다.','눈꼬리의 빈틈을 통해 옆으로 나오세요.',a=>{
    for(const s of sides)a.arc(a.px,a.py,42,Math.PI/2*s,2.08,12,a.t,.66);
    a.disc(a.px,a.py,27,a.t+.67,.47);
  });
  spec('mini',10,2,'눈보라가 비스듬히 내려오며 한 곳만 비워 둡니다.','빈 줄에 맞춰 눈보라가 지나가게 두세요.',a=>{
    const hole=clamp(a.px+25*a.turn,59,W-59);
    for(let k=-3;k<=3;k++){
      if(!k)continue;
      const x=hole+36*k-28*a.turn;
      a.slide(x-13,a.py-83,x+13,a.py-83,56*a.turn,166,11,a.t,1.42);
    }
  });

  // 향로지기 · 안쪽에서 번지는 공명과 바닥을 훑는 향
  spec('mini',11,0,'보스 곁에서 울린 청동 고리가 퍼진 뒤 제자리로 돌아옵니다.','바깥 고리보다 멀리 가거나 안쪽에 머무르세요.',a=>{
    const r=clamp(reach(a),69,150);
    a.crest(a.x,a.y,r-26,r+20,9,a.t,.68);
    a.crest(a.x,a.y,r+20,r-26,9,a.t+.76,.68);
  });
  spec('mini',11,1,'향 한 줄기가 표적을 지나 반대로 휘면서 위로 올라갑니다.','두 굽이가 만나는 지점에서 벗어나세요.',a=>{
    const x=a.px,y=a.py,s=a.turn;
    a.run(x,y+88,x,y,13,a.t,.73,40*s);
    a.run(x,y,x,y-88,15,a.t+.73,.73,-40*s);
    a.disc(x,y,17,a.t+.73,.69);
  });
  spec('mini',11,2,'재가 서로 다른 높이에서 반대 방향으로 세 번 밀려옵니다.','한 줄이 비면 그 자리로 옮기세요.',a=>{
    for(let i=0;i<3;i++){
      const s=(i===1?-1:1)*a.turn,y=a.py+(i-1)*31,x=a.px-95*s;
      a.slide(x,y-10,x,y+10,190*s,0,11,a.t+.34*i,1.03);
    }
  });

  // 검은접목사 · 자른 줄기의 되감기, 거꾸로 피는 꽃, 마지막 봉합
  spec('mini',12,0,'줄기 가운데가 끊기고 남은 두 마디가 바깥으로 튕깁니다.','줄기가 뻗은 방향의 옆으로 움직이세요.',a=>{
    a.stroke(...local(a,-27,0),...local(a,27,0),13,a.t,.26);
    for(const s of sides){
      const p=local(a,27*s,0),q=local(a,62*s,0),v=local(a,93*s,36*a.turn);
      a.slide(...p,...q,v[0]-p[0],v[1]-p[1],10,a.t+.29,.8);
    }
  });
  spec('mini',12,1,'꽃잎 넷이 안쪽으로 휘어 들어와 한 송이로 합쳐집니다.','안으로 꺾이는 꽃잎 사이로 일찍 빠지세요.',a=>{
    for(let i=0;i<4;i++){
      const p=at(a.px,a.py,78,Math.PI/4+i*tau/4);
      a.run(...p,a.px,a.py,9,a.t,1.16,28*a.turn);
    }
    a.disc(a.px,a.py,20,a.t+1.16,.31);
  });
  spec('mini',12,2,'보스와 표적 양쪽에서 가지가 자랍니다. 맞닿은 마디가 다시 터집니다.','두 줄기가 만나는 꺾인 마디를 피하세요.',a=>{
    const joint=local(a,-reach(a)*.5,45*a.turn);
    a.run(a.x,a.y,...joint,10,a.t,.76);
    a.run(a.px,a.py,...joint,10,a.t,.76);
    a.stroke(a.x,a.y,...joint,10,a.t+.76,.45);
    a.stroke(a.px,a.py,...joint,10,a.t+.76,.45);
    a.disc(...joint,22,a.t+1.23,.34);
  });
}

// Middle court. Authored around a locked aim point so movement after a tell is meaningful.
{
  const pi=Math.PI, tau=2*pi, cos=Math.cos, sin=Math.sin;
  const keep=(n,low,high)=>Math.min(high,Math.max(low,n));
  const at=(x,y,r,q)=>[x+r*cos(q),y+r*sin(q)];
  const reach=a=>Math.hypot(a.px-a.x,a.py-a.y);
  const aim=(a,forward,side=0)=>[a.px+forward*cos(a.aim)-side*sin(a.aim),a.py+forward*sin(a.aim)+side*cos(a.aim)];
  const signY=a=>a.py>=CY?1:-1, signX=a=>a.px>=CX?1:-1;

  // 수문직조자 — a moving sluice, two sewn curves and a collapsing hourglass.
  spec('mid',0,0,'수문에서 쏟아진 물벽이 한 칸만 비우고 방을 훑습니다.','물벽이 닿기 전에 열린 통로에 맞춰 서세요.',a=>{
    const sy=signY(a),y=sy>0?29:H-27,gap=keep(a.px+33*a.turn,64,W-64);
    for(const [l,r] of [[13,gap-28],[gap+28,W-13]])a.slide(l,y,r,y,0,(H-56)*sy,13,a.t,1.84);
  });
  spec('mid',0,1,'두 물방울이 엇갈려 날아간 뒤 둘이 엮인 자리가 터집니다.','두 물실이 만나는 지점에서 멀어지세요.',a=>{
    for(const s of [-1,1])a.run(a.px-116,a.py+s*43,a.px+116,a.py-s*43,11,a.t,1.33,s*19);
    a.disc(a.px,a.py,23,a.t+1.37,.47);
  });
  spec('mid',0,2,'모래시계처럼 교차한 물실을 따라 위아래 빗장이 조여 옵니다.','교차점을 지나 양옆으로 빠져나가세요.',a=>{
    for(const s of [-1,1]){
      a.stroke(a.px-46,a.py+s*61,a.px+46,a.py-s*61,9,a.t,.27);
      a.slide(a.px-46,a.py+s*61,a.px+46,a.py+s*61,0,-s*58,10,a.t+.42,.96);
    }
    a.disc(a.px,a.py,14,a.t+1.38);
  });

  // 서리등대 — triangulation, a continuous spotlight and a bank shot off the wall.
  spec('mid',1,0,'세 등불이 차례로 켜져 삼각형을 잇고 안쪽에 빛이 떨어집니다.','삼각형 밖으로 나가거나 둘레 가까이 붙으세요.',a=>{
    const points=[0,1,2].map(i=>at(a.px,a.py,66,a.aim+tau/3*i*a.turn));
    points.forEach((p,i)=>{
      a.disc(...p,12,a.t+i*.23,.6);
      a.stroke(...p,...points[(i+1)%3],7,a.t+.48+i*.2,.34);
    });
    a.disc(a.px,a.py,21,a.t+1.38);
  });
  spec('mid',1,1,'등대의 긴 광선이 조준한 방향을 지나 반 바퀴 가까이 회전합니다.','광선이 휩쓸기 전에 시작선 뒤로 비키세요.',a=>{
    const offset=Math.atan2(16,Math.max(38,reach(a))), turn=a.py<62||a.py>H-58?Math.sign((a.py-CY)*(a.px-CX))||a.turn:a.turn;
    a.sweep(a.x,a.y,Math.ceil(Math.hypot(W-40,H-36)),a.aim-turn*offset,turn*2.76,13,a.t,1.97);
  });
  spec('mid',1,2,'얼음 조각이 벽에 튕기고 지나간 경로가 다시 얼어붙습니다.','반사점과 얼어붙을 두 선을 모두 벗어나세요.',a=>{
    const by=signY(a)>0?H-23:26,bx=a.px+(a.px<96?40:a.px>W-96?-40:40*a.turn);
    const ax=2*a.px-bx,ay=2*keep(a.py,45,H-42)-by;
    const ex=keep(bx+(bx-ax)*1.25,20,W-20),ey=by+(ay-by)*1.25;
    a.run(ax,ay,bx,by,11,a.t,.71);
    a.run(bx,by,ex,ey,11,a.t+.71,.71);
    a.stroke(ax,ay,bx,by,11,a.t+1.6,.39);
    a.stroke(bx,by,ex,ey,11,a.t+1.6,.39);
  });

  // 월식나방 — an escape notch, fluttering wings and two eclipses with a shared eye.
  spec('mid',2,0,'초승달이 열린 한쪽을 빼고 둘러싼 뒤 안쪽에 달빛이 내립니다.','열린 쪽으로 먼저 나가 달빛을 피하세요.',a=>{
    const hole=reach(a)<64?a.aim+a.turn*.33:Math.atan2(CY-a.py,CX-a.px)+a.turn*.63;
    a.arc(a.px,a.py,43,hole+pi,tau-1.62,10,a.t,1.61);
    a.disc(a.px,a.py,38,a.t+1.19,.48);
  });
  spec('mid',2,1,'날개 끝에서 흩어진 비늘이 나비처럼 휘어 표적 뒤에 모입니다.','비늘이 모이는 뒤쪽을 피해 날개 사이로 파고드세요.',a=>{
    for(const s of [-1,1]){
      a.run(...aim(a,-64,s*27),...aim(a,36),12,a.t,1.21,-s*52);
      a.run(...aim(a,36),...aim(a,3,s*67),9,a.t+1.21,.64,-s*15);
    }
  });
  spec('mid',2,2,'두 달이 겹친 채 부풀었다가 사라지면 사이에 남은 그림자가 터집니다.','두 원이 겹친 곳에서 기다렸다 옆으로 나오세요.',a=>{
    for(const s of [-1,1])a.crest(...aim(a,0,s*22),41,77,9,a.t,.88);
    a.stroke(...aim(a,-59),...aim(a,59),17,a.t+1.44,.38);
  });

  // 회전초 사제 — a pinwheel, a ricocheting burr and a spiral of suns.
  spec('mid',3,0,'표적 옆에 십자 모양 성흔이 박혀 한동안 돌아갑니다.','십자 바깥으로 나가거나 빈 칸을 따라 도세요.',a=>{
    const [x,y]=aim(a,0,42*a.turn);
    for(let k=0;k<4;k++)a.sweep(x,y,68,a.aim+pi/4+k*pi/2,a.turn*1.95,9,a.t,1.89);
  });
  spec('mid',3,1,'가시 덩어리가 방을 가로질러 구른 뒤 휘어져 되돌아옵니다.','직선 옆으로 비킨 뒤 돌아오는 곡선을 확인하세요.',a=>{
    const x=signX(a)>0?24:W-24,y=a.py;
    a.run(x,y,W-x,y,16,a.t,1.03);
    a.run(W-x,y,x,y,14,a.t+1.03,1.21,signX(a)*signY(a)*70);
  });
  spec('mid',3,2,'한가운데 떨어진 불씨가 나선을 그리며 점점 큰 잔상을 남깁니다.','첫 불씨를 피한 뒤 꺼진 중심으로 돌아오세요.',a=>{
    for(let k=0;k<6;k++)a.disc(...at(a.px,a.py,14*k,a.aim+k*a.turn*1.52),12+k*2,a.t+k*.32,.48);
  });

  // 자개잠수종 — a string of pearls, receding sonar and a hinged shell.
  spec('mid',4,0,'진주가 한 줄로 밀려오다 끝에서 두 갈래로 튑니다.','진주가 가는 길의 한쪽으로 일찍 비키세요.',a=>{
    for(let i=0;i<3;i++)a.run(...aim(a,-92),...aim(a,29),8+i*3,a.t+.24*i,.78,10*a.turn);
    for(const s of [-1,1])a.run(...aim(a,29),...aim(a,54,s*71),12,a.t+1.26,.66,s*17);
  });
  spec('mid',4,1,'잠수종 바로 앞의 물결이 멀어졌다 같은 길로 되돌아옵니다.','작은 원 안에 있거나 물결 밖으로 물러나세요.',a=>{
    const p=aim(a,-48);
    a.crest(...p,31,91,10,a.t,.85);
    a.crest(...p,91,31,10,a.t+.85,.85);
  });
  spec('mid',4,2,'껍데기 양쪽이 경첩을 축으로 맞물려 닫힌 자리를 내리칩니다.','껍데기 밖으로 빠지거나 경첩 뒤로 가세요.',a=>{
    const p=aim(a,33);
    for(const s of [-1,1])a.sweep(...p,79,a.aim+pi+s*.93,-s*.93,10,a.t,.88);
    a.stroke(...p,...aim(a,-46),19,a.t+1.09,.57);
  });

  // 유리온상 — reflected seeds, a falling trellis and a branching fracture.
  spec('mid',5,0,'표적과 거울상의 꽃망울이 번갈아 피고 두 꽃이 자리를 바꿉니다.','첫 꽃을 피해 두 꽃의 이동선에서 벗어나세요.',a=>{
    const x=Math.abs(CX-a.px)<39?a.px+94*a.turn:W-a.px;
    a.disc(a.px,a.py,17,a.t,.42);a.disc(x,a.py,17,a.t+.41,.4);
    for(const s of [-1,1])a.run(s===1?a.px:x,a.py,s===1?x:a.px,a.py,10,a.t+.94,.97,12);
  });
  spec('mid',5,1,'유리 기둥 셋이 시차를 두고 떨어진 뒤 바닥에서 깨집니다.','기둥 사이에 서고 착지 지점은 피하세요.',a=>{
    const x=keep(a.px,75,W-75);
    for(const i of [-1,0,1]){
      const t=a.t+.31*(1+i*a.turn),u=x+55*i,end=H-36-18*Math.abs(i);
      a.slide(u,20,u,76,0,end-76,17,t,1.1);
      a.disc(u,end,21,t+1.13,.36);
    }
  });
  spec('mid',5,2,'유리 바닥의 금이 표적을 지나 두 번 갈라지며 끝에서 터집니다.','금이 지난 뒤 첫 갈림길로 돌아오세요.',a=>{
    a.stroke(...aim(a,-117),a.px,a.py,12,a.t,.38);
    for(const s of [-1,1]){
      const p=aim(a,37,s*34),q=aim(a,25,s*72);
      a.stroke(a.px,a.py,...p,11,a.t+.48,.34);
      a.stroke(...p,...q,11,a.t+.89,.37);
      a.disc(...q,20,a.t+1.38,.34);
    }
  });

  // 용광로지기 — sliding tongs, zigzag slag and a delayed central blast.
  spec('mid',6,0,'달군 집게가 양옆에서 닫힌 뒤 가운데에 쇳물이 떨어집니다.','집게가 맞닿기 전에 위아래로 탈출하세요.',a=>{
    for(const s of [-1,1])a.slide(a.px+s*84,a.py-42,a.px+s*84,a.py+42,-s*78,0,13,a.t,.93);
    a.disc(a.px,a.py,28,a.t+1.03,.68);
  });
  spec('mid',6,1,'굽이진 수로를 따라 흐른 용탕이 낮은 쪽부터 굳습니다.','수로의 꺾인 구간을 피하고 식은 곳으로 이동하세요.',a=>{
    const x=keep(a.px,96,W-96),y=keep(a.py,81,H-81),s=a.turn;
    const pts=[[x-74*s,y-54],[x+48*s,y-54],[x-48*s,y+54],[x+74*s,y+54]];
    for(let i=0;i<3;i++)a.stroke(...pts[i],...pts[i+1],15,a.t+i*.35,1.56-i*.52);
  });
  spec('mid',6,2,'화구가 양옆으로 불덩이를 뿜고 한 박자 뒤 가운데에 불길을 내뿜습니다.','두 불덩이 사이에서 기다렸다 옆으로 나가세요.',a=>{
    const len=Math.min(350,reach(a)+90);
    for(const s of [-1,1])a.run(a.x,a.y,...at(a.x,a.y,len,a.aim+.49*s),11,a.t,.89,19*s);
    a.stroke(a.x,a.y,...at(a.x,a.y,len,a.aim),22,a.t+1.12,.69);
  });

  // 형광포자군 — budding clumps, linked spores and a drifting petri dish.
  spec('mid',7,0,'모체가 터지면 새 군락 두 개가 돋고 각각 두 개로 갈라집니다.','처음 돋은 군락 뒤로 가서 번식을 피하세요.',a=>{
    a.disc(a.px,a.py,18,a.t,.34);
    for(const s of [-1,1]){
      a.disc(...aim(a,13,s*34),16,a.t+.51,.48);
      for(const k of [-1,1])a.disc(...aim(a,34+k*26,s*60),14,a.t+1.16,.58);
    }
  });
  spec('mid',7,1,'포자 세 알이 끈으로 연결된 채 옆으로 흘러가다 끊어집니다.','가운데 끈이 끊어지면 그 틈으로 건너세요.',a=>{
    const sx=signX(a),start=a.px-sx*86;
    for(const s of [-1,0,1])a.run(start,a.py+58*s,start+sx*154,a.py+58*s,12,a.t,1.84);
    a.slide(start,a.py-58,start,a.py+58,sx*55,0,7,a.t,.657);
  });
  spec('mid',7,2,'야광 고리가 표적을 감싸고 구멍 안에 빛나는 포자 둘이 지나갑니다.','고리 안에서 포자의 이동선을 비키세요.',a=>{
    a.ring(a.px,a.py,83,10,a.t,1.83);
    for(const s of [-1,1])a.run(...aim(a,-51,s*19),...aim(a,51,-s*19),9,a.t+.34,.98,10*s);
  });

  // 침묵의 종탑 — a missing beat, two misaligned pendulums and a rotating shadow.
  spec('mid',8,0,'양옆에서 종이 울리고 긴 정적이 지나면 두 종 사이도 울립니다.','처음 두 울림이 끝난 자리로 비키세요.',a=>{
    for(const s of [-1,1])a.ring(...aim(a,0,32*s),22,7,a.t,.21);
    a.disc(a.px,a.py,27,a.t+1.47,.29);
  });
  spec('mid',8,1,'높이가 다른 두 추가 반대편으로 흔들렸다가 다시 돌아옵니다.','두 추가 만나는 곳의 위나 아래로 움직이세요.',a=>{
    for(const s of [-1,1]){
      const y=a.py-33+s*17;
      a.run(a.px-81*s,y,a.px+81*s,y,14,a.t,.98,s*33);
      a.run(a.px+81*s,y,a.px-81*s,y,14,a.t+.98,1.01,-s*33);
    }
  });
  spec('mid',8,2,'종탑의 긴 그림자가 기울며 끝자락의 십자가가 쓰러집니다.','기울어지는 그림자 뒤나 짧은 쪽으로 가세요.',a=>{
    const turn=a.py>H-58?signX(a):a.turn,x=a.px-56*turn,y=a.py-(a.py>CY?75:-75);
    const angle=Math.atan2(a.py-y,a.px-x);
    a.sweep(x,y,198,angle-.42*turn,.84*turn,12,a.t,1.43);
    const q=angle+.42*turn;
    const p=at(x,y,155,q);
    a.stroke(...at(...p,44,q-pi/2),...at(...p,44,q+pi/2),11,a.t+1.46,.52);
  });

  // 철쭉가면 — branching antlers, alternating annual rings and a two-sided mask.
  spec('mid',9,0,'두 꽃뿔이 앞쪽으로 뻗은 뒤 안쪽 가지부터 가시를 쏩니다.','뿔 사이에서 나온 가시는 옆으로 피하세요.',a=>{
    for(const s of [-1,1]){
      const p=aim(a,-21,44*s);
      a.stroke(...aim(a,-91),...p,13,a.t,.88);
      a.stroke(...p,...aim(a,56,53*s),11,a.t+.39,.68);
      a.run(...p,...aim(a,25,-43*s),9,a.t+.97,.89);
    }
  });
  spec('mid',9,1,'띄엄띄엄 드러난 나이테가 사라지면 빈 고리에서 꽃이 핍니다.','첫 나이테가 꺼지면 그 자리로 들어가세요.',a=>{
    const p=aim(a,-14);
    for(const r of [33,93])a.ring(...p,r,14,a.t,.43);
    for(const r of [61,123])a.ring(...p,r,15,a.t+.98,.61);
    a.disc(...p,17,a.t+.98,.61);
  });
  spec('mid',9,2,'가면의 앞면이 닫히고 뒤집힌 뒷면에서 꽃잎이 쏟아집니다.','가면 안쪽으로 파고든 뒤 앞쪽으로 돌아가세요.',a=>{
    const p=aim(a,-52);
    a.arc(...p,52,a.aim,pi-.2,18,a.t,.42);
    a.arc(...p,52,a.aim+pi,pi-.2,18,a.t+.8,.59);
    for(const k of [-1,0,1])a.run(...p,...at(...p,96,a.aim+pi+k*.72),10,a.t+.9,.93);
  });

  // 매듭가오리 — a figure eight, pitched wing tips and a reversing tide.
  spec('mid',10,0,'긴 꼬리가 두 번 고리를 그리며 가운데 매듭을 죕니다.','매듭을 지나 위아래 빈 곳으로 빠져나가세요.',a=>{
    for(let i=0;i<2;i++){
      const s=(1-2*i)*a.turn,t=a.t+.92*i,x=a.px+s*76;
      a.run(a.px,a.py,x,a.py,10,t,.46,-29*s);
      a.run(x,a.py,a.px,a.py,10,t+.46,.46,-29*s);
    }
    a.disc(a.px,a.py,18,a.t+1.85,.27);
  });
  spec('mid',10,1,'가오리가 날개를 기울인 채 날아가고 접힌 날개 끝이 안으로 말립니다.','날개 사이의 물길을 따라 뒤로 빠지세요.',a=>{
    for(const s of [-1,1]){
      const dx=111*cos(a.aim),dy=111*sin(a.aim);
      a.slide(...aim(a,-70,s*27),...aim(a,-28,s*102),dx,dy,13,a.t,1.24);
      a.run(...aim(a,83,s*102),...aim(a,46,s*13),11,a.t+1.24,.69,23*s);
    }
  });
  spec('mid',10,2,'밀물이 한쪽 통로로 밀려들고 썰물이 옆 통로로 빠져나갑니다.','물이 들어올 때 옆으로 비키고 지나가면 돌아오세요.',a=>{
    const s=signX(a),x=a.px-s*129,y=a.py+(a.py<CY?47:-47);
    a.slide(x,a.py-25,x,a.py+25,214*s,0,15,a.t,.99);
    a.slide(x+214*s,y-19,x+214*s,y+19,-214*s,0,15,a.t+1.18,.96);
  });

  // 백야의 눈 — an offset cross, refracted light and a shrinking iris.
  spec('mid',11,0,'서로 어긋난 두 빛줄기가 움직여 십자가를 맞춘 뒤 교차점이 터집니다.','빛줄기가 모일 곳에서 대각선으로 빠지세요.',a=>{
    const s=signY(a),u=signX(a);
    a.slide(a.px-74*u,a.py-30,a.px-74*u,a.py+30,74*u,0,10,a.t,1.13);
    a.slide(a.px-30,a.py-74*s,a.px+30,a.py-74*s,0,74*s,10,a.t,1.13);
    a.disc(a.px,a.py,23,a.t+1.25,.5);
  });
  spec('mid',11,1,'가느다란 빛이 두 번 꺾이며 지그재그로 실금을 남깁니다.','먼저 그어진 선이 꺼진 쪽으로 움직이세요.',a=>{
    const k=a.turn,sy=signY(a),x=keep(a.px,92,W-92),y=keep(a.py,82,H-82);
    const p=[[x-144*k,y-66*sy],[x+77*k,y-45*sy],[x-77*k,y+45*sy],[x+144*k,y+66*sy]];
    for(let i=0;i<3;i++){
      a.run(...p[i],...p[i+1],8,a.t+i*.43,.43);
      a.stroke(...p[i],...p[i+1],7,a.t+(i+1)*.43,.61);
    }
  });
  spec('mid',11,2,'홍채가 오므라들고 가느다란 동공이 세로로 갈라집니다.','고리 안에 머물다가 세로 실금만 살짝 비키세요.',a=>{
    a.crest(a.px,a.py,104,60,12,a.t,1.03);
    a.stroke(a.px,a.py-55,a.px,a.py+55,12,a.t+1.35,.31);
  });

  // 심해우물 — sinking flukes, curved inflow and a parting trench.
  spec('mid',12,0,'닻이 떨어진 자리에서 양쪽 갈고리가 솟고 닻줄을 타고 파동이 번집니다.','갈고리 바깥으로 움직여 닻줄에서 떨어지세요.',a=>{
    const x=a.px,y=a.py;
    a.disc(x,y,21,a.t,.42);
    a.arc(x,y-26,48,pi/2,pi*.85,12,a.t+.53,.58);
    a.run(x,y,x,18,12,a.t+.76,1.07);
  });
  spec('mid',12,1,'굽이치는 물살 넷이 우물로 빨려 들어간 뒤 중앙에서 솟구칩니다.','휘어지는 물살 사이로 중심에서 멀어지세요.',a=>{
    for(let i=0;i<4;i++)a.run(...at(a.px,a.py,106,i*pi/2),a.px,a.py,10,a.t,1.47,38*a.turn);
    a.disc(a.px,a.py,26,a.t+1.5,.59);
  });
  spec('mid',12,2,'해저에 실금이 생기고 두 물줄기가 벌어진 뒤 한쪽 끝이 터집니다.','갈라지기 전에 옆으로 비키고 틈 안으로 돌아오세요.',a=>{
    const q=pi/4*a.turn,x=a.px,y=a.py;
    a.stroke(...at(x,y,111,q),...at(x,y,111,q+pi),9,a.t,.24);
    for(const s of [-1,1])a.slide(...at(x,y,111,q),...at(x,y,111,q+pi),-sin(q)*s*67,cos(q)*s*67,11,a.t+.85,1.18);
    a.disc(...at(x,y,111,q),19,a.t+1.69,.4);
  });
}

// Personal opening and follow-up for each floor guardian. Their arena move
// occupies slot 2. Clamping whole formations preserves gaps near the walls.
{
  const {PI:P,cos,sin,round,min,max,hypot}=Math;
  const limit=(v,lo,hi)=>min(hi,max(lo,v));
  const polar=(x,y,d,angle)=>[round(x+d*cos(angle)),round(y+d*sin(angle))];
  const pair=[-1,1];

  // 심연의 꽃왕
  spec('boss',0,0,'발밑에서 장미가 터지고 다섯 꽃잎이 휘어지며 흩어집니다.',
    '꽃잎 사이로 비켰다가 꽃심으로 돌아오세요.',a=>{
      a.disc(a.px,a.py,19,a.t,.21);
      for(let i=0;i<5;i++){
        const f=a.aim+i*P*.4;
        a.run(...polar(a.px,a.py,12,f),...polar(a.px,a.py,104,f),9,a.t+.39,.97,17*a.turn);
      }
    });
  spec('boss',0,1,'왕좌의 가시 기둥 세 개가 위아래에서 번갈아 솟습니다.',
    '가시가 뻗는 세로줄 사이에 서세요.',a=>{
      const x=limit(a.px,68,W-68),y=limit(a.py,87,H-85);
      for(let i=0;i<3;i++){
        const side=i===1?-1:1,dx=x+(i-1)*a.turn*51;
        a.slide(dx,y+side*124,dx,y+side*77,0,-side*148,17,a.t+i*.29,.96);
      }
    });

  // 일식의 성녀
  spec('boss',1,0,'검은 해와 달이 겹친 뒤 두 천체가 지나간 자리에 그림자 띠가 남습니다.',
    '두 천체의 궤도 위나 아래로 벗어나세요.',a=>{
      const x=limit(a.px,86,W-86),y=a.py;
      for(const d of pair)a.run(x+d*83,y,x-d*83,y,21,a.t,1.14,0);
      a.stroke(x-85,y,x+85,y,16,a.t+1.26,.56);
    });
  spec('boss',1,1,'흰 십자가의 네 팔이 바깥으로 풀렸다가 대각선으로 찍힙니다.',
    '중앙에서 비낀 뒤 빈 가로줄로 이동하세요.',a=>{
      const {px:x,py:y}=a;
      for(const d of pair){
        a.slide(x,y,x+d*31,y,d*86,0,13,a.t,.83);
        a.slide(x,y,x,y+d*31,0,d*86,13,a.t,.83);
        a.stroke(x-68,y-d*68,x+68,y+d*68,11,a.t+1.31,.28);
      }
    });

  // 향로의 집행관
  spec('boss',2,0,'향로 추가 아래로 크게 휘어 지나간 뒤 같은 길을 빠르게 되짚습니다.',
    '휘어진 길의 안쪽에서 왕복을 기다리세요.',a=>{
      const x=limit(a.px,121,W-121), y=limit(a.py-55,35,H-95), dx=104*a.turn;
      a.run(x-dx,y,x+dx,y,19,a.t,1.23,55*a.turn);
      a.run(x+dx,y,x-dx,y,19,a.t+1.33,.74,-55*a.turn);
    });
  spec('boss',2,1,'보스 쪽부터 사슬 고리가 이어지고 끝 고리의 안쪽이 달아오릅니다.',
    '마지막 고리에서 옆 고리 속으로 옮기세요.',a=>{
      for(let i=0;i<4;i++){
        const q=polar(a.px,a.py,(i-3)*38,a.aim);
        a.ring(...q,23,8,a.t+i*.28,.66);
      }
      a.disc(a.px,a.py,20,a.t+1.68,.39);
    });

  // 산호 대공
  spec('boss',3,0,'산호 줄기가 솟은 자리에 가지가 자라며 양옆으로 굽습니다.',
    '줄기를 피하고 가지가 닿지 않는 뒤로 가세요.',a=>{
      const x=limit(a.px,56,W-56),y=limit(a.py,62,H-59);
      a.stroke(x,y+71,x,y-12,17,a.t,1.48);
      for(const d of pair){
        a.sweep(x,y-12,75,-P/2+d*.33,d*1.12,12,a.t+.35,.89);
        a.disc(x+d*74,y-21,15,a.t+1.31,.43);
      }
    });
  spec('boss',3,1,'두 집게가 표적 양옆에서 닫혔다가 맞물린 끝으로 깊게 찌릅니다.',
    '집게가 맞닿기 전에 뒤쪽으로 빠지세요.',a=>{
      for(const d of pair){
        const q=polar(a.px,a.py,d*67,a.aim+P/2);
        a.sweep(...q,74,a.aim-d*.34,-d*1.23,14,a.t,.97);
      }
      a.stroke(a.px,a.py,...polar(a.px,a.py,-92,a.aim),18,a.t+1.01,.42);
    });

  // 유리나방 황후
  spec('boss',4,0,'표적과 거울상 아래에 눈이 뜨이고 두 동공이 자리를 맞바꿉니다.',
    '두 눈을 이은 선과 직각으로 움직이세요.',a=>{
      const x=limit(a.px,22,W-22),y=limit(a.py,32,H-32);
      const opposite=Math.abs(x-CX)<38?x+90*a.turn:W-x;
      for(const q of [x,opposite]){
        a.ring(q,y,26,9,a.t,.45);
        a.run(q,y,q===x?opposite:x,y,13,a.t+.62,1.03);
      }
    });
  spec('boss',4,1,'양 날개가 차례로 깨지고 파편이 앞뒤로 엇갈려 날아갑니다.',
    '첫 날개가 깨진 쪽으로 들어가세요.',a=>{
      const x=limit(a.px,71,W-71),y=limit(a.py,95,H-95);
      for(const d of pair){
        const hit=a.t+(d===a.turn?0:.59);
        a.arc(x,y,56,d>0?0:P,1.82,16,hit,.28);
        for(const v of pair)a.run(x+d*47,y+v*29,x-d*53,y-v*76,9,hit+.33,.93,v*12);
      }
    });

  // 천년의 묘목
  spec('boss',5,0,'표적 너머로 뻗은 뿌리 셋이 차례로 묘목을 향해 감겨 들어갑니다.',
    '묘목에서 멀어지며 바깥 뿌리를 비키세요.',a=>{
      const reach=limit(hypot(a.px-a.x,a.py-a.y)+59,95,245);
      for(let i=0;i<3;i++){
        const s=(i-1)*a.turn;
        a.run(...polar(a.x,a.y,reach,a.aim+s*.48),a.x,a.y,14,a.t+.33*i,1.17,s*28);
      }
    });
  spec('boss',5,1,'표적을 감싼 나이테가 안쪽으로 오므라든 뒤 바깥으로 튕깁니다.',
    '빈 심재 안에 머물며 두 파동을 보내세요.',a=>{
      a.crest(a.px,a.py,103,24,13,a.t,1.18);
      a.crest(a.px,a.py,24,84,10,a.t+1.19,.81);
    });

  // 흑조의 지휘자
  spec('boss',6,0,'지휘봉이 느린 박자로 쓸고 지나간 각도를 짧고 빠르게 되짚습니다.',
    '첫 부채꼴 바깥에서 되짚는 박자까지 기다리세요.',a=>{
      const length=limit(hypot(a.px-a.x,a.py-a.y)+31,108,182),d=a.turn;
      a.sweep(a.x,a.y,length,a.aim-d*.82,d*1.64,12,a.t,1.32);
      a.sweep(a.x,a.y,length,a.aim+d*.82,-d*1.64,9,a.t+1.54,.63);
    });
  spec('boss',6,1,'다섯 음표가 위아래로 튀고 마지막 박자에 오선이 한꺼번에 울립니다.',
    '음표 사이를 지나 마지막 가로줄에서 물러나세요.',a=>{
      const x=limit(a.px,120,W-120),y=limit(a.py,93,H-93);
      for(let i=0;i<5;i++){
        const u=x+(i-2)*45*a.turn,d=i%2?1:-1;
        a.run(u-11,y,u+11,y,12,a.t+.17*i,.76,d*57);
      }
      a.stroke(x-119,y,x+119,y,19,a.t+1.67,.3);
    });

  // 침몰한 종탑
  spec('boss',7,0,'표적 쪽으로 밀려오는 파문 뒤에 발밑을 한 번 더 울리는 메아리가 따라옵니다.',
    '첫 물결 뒤로 돌아서 두 번째 원을 비키세요.',a=>{
      const center=polar(a.px,a.py,-68,a.aim);
      a.crest(...center,52,95,10,a.t,1.03);
      a.disc(a.px,a.py,22,a.t+1.52,.29);
    });
  spec('boss',7,1,'종이 내려앉으며 테두리가 먼저 울리고, 잠시 뒤 종 안이 무너집니다.',
    '가장자리가 가라앉은 뒤 종 밖으로 나가세요.',a=>{
      a.ring(a.px,a.py,44,16,a.t,.4);
      a.disc(a.px,a.py,39,a.t+1.19,.64);
    });

  // 백야의 망루
  spec('boss',8,0,'시선이 표적을 꿰뚫고 끝에서 양옆으로 갈라져 수색합니다.',
    '첫 선에서 비킨 뒤 망루 쪽 빈 곳으로 가세요.',a=>{
      const end=polar(a.px,a.py,28,a.aim);
      a.stroke(a.x,a.y,...end,12,a.t,.38);
      for(const d of pair)a.sweep(...end,112,a.aim+d*.12,d*1.49,12,a.t+.51,.97);
    });
  spec('boss',8,1,'두 등불이 방의 서로 다른 모서리에서 차례로 표적을 훑습니다.',
    '등불이 지나간 자리를 따라 방향을 바꾸세요.',a=>{
      const x=a.turn===1?26:W-26,y=a.py<CY?H-34:34;
      for(let i=0;i<2;i++){
        const u=i?W-x:x,d=(i?-1:1)*a.turn*(a.py<CY?1:-1);
        const half=min(.21,39/max(1,hypot(a.px-u,a.py-y)));
        a.sweep(u,y,Math.ceil(Math.hypot(W-40,H-36)),Math.atan2(a.py-y,a.px-u)-d*half,d*2*half,10,a.t+i*1.23,.98);
      }
    });

  // 장막의 거미
  spec('boss',9,0,'네 가닥이 표적 둘레에 사각 그물을 짜고 대각선 한 가닥을 당깁니다.',
    '가운데서 기다린 뒤 대각선 양옆으로 비키세요.',a=>{
      const x=a.px,y=a.py;
      const corners=pair.flatMap(d=>[[x-54*d,y-46*d*a.turn],[x+54*d,y-46*d*a.turn]]);
      for(let i=0;i<4;i++)a.stroke(...corners[i],...corners[(i+1)%4],9,a.t+i*.31,1.71-i*.31);
      a.stroke(...corners[0],...corners[2],11,a.t+1.36,.37);
    });
  spec('boss',9,1,'평행한 두 장막이 좁아지고 그 사이에서 한 줄이 아래로 내려옵니다.',
    '두 줄의 위쪽 끝을 돌아 그물을 벗어나세요.',a=>{
      const x=limit(a.px,80,W-80),y=limit(a.py,99,H-96);
      for(const d of pair)a.slide(x+d*77,y-55,x+d*77,y+55,-d*53,0,10,a.t,1.22);
      a.slide(x-22,y-55,x+22,y-55,0,110,10,a.t+1.23,.84);
    });

  // 달을 낚는 자
  spec('boss',10,0,'갈고리가 표적 뒤로 크게 휘어 돌고 되감기는 줄이 초승달 안쪽을 가릅니다.',
    '갈고리의 곡선 바깥으로 돌아 줄을 피하세요.',a=>{
      const q=polar(a.px,a.py,49,a.aim);
      a.run(a.x,a.y,...q,16,a.t,1.19,66*a.turn);
      a.slide(...polar(...q,-27,a.aim+P/2),...polar(...q,27,a.aim+P/2),
        a.x-q[0],a.y-q[1],11,a.t+1.32,.87);
    });
  spec('boss',10,1,'양옆에 박힌 두 바늘이 낚싯줄을 서로 반대 방향으로 감아 올립니다.',
    '두 바늘 사이에서 위나 아래로 빠져나가세요.',a=>{
      const x=limit(a.px,85,W-85),y=a.py;
      for(const d of pair){
        a.disc(x+d*66,y,14,a.t,.49);
        a.sweep(x+d*66,y,72,(d===1?P:0)-a.turn*.83,a.turn*1.66,10,a.t+.48,1.27);
      }
    });

  // 화산의 정원사
  spec('boss',11,0,'균열이 두 번 꺾이며 표적을 지나고 두 끝의 분화구가 폭발합니다.',
    '꺾인 선을 넘어선 뒤 양 끝에서 멀어지세요.',a=>{
      const x=limit(a.px,122,W-122),y=limit(a.py,76,H-76),d=a.turn;
      const path=[[x-105*d,y+25],[x-37*d,y-39],[x+37*d,y+39],[x+105*d,y-25]];
      for(let i=0;i<3;i++)a.stroke(...path[i],...path[i+1],13,a.t+i*.28,.77);
      for(const i of [0,3])a.disc(...path[i],27,a.t+1.49,.46);
    });
  spec('boss',11,1,'불씨 셋을 곡선으로 던집니다. 먼저 떨어진 불씨부터 싹이 틉니다.',
    '씨앗이 떨어지기 전에 세 착지점을 벗어나세요.',a=>{
      for(let i=0;i<3;i++){
        const d=(i-1)*a.turn;
        const q=polar(a.px,a.py,d*51,a.aim+P/2);
        const hit=a.t+i*.26;
        const r=hypot(a.x-q[0],a.y-q[1]);
        if(r>1)a.run(a.x,a.y,...q,8,hit,.83,21*d);
        else a.disc(a.x,a.y,8,hit,.83);
        a.disc(...q,22,hit+1.01,.54);
      }
    });

  // 별무덤의 사제
  spec('boss',12,0,'별 다섯 개를 하나씩 건너 이어 오각별을 그리고 끝에 중심을 묻습니다.',
    '별 한가운데에서 기다리다 꺼진 선을 넘으세요.',a=>{
      const x=limit(a.px,88,W-88),y=limit(a.py,97,H-90);
      const stars=Array.from({length:5},(_,i)=>polar(x,y,66,-P/2+a.turn*i*P*.8));
      for(let i=0;i<5;i++)a.stroke(...stars[i],...stars[(i+1)%5],9,a.t+.22*i,.58);
      a.disc(x,y,19,a.t+1.79,.36);
    });
  spec('boss',12,1,'두 별이 표적 양옆에서 반 바퀴씩 공전하고 그 궤도를 가로질러 충돌합니다.',
    '공전할 때 안쪽에 머물다 위아래로 비키세요.',a=>{
      const x=limit(a.px,91,W-91),y=limit(a.py,83,H-83);
      for(const d of pair){
        a.run(x+d*63,y,x-d*63,y,12,a.t,1.48,a.turn*49);
        a.run(x-d*63,y,x,y,12,a.t+1.49,.49);
      }
      a.disc(x,y,23,a.t+2,.4);
    });
}

// Room props are never edited. Times are relative to the owning cast, so death,
// interruption, leaving the room and retry all release every temporary tile.
{
 const cap=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),pi=Math.PI;
 const side=(a,left,right)=>a.turn>0?left:right;
 spec('boss',0,2,'가시 생울타리가 정원을 에워싸고 세 겹의 장미가 안쪽부터 피어납니다.',
 '민트 발판을 밟아 양옆을 열고 바깥으로 피하세요.',a=>{
   for(const y of [CY-87,CY+75])a.zone('root',CX-111,y,222,19,1.05,5.98);
   for(const x of [CX-111,CX+92])a.zone('root',x,CY-68,19,143,1.66,5.98,{link:1});
   for(const x of [CX-80,CX+52])a.zone('plate',x,CY-13,28,28,.38,5.98,{key:1});
   a.disc(CX,CY+4,41,2.06,.52);
   a.crest(CX,CY+4,48,86,12,3.07,1.1);
   for(let i=0;i<5;i++)a.disc(CX+63*Math.cos(i*2*pi/5),CY+4+48*Math.sin(i*2*pi/5),19,4.94+i*.13,.29);
   a.disc(a.px,a.py,20,5.99);
 });
 spec('boss',1,2,'그림자가 양쪽에서 번져 발을 늦춥니다. 밝은 길이 한 칸씩 옆으로 이동합니다.',
 '빛이 남은 길에서 날개가 스친 뒤 옆으로 건너세요.',a=>{
   for(let i=0;i<3;i++){
     const x=CX+(i-1)*a.turn*101,at=1.04+i*1.68;
     a.zone('shadow',16,30,x-72,H-58,at,at+1.65);
     a.zone('shadow',x+56,30,W-72-x,H-58,at,at+1.65);
     a.slide(x-39,36,x+39,36,0,H-68,14,at+.32,1.14);
     a.arc(x,CY,72,i%2?0:pi,2.5,12,at+1.13,.36);
   }
 });
 spec('boss',2,2,'향로 기둥이 솟고 그 사이를 울린 소리가 역순으로 돌아옵니다.',
 '울린 순서를 기억하고 마지막 기둥부터 멀어지세요.',a=>{
   const route=[[CX-143,CY-45],[CX,CY+62],[CX+143,CY-45]];
   if(a.turn<0)route.reverse();
   route.forEach(([x,y],i)=>{
     a.zone('crystal',x-16,y-17,32,34,1+i*.54,6.1);
     a.crest(x,y,21,85,12,1.37+i*.59,.95);
     a.crest(x,y,94,25,10,3.95+(2-i)*.68,.87);
   });
 });
 spec('boss',3,2,'조류가 한쪽으로 밀어내고 산호초가 솟습니다. 썰물에는 물살이 뒤집힙니다.',
 '밀리는 쪽 산호를 피하고 물살의 반대로 움직이세요.',a=>{
   a.zone('water',18,CY-75,W-36,158,.98,3.26,{dx:a.turn*37,dy:0});
   a.zone('water',18,CY-75,W-36,158,3.28,6.28,{dx:-a.turn*42,dy:0});
   for(let i=0;i<4;i++)a.zone('reef',CX-155+95*i,i%2?CY:CY-103,28,107,1.43+i*.26,5.97);
   for(let i=0;i<2;i++){
     const start=(i?1:-1)*a.turn;
     a.slide(CX+(CX-30)*start,CY-85,CX+(CX-30)*start,CY+39,-(W-60)*start,0,15,1.38+i*2.57,2.09);
     a.run(CX-192*start,CY+81,CX+185*start,CY+70,13,1.9+i*2.52,1.6,-31);
   }
 });
 spec('boss',4,2,'유리 기둥이 거울처럼 짝을 이룹니다. 한 쌍씩 깨져 반대쪽으로 파편을 쏩니다.',
 '깨질 기둥을 보고 두 거울을 잇는 높이에서 벗어나세요.',a=>{
   for(let i=0;i<3;i++){
     const y=CY-79+80*(a.turn>0?i:2-i),t=2+i*1.39;
     for(const s of [-1,1]){
       const x=CX+s*(i===1?151:114);
       a.zone('crystal',x-20,y-18,40,36,1,t);
       a.disc(x,y,29,t);
       a.run(x,y,W-x,y,10,t+.24,1.12,s*15);
     }
   }
 });
 spec('boss',5,2,'뿌리가 두 줄의 담을 만듭니다. 빛나는 꽃길을 밟으면 더 빨리 달릴 수 있습니다.',
 '엇갈린 통로를 따라 밀려오는 뿌리를 앞지르세요.',a=>{
   const top=side(a,CY-66,CY+49),bottom=H-17-top;
   for(const [x,y] of [[CX-83,top],[CX+60,bottom]]){
     a.zone('root',x,29,23,y-29,1.24,6.12);
     a.zone('root',x,y+52,23,H-27-y-52,1.24,6.12);
     a.zone('star',x-60,y+4,143,44,.78,6.14);
   }
   a.zone('star',CX-17,CY-62,36,155,.78,6.14);
   a.slide(30,42,30,H-42,W-78,0,10,1.68,4.2);
   a.disc(CX-176,CY-8,25,2.5);a.disc(CX+177,CY-8,26,5.75);
 });
 spec('boss',6,2,'무대의 위아래로 반대 방향의 바람이 붑니다. 마지막 박에 바람이 바뀝니다.',
 '가운데 무풍 지대를 건너며 박자에 맞춰 피하세요.',a=>{
   for(let k=0;k<2;k++)for(const s of [-1,1]){
     a.zone('wind',18,s<0?31:CY+21,W-36,CY-49,1+k*2.5,3.5+k*2.5,{dx:s*a.turn*(k?-46:40),dy:0});
   }
   for(let i=0;i<4;i++){
     const y=i%2?CY+55:CY-55;
     a.sweep(CX,y,191,a.turn>0?-.48:pi-.48,.96,11,1.25+i*.91,.74);
   }
   a.stroke(25,CY,W-25,CY,21,5.52,.35);
 });
 spec('boss',7,2,'종소리에 맞춰 바닥이 바깥부터 무너집니다. 마지막에는 십자형 길만 남습니다.',
 '십자 다리에서 종소리가 난 방향과 직각으로 피하세요.',a=>{
   for(const s of [-1,1])for(const t of [-1,1])for(let i=0;i<3;i++){
     // Preserve the walking distance from either side door before the first strike.
     const w=62,x=s<0?18+i*w:W-18-(i+1)*w;
     a.zone('pit',x,t<0?32:CY+30,w,CY-58,1.15+i*.88+(s===t?0:.28),5.4+i*.29);
   }
   a.stroke(28,CY+1,W-28,CY+1,16,2.42,.33);
   a.stroke(CX,34,CX,H-32,16,3.59,.33);
   a.crest(CX,CY+1,22,80,10,4.16,1.24);
   a.disc(CX,CY+1,28,5.92);
 });
 spec('boss',8,2,'망루 아래 수정벽이 솟습니다. 빛이 벽에 막히면 그 뒤에 그늘이 생깁니다.',
 '광선이 오는 방향을 보고 수정벽 뒤로 숨으세요.',a=>{
   for(let i=0;i<3;i++){
     const y=CY-77+i*78,x=CX+(i%2?-69:69)*a.turn;
     a.zone('crystal',x-12,y-26,24,52,1,6.11);
     for(let k=0;k<2;k++){
       const left=(k?1:-1)*a.turn;
       const v=left>0?W-17:17;
       a.stroke(v,y,x+left*15,y,46,1.74+k*2.25+i*.34,.45);
     }
   }
   a.disc(CX,CY+2,28,5.88);
 });
 spec('boss',9,2,'거미줄이 중앙을 뒤덮습니다. 양쪽 매듭을 밟으면 해당 구역의 실이 풀립니다.',
 '민트 매듭을 밟아 둔화를 풀고 다가오는 실을 피하세요.',a=>{
   for(const s of [-1,1]){
     const k=s===-1?1:2;
     a.zone('web',s<0?CX-196:CX+8,CY-79,188,168,.98,6.23,{link:k});
     a.zone('plate',CX+s*90-15,CY-16,30,32,.57,6.23,{key:k});
     a.slide(CX+s*210,CY-106,CX+s*210,CY+101,-s*174,0,12,1.61,2.18);
     a.run(CX+s*38,CY-102,CX-s*104,CY+106,12,4.13,1.7,s*48);
   }
   a.stroke(35,CY+1,W-38,CY+1,10,5.85);
 });
 spec('boss',10,2,'밀물에 잠긴 길은 아래로 흐르고 썰물에 드러난 길은 위로 흐릅니다.',
 '물길 사이 마른 땅으로 건너며 초승달을 피하세요.',a=>{
   for(let i=0;i<5;i++){
     const w=Math.floor((W-76)/5),x=22+(w+8)*i,k=i%2;
     a.zone('water',x,32,w,H-61,.99+k*2.52,3.5+k*2.52,{dx:0,dy:k?-43:43});
     a.arc(x+Math.floor(w/2)-3,k?H-51:49,73,k?-pi/2:pi/2,2.56,14,1.78+k*2.55+.18*i,.46);
   }
   a.run(45,CY+3,W-44,CY+3,16,2.13,2.2,-89*a.turn);
   a.run(W-44,CY+3,45,CY+3,16,3.33,2.2,-89*a.turn);
 });
 spec('boss',11,2,'용암이 바닥을 가로로 절단합니다. 첫 통로가 닫히기 전에 두 번째 통로가 열립니다.',
 '아래위로 갈라진 길에서 새로 열린 틈을 찾으세요.',a=>{
   const first=side(a,CX-113,CX+113),other=W-first;
   const bar=(x,w,start,end)=>a.zone('magma',x,CY-15,w,32,start,end);
   bar(16,CX-158,1.16,6.36);bar(CX-84,168,1.16,6.36);bar(CX+142,CX-158,1.16,6.36);
   bar(other-29,58,1.16,3.1);bar(first-29,58,4.22,6.36);
   a.stroke(23,CY+1,W-23,CY+1,18,1.16,.24);
   a.slide(28,37,W-28,37,0,69,13,1.98,1.42);
   a.disc(first,CY,24,4.21,.32);
   a.slide(28,H-40,W-28,H-40,0,-69,13,4.44,1.42);
   a.disc(CX+1,CY-69,35,5.89,.39);
 });
 spec('boss',12,2,'별 사이가 심연으로 갈라집니다. 민트 별판을 밟으면 두 다리 사이에 지름길이 열립니다.',
 '별길을 밟아 가속하고 지름길로 두 빛줄기를 피하세요.',a=>{
   a.zone('pit',CX-54,28,108,CY-100,1.12,6.36);
   a.zone('pit',CX-54,CY-38,108,25,1.42,6.15);
   a.zone('pit',CX-54,CY-13,108,32,1.42,6.15,{link:1});
   a.zone('pit',CX-54,CY+19,108,25,1.42,6.15);
   a.zone('pit',CX-54,CY+78,108,CY-104,1.12,6.36);
   for(const y of [CY-72,CY+44])a.zone('star',CX-94,y,188,34,1.02,6.37);
   for(const x of [CX-111,CX+79])a.zone('plate',x,CY-13,32,32,.58,6.37,{key:1});
   a.slide(24,40,24,H-41,CX-96,0,12,1.72,1.96);
   a.slide(W-24,40,W-24,H-41,96-CX,0,12,1.72,1.96);
   a.stroke(CX-89,CY-55,CX+89,CY-55,15,3.94,.28);
   a.stroke(CX-89,CY+61,CX+89,CY+61,15,4.77,.28);
   a.crest(CX,CY+1,30,126,11,4.87,1.37);
 });
}

  const cache=new Map();
  function at(rank,index){
    const key=rank+index;
    if(!cache.has(key))cache.set(key,{name:score[rank][index][0],rank,index,moves:scripts[rank][index]});
    return cache.get(key);
  }
  function motion(h,u){
    if(!h.travel)return h;
    const t=clamp(u,0,1),tr=h.travel,{x,y}=tr;
    switch(tr.mode){
      case 'run':{
        const dx=tr.u-x,dy=tr.v-y,l=Math.hypot(dx,dy)||1;
        const bow=tr.bend*4*t*(1-t)/l;
        return {...h,x:x+t*dx-dy*bow,y:y+t*dy+dx*bow};
      }
      case 'sweep':{
        const a=tr.angle+tr.delta*t;
        return {...h,x,y,x2:x+Math.cos(a)*tr.length,y2:y+Math.sin(a)*tr.length};
      }
      case 'slide':return {...h,x:x+tr.dx*t,y:y+tr.dy*t,x2:tr.u+tr.dx*t,y2:tr.v+tr.dy*t};
      case 'crest':return {...h,orbit:mix(tr.from,tr.to,t)};
      default:return h;
    }
  }
  function placed(h){
    return h.travel&&h.wait<=0?motion(h,-h.wait/h.duration):h;
  }
  // The red contour is the initial footprint. Separate dotted arrows give
  // direction, including the bend of a moving orb. They cannot deal damage.
  function guidePath(c,read,tip){
    function pixel(x,y,size=2){
      x=Math.round(x);y=Math.round(y);
      c.fillStyle='#341929';c.fillRect(x-1,y-1,size+2,size+2);
      c.fillStyle='#ffabb1';c.fillRect(x,y,size,size);
    }
    let p=read(0),a=read(.5),b=read(1);
    const len=Math.hypot(a[0]-p[0],a[1]-p[1])+Math.hypot(b[0]-a[0],b[1]-a[1]);
    const n=Math.min(62,Math.max(3,Math.floor(len/7)));
    for(let i=1;i<n;i++){p=read(i/n);pixel(...p)}
    const ang=Math.atan2(b[1]-p[1],b[0]-p[0]);
    for(let i=0;i<=5;i++)for(const s of [-1,1])pixel(b[0]-Math.cos(ang+s*.55)*i,b[1]-Math.sin(ang+s*.55)*i,1);
    // Short field arrows need a continuous edge over the dark outline.
    if(tip){
      c.fillStyle=tip;
      for(let i=0;i<=5;i++)for(const s of [-1,1])
        c.fillRect(Math.round(b[0]-Math.cos(ang+s*.55)*i),Math.round(b[1]-Math.sin(ang+s*.55)*i),1,1);
    }
  }
  function guide(c,h){
    if(!h.travel||h.wait<=0||h.delay>0||h.live<=0)return;
    const type=h.travel.mode;
    const path=read=>guidePath(c,read);
    if(type==='crest'){
      for(let k=0;k<4;k++)path(t=>{const r=motion(h,t).orbit;return [h.x+r*Math.cos(k*1.5707963),h.y+r*Math.sin(k*1.5707963)]});
    }else {
      const ratios=type==='slide'?[.17,.83]:type==='sweep'?[Math.min(.78,82/h.travel.length)]:[0];
      for(const r of ratios)path(t=>{const a=motion(h,t);return r?[mix(a.x,a.x2,r),mix(a.y,a.y2,r)]:[a.x,a.y]});
    }
  }
  function inside(z,x,y,r=0){
    return x>z.x-r&&x<z.x+z.w+r&&y>z.y-r&&y<z.y+z.h+r;
  }
  function open(stage,z){
    return z.link&&(stage.unlocked&(1<<(z.link-1)));
  }
  function exists(stage,z){return stage.time>=z.on&&stage.time<z.off&&!open(stage,z)}
  function hard(z){return ['pit','root','reef','crystal','magma'].includes(z.kind)}
  function press(stage,p){
    if(!stage?.zones?.length)return;
    for(const z of stage.zones)if(z.kind==='plate'&&exists(stage,z)&&inside(z,p.x,p.y)){
      if(stage.visual)stage.visual.released[z.key||1]??=stage.time;
      stage.unlocked=(stage.unlocked||0)|(1<<((z.key||1)-1));
    }
  }
  // A tile that rose under a character can always be exited. Resolved axes
  // slide along intact edges. Inactive geometry never enters room.props.
  function blocks(stage,p,x,y,r){
    if(!stage?.zones?.length)return false;
    for(const z of stage.zones)if(hard(z)&&exists(stage,z)&&inside(z,x,y,r)&&!inside(z,p.x,p.y,r))return true;
    return false;
  }
  function ground(stage,p,dx,dy,dt){
    let mx=0,my=0,speed=1;
    for(const z of stage.zones){
      if(!exists(stage,z)||!inside(z,p.x,p.y))continue;
      if(z.kind==='water'||z.kind==='wind'){mx+=z.dx||0;my+=z.dy||0}
      else if(z.kind==='shadow')speed=.6;
      else if(z.kind==='web')speed=.5;
      else if(z.kind==='star')speed=1.42;
    }
    return [speed*dx+mx*dt,speed*dy+my*dt];
  }
  function walk(stage,p,dx,dy,dt,move){
    press(stage,p);
    const [u,v]=ground(stage,p,dx,dy,dt);
    move(p,u,v,6);
    press(stage,p);
  }
  // Shared native room-sized ink buffer. A cast owns a single indexed palette.
  // Transparent pixels expose the original floor. Time is sampled, never integrated.
  const floorArt=(()=>{
    const {min,max,round,ceil,floor,hypot,sin,cos}=Math;
    const clamp=(v,a=0,b=1)=>min(b,max(a,v));
    const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
    const mod=(v,n)=>((v%n)+n)%n;
    function rand(a,b=0,c=0){
      let n=Math.imul(a+82,0x9e3779b1)^Math.imul(b+23,0x1b873593)^Math.imul(c+71,0x85ebca6b);
      n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
      return ((n^(n>>>16))>>>0)/4294967296;
    }
    const effects=new Map();
    function effect(idx,palette,draw){
      if(effects.has(idx)||!palette.length||palette.length>32||palette.some(v=>!/^#[0-9a-f]{6}$/i.test(v)))throw Error('Invalid terrain palette '+idx);
      const bytes=new Uint8Array(palette.length*4);
      palette.forEach((col,i)=>{const n=parseInt(col.slice(1),16);bytes.set([n>>16,n>>8&255,n&255,255],4*i)});
      effects.set(idx,{draw,inks:new Uint32Array(bytes.buffer)});
    }
    function raster(pixels){
      let colors;
      function dot(x,y,k){
        x=round(x);y=round(y);
        if(x>=0&&x<W&&y>=0&&y<H)pixels[y*W+x]=colors[k]||0;
      }
      function box(x,y,w,h,k){
        x=round(x);y=round(y);
        const x1=max(0,x),x2=min(W,x+round(w)),y2=min(H,y+round(h));
        if(x1>=x2)return;
        const ink=colors[k]||0;
        for(let i=max(0,y);i<y2;i++){
          const a=i*W+x1,b=i*W+x2;
          if(b-a<18)for(let j=a;j<b;j++)pixels[j]=ink;
          else pixels.fill(ink,a,b);
        }
      }
      function line(x,y,X,Y,k,w=1){
        x=round(x);y=round(y);X=round(X);Y=round(Y);w=max(1,round(w));
        const n=max(1,Math.abs(X-x),Math.abs(Y-y)),r=w>>1;
        for(let i=0;i<=n;i++){
          const u=x+(X-x)*i/n,v=y+(Y-y)*i/n;
          if(w===1)dot(u,v,k);else box(u-r,v-r,w,w,k);
        }
      }
      function oval(x,y,rx,ry,k){
        x=round(x);y=round(y);rx=max(0,round(rx));ry=max(0,round(ry));
        if(!ry){box(x-rx,y,2*rx+1,1,k);return}
        for(let j=-ry;j<=ry;j++){
          const r=round(rx*Math.sqrt(1-j*j/((ry+.18)*(ry+.18))));
          box(x-r,y+j,2*r+1,1,k);
        }
      }
      function poly(pts,k){
        let l=H,u=-1;
        for(const p of pts){l=min(l,p[1]);u=max(u,p[1])}
        const xs=[];
        for(let y=max(0,ceil(l));y<=min(H-1,floor(u));y++){
          xs.length=0;
          for(let a=pts.length-1,b=0;b<pts.length;a=b++){
            const p=pts[a],q=pts[b];
            if((p[1]>y)!==(q[1]>y))xs.push(p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]));
          }
          xs.sort((a,b)=>a-b);
          for(let j=0;j+1<xs.length;j+=2)box(round(xs[j]),y,round(xs[j+1])-round(xs[j])+1,1,k);
        }
      }
      function star(x,y,r,k){r=round(r);box(x-r,y,2*r+1,1,k);box(x,y-r,1,2*r+1,k)}
      function arc(x,y,rx,ry,start,end,k,w=1){
        const n=max(1,ceil(max(rx,ry)*Math.abs(end-start)));
        let a=x+rx*cos(start),b=y+ry*sin(start);
        for(let i=1;i<=n;i++){
          const t=start+i*(end-start)/n,u=x+rx*cos(t),v=y+ry*sin(t);
          line(a,b,u,v,k,w);a=u;b=v;
        }
      }
      const tools={dot,box,line,oval,poly,star,arc,rand,clamp,mod,smooth};
      return state=>{
        pixels.fill(0);
        const cfg=effects.get(state.idx);
        if(!cfg)return;
        colors=cfg.inks;
        cfg.draw(Object.assign(tools,state));
      };
    }
    {
    // The Rose King's crown closes from the centres of the two long sides.
    // A thorn grows from each stem node. Buds open later, in travelling waves.
    effect(0,[
      '#16121f','#221828','#382134','#512936','#7c4047','#af6553','#e19966','#ffdd9b',
      '#0c2225','#174035','#276248','#488752','#7fba5c','#c5d879',
      '#370e26','#65102d','#931435','#c31d41','#ec3850','#ff725e','#ffb381',
      '#0b2732','#135051','#22796b','#42b58c','#73f5bd','#e5ffdf','#a64e4d'
    ],d=>{
      const {zones,t,still,box,dot,line,oval,poly,star,rand,clamp,smooth,mod}=d;
      const {sin,cos,abs,round,floor,min,PI}=Math,T=still?0:t;
      const rosette=[
        '     00100    ',
        '   016655301  ',
        ' 014654246610 ',
        '0465413442540 ',
        '14631455412531',
        '15414522341441',
        '13414335251351',
        '02225203414531',
        ' 1233422144421',
        '  12455544321 ',
        '   012333210  ',
        '     01100    '
      ];
      const half=[' 013410 ','01643410','15423130','04155421','02314230',' 132321 ','  0100  '];
      function flower(x,y,op,sz,mirror,lit){
        if(op<.16)return;
        if(op<.51){
          oval(x,y,2,3,8);oval(x,y-1,1,2,16);box(x-1,y-3,2,2,18);dot(x-1,y-3,19);return;
        }
        const art=op>.79&&sz>.43?rosette:half;
        for(let j=0;j<art.length;j++)for(let i=0;i<art[j].length;i++){
          const n=art[j].charCodeAt(i)-48;
          if(n>=0)dot(x+(i-floor(art[j].length*.5))*mirror,y+j-floor(art.length*.5),n===0?0:n+14-(mirror===1&&n>2&&!lit?1:0));
        }
        if(lit&&op>=.79)star(x-2*mirror,y-3,1,7);
      }
      function leaf(x,y,dx,dy,tint){
        x=round(x);y=round(y);
        const ax=x+round(dx*.55),ay=y+round(dy*.55);
        line(x,y,x+dx,y+dy,8,2);
        oval(ax,ay,abs(dx)>abs(dy)?3:2,abs(dx)>abs(dy)?2:3,8);
        oval(ax,ay-1,2,2,tint?10:9);
        line(x+dx,y+dy,ax,ay-1,tint?12:11);
        line(ax,ay,x,y,9);dot(ax-1,ay-2,tint?13:12);
      }
      for(const [k,z] of zones.entries()){
        if(z.kind!=='root')continue;
        const end=d.release(z),age=t-z.on;
        if(age<-.95||t>=end+.32||end<z.on-.95)continue;
        const vertical=z.h>z.w,L=vertical?z.h:z.w;
        const pos=(u,v)=>vertical?[z.x+9+v,z.y+u]:[z.x+u,z.y+9+v];
        const vec=(u,v)=>vertical?[v,u]:[u,v];
        // Lateral growth continues from both corners. Withdrawing gates
        // shrivel from the middle out and leave a shower of loosened petals.
        const front=u=>vertical?1-abs(2*u/L-1):abs(2*u/L-1);
        const born=u=>z.on-.82+.63*front(u);
        const released=t>=end;
        const scale=u=>smooth((min(t,end)-born(u))/.28)*(1-smooth((t-end+.035-.11*front(u))/.17));
        const r=(j,s)=>rand(j,k+71,s);
        const sway=(u,a)=>sin(.163*u+a+k*2+sin(.056*u+k)+.14*sin(T*3+.05*u))*(3.5+1.4*sin(u*.08+a));
        // A crooked seam and the first gold sap predict the solid ground.
        if(!released&&age<.22)for(let u=0;u<L;u+=3){
          const a=born(u)-t;
          if(a>.17||a<-.31)continue;
          const p=pos(u,round(r(u,1)*4)-2);
          line(...p,...pos(u+3,round(r(u+3,1)*4)-2),0,2);
          if(a<.12)dot(...p,6);
          if(r(u,0)<.13)star(...pos(u,4*sin(u)),1,7);
        }
        for(let u=3;u<L;u+=4){
          const q=scale(u);
          if(q>.12){
            const [x,y]=pos(u,0);
            oval(x+2,y+1,vertical?round(7*q):3,vertical?3:round(7*q),1);
          }
        }
        // Offset vine clusters send leaves and thorns beyond the braided stem.
        for(let j=0;j<L/5;j++){
          const u=j*5+r(j,0)*3,side=j%2?1:-1,q=scale(u);
          if(q<.24)continue;
          const sh=sin(u*.3+T*2.7)*.95;
          const [x,y]=pos(u,side*3*q);
          leaf(x,y,...vec((r(j,3)>.5?-1:1)*(4+r(j,7)*3)*q,(side*(4+r(j,5)*3)+sh)*q),r(j,2)>.51);
        }
        for(let j=0;j<L/15;j++){
          const u=5+j*15+r(j,32)*6,side=j%2?1:-1,q=scale(u),f=r(j,2)>.5?1:-1;
          if(q<.3)continue;
          const p=(a,b)=>pos(u+a*f*q,side*b*q);
          poly([p(-5,4),p(1,1),p(3,8),p(6,13),p(1,10)],0);
          poly([p(-3,4),p(1,4),p(2,8),p(5,11),p(0,9)],4);
          line(...p(-3,4),...p(1,9),5);line(...p(1,9),...p(6,12),6);dot(...p(6,12),7);
        }
        for(let n=0;n<3;n++){
          for(let u=0;u<L;u++){
            const q=scale(u);
            if(q<=.05)continue;
            const v=sway(u,2.09*n)*q;
            const span=round((2.4-.35*n)*q),bright=sin(u*.33+n)>-.3;
            for(let j=-span;j<=span;j++){
              const col=j===span||j===-span?(n===0?0:8):j===-1?(n===2?(bright?12:11):(bright?6:4)):n===2?(bright?10:9):n===1?4:3;
              dot(...pos(u,v+j),col);
            }
          }
        }
        // No tiling. Each twig has its own bud spacing, pose and flowering cycle.
        for(let j=0,u=6;u<L-2;j++,u+=15+r(j,2)*19){
          const q=scale(u),shift=r(j,3)*6-3;
          if(q<.3)continue;
          const a=T*3.4+u*.056+k;
          const [x,y]=pos(u,shift+.85*sin(a));
          const stage=smooth((t-born(u)-.19)/.49);
          const size=r(j,12);
          leaf(x,y,...vec(-8*q,-3*q),true);leaf(x,y,...vec(7*q,4*q),false);
          flower(x,y,stage*q*(.96+.12*sin(a*.78)),size,j%2?1:-1,sin(a)>.965);
        }
        if(age>0&&end>=z.on){
          const total=released?13:6;
          for(let j=0;j<total;j++){
            const u=L*r(j,100);
            const p=released?(t-end)*3.15:mod(T*.65+r(j,41),1);
            if(p>=1||(!released&&still))continue;
            const [x,y]=pos(u,3*r(j,13)-1);
            const x1=x+sin(u+p*6)*p*(released?18:9),y1=y+(released?21:14)*p-5*sin(PI*p);
            const ink=vertical&&released&&end<z.off?24:17;
            if(p<.7)line(x1,y1,x1+2*sin(u+6*p),y1+1,ink,2);
            dot(x1,y1,ink+2);
          }
        }
      }
      for(const z of zones)if(z.kind==='plate'){
        const open=d.pressed(z),q=smooth(t/z.on)*(1-smooth((t-z.off)/.24));
        if(q<=.01)continue;
        const x=z.x+14,y=z.y+14,w=T*3+z.x;
        const pulse=sin(w)*.5+.5;
        oval(x,y+1,round(13*q),round(12*q),21);oval(x,y,round(12*q),round(11*q),22);
        for(let j=0;j<8;j++){
          const h=PI*j/4+sin(w*.35)*.1+(open?PI/8:0),co=cos(h),si=sin(h),R=q*(j%2?11:14);
          const pt=(n,s)=>[x+R*(co*n-si*s),y+R*(si*n+co*s)*.88];
          poly([pt(.12,0),pt(.62,-.24),pt(1,0),pt(.62,.24)],open?22:23);
          line(...pt(.62,-.24),...pt(1,0),open?23:25);
          line(...pt(1,0),...pt(.62,.24),open?23:24);
          if(!open)line(...pt(.26,0),...pt(.67,0),pulse>.44?25:24);
        }
        if(q>.5){
          if(!open){
            oval(x,y,4,4,21);star(x,y,3+round(pulse),25);star(x,y,2,26);
            for(let i=0;i<4;i++){
              const p=mod(i*.25+T*.52,1);
              dot(x+12*cos(i*4+p*2),y-15*p,25);
            }
          }else{
            line(x-4,y,x-1,y+3,25,2);line(x-1,y+3,x+5,y-4,25,2);
          }
          const edge=zones.find(v=>v.link===z.key),age=t-d.release(edge);
          if(open&&age>=0&&age<.31&&t<z.off){
            const side=x<CX?-1:1;
            for(let j=0;j<8;j++){
              const p=clamp(age*4-j*.035);
              star(x+side*p*36,y+(j-3.5)*p*5,1,j%2?23:25);
            }
          }
        }
      }
    });

    // The old sapling. Tiny flower lamps light one connected winding path,
    // flanked by living walls of woody roots growing from the masonry.
    effect(5,[
     '#141521','#27202a','#3f2730','#603638','#86493b','#a86143','#c9824c','#e9aa60',
     '#10272a','#194135','#205844','#367851','#62a25b','#9ec95e','#d6e981',
     '#543532','#83502c','#b17636','#dd8e39','#ffa944','#ffd56c','#ffec9a','#fff9cc',
     '#28463f','#41755d','#60c58e','#a1ffd2','#225479','#67c7d7','#bfebda','#705336','#ab8242'
    ],d=>{
      const {zones,t,still,box,dot,line,oval,poly,star,rand,clamp,smooth,mod}=d;
      const {sin,cos,round,min,max,PI}=Math,T=still?0:t;
      if(t<=.01||t>=6.5)return;
      const trails=zones.filter(z=>z.kind==='star'),l=trails[0],r=trails[1];
      const Y=l.y+l.h/2,dy=r.y-l.y,dir=Math.sign(dy),clock=T*2.45;
      const span=377;
      function trail(u,v){
        const x0=l.x+4,x1=CX+1;
        const bend=22;
        // Rounded elbows keep a flowerbed winding through the bends.
        if(u<118)return [x0+u,Y+v];
        if(u<153){
          const a=(u-118)*PI/70;
          return [x1-bend+(bend-v*dir)*sin(a),Y+dir*bend+(v-dir*bend)*cos(a)];
        }
        if(u<224)return [x1-v*dir,Y+dir*(u-131)];
        if(u<259){
          const a=(u-224)*PI/70;
          return [x1+bend-(bend+v*dir)*cos(a),Y+dy-dir*bend+(v+dir*bend)*sin(a)];
        }
        return [x1+bend+u-259,Y+dy+v];
      }
      const vigor=u=>smooth((t-.025-.47*(u/span))/.31)*(1-smooth((t-l.off+.04-.12*(u/span))/.22));
      const energy=u=>sin(.048*u-clock*1.9);
      const seed=(i,k)=>rand(i,k,513);
      // Thin twisted runners appear first, then the stems rise and open.
      const sideAt=(u,s)=>s*(14.3+2.9*sin(.071*u+s)+1.7*sin(.21*u+1.3*s))+sin(.052*u+2*s+clock);
      for(const s of [-1,1]){
        for(let u=1;u<span;u++){
          const f=vigor(u);
          if(f<.1)continue;
          const v=sideAt(u,s),h=energy(u);
          const [x,y]=trail(u,v);
          if(u%2===1){
            const a=seed(u,s);
            if(a<.57)oval(x,y,round((a*5+1)*f),round((a*3+1)*f),23);
            if(a>.71)dot(...trail(u,v+3*s),24);
            if(a>.74)dot(...trail(u,v-2*s),h>.55?20:12);
          }
          dot(x,y,f<.5?30:h>.53?17:11);
          if(u%8<6)dot(...trail(u,v+s*1.3),h>.6?19:10);
        }
        let last=trail(0,s*4);
        for(let u=0;u<span;u+=3){
          const a=.054*u-clock,f=vigor(u),v=s*(6+2*sin(a))+1.8*sin(.041*u+clock+s);
          const p=trail(u,v),k=mod(u-clock*23+19*s,119);
          if(f>.5&&k<29){
            if(k<21)line(...last,...p,k<14?30:31);
            if(k>20)line(p[0],p[1],last[0],last[1],k<25?17:20);
          }
          last=p;
        }
      }
      function blossom(x,y,q,n,light){
        if(q<.16)return;
        const a=clock+4.15*n,flip=n%2?1:-1;
        const x1=round(x+(flip*(3+seed(n,53)*2)+sin(a))*q);
        const y1=round(y-(4+seed(n,147)*4)*q);
        line(x,y,x1,y1,8,2);line(x,y,x1,y1,12);
        for(const s of [-1,1]){
          const sz=round(q*(4+3*seed(n,s*12)));
          const tx=x+s*sz,ty=y+round(-sz*.7+sin(a+s));
          line(x,y,tx,ty,9,3);line(x,y-1,tx,ty-1,s===flip?11:12);
          dot(tx,ty-2,s===flip?12:13);
        }
        if(q<.45){oval(x1,y1,1,2,18);dot(x1,y1-1,21);return}
        // Foliage cups a drooping lantern. A hot stamen swings beneath the calyx.
        const big=seed(n,37)>.41&&q>.69;
        const hot=light>.31;
        if(big){
          // A small, open cluster of honey-coloured light catches on the paving.
          for(let j=0;j<27;j++){
            const a=seed(n,j+101)*PI*2,dist=5+seed(n,j+172)*5;
            const px=x1+cos(a)*dist,py=y1+sin(a)*dist*.8;
            if(dist<7.3)box(px,py,2,1,hot?17:16);
            else if(dist<9+light)dot(px,py,hot?31:30);
          }
          oval(x1,y1,5,4,15);
          oval(x1,y1,4,5,16);
          box(x1-3,y1-4,7,8,18);box(x1-4,y1-2,9,4,17);
          line(x1-2,y1-3,x1-3,y1+1,19);line(x1+2,y1-3,x1+3,y1+1,19);
          oval(x1,y1,2,4,hot?21:20);
          box(x1-1,y1,3,3,hot?22:21);
          line(x1-3,y1+2,x1-4,y1+3,20);line(x1+3,y1+2,x1+4,y1+3,20);
          line(x1-1,y1-4,x1-4,y1-2,12);line(x1,y1-4,x1+3,y1-3,11);
          dot(x1-1,y1-5,14);
          line(x1,y1+3,x1+sin(a*1.6),y1+5,18);
          dot(x1+sin(a*1.6),y1+5,hot?22:20);
          if(light>.92)star(x1-1,y1+1,3,22);
        }else{
          oval(x1,y1,2,3,16);oval(x1,y1,2,2,18);box(x1-1,y1-1,3,3,20);
          dot(x1,y1,hot?22:21);dot(x1,y1+2,19);dot(x1-1,y1-3,12);
        }
        const p=mod(.49*T+seed(n,87),1),u=x1+6*sin(n+4*p),v=y1-2-p*12;
        if(hot&&p<.67&&q>.8)dot(u,v,p<.44?20:17);
      }
      for(const side of [-1,1]){
        for(let j=1,u=6+seed(9,side)*14;u<span-8;j++,u+=12+seed(j,side)*25){
          const f=vigor(u),v=sideAt(u,side),n=j+(side+1)*29;
          const [x,y]=trail(u,v+3);
          const q=f*smooth((t-.13-.47*u/span)/.42);
          if(seed(n,71)>.4){
            const next=min(span-2,u+6+seed(n,74)*5);
            blossom(...trail(next,sideAt(next,side)+7),q*.69,n+111,energy(next));
          }
          blossom(x,y,q,n,energy(u));
        }
      }
      // Shoals of pollen indicate the boost, moving end to end without arrows.
      for(let j=0;j<48;j++){
        const a=seed(j,2),u=mod(seed(j,45)*span+T*(49+a*26),span);
        const f=vigor(u);
        if(f<.42)continue;
        const v=16*(seed(j,123)-.5)+sin(.07*u+j)*2.2;
        const [x,y]=trail(u,v);
        const p=sin(j+clock*2.5);
        if(p>.84){
          if(j%3===0)star(x,y,1,21);else line(...trail(max(0,u-3),v),x,y,18);
          dot(x,y,22);
        }else if(p>-.45)dot(x,y,p>.41?20:31);
      }
      for(const [i,z] of zones.entries()){
        if(z.kind!=='root'||t<z.on-.95||t>=z.off+.36)continue;
        const sign=z.y<60?1:-1,m=z.x+11,h=z.h,py=sign>0?z.y:z.y+h-1;
        const tick=T*2.14+i*7.3;
        const start=u=>z.on-.74+u/h*.54;
        const size=u=>smooth((t-start(u))/.24)*(1-smooth((t-z.off+.03-(1-u/h)*.1)/.2));
        const tip=u=>.12+.88*smooth((h-u)/12);
        const bend=(u,n)=>.095*u+n*2.37+4*i+.64*sin(.042*u+i)+.09*cos(.09*u-tick);
        const wood=(u,n)=>m+sin(bend(u,n))*(4.8+1.3*sin(u*.13+i))+.8*sin(.24*u+3*n+i);
        const r=(j,k)=>rand(j,k,25+i);
        // Cracked stones lift in advance of the trunk.
        for(let u=0;u<h;u+=3){
          const a=t-start(u);
          if(a<-.23||t>z.off)continue;
          const x=round(m+(r(u,1)-.5)*5),y=py+sign*u;
          line(x,y,m+(r(u+3,1)-.5)*5,y+3*sign,0,2);
          if(a<.37&&r(u,2)<.64){
            const side=u%2?1:-1;
            const rise=clamp((a+.15)/.52),s=x+side*rise*14;
            const Y=y-5*sin(rise*PI);
            box(s,Y,3,2,3);box(s,Y-1,2,1,6);dot(s+2,Y+3,4);
          }
        }
        for(let u=0;u<h;u++){
          const f=size(u);
          if(f<.04)continue;
          const y=py+sign*u;
          const width=f*tip(u)*(7.6+1.3*sin(u*.24+i)+.5*sin(u*.8));
          box(m-width,y,2*width+1,1,0);
          box(m-width+1,y,2*width-2,1,2);
        }
        // Three interlaced, scored roots. Each makes a knot, then passes
        // behind the next one. Small sap channels light in the grain.
        for(let n=0;n<3;n++)for(let u=0;u<h;u++){
          const f=size(u);
          if(f<.05)continue;
          const phase=bend(u,n),x=wood(u,n)+sin(i+n*4)*(1-tip(u))*4,y=py+sign*u;
          if(u===0||h-u<((n*3+i)%6))continue;
          const radius=f*tip(u)*(3.7+1.25*cos(phase)+.78*sin(.21*u+n)+1.1*(1-u/h));
          const vitality=sin(u*.1-tick*1.4+n);
          const dark=cos(phase)<-.12||n===0;
          const a=round(x-radius),b=round(x+radius);
          box(a,y,b-a+1,1,0);
          box(a+1,y,b-a-1,1,dark?2:3);
          box(a+2,y,round(radius),1,dark?3:5);
          const glint=sin(u*.34+.7*n+i);
          if(radius>2){
            dot(a+2,y,dark?4:glint>.48?7:6);
            if(glint>-.19)dot(b-1,y,dark?3:4);
            if(radius>3.5){
              dot(x+.75*sin(u*.21+n*1.6),y,dark?2:4);
              if(glint>-.4)dot(x+1,y,dark?3:4);
              if(vitality>.89)dot(x-1,y,vitality>.988?25:24);
            }
          }
        }
        // Rootlets spread across the last course of brick, where the giant
        // stems emerge, and curl into individual claws at the walkway.
        for(const atTip of [false,true]){
          const q=size(atTip?h-3:3);
          if(q<.15)continue;
          const baseY=atTip?py+(h-13)*sign:py+12*sign;
          for(const s of [-1,1]){
            let oldX=m+4*s,oldY=baseY;
            const len=atTip?12:17;
            for(let n=1;n<=len;n++){
              const a=n/len,flare=atTip?9+4*r(i,42):12+4*r(i,57);
              const x=m+s*(4+(flare-4)*a+2.5*sin(a*5+tick*.23))*q;
              const y=baseY+sign*(atTip?1:-1)*a*q*(atTip?14:12);
              const w=(4.5-a*3.7)*q;
              line(oldX,oldY,x,y,1,w+1);line(oldX,oldY,x,y,4,w);
              dot(x-1,y,n<len-3?5:7);
              oldX=x;oldY=y;
            }
            const x=m+s*(atTip?5:7)*q,y=baseY+(atTip?4:-6)*sign;
            for(let j=0;j<5;j++){
              const a=2*PI*j/5+i,dx=cos(a)*(4+sin(T*2+a))*q,dy=sin(a)*4*q;
              line(x,y,x+dx,y+dy,9,3*q);line(x,y-1,x+dx,y+dy-1,j%2?11:10,2*q);
              dot(x+dx,y+dy-1,j%2?13:12);
            }
          }
        }
        // Branch tips, bark eyes, curling tendrils and leafy moss.
        for(let j=0,u=5;u<h-8;u+=14+round(r(++j,2)*12)){
          const f=size(u);
          if(f<.27)continue;
          const side=j%2?1:-1,y=py+sign*u;
          let a=m+side*5*f,b=y;
          for(let k=0;k<11;k++){
            const x=m+side*(5+k*.68+2.1*sin(k*.51))*f;
            const Y=y+sign*(k*1.3-1.2*sin(.51*k))*f;
            line(a,b,x,Y,1,(4-k*.29)*f);line(a,b,x,Y,k>7?6:4,(2.7-k*.21)*f);
            dot(x-1,Y,k>7?7:5);a=x;b=Y;
          }
          if(j%3===1&&f>.87){
            const X=m+2*side;
            oval(X,y,4,6,3);oval(X,y,3,5,6);oval(X,y,2,4,2);
            const g=sin(tick*1.7+u);
            line(X,y-2,X-1,y+1,27);dot(X,y-1,g>.14?28:24);
            if(g>.66)star(X,y-1,1,29);
          }
          for(let o=0;o<5;o++){
            const x=m+f*side*(2+8*r(j,o)),Y=y+(r(j,o+5)-.5)*11;
            const rad=round((1.45+1.66*r(j,o+12))*f);
            oval(x,Y,rad+1,rad,8);oval(x,Y-1,rad,rad,10);
            box(x-1,Y-rad,rad+1,rad,11);dot(x,Y-rad-1,13);dot(x-1,Y-rad,12);
            if(o===2&&rad>1){
              const X=x+side*(4+sin(tick+u));
              line(x,Y,X,Y-4,10,3);line(x,Y-1,X,Y-5,12);dot(X,Y-5,14);
            }
          }
          if(!still&&t>z.on&&t<z.off){
            const a=mod(r(j,20)+T*.4,1),x=m+side*(10+sin(6*a)*4),Y=y+a*17;
            if(a<.8){
              line(x,Y,x+side*cos(5*a),Y+1,11);
              dot(x,Y,13);
            }
          }
        }
      }
    });

    }
    {
    // The eclipse shades the *real* bricks and drains cold light from their seams.
    // The two moving umbrae are continuous between verses. Their penumbras break
    // up into a flight of long, overlapping shadows cast by the saint's pinions.
    {
     const toneMap=new WeakMap();
     function masonry(pixels){
       if(pixels&&toneMap.has(pixels))return toneMap.get(pixels);
       const tone=new Uint8Array(W*H);
       for(let i=0;i<tone.length;i++){
         const j=i*4,y=(i/W|0)+5,tx=(i%W+34-16*((y/17|0)%2))%34;
         const v=pixels?(pixels[j]+2*pixels[j+1]+pixels[j+2])*.25:
            (y%17===0||tx===0?41:y%17===1||tx===1?82:66+(tx%5));
         tone[i]=v<46?0:v<56?1:v<63?2:v<69?3:v<74?4:v<80?5:v<94?6:7;
       }
       if(pixels)toneMap.set(pixels,tone);
       return tone;
     }
     effect(1,[
       '#090b18','#10101e','#161424','#1a1929','#1e1c2e','#242035','#29253c','#302942',
       '#382e49','#3d354d','#493c56','#56465e','#6b5266','#81606b','#9a726f','#bb866f',
       '#ce875e','#e4a664','#ffcd79','#ffedb8','#482e3f','#684154','#85505a','#b16657',
       '#13101d','#1d1827','#292235','#342e46','#78617c','#95758b','#b38785','#f7c18b'
     ],d=>{
       const {t,still,zones,clamp,smooth,rand,dot,box,line,star,mod}=d;
       const {sin,cos,round,max,min,abs}=Math;
       const t0=zones[0].on, end=zones[4].off;
       if(t<t0-.94||t>=end+.36)return;
       const now=still?1.37:Math.floor(t*24)/24;
       const depth=masonry(d.floorPixels), shift=smooth((t-zones[2].on+.135)/.24)+smooth((t-zones[4].on+.135)/.24);
       const lane=zones[0].x+zones[0].w+56+(zones[2].w-zones[0].w)*shift;
       const last=end+.36-t;
       const light=clamp((t-t0+.86)*2.6)*clamp(last*4);
       const lunge=smooth((t-t0+.91)/.94)*smooth(last/.39);
       const events=[zones[2].on,zones[4].on];
       const next=events.find(e=>e>t);
       const warning=next?clamp((t-next+.58)/.4)*(1-smooth((t-next+.18)/.18)):0;
       const drift=(zones[2].w-zones[0].w)/101;
       for(const sign of [1,-1]){
         const x0=sign>0?16:W-17,span=sign*(lane-x0)-56;
         const bandHeight=zones[0].h,edge=new Int16Array(bandHeight);
         const phase=now*2.2+sign*2.1;
         for(let j=0;j<bandHeight;j++){
           const y=j+30;
           const v=abs(2*j/bandHeight-1), taper=smooth((1-v)*8);
           const wash=sin(.068*j-phase)*2.7+sin(.036*j+phase*1.31)*2.2+sin(.17*j-.72*phase)+sin(.29*j+.7*phase)*.7;
           const arc=1.07-.26*v*v;
           const rise=clamp(lunge+(arc-1)*4*lunge*(1-lunge));
           const f=max(0,round(span*rise+wash*(.71+5*rise*(1-rise))-(1-taper)*(3+3*sin(.17*j))-4*(1-rise)));
           edge[j]=f;
           if(f<1)continue;
           // A band of reflected light travels down the ragged boundary.
           const flare=.5+.32*sin(.055*j-phase*1.7)+.16*sin(.21*j-phase)+.1*cos(.042*j+phase);
           const ripple=round(4*sin(.039*j+phase)+6*sin(.061*j-phase*.65));
           const inner=round(19+8*flare+ripple*.56);
           const halo=round(3+4*flare);
           const limit=min(f,13+round(span*.28)+ripple),outer=min(f,round(6+wash*.8));
           const shade=rise<.34?min(3,round((.34-rise)*9)):0;
           let lastInk=-2,base=x0;
           const p=y*W+x0;
           for(let u=0;u<f;u++){
             const gap=f-u;
             let h=gap<halo?5:gap<inner?2:gap<limit?0:-1;
             if(u<outer)h+=2;
             if(taper<.32)h+=2;
             const ink=min(13,max(0,depth[p+u*sign]+h+shade));
             if(lastInk!==ink){
               const x=x0+sign*u;
               if(lastInk>=0)box(sign>0?base:x+1,y,sign*(x-base),1,lastInk);
               lastInk=ink;base=x;
             }
           }
           const tip=x0+sign*f;
           box(sign>0?base:tip+1,y,sign*(tip-base),1,lastInk);
           if(f<4||light<.16)continue;
           const fade=(flare+.15)*taper*light;
           if(fade>.1)dot(tip-sign,y,fade>.77?16:fade>.44?22:11);
           if(fade>.32)dot(tip-2*sign,y,fade>.68?14:12);
           if(fade>.6)dot(tip,y,fade>.95?19:fade>.82?18:17);
           if(fade>.77&&j%3)dot(tip+sign,y,fade>.97?16:13);
           if(fade>.48&&rand(j>>1,sign,10)<.64)dot(tip+2*sign,y,12);
         }
         // Shadow of articulated wing feathers. Tips unfurl at different rates
         // and the upper and lower vanes grow in opposite directions.
         for(let i=0;i<22;i++){
           const seed=rand(i,sign,16), k=i<11?1:-1;
           const j=round(bandHeight/2+k*(i%11*(bandHeight-50)/20+seed*5)+4*sin(phase+seed*5));
           const spanHere=edge[j];
           if(spanHere<12)continue;
           const len=min(spanHere-4,(19+61*rand(i,sign,3))*(.88+.18*cos(phase+seed*4)));
           const depthAt=6+rand(i,sign,24)*min(32,spanHere*.31);
           const dx=min(spanHere-4,depthAt+len);
           const height=13+sin(seed*7+phase)*3+rand(i,sign,9)*14;
           let px,py;
           for(let jx=0;jx<=24;jx++){
             const a=jx/24;
             const cy=round(j+k*((a-.45)*height+42*a*(1-a)*cos(phase*.72+seed*3.4)));
             if(cy<0||cy>=bandHeight)continue;
             const xx=x0+sign*min(edge[cy]-2,spanHere-dx+(dx-depthAt)*a);
             const yy=30+cy;
             if((xx-x0)*sign<2)continue;
             if(px!=null){
               const w=1+sin(a*3.14)*5*seed;
               line(px,py,xx,yy,seed<.55?24:25,w);
               if(a>.28&&a<.92)line(px,py-k,xx,yy-k,seed>.62?27:26);
             }
             px=xx;py=yy;
           }
         }
         // Hairline wisps and particles peel toward the light and evaporate.
         for(let i=0;i<34;i++){
           const a=rand(i,sign),f=mod(now*(.4+.49*a)+rand(i,sign,8),1);
           const j=round(15+rand(i,sign,40)*(bandHeight-32)-14*f),u=edge[j];
           if(u<7||sin(f*Math.PI)*light<.19)continue;
           const tx=x0+sign*(u+(3+7*a)*sin(f*3.14)-4),ty=30+j;
           if(i%4===0){
             const x=x0+sign*(u-4);
             line(x,ty+5,tx,ty,10);
             line(tx,ty,tx-sign*2,ty-3,12);
           }
           const ink=sin(3.14*f)*light;
           dot(tx,ty,ink<.4?12:ink<.74?15:18);
           if(ink>.95&&i%7===0)star(tx,ty,2,19);
         }
         // A warm sheen through the next opening foreshadows the direction
         // before the shadow rolls, without repainting its actual footprint.
         if(warning>0&&sign===-drift){
           for(let i=0;i<11;i++){
             const j=round(14+i*(bandHeight-42)/10+rand(i,4)*11),a=rand(i,57),h=warning*(.64+.36*sin(phase+a*3));
             const x=x0+sign*(edge[j]-h*69);
             const y=30+j;
             const w=round(26*h);
             if(w>0){
               line(x,y,x+sign*w,y-4*h,10);
               line(x,y,x+sign*w*.5,y-2*h,h>.65?16:12);
               if(h>.7)star(x,y,2,18);
             }
           }
         }
       }
     });
    }
    // Counterpoint. A pair of conducting gestures catch up shed flight feathers.
    // Wind ribbons keep their own inertia as the next beat reverses both currents.
    effect(6,[
     '#0c0e1b','#19182c','#2e2845','#453a60','#625780','#8d7aaa','#b39bcc','#dec8ed',
     '#f7e8dc','#795552','#bd805b','#e0a969','#ffe198','#fff1ce','#494355','#554d65',
     '#605870','#706585','#87799e','#9c88ae','#beb3ca','#322f41','#343248','#443c54',
     '#463b44','#775764','#b88a80','#dba385','#18202f','#453e47','#87726a','#f3cfab'
    ],d=>{
     const {t,still,zones,origin,dot,line,star,poly,rand,clamp,smooth,mod}=d;
     const {sin,cos,round,max,min,abs,PI}=Math;
     const first=zones[0].on,last=zones[3].off,baton=zones[2].on;
     if(t<first-.93||t>=last+.36)return;
     const stroke=smooth((t-first+.91)/.95),tail=smooth((last+.34-t)/.43);
     const life=stroke*tail,tick=still?1.64:Math.floor(t*24)/24;
     const cycle=mod((tick-1.25)/.91,1),beat=Math.pow(1-cycle,3)*life;
     const turn=smooth((t-baton+.25)/.5);
     const q=clamp(tick-baton+.25,0,.5);
     const sweep=tick-2*q*q-2*max(0,tick-baton-.25);
     // A ledger line bends in three dimensions as the tip rolls up. Adjacent
     // filaments occupy just the outside shoulder, preserving clear negative space.
     function trail(x,y,dir,w,bend,coil,seed,level,top,kind){
       const count=48,bright=kind===2;
       const color=bright?[24,25,26,27,12]:kind===1?[22,15,16,18,20]:[21,23,15,16,17];
       let ax,ay;
       for(let j=0;j<=count;j++){
         const u=j/count;
         const a=clamp((u-.59)/.41),wave=a*PI*1.77;
         const size=coil*(1-a*.72);
         const xx=x+dir*(w*(u-.41*a)+size*sin(wave));
         const yy=y+bend*(.5*cos(PI*u)+.33*sin(u*5+seed*7+tick*1.4))+size*(cos(wave)-1);
         if(j){
           const k=clamp((.85-.7*seed+.85*u)*level*(1-a*.67));
           const light=clamp((min(xx-17,W-17-xx)/33))*clamp(min(yy-(top-2),top+zones[0].h+2-yy)/11)*k;
           if(light>.12&&xx>18&&xx<W-18){
             const ink=color[light>.90?4:light>.64?3:light>.42?2:light>.26?1:0];
             if(kind>0&&u<.6&&u>.12&&light>.4)line(ax,ay+1,xx,yy+1,bright?24:22);
             line(ax,ay,xx,yy,ink);
             if(kind===1&&u>.18&&u<.68&&light>.36&&seed<.8)line(ax,ay+4*(1-u),xx,yy+4*(1-u),light>.59?16:14);
           }
         }
         ax=xx;ay=yy;
       }
     }
     // Hand-cut asymmetrical shafts, notches and parted barbs, turning edge-on.
     function feather(x,y,span,spread,a,pale){
       const cx=cos(a),sy=sin(a);
       const p=(u,v)=>[x+cx*u*span-sy*v*spread,y+sy*u*span+cx*v*spread];
       const [outline,shade,mid,light,quill]=pale?[3,5,6,7,8]:[0,1,2,4,6];
       const form=(c,...pts)=>{const path=[];for(let k=0;k<pts.length;k+=2)path.push(p(pts[k],pts[k+1]));poly(path,c)};
       form(outline,-.88,.32,-.64,-.45,-.23,-.82,.2,-.95,.05,-.56,.34,-.89,.7,-.85,1,-.55,.78,.13,.37,.71,.17,.82,.25,.4,-.03,.9,-.38,1,-.78,.71);
       form(shade,-.76,.31,-.5,-.43,.12,-.8,.04,-.41,.48,-.75,.97,-.56,.6,.2,.25,.55,.25,.31,-.14,.68,-.52,.69);
       form(mid,-.55,-.05,-.09,-.54,.23,-.44,.17,-.17,-.27,.13);
       form(light,.24,-.69,.6,-.81,.95,-.56,.67,-.48);
       const seg=(c,u,v,w,h)=>line(...p(u,v),...p(w,h),c);
       seg(quill,-1.18,.91,-.42,.14);seg(light,-.42,.14,.64,-.48);
       seg(mid,-.21,.24,-.51,.62);seg(light,-.02,.25,-.26,.71);seg(mid,.38,.02,.14,.43);
     }
     for(let band=0;band<2;band++){
       const z=zones[band],dir0=Math.sign(z.dx),dir=dir0*(t<baton?1:-1);
       const top=z.y,mid=top+z.h/2;
       // The baton reaches for the upwind wall before each exchange.
       for(const at of [first,baton]){
         if(t<at-.9||t>at+.22)continue;
         const p=clamp((t-at+.9)/1.12),dir=dir0*(at===first?1:-1);
         const end=dir>0?22:W-22;
         const side=band?1:-1;
         for(let k=0;k<3;k++){
           const a=smooth((p-.038*k)*1.08),lo=smooth((p-.32)*1.6);
           let xx,yy;
           for(let i=0;i<=28;i++){
             const u=lo+(a-lo)*i/28;
             const x=origin.x*(1-u)+end*u;
             const y=origin.y*(1-u)+mid*u+side*sin(u*PI)*(40-7*k);
             if(i&&u>.06&&i<28)line(xx,yy,x,y,k?i>15?17:15:i>21?11:25);
             xx=x;yy=y;
           }
           if(!k&&p>.07&&p<.85)star(xx,yy,2,12);
         }
       }
       const reveal=smooth((t-first+.68)/.72)*tail;
       if(!reveal)continue;
       // The birds' two voices pass above and below the quiet centre.
       for(let k=0;k<3;k++){
         // Smooth bow waves comb the loose, shorter wisps along their lengths.
         const step=mod(W+dir0*sweep*(124+21*k)+k*204+61*band,W+146)-73;
         const a=(t<baton?1:-1)*dir0;
         const yAt=x=>mid+26*(k-1)+10*sin(x*.022+tick*2.3+k*2)+5*cos(x*.037-k);
         const bend=k===0?-1:1;
         for(let u=0;u<=165;u++){
           const x=step-a*u,y=yAt(x)+bend*4*sin(.028*u);
           const fade=clamp(min(x-20,W-20-x)/34)*reveal*(1-.56*sin(turn*PI));
           if(u&&fade>.15){
             const l=(1-u/170)*fade;
             if(l>.12)line(x,y-1,x,y+1,15);
             if(l>.17)dot(x,y-1,l>.59?18:17);
             if(l>.22)dot(x,y,l>.67?7:19);
             if(l>.35)dot(x,y-bend*5*l,17);
           }
         }
         const f=clamp(min(step-15,W-18-step)/28)*reveal;
         if(f>.28)feather(step,yAt(step),12*f,4*f,turn*PI+(dir0===1?0:PI)+.41*cos(.022*step+tick*2.3+k*2),false);
       }
       for(let i=0;i<19;i++){
         const seed=rand(i,band,61),speed=66+75*seed;
         const angle=seed*PI*2+tick*1.87;
         const w=112+100*rand(i,band,32),curl=i%3===1;
         const x=mod(335+rand(i,band,23)*(W+138)+sweep*speed*dir0,W+240)-120-dir*w*.28;
         const y=mid+(rand(i,band,54)-.5)*(z.h-21)+sin(angle)*6;
         const bend=(9+seed*25)*(i%2?1:-1);
         const level=(.87+beat*.12)*(1-.47*sin(turn*PI));
         trail(x,y,dir,w,bend,(curl?11+seed*10:2+seed*3)*(i%4>1?1:-1),seed,level*reveal,top,i%7===1?2:curl?1:0);
       }
       for(let i=0;i<46;i++){
         const seed=rand(i,band,8);
         const x=mod(rand(i,band,21)*(W-29)+dir0*sweep*(85+seed*110),(W-29))+15;
         const y=mid+(rand(i,band,34)-.5)*(z.h-11)+4*sin(1.7*tick+i);
         const a=clamp(min(x-18,W-19-x)/28)*reveal;
         const len=seed*seed*(13+beat*7);
         if(a>.25&&x-dir*len>18&&x-dir*len<W-18){
           line(x,y,x-dir*len,y+2*sin(tick+i),seed>.89?18:16);
           dot(x,y,seed>.82?7:seed>.5?18:5);
         }
       }
       for(let i=0;i<10;i++){
         const seed=rand(i,band,95);
         const x=mod(rand(i,band,13)*(W+15)+dir0*sweep*(89+seed*67),W+16)-8;
         const wave=tick*(1.6+seed)+seed*12;
         const y=mid+(rand(i,band,12)-.5)*(z.h-37)+12*sin(wave)+3.5*sin(wave*2.1);
         const envelope=clamp(min(x-14,W-14-x)/34)*reveal;
         if(envelope<.16)continue;
         const length=(5+8*seed)*envelope;
         const a=(dir0>0?0:PI)+turn*PI+.45*cos(wave)+.33*sin(2*wave);
         if(i===4||i===9){
           const u=round(x),v=round(y);
           const k=beat>.42?12:11;
           line(u+1,v,u+2,v-6,24,2);line(u+1,v,u+2,v-6,k);
           line(u+2,v-6,u+4,v-4,k);line(u-1,v+1,u+1,v,24,3);
           line(u-1,v,u,v,k,2);dot(u,v-1,13);
         }else{
           feather(x,y,length,length*(.20+.19*abs(cos(1.5*wave))),a,i===2||i===7);
         }
       }
     }
    });

    }
    {
    // The three vessels wake one after the other. Their jade coals flare when a
    // wave leaves, and the smoke is drawn inward on the returning toll.
    effect(2,[
      '#191120','#2b1c29','#4b2630','#743834','#a75b36','#d68a47','#fbc76e','#fff4bc',
      '#11262a','#144048','#196466','#2b9584','#5aceb2','#9af8cb','#dbffd7',
      '#1a2731','#34464c','#567174','#709391','#97b2a4','#4d3c41','#886450'
    ],d=>{
      const {zones,t,still,dot,box,line,arc,poly,oval,rand,star,smooth,clamp,mod}=d;
      const {sin,cos,PI,round,min,max,abs}=Math;
      zones.forEach((z,i)=>{
        const x=z.x+16,y=z.y+17,A=t-z.on,B=t-z.off;
        if(A<=-.93||B>=.37)return;
        const clock=still?1.6:t, phase=i*2.12;
        const start=1.37+i*.59,back=3.95+(2-i)*.68;
        const call=clamp(1-abs(t-start)/.44),answer=clamp(1-abs(t-back-.72)/.41);
        const burst=max(call,answer),lift=smooth((A+.31)/.42)*(1-smooth((B+.035)/.25));
        const seal=smooth((A+.93)/.48)*(1-smooth((B+.01)/.34));
        const R=16*seal;
        // Inlaid brass aperture and three travelling tongues of inner fire.
        if(seal>.08){
          oval(x,y+9,R,R*.48,0);
          oval(x,y+8,R-1,max(.1,R*.46-1),2);
          oval(x,y+8,max(.1,R-2),max(.1,R*.45-2),8);
          for(let j=0;j<3;j++){
            const a=phase+clock*1.3+j*PI*2/3;
            arc(x,y+8,R-.5,R*.43,a,a+1.2,burst>.45?6:4);
            dot(x+(R-1)*cos(a),y+R*.41*sin(a)+8,6);
            arc(x,y+8,R*.74,R*.29,-a,-a+1.35,burst>.55?13:10);
          }
        }
        for(let j=0;j<13;j++){
          const u=(A+.37)-rand(j,i)*.29;
          if(u<0||u>.63)continue;
          const a=rand(j,22,i)*6.28,r=10+u*14;
          const px=x+r*cos(a),py=y+9+r*.42*sin(a)-sin(PI*u/.63)*(2+rand(i,j)*7);
          if(u<.38)box(px-1,py-1,2,2,1);
          dot(px,py,u<.38?21:5);
        }
        if(lift>.01){
          // The pedestal telescopes through the aperture, with the basin and lid last.
          const shift=round(31*(1-lift)),Y=n=>min(11,n+shift);
          function bar(a,b,w,h,k){
            b+=shift;
            if(b<=11)box(x+a,y+b,w,min(h,12-b),k);
          }
          function stroke(a,b,c,e,k,w=1){
            if(min(b,e)+shift<11)line(x+a,y+Y(b),x+c,y+Y(e),k,w);
          }
          function bead(a,b,k){if(b+shift<12)dot(x+a,y+Y(b),k)}
          function fill(p,k){if(p.some(a=>a[1]+shift<11))poly(p.map(a=>[x+a[0],y+Y(a[1])]),k)}
          bar(-11,8,23,5,0);bar(-9,6,19,5,1);bar(-8,7,17,2,4);
          bar(-10,9,21,1,5);bar(-7,8,6,1,6);bar(-8,10,16,1,3);
          bar(-6,1,13,7,0);bar(-4,2,9,6,3);bar(-3,2,7,5,8);
          for(const s of [-1,1]){
            stroke(4*s,3,5*s,7,5);bead(4*s,4,s<0?7:6);
            stroke(2*s,4,0,7,11);bead(s,5,13);
            // Flared jade and bronze ears, cut through to the background.
            for(const [w,k] of [[4,0],[2,4],[1,6]]){
              stroke(s*8,-6,s*14,-10,k,w);stroke(s*14,-10,s*15,-7,k,w);stroke(s*15,-7,s*9,-2,k,w);
            }
            const lx=s*(14+round(burst*2*sin(22*clock+phase)));
            stroke(14*s,-6,lx,2,1,2);stroke(14*s,-6,lx,2,5);
            stroke(lx,1,lx-s*2,4,2,2);stroke(lx,1,lx+s*2,4,2,2);
            stroke(lx-s*2,4,lx+s*2,4,6);bead(lx,5,13);bead(lx,2,6);
          }
          fill([[-12,-9],[12,-9],[10,-2],[6,3],[-6,3],[-10,-2]],0);
          fill([[-10,-7],[10,-7],[9,-2],[5,2],[-5,2],[-9,-2]],3);
          fill([[-10,-7],[8,-7],[6,-2],[4,0],[-5,0],[-9,-2]],4);
          bar(-8,-6,16,4,8);bar(-6,-3,13,3,9);bar(-9,-6,4,1,6);
          for(const s of [-1,1]){
            stroke(9*s,-7,7*s,-2,5);stroke(7*s,-2,4*s,0,6);
            stroke(6*s,-5,4*s,-3,11);bead(5*s,-4,13);
          }
          bar(-12,-10,25,3,0);bar(-11,-9,23,1,5);bar(-9,-9,9,1,6);
          bar(-7,-8,13,1,burst>.18?13:11);
          fill([[0,-8],[4,-4],[0,1],[-4,-4]],0);
          fill([[0,-7],[3,-4],[0,0],[-3,-4]],11);
          stroke(-2,-4,0,-6,13);stroke(0,-5,0,-2,burst>.1?14:12,2);bead(0,-5,14);
          // Pagoda cap, slit vents, crown.
          fill([[-11,-10],[-7,-13],[-4,-17],[4,-17],[7,-13],[11,-10]],0);
          fill([[-9,-11],[-4,-16],[4,-16],[9,-11]],3);
          bar(-6,-14,13,3,1);
          for(let j=-2;j<=2;j++)bar(j*2,-14,1,3,burst>.3?13:j<0?11:10);
          bar(-5,-16,11,1,5);bar(-8,-11,17,1,5);bar(-8,-11,5,1,7);
          stroke(-6,-14,-4,-16,6);stroke(6,-14,4,-16,4);
          bar(-3,-18,7,2,1);bar(-2,-18,5,1,5);bar(-1,-20,3,2,0);bead(0,-19,6);
          if(lift>.7&&burst>.05){
            star(x,y-4+shift,1+round(burst*3),13);dot(x,y-4+shift,14);
          }
        }
        // Paired incense ribbons are advected out of the vents, curl and fray.
        if(A>-.085){
          for(const s of [-1,1]){
            let old=null;
            for(let j=0;j<=34;j++){
              const u=j/34,startT=A+.085-u*.63;
              if(startT<0||B>u*.36)continue;
              const a=clock*3.9-u*12.1+phase+s*1.18;
              const bend=s*(3+u*(6+burst*6))*(1-answer*.68);
              const px=x+bend+sin(a)*min(1,u*3)*4+s*sin(u*7+clock*2.7)*u*2.8;
              const py=y-13-29*u+4.7*u*cos(a)-u*burst*4+min(1,1-u)*(A<0?31:9)*(1-lift);
              if(old){
                if(u<.52)line(old[0],old[1],px,py,u<.27?9:16,3);
                if(u<.8)line(old[0],old[1],px,py,u<.32?11:u<.6?17:16,2);
                if(u<.66||sin(a*2+s)>.23)line(old[0],old[1],px,py,u<.31?13:u<.5?12:u<.81?18:17);
              }
              old=[px,py];
            }
          }
          for(let j=0;j<10;j++){
            const u=mod(clock*.61+rand(i,j),1);
            if(u>A+.04||B>u*.31)continue;
            const px=x+(rand(j,7)*2-1)*(8+u*8)+sin(u*7+i)*2;
            dot(px,y-10-u*30,u<.35?6:burst>.4?13:18);
          }
        }
      });
    });

    // The two mirrors blossom into wing-shaped frames. Each polished face has
    // opposing highlights, and its own branching network of stress fractures.
    effect(4,[
      '#171329','#2b1d43','#452159','#613873','#924f9b','#c77ac0','#f4aae0','#ffdeef',
      '#16303f','#185768','#258692','#52cbbd','#96f3d8','#e2ffe4',
      '#292858','#444684','#6968b2','#9091cf','#b5b7ef','#ceefff',
      '#9e6484','#e6a883','#ffeab0','#eee8fa'
    ],d=>{
      const {zones,t,still,dot,box,line,arc,poly,oval,rand,star,smooth,clamp,mod}=d;
      const {sin,cos,PI,round,min,max,abs}=Math;
      zones.forEach((z,i)=>{
        const x=z.x+20,y=z.y+18,A=t-z.on,B=t-z.off,dir=x<CX?1:-1;
        if(A<-.94||B>.36)return;
        const clock=still?0:t,phase=(i>>1)*1.82,fracture=smooth((B+.58)/.57);
        const reach=smooth((A+.94)/.53)*(1-smooth(B/.23));
        const rise=smooth((A+.49)/.49),span=.32+.68*rise;
        if(reach>.03){
          const r=reach*17;
          oval(x,y+14,r,4*reach,0);
          arc(x,y+13,r,4*reach,.1,PI-.1,4);
          arc(x,y+13,r*.8,2,.3,2.2,11);
          const glint=cos(clock*3+phase);
          dot(x+dir*r*glint*.6,y+15,13);
          if(A<0){
            for(const s of [-1,1]){
              const a=max(0,-A/.94),tx=x+s*(19*a+2),ty=y+12-20*a;
              line(tx,ty,tx-s*4,ty+7,4);star(tx,ty,1,6);
              dot(tx,ty,13);
            }
          }
        }
        if(B<.008&&rise>.015){
          const Y=y+round(12-14*rise), F=round(2*sin(clock*3.2+phase));
          // Hinges open in an arc; four individual lacquered wing lobes.
          for(const s of [-1,1]){
            const px=n=>x+s*round(n*span),py=n=>Y+round(n*rise);
            function shape(list,k){poly(list.map(([a,b])=>[px(a),py(b)]),k)}
            function edge(a,b,c,e,k,w=1){line(px(a),py(b),px(c),py(e),k,w)}
            shape([[3,4],[6,-11],[14,-13],[21,-19+F],[20,-8],[16,1],[20,6],[17,15],[12,12],[6,15]],0);
            shape([[7,-7],[14,-12],[20,-17+F],[17,-4],[11,4],[6,3]],3);
            shape([[8,-6],[14,-10],[19,-15+F],[16,-6],[11,0]],5);
            shape([[10,-7],[15,-10],[18,-13+F],[14,-5]],2);
            edge(10,-6,19,-16+F,7);edge(11,2,18,-10+F,4);edge(12,0,17,-7,6);
            shape([[8,3],[14,1],[18,7],[17,13],[11,10]],9);
            shape([[9,4],[14,2],[17,7],[16,10],[13,7]],11);
            edge(12,3,17,7,12);edge(13,6,15,9,2,2);
            edge(9,8,15,12,4);edge(8,8,10,15,21,2);edge(9,11,11,15,6);
            if(rise>.94){
              oval(px(15),py(-6),2,2,0);dot(px(15),py(-6),12);
              dot(px(16),py(-7),6);dot(px(15),py(6),13);
            }
          }
          const w=round(10*span),h=round(13*rise);
          oval(x,Y,w+2,h+2,0);oval(x,Y,w+1,h+1,21);
          oval(x,Y,w,h,2);arc(x,Y,w+1,h+1,-2.9,-1.15,22);
          arc(x,Y,w,h,.3,1.85,6);
          // Glass captured sky and a wandering band of light.
          const l=sin(clock*2.55+phase)*10;
          for(let j=-h+1;j<h;j++){
            const outer=round((w-1)*Math.sqrt(max(0,1-(j/h)**2)));
            for(let k=-outer;k<=outer;k++){
              const f=dir*k+j*.56;
              let ink=f<-7?16:f<-3?17:f<0?15:f<5?14:f<8?15:16;
              if(j>4&&abs(k)>3)ink=f<1?10:9;
              const ref=abs(f-l);
              if(ref<1.08)ink=fracture>.5?7:19;
              else if(ref<2.4)ink=18;
              else if(ref<4&&f<l)ink=17;
              if(abs(k)===outer)ink=k*dir<0?18:11;
              dot(x+k,Y+j,ink);
            }
          }
          if(rise>.92){
            // A small moonstone tops the mirror, two bronze claws hold the glass.
            for(const s of [-1,1]){
              line(x,Y-15,x+s*6,Y-18,0,2);line(x,Y-15,x+s*6,Y-18,5);
              line(x+s*7,Y+14,x+s*3,Y+9,2,2);
              line(x+s*7,Y+14,x+s*3,Y+9,21);
            }
            oval(x,Y-15,3,3,0);oval(x,Y-15,2,2,10);star(x,Y-15,1,13);
            const spec=sin(phase+clock*4.1);
            if(spec>.09)star(x+dir*7,Y-8,spec*2,23);
          }
          if(fracture>0){
            for(let j=0;j<6;j++){
              const a=PI*j/3+.41*rand(i,j),p=clamp(fracture*1.7-j*.12),bx=x+cos(a)*p*9,by=Y+sin(a)*p*12;
              const ux=x+cos(a+.37)*p*5,uy=Y+sin(a+.37)*p*6;
              line(x,Y,ux,uy,0,2);line(ux,uy,bx,by,0,2);
              line(x,Y,ux,uy,7);line(ux,uy,bx,by,6);
              if(j%2&&p>.7)line(ux,uy,ux+3*cos(a+1),uy+4*sin(a+1),19);
            }
            star(x,Y,1+fracture*3,13);
          }
        }
        // Brittle shards spin and break down into fine sparkles after impact.
        if(B>=0){
          const u=B/.36;
          for(let j=0;j<27;j++){
            const a=(j*2.4+i),r=rand(j,i)*.6+.4;
            const sx=x+(10+24*u)*cos(a)*r,sy=y-2+(14+20*u)*sin(a)*r+u*(18*u-14);
            const rot=a+u*(j%2?5:-6),length=(1-u)*r*8;
            if(u>.72+rand(i,42,j)*.28)continue;
            if(length>1.5){
              poly([[sx+length*cos(rot),sy+length*sin(rot)],[sx+length*.46*sin(rot),sy-length*.46*cos(rot)],[sx-length*cos(rot),sy-length*sin(rot)]],[5,10,16,4][j%4]);
              line(sx+length*cos(rot),sy+length*sin(rot),sx,sy,[7,12,19][j%3]);
            }else dot(sx,sy,j%2?6:12);
          }
        }
      });
    });

    // An aurora is trapped inside the tower's split quartz bastions. Their facets
    // catch the incoming light, and the umbra always grows away from that side.
    effect(8,[
      '#0d1524','#131e31','#172b40','#21364b','#263d52','#10253a','#243c65','#27508a',
      '#2668ad','#378ed2','#5abbe4','#9becff','#e0fbff','#23545c','#197a86','#2cacb6',
      '#65e4d0','#acffe2','#54415b','#975f59','#dc9f69','#ffe1a4','#6779b4','#b2c2ef'
    ],d=>{
      const {zones,t,still,dot,box,line,arc,poly,oval,rand,star,smooth,clamp,mod}=d;
      const {sin,cos,PI,round,min,max,abs}=Math;
      const turn=zones[0].x>CX?1:-1,clock=still?.38:t;
      zones.forEach((z,i)=>{
        const x=z.x+12,y=z.y+26,A=t-z.on,B=t-z.off;
        if(A<-.91||B>.36)return;
        const size=smooth((A+.91)/.59)*(1-smooth(B/.34));
        const first=1.74+i*.34,side=t<first+1.26?turn:-turn;
        const delta=t-first-(side===turn?0:2.25);
        const light=smooth((delta+.60)/.64)*(1-smooth((delta-.41)/.35));
        const rise=smooth((A+.36)/.39)*(1-smooth((B+.045)/.27));
        // Long, slightly diverging cast shadow. Disturbed edges retain open
        // floor pixels so the space behind the crystal stays readable.
        if(light>.025){
          const len=min(side>0?W-20-x:x-20,154)*Math.sqrt(light);
          for(let j=-23;j<=23;j++){
            const deltaY=abs(j)/23;
            const m=round(len*(.97+.04*sin(j*.3+clock*3)+.065*rand(i,j)-.17*deltaY));
            for(let k=0;k<m;k++){
              const u=k/m;
              const strength=light*(.98-.7*u-.16*deltaY)*(1-smooth((u-.68)/.32))*(1-smooth((deltaY-.82)/.19));
              if(rand(k>>1,j,i)>strength)continue;
              dot(x+side*(11+k),y+j,k<13?0:k<33?1:k<61?2:3);
            }
          }
          // Small slivers of icy light escape over and under the shield.
          for(const s of [-1,1])for(let j=0;j<3;j++){
            const px=x+side*(9+len*.37*rand(i,j)),py=y+s*(23+j);
            line(px,py,px+side*(len*(.11+rand(j,i)*.18)),py,j?14:10);
          }
        }
        // Ice strains the mortar in an irregular fault running along the wall.
        if(size>.015){
          let prev=[x,y];
          for(const s of [-1,1]){
            prev=[x,y];
            for(let q=1;q<=6;q++){
              const v=x+(rand(i,q,s)-.5)*8,w=y+q*s*4.2*size;
              line(prev[0],prev[1],v,w,0,3);
              line(prev[0],prev[1],v,w,q%3===0?11:15);
              if(q%2===0)line(v,w,v+s*size*9,w+s*5,6);
              prev=[v,w];
            }
          }
          for(let j=0;j<18;j++){
            const s=j%2?1:-1,f=mod(clock*1.15+rand(i,j),1);
            const xx=x+s*(8+rand(j,8)*7),yy=y+(rand(j,i)-.5)*44*size-8*f;
            if(f>size)continue;
            dot(xx,yy,f<.33?11:14);
            if(light>.6&&f<.35)line(xx,yy,xx+s*(4-f*5),yy-f*4,11);
          }
        }
        if(rise>.01){
          const u=round((1-rise)*46);
          const px=v=>x+round(v*(.38+.62*rise)),py=v=>y+min(25,v+u);
          function fill(points,k){poly(points.map(([a,b])=>[px(a),py(b)]),k)}
          function cut(a,b,c,e,k,w=1){if(min(b,e)+u<25)line(px(a),py(b),px(c),py(e),k,w)}
          // An asymmetrical, single broken spire with two cleaved shoulders.
          fill([[-12,-18],[-6,-15],[-2,-30],[5,-21],[5,-16],[12,-23],[11,17],[6,26],[-6,26],[-12,18]],0);
          fill([[-11,-16],[-6,-11],[-5,16],[-10,19]],7);
          fill([[5,-12],[11,-20],[10,14],[5,19]],13);
          fill([[-6,-14],[-2,-28],[5,-20],[7,18],[1,24],[-7,18]],8);
          fill([[-6,-14],[-2,-28],[0,-10]],16);
          fill([[-2,-28],[5,-20],[0,-10]],10);
          fill([[0,-10],[5,-20],[6,6],[1,22]],7);
          fill([[-6,-14],[0,-10],[-6,9]],10);
          fill([[-6,9],[0,-10],[1,22]],9);
          fill([[6,5],[6,18],[1,22]],14);
          fill([[-10,19],[-5,10],[-1,23],[-6,24]],6);
          fill([[1,23],[9,9],[9,19],[5,24]],8);
          fill([[-11,4],[-6,11],[-7,20],[-10,17]],15);
          fill([[5,7],[10,-4],[9,7],[5,18]],10);
          cut(-2,-28,-6,-14,12);cut(-2,-28,4,-20,11);cut(-2,-27,0,-10,11);
          cut(-6,-14,0,-10,11);cut(0,-10,5,-19,9);
          cut(-6,-13,-6,15,10);cut(0,-9,1,20,11);
          cut(-11,-16,-7,-12,11);cut(11,-20,5,-11,16);
          cut(-10,4,-7,10,16);cut(9,-3,6,5,11);
          cut(-9,20,-3,23,7);cut(9,18,4,24,16);
          // A submerged northern star, cut into the central facet.
          fill([[0,-9],[4,-1],[8,1],[4,4],[0,12],[-4,4],[-8,1],[-4,-1]],5);
          fill([[-5,1],[0,-5],[5,1],[0,7]],14);
          fill([[0,-6],[2,0],[6,1],[2,2],[0,8],[-2,2],[-6,1],[-2,0]],17);
          cut(-2,1,2,1,12);cut(0,-3,0,5,12);
          if(rise>.82){
            const yy=y-17+mod(clock*14+i*11,37);
            cut(-6,yy-y+4,0,yy-y,11);cut(0,yy-y,5,yy-y-6,10);
            if(light>.2){
              const edge=x-10*side;
              line(edge,y-17,edge,y+18,10,2);
              line(edge-side,y-15,edge-side,y+16,light>.73?12:11);
              for(let j=0;j<3;j++){
                const f=mod(clock*1.7+j*.36,1);
                star(edge-side,y-16+f*32,2*light,12);
              }
              star(x,y+1,round(2+light*4),12);
            }
          }
        }
      });
    });

    }
    {
    // A single tidal bore. The swell, foam and undertow share phase so flow can
    // actually turn around, while the coral grows independently of the tide.
    effect(3,[
      '#122435','#163147','#193e54','#144c64','#18607a','#157687','#1e93a0','#42abb2',
      '#62c4c3','#8bdfd5','#bfefdd','#e5fff0','#2e6474','#203d50','#182336','#245569',
      '#271d30','#5e273e','#9a3447','#c84b4b','#ed6a56','#ff9770','#ffbf87','#ffe3af',
      '#523449','#795055','#a06b61','#22494a','#2e7467','#62ac83','#df5269','#ee8291'
    ],d=>{
      const {t,zones,box,dot,line,oval,poly,arc,rand,mod,smooth,clamp}=d;
      const {sin,cos,PI,round,max,min,abs}=Math;
      const z=zones[0],last=zones[1],begin=z.on-.82,end=last.off;
      if(t<=begin||t>=end+.35)return;
      const s=z.dx>0?1:-1,rev=t>last.on,dir=rev?-s:s;
      const l=z.x,r=z.x+z.w,h=z.h,u=z.y,b=u+h;
      const clock=d.still?1.27:t;
      const flow=d.still?0:s*(t<3.27?t:6.54-t)*63;
      const front=smooth((t-begin)/.89),withdraw=smooth((t-end+.18)/.52);
      const reach=front-withdraw,crest=clamp(reach*3.7);
      const X=a=>s>0?l+a:r-a;
      // Shoreline cut into scallops, with the original stones visible in eddies.
      for(let i=0;i<z.w;i++){
        const x=X(i),w=x-flow*.68;
        const push=sin(.052*w)+sin(.12*w+1.8)+.43*sin(w*.41);
        const hue=sin(w*.074+1.2)+sin(w*.17);
        const q=clamp((reach*(z.w+78)-i-20+push*8)/34);
        if(!q)continue;
        const a=round(u+3*push+rand(i)*2+7*(1-q)+11*(1-crest));
        const e=round(b-3+3*hue+1.4*sin(.31*w)+rand(i)*2-6*(1-q)-11*(1-crest));
        const w0=round((e-a)*q),y0=round(a+(e-a-w0)/2);
        if(w0<2)continue;
        box(x,y0,1,w0,3);
        const step=w0/6;
        for(let j=0;j<6;j++){
          const k=j*43,ww=w+k+clock*(j%2?9:-8),p=2*sin(ww*.1)+sin(.028*ww+k)*4+sin(.28*ww);
          const y=y0+step*(j+.45)+p*q;
          const thickness=max(0,round(q*(step*.56+sin(.087*ww)*4)));
          if(thickness<2)continue;
          box(x,y-thickness*.5,1,thickness,j%2?2:4);
          if(sin(.117*ww+.2*k)>.05)box(x,y-thickness*.5,1,1,j%2?1:5);
          if(p>3.8&&thickness>4)box(x,y+1,1,2,15);
        }
        for(const side of [-1,1]){
          const y=side<0?y0:y0+w0-1,deep=side<0?push:hue;
          if(w0<10)continue;
          box(x,y+(side<0?0:-5),1,6,5);
          line(x,y-side*2,x,y-side*round(3.5+deep),7);
          if(deep>-.83)dot(x,y,9);
          if(deep>.43)dot(x,y-side,10);
          if(deep>1.3)dot(x,y+side*2,8);
          if(rand(i,side)>.52)dot(x,y-side*4,-1);
          if(rand(i,side,3)>.87)dot(x,y+side*(3+rand(i)*5),7);
        }
      }
      // Refract the existing mortar lines through the upper moving layer.
      // Only original underwater stones contribute, never HUD or attack pixels.
      if(d.floorPixels&&reach>.09){
        const base=d.floorPixels;
        for(let y=u+9;y<b-11;y+=2){
          const du=round(2.8*sin(y*.27+clock*5)+1.3*cos(y*.44));
          for(let j=6;j<min(z.w-5,reach*(z.w+63)-52);j+=3){
            const x=X(j),sx=x+du;
            const sy=y+round(2*sin(x*.072+y*.03-flow*.05)+sin(x*.18));
            const ii=(sy*W+sx)*4;
            const lum=base[ii+1];
            if(lum<54)box(x,y,3,1,lum<43?1:13);
            if(lum>84)box(x,y,3,1,12);
          }
        }
      }
      // Twin foam seams where the river hits the room's sides.
      for(const wall of [-1,1]){
        if(wall===s&&reach<.982)continue;
        if(reach<.12)continue;
        for(let y=u+8;y<b-7;y++){
          const gap=round(3+sin(y*.105+clock*4.2)+.9*sin(y*.23-clock*2.7)+.69*sin(y*.41));
          const x=wall<0?l+gap:r-gap;
          box(wall<0?l-1:r-gap,y,gap+1,1,-1);
          dot(x,y,gap>3?7:5);if(gap>3)dot(x-wall,y,6);
          if(rand(y,79)>.78)box(x-wall*3,y,2,1,8);
        }
      }
      // Streamlines. Dark undersides and a narrow cool highlight turn each
      // streak into a ridge. Irregular stone reflections split the longer ones.
      function afloat(x,y,pad=0){return x>l+pad&&x<r-pad&&s*(x-X(0))<reach*(z.w+50)-30-pad&&y>u+6&&y<b-6}
      for(let i=0;i<172;i++){
        const n=rand(i,6),x=l+mod(rand(i,8)*z.w+flow*(.5+n*1.25),z.w);
        const y=u+8+rand(i,10)*(h-16)+sin(x*.03+i+clock*2.5)*1.6;
        if(!afloat(x,y,4))continue;
        const len=round(min(5+rand(i,12)*26,x-l-2,r-x-2));
        const ink=n<.28?1:n<.68?5:n<.93?6:8;
        const turn=n>.66?-1:1;
        box(x-len*.5,y,len,1,ink);
        if(i%3===0)box(x-len*.31,y+turn,round(len*.61),1,ink+1);
        if(n>.81){box(x+dir*2,y+turn*2,3,1,9);dot(x-dir*(len+2),y,8)}
        if(n<.2)box(x,y+2,round(len*.45),1,-1);
      }
      // Breaking wave drawn in side profile. Its lip folds over, detaches
      // and throws off foam. Stagger ripples instead of repeating a wave tile.
      function breaker(x,y,scale,flip,energy,seed){
        if(scale<.14)return;
        const A=(a,b)=>[x+flip*a*scale,y+b*scale];
        const shape=(k,...v)=>{
          const points=[];for(let j=0;j<v.length;j+=2)points.push(A(v[j],v[j+1]));
          poly(points,k);
        };
        const peak=8*energy;
        shape(2,-43,5,-12,1,5,-1,23,4,10,6,-8,6,-16,4);
        shape(5,-52,3,-27,-1,-14,-7,-6,-10-peak,4,-8-peak,10,-6-peak,10,-4,3,-5,-1,0,17,4,3,4,-11,2,-18,5);
        shape(6,-43,2,-20,-4,-9,-11-peak,1,-11-peak,7,-8-peak,4,-7-peak,-7,-3,-11,0,-14,-1,-21,2);
        shape(7,-28,-2,-10,-11-peak,-4,-12-peak,5,-10-peak,-2,-8-peak,-10,-7,-15,-6);
        shape(4,-14,1,-6,-6,2,-8,-3,-3,0,0,8,3,-4,2);
        shape(8,-27,-5,-15,-8,-8,-12-peak,0,-13-peak,7,-11-peak,12,-5-peak,10,-2-peak,6,-7-peak,1,-8-peak,-2,-10-peak,-8,-9-peak,-17,-5);
        shape(9,-31,-4,-20,-7,-14,-9-peak*.5,-7,-12-peak,1,-13-peak,9,-10-peak,12,-6-peak,9,-7-peak,6,-9-peak,0,-10-peak,-6,-10-peak,-10,-8-peak,-12,-9-peak*.56,-19,-6);
        for(let j=0;j<18;j++){
          const f=j/17,a=f*37-25;
          const top=-3-(10+peak)*Math.exp(-((a+1)**2)/220);
          const life=.5+.5*sin(seed+j*7.4+clock*6);
          const [ex,ey]=A(a,top-life*1.7);
          const rad=(.6+life*1.9)*scale;
          oval(ex,ey,rad*1.4,rad,j%4?9:8);if(life>.28)box(ex-1,ey-rad,round(rad+1),1,life>.75?11:10);
          if(j%2&&life>.47)dot(...A(a+4,top-6*life),10);
          if(f>.58)box(...A(a+j*.49,4+sin(j)),2,1,life>.54?10:7);
        }
        for(let j=0;j<3;j++){
          const age=mod(clock*1.9+seed+j/3,1);
          line(...A(6+age*10,-10-peak+age*(11+peak)),...A(9+age*10,-8-peak+age*(11+peak)),j===1?10:8);
        }
      }
      for(let i=0;i<8;i++){
        const a=mod(rand(i,29)*.65+i*.31+flow/292,1),x=l+35+a*(z.w-70);
        const y=u+30+(h-41)*mod(.16+i*.39,1)+3*sin(i*5+clock*3);
        const life=clamp(min(a,1-a)*9)*clamp((reach*(z.w+50)-s*(x-X(0))-28)/65);
        const rolling=.5+.5*cos(clock*4.2+i*5);
        breaker(x,y,life*(.3+rand(i,34)*.52)*(.7+rolling*.4),dir,rolling,i);
      }
      // The advancing face comes from the edge of the room, then pulls back.
      if(reach<1&&reach>.01){
        for(let j=0;j<6;j++){
          const y=u+20+j*24+sin(j*3.3+clock*2)*6;
          const x=X(reach*(z.w+74)-29+sin(y*.097+clock*2)*14);
          if(x>l&&x<r)breaker(x,y,clamp((1-reach)*7)*crest*(.55+.34*sin(j*1.4+clock)),dir,.35+rand(j,6)*.65,j);
        }
      }
      // A reef has one continuous, irregular limestone spine. Its branches
      // extend from the rock and calcify from the base to the tips.
      for(let k=2;k<zones.length;k++){
        const a=zones[k],age=t-a.on,rem=a.off-t;
        if(age<-.8||rem<-.31)continue;
        const cx=a.x+14,root=a.y+a.h-3;
        if(age<0){
          for(let j=0;j<7;j++){
            const x=cx+sin(j*4+k)*8,y=root-6-j*15+4*sin(j*4.4+k);
            const f=mod(clock*2+j*.38,1);
            if(age>-.82+j*.064){
              arc(x,y,2+f*10,1+f*4,.22,PI*1.77,f<.34?9:6);
              dot(x+4,y-f*16,10);
              oval(x-3,y-f*10,1,1,8);
            }
          }
        }
        const fall=smooth((.15-rem)/.45);
        const grow=smooth((age+.22)/.41)*(1-fall);
        if(grow<=0)continue;
        // Narrow porous base with alternating fans. Paint the outer contour
        // first, so every fork blends into its parent instead of a stack of rocks.
        for(let v=0;v<20;v++){
          const x=cx+sin(v*.46+k)*5,y=root-5*v;
          const f=clamp(grow*2-v*.039);
          if(!f)continue;
          oval(x,y,4*f,5*f,16);oval(x,y,3*f,4*f,27);
          if(v%3!==2)oval(x+2,y-1,1,2,28);
        }
        for(let j=0;j<3;j++){
          const seed=k*39+11*j;
          const low=35+round(6*sin(k*2.7)),high=69+round(6*cos(3.2*k+j*.1));
          const base=[0,low,high][j],head=[low,high,103][j];
          const g=smooth((age+.19-j*.061)/.32)*(1-fall);
          if(!g)continue;
          const side=rand(seed,57)>.5?1:-1;
          const bx=cx-side*(1+rand(seed,33)*3),by=root-base;
          const bend=round(3+rand(seed,45)*5);
          const scale=(head-base+1)/34;
          const sway=1.5*sin(clock*2.6+seed);
          const P=(x,y)=>[round(bx+side*x*g+sway*y*.031*g+sin(y*.2+seed)*2*g),round(by-y*g*scale)];
          const xTip=bend+rand(seed,3)*5-3;
          const limbs=[
            [0,0,1,7,6],[1,7,bend,15,5],[bend,15,bend-2,23,4],[bend-2,23,xTip,29,3],[xTip,29,xTip,34,3],
            [1,6,-6,12,4],[-6,12,-6,17,4],[-6,17,-9,20,3],[-9,20,-9,24+rand(seed,8)*5,3],
            [-6,17,-2,21,3],[-2,21,-3,24,2],[-3,24,-1,27+rand(seed,6)*5,2],
            [bend-2,23,11,26,3],[11,26,11,29+rand(seed,2)*4,3],
            [bend,14,12,16,4],[12,16,13,19+rand(seed,7)*4,3],
            [1,7,9,6,3],[9,6,12,11,3]
          ];
          if(rand(seed,5)>.35)limbs.push([-6,12,-10,14,2],[-10,14,-11,18,2]);
          const tone=rand(seed,49)>.61?30:20;
          for(let pass=0;pass<4;pass++){
            for(const [x1,y1,x2,y2,w] of limbs){
              const [x,y]=P(x1,y1),[X,Y]=P(x2,y2),th=max(1,round(w*g));
              if(pass===0)line(x,y,X,Y,16,th+2);
              if(pass===1)line(x,y,X,Y,18,th);
              if(pass===2&&th>1)line(x-1,y,X-1,Y,tone,th-1);
              if(pass===3&&th>2){
                const q=th>>1;
                line(x-q,y,X-q,Y,tone+1);
                dot(X-q+1,Y+3,tone+1);
              }
            }
          }
          for(const j0 of [4,8,11,13,15,17]){
            const end=limbs[j0],[x,y]=P(end[2],end[3]);
            if(g>.44){oval(x-1,y,1,1,21);dot(x-1,y-1,22);dot(x-1,y,22)}
            if(g>.8&&sin(clock*5+seed+j0*4)>.63){
              dot(x,y-1,23);dot(x-1,y-2,22);if(j0===8)dot(x,y-3,9);
            }
          }
          for(let n=0;n<(j?3:6);n++){
            const x=bx+(rand(seed,n,1)-.5)*20*g,y=by-rand(seed,n,2)*3;
            const size=(3+rand(seed,n,3)*3)*g;
            oval(x,y,size,3*g,16);oval(x-.5,y-1,size*.8,2*g,24);
            oval(x-1,y-1,size*.56,1*g,n%2?25:27);
            box(x-2,y-3,max(1,size*.5),1,n%2?26:28);
          }
          if(by>u&&by<b&&g>.4){
            arc(cx,by,15,4,.03,PI-.12,6);
            arc(cx,by,13,3,.1,PI-.3,8);
            for(let n=0;n<11;n++){
              const f=mod(clock*1.7+rand(n,seed),1);
              const x=cx-dir*(8+5*f)+dir*(n%3)*6;
              const y=by+3-9*f*(1-f)*4*rand(seed,n,19);
              oval(x,y,1.4-f,1.4-f,n%3?9:7);
              box(cx+dir*(12+17*f),by+2+sin(n*6.83),4,1,n%2?8:6);
            }
          }
        }
        for(let j=0;j<20;j++){
          const f=mod(clock*1.2+rand(k,j),1),yy=root-rand(j,k,8)*a.h;
          if(yy>u&&yy<b&&grow>.3){
            const x=cx-dir*(11+7*f),y=yy-f*7;
            box(x,y,j%3?2:4,1,j%3?8:10);dot(x+dir*4,y+2,10);
            if(j%2===0)box(cx+dir*(12+f*18),yy-2,5,1,7);
          }
          if(fall>0){const x=cx+(rand(k,58,j)-.5)*(19+14*fall);dot(x,yy-21*fall,fall>.56?8:21)}
        }
      }
    });

    // The lunar channels run through dark glassy water. A single moon reflection
    // tears into silver filaments and follows the tide when the channels switch.
    effect(10,[
      '#191931','#17213e','#163153','#193e62','#214e73','#2c5e86','#387691','#5196a6',
      '#76babd','#9ed6cd','#c3e8d6','#eff8d9','#8f839f','#9fabbf','#d0ccdb','#e9e8eb',
      '#423754','#926858','#d8965b','#f4c773','#ffeb9e','#fff5c8','#23445e','#1a3047',
      '#3d5476','#4a6690','#5e7eb4','#254566','#2a4c6d','#304368','#282749','#293a59'
    ],d=>{
      const {box,line,arc,dot,oval,star,zones,rand,mod,smooth,t,clamp}=d;
      const {sin,cos,round,abs,min,max,PI}=Math,T=d.still?1.15:t;
      for(let i=0;i<zones.length;i++){
        const z=zones[i],age=t-z.on,rem=z.off-t;
        if(age<-.9||rem<-.34)continue;
        const sign=z.dy>0?1:-1,u=z.y,v=u+z.h,c=z.x+z.w/2;
        const advance=smooth((age+.61+.05*sin(i*5))/.72),ebb=smooth((.27-rem+.04*cos(i*2))/.58);
        const height=advance-ebb;
        if(height<=0)continue;
        const depth=height*(z.h+22);
        const yt=sign>0?u:v;
        const wave=(a)=>sin(a*.056+i*3.5+1.5*T)+.63*sin(a*.132+i*13)+.43*cos(a*.251+i*7);
        const offset=(a)=>3.3*sin(a*.04+i*5+T*1.3)+1.4*cos(a*.118+i*10-T*2);
        const drift=T*49*sign;
        // A braid of projected light streaks on a slower undercurrent.
        for(let j=0;j<z.h;j++){
          const y=yt+sign*j,f=clamp((depth-j+wave(j)*3)/20);
          if(!f)continue;
          const a=y-drift,r=wave(a),s=wave(a+107),n=offset(a);
          const wide=round((z.w/2-1+cos(.16*a)+1.36*s+rand(i,j))*f);
          const mid=round(c+r+2*sin(j*.32+i));
          const L=mid-wide,R=mid+wide;
          if(wide<2)continue;
          box(L,y,wide*2,1,3);
          box(mid-round((33+n)*f),y,round((65+n*1.3)*f),1,2);
          box(mid-round((23+n*1.8)*f),y,round((38+s*3+n)*f),1,1);
          box(mid-round((13+3*r)*f),y,round((8+s*4)*f),1,23);
          if(r<-.2)box(mid+round((13+n)*f),y,round((7+n)*f),1,27);
          if(s>0)box(mid-round((25+n)*f),y,round((5+s)*f),1,4);
          for(const g of [-1,1]){
            const x=g<0?L:R-1,m=g*r+.7*s;
            box(x-(g>0?2:0),y,3,1,m>0?5:4);
            if(m>-.5)dot(x,y,7);
            if(m>.23)dot(x-g,y,8);
            if(m>1.1)box(x,y,2,1,10);
            if(abs(m)<.24)dot(x-g*2,y,-1);
            if(m>1.3&&j%3)dot(x+g*2,y,9);
          }
          if(f<1&&f>.1)box(mid-round(f*29),y,round(58*f),1,f<.91?6:5);
          if(j<13||j>z.h-13){
            const span=j<13?j:z.h-j-1;
            for(let k=-wide;k<wide;k++){
              const a=k*.23+2.6*T+i,edge=round(4+sin(a)*1.7+cos(k*.7+1.8*T)*1.36+rand(k,i));
              if(span<edge)dot(mid+k,y,-1);
              if(span===edge)dot(mid+k,y,8);
              if(span===edge+1)dot(mid+k,y,6);
              if(span===edge+2&&k%3)dot(mid+k,y,5);
            }
          }
          if(j%4===0&&r<-.3)box(mid+n,y,5+round(10*abs(r)),1,4);
        }
        if(height<1&&depth>4){
          const yy=yt+sign*(depth-11);
          for(let k=0;k<25;k++){
            const dx=(rand(i,k)-.5)*71;
            const f=mod(T*2+i*.2+k*.27,1);
            const y=yy+sign*(7-abs(dx)*.23+f*10);
            if(y<u||y>v)continue;
            oval(c+dx,y,2.8*(1-f),1.5*(1-f),f<.3?10:8);
            dot(c+dx+3,y+2*sign,10);
          }
        }
        for(let k=0;k<48;k++){
          const a=rand(k,i,12),j=mod(rand(k,i,5)*z.h+T*(48+59*a),z.h);
          const size=round(min(4+a*18,j-2));
          if(size<2||j>depth-12)continue;
          const y=yt+j*sign,dx=(rand(k,i,8)-.5)*60,x=c+dx+offset(y-drift)*.62;
          const ink=a>.85?8:a>.73?6:a>.4?5:4;
          line(x,y,x+.8*sin(j*.1),y-size*sign,ink);
          if(a>.69){
            box(x-2,y,4,1,ink+1);dot(x,y+sign,ink+1);
            box(x+3,y-3*sign,4,1,ink);
          }
          if(k%5===0)box(x-2,y,5+a*9,1,6);
        }
        // One reflected crescent ripples, keeping a visible crescent-shaped gap.
        if(i===(t<3.5?2:3)&&height>.55){
          const ym=yt+sign*(67+clamp((d.still?1:age)*.4)*101);
          for(let dy=-16;dy<=16;dy++){
            const j=round(sign*(ym+dy-yt));
            if(j>depth-12)continue;
            const off=offset(ym+dy-drift)*.63+sin(dy*1.28+T*5)*2;
            const outer=Math.sqrt(max(0,16*16-dy*dy));
            const inner=Math.sqrt(max(0,14*14-(dy+5)*(dy+5)));
            const right=min(outer,inner>0?6-inner:outer);
            const shade=dy%6===0?7:dy>10?10:dy%5===0?14:15;
            if(right+outer>.5){
              box(c-outer+off-4,ym+dy,right+outer+7,1,dy%3?5:6);
              box(c-outer+off,ym+dy,right+outer,1,shade);
              if(dy%5===0)box(c-outer+off-5,ym+dy,8,1,19);
            }
          }
          for(let j=0;j<48;j++){
            const dg=mod(j*9.27+T*23,94),h=ym+sign*(20+dg);
            if(sign*(h-yt)>depth-8||h<u+2||h>v-2)continue;
            const dx=rand(j,i,33)*19-10;
            box(c+dx+sin(h*.3),h,2+rand(j,i,23)*15*(1-dg/94),1,dg<42?(j%5?9:20):6);
            if(j%13===0&&sin(T*6+j)>.2)star(c+dx,h,2,11);
          }
        }
        // Compressed, bowed fronts make the current's direction visible.
        for(let k=0;k<3;k++){
          const a=mod(i*.37+k*.33+T*.31,1),j=round(a*z.h);
          if(j<12||j>depth-12)continue;
          const y=yt+j*sign,r=16+sin(T*2+i*3+k)*9;
          const start=sign>0?0:PI;
          arc(c+sin(i+k)*7,y,r,r*.26,start+.28,start+PI-.6,5);
          arc(c+sin(i+k)*7,y+sign,r,r*.26,start+.53,start+PI-.84,8);
          if(k%2===0)arc(c+sin(i+k)*7,y+sign*3,r*.7,r*.2,start+.75,start+PI-1.15,7);
        }
      }
    });

    }
    {
    // The bell sends a crack along the paving. Pieces break toward a flooded
    // belfry far below. Adjacent fractures share a single exposed masonry lip.
    effect(7,[
      '#080e19','#0b1825','#102332','#193544','#284956','#305963','#46717c','#7db0ae',
      '#121826','#202435','#2c3241','#3d4751','#505967','#64737b','#96a9a0','#b7d4bc',
      '#271e26','#4f3c37','#7b584a','#af8059','#f3c684','#ffeca0','#87d3c2','#b4ffe5',
      '#172b38','#163e4b','#1e4f5a','#266371','#49958b','#354757','#3e3942','#806859'
    ],d=>{
      const {t,zones,still,rand,mod,clamp,smooth,line,oval,box,dot,arc,poly}=d;
      const {sin,cos,round:ri,floor:F,abs,min,max}=Math;
      const clock=still?0:t, u=F(clock*16)/16;
      const pulse=max(...[2.42,3.59,4.16,5.92].map(v=>t>=v?clamp(1-(t-v)*2):0));
      for(let a=0;a<4;a++){
        const group=zones.slice(3*a,3*a+3),side=a<2?1:-1,edge=a<2?18:W-18;
        const y=group[0].y,h=group[0].h,w=group[0].w;
        if(t<group[0].on-.95||t>=group[2].off+.37)continue;
        const R=(i,j=0)=>rand(i,j,a*101+31);
        let near=3*w,far=0;
        // Unstable rock crumbles horizontally from the wall toward the crossing.
        for(let i=0;i<3;i++){
          const z=group[i],age=t-z.on;
          const open=w*smooth((age+.14)/.19),closed=w*smooth((t-z.off+.1)/.22);
          if(open>closed){near=min(near,i*w+closed);far=max(far,i*w+open)}
          if(age<-.94||age>.13)continue;
          const f=smooth((age+.94)/.81),strength=age>-.27?20:age>-.54?19:13;
          // Each fan follows a different route through the stone.
          const ox=edge+side*i*w,oy=y+h/2-16+ri(32*R(i,31));
          for(let j=0;j<4;j++){
            let px=ox,py=oy;
            const ty=j===0?4:j===1?h-8:j===2?11+R(i,5)*29:h-43+R(i,9)*23;
            const tx=j<2?18+41*R(i,j):w;
            for(let k=1;k<=8*f;k++){
              const g=k/8,cx=ri(ox+side*(tx*g+6*(R(k+i,j+4)-.5)));
              const cy=ri(oy+(y+ty-oy)*g+10*(R(j,k+44*i)-.5));
              line(px,py,cx,cy,0,age>-.35?3:2);
              line(px,py+1,cx,cy+1,k%3?strength:10);
              if(k%3===1){
                const ex=cx+side*(3+9*R(k,j)),ey=cy+(j%2?-8:7);
                line(cx,cy,ex,ey,0);dot(ex+1,ey+1,19);
              }
              px=cx;py=cy;
            }
          }
        }
        const xl=ri(side>0?edge+near:edge-far),xr=ri(side>0?edge+far:edge-near),span=xr-xl;
        if(span>=4){
          const sky=y+h/2-17,water=y+h/2-46+[63,66,58,65][a];
          for(let x=xl;x<xr;x++){
            const end=min(x-xl,xr-x-1),block=F((x+y)/9),fract=F(x/3);
            const cut=max(0,8-end);
            const top=ri(y+R(block)*5+R(fract)*4-5+cut+sin(x*.1)*2);
            const bottom=ri(y+h+R(block+28)*5+R(fract+42)*3-3-cut+sin(x*.22)*1.5);
            const vein=mod(x+y,9),face=ri(6+R(block,7)*10+R(fract,5)*6);
            box(x,top,1,bottom-top,0);
            const abyss=ri(water+sin(.13*x+u*2)*1.5);
            box(x,sky,1,abyss-sky,1);
            box(x,sky+9+ri(2*sin(x*.1)),1,abyss-sky-9-ri(2*sin(x*.1)),2);
            box(x,abyss-9+ri(sin(.16*x)*2),1,8,24);
            box(x,abyss,1,max(1,bottom-abyss-1),2);
            box(x,abyss,1,6,3);
            box(x,abyss,1,1,4);
            // Masonry seen from above. Fractured cap, ochre seams, submerged edge.
            box(x,top+1,1,face+4,8);
            box(x,top+1,1,face,vein===0?8:9);
            if(vein>1)box(x,top+1,1,ri(face*.55),vein<4?11:10);
            if(vein===3)box(x,top+1,1,ri(face*.35),12);
            if(vein===7&&R(block,6)>.47)box(x,top+4,1,face,24);
            box(x,top-1,1,3,vein===0?8:11);
            dot(x,top-1,vein<4?13:12);dot(x,top+2,8);
            if(vein>0&&vein<4)dot(x,top,pulse>.46?20:14);
            box(x,bottom-3,1,4,vein===2?9:10);
            box(x,bottom-4,1,2,0);
            dot(x,bottom-1,vein<=3?13:12);
            if(vein===3)dot(x,bottom-2,pulse>.46?20:14);
          }
          // Ragged side shear displaces the boundary by only a couple pixels.
          for(const s of [-1,1])for(let i=0;i*6<h-15;i++){
            const xx=s<0?xl:xr-1, yy=y+5+i*6, w=ri(3+3*R(i,s+22)),q=ri(5+6*R(i,4));
            const start=xx+(s<0?-2:3-w);
            box(start,yy,w,q,8);
            box(start+1,yy+1,w-2,q-2,10);
            box(xx,yy,1,q-2,12);
            if(i%3)box(xx+s,yy+1,1,ri(q*.4),i%2?13:14);
            if(i%2===0)line(xx,yy+q-2,xx+s*(3+R(i,81)*4),yy+q,9);
          }
          // Submerged city. Different spans reveal different silhouettes.
          for(let i=0;i<13;i++){
            if(R(i,19)<.35||(a===0&&i>=2&&i<=4))continue;
            const x=edge+side*(11+i*13),height=ri(2+R(i,71)*14);
            if(x<xl+9||x>xr-9)continue;
            box(x-5,water-height,11,height,1);
            if(i%3===1)poly([[x-7,water-height],[x,water-height-8],[x+7,water-height]],1);
            for(let j=0;j<3;j++)if(R(i,j+10)>.47)box(x-3+3*j,water-height+3,1,3,j?4:26);
          }
          const tower=a===0?edge+side*54:-100;
          if(tower>xl+18&&tower<xr-18){
            const base=water-4,roof=base-20,q=tower;
            poly([[q-15,roof],[q-8,roof-4],[q,roof-15],[q+8,roof-4],[q+15,roof]],0);
            line(q-13,roof-1,q-7,roof-4,4);line(q-7,roof-4,q,roof-14,5);
            line(q,roof-14,q,roof-18,4);
            line(q-2,roof-17,q+2,roof-17,5);
            for(const s of [-1,1]){
              box(q+s*10-2,roof,4,21,0);
              box(q+s*10-2,roof+1,1,18,3);
              box(q+s*10-3,roof+2,6,2,0);
            }
            box(q-14,roof,29,2,0);box(q-15,base-2,31,5,0);
            box(q-12,base-4,25,2,1);box(q-13,base-3,27,1,4);
            const sway=still?0:ri(2*sin(19*u)*pulse);
            line(q,roof+1,q+sway,roof+6,0);
            oval(q+sway,roof+9,4,5,0);
            poly([[q+sway-4,roof+9],[q+sway-6,roof+14],[q+sway+6,roof+14],[q+sway+4,roof+9]],0);
            box(q+sway-5,roof+13,10,1,pulse>.35?20:5);
            arc(q+sway,roof+9,4,4,3.14,4.7,pulse>.35?19:4);dot(q+sway,roof+15,19);
            for(let k=0;k<8;k++)box(q-10+ri(sin(k+u*4)*2),water+k,20,1,k%3?1:24);
          }
          // In the other corners the ruined clock and ropes of a flooded
          // tower are visible among the falls, never a row of repeated towers.
          if(a===3&&xr>W-71&&xl<W-125){
            const q=W-98,b=water-9;
            oval(q,b,22,19,0);
            arc(q,b,21,18,2.6,6.7,4,2);
            arc(q,b,17,15,2.6,6.7,3);
            for(let j=0;j<8;j++){
              const f=2.9+j*.48;
              line(q+cos(f)*12,b+sin(f)*10,q+cos(f)*16,b+sin(f)*14,j%3===0?6:5);
            }
            line(q,b,q-9,b-6,5);line(q,b,q+2,b-12,6);
            box(q-1,b-1,3,3,17);
            box(q-23,water,47,12,2);
            box(q-15,water,30,1,5);
          }
          for(let i=0;i<[1,3,2,2][a];i++){
            const x=edge+side*([136,42,18,37][a]+i*(41+13*a));
            if(x<xl+11||x>xr-11)continue;
            const count=ri(3+R(i,131)*6);
            for(let k=0;k<count;k++){
              const x0=x+(i%2?-k:k),y0=y+10+4*k;
              oval(x0,y0,2,3,0);oval(x0,y0,1,2,1);
              dot(x0-1,y0-2,4);dot(x0,y0+2,3);
              if(k===count-1){
                line(x0,y0+3,x0+2,y0+7,0,2);
                if(i===0&&a===2){
                  oval(x0,y0+9,5,6,0);
                  box(x0-7,y0+12,15,2,0);
                  box(x0-6,y0+12,12,1,5);
                }
              }
            }
          }
          for(let i=0;i<[2,2,1,2][a];i++){
            const cx=edge+side*([[26,124],[68,137],[103],[56,136]][a][i]);
            if(cx-9<xl||cx+10>xr)continue;
            const w=[5,10,7,4][a]-i*2;
            for(let j=0;j<w;j++){
              const x=cx+j;
              const trip=mod(66*u+j*17,water-y-21);
              line(x,y+6,x,water,2,1);
              line(x,y+18,x,water-j%3,3,1);
              line(x,y+10+trip,x,y+15+trip,j%3?5:27,1);
              line(x,y+7,x,y+ri(7*R(j,2)),9);
            }
            const f=mod(u*2.9+i,1);
            arc(cx+w/2,water+1,5+6*f,1+2*f,0,3.14,5);
            for(let j=-4;j<w+3;j++)if(mod(j+F(u*13),4)){
              dot(cx+j,water-ri(sin(j+u*8)*1.5),j%3?5:6);
            }
          }
          // Rippling water and falling silt catch the strikes of the bell.
          for(let i=0;i<54;i++){
            const x=ri(edge+side*(4+(3*w-8)*R(i,8))+2*sin(i+u*2));
            if(x<xl+6||x>xr-11)continue;
            const y0=water+ri(R(i,9)*14)+ri(sin(u*3+i));
            const flash=sin(i*1.5-u*4);
            box(x,y0,ri(2+7*R(i,1)),1,flash>.67?pulse>.48?7:27:flash>0?4:24);
          }
          for(let i=0;i<28;i++){
            const x=ri(edge+side*(6+(3*w-16)*R(i,14))+sin(i+u*2));
            if(x<xl+4||x>xr-4)continue;
            const f=mod(R(i,16)+u*(.34+.5*R(i,19)),1);
            const py=y+9+ri((water-y-9)*f);
            if(i%4===0)line(x,py,x,py-2,f<.4?6:25);
            dot(x,py,i%3?5:7);
            if(f>.91)box(x-2,water+2,5,1,6);
          }
        }
        // Dust streams back over the eroded edges as the path returns.
        // Staggered slabs tumble, shrink, rotate and vanish in the depths.
        for(let i=0;i<3;i++){
          const z=group[i],age=t-z.on,closing=t>z.off-.14;
          if(age<-.09||(!closing&&age>.82)||t>z.off+.36)continue;
          for(let j=0;j<16;j++){
            const val=i*37+j,X=8+(z.w-16)*R(val,2),Y=7+(h-26)*R(val,3);
            const f=closing?(t-z.off+.14)/.42-.09*R(val,9):(age+.09-X*.0029-.12*R(val,11))/.61;
            if(f<0||f>=1)continue;
            const scale=1-f*f,dir=(j%2?1:-1),dx=dir*9*f;
            const x=z.x+X+dx,sy=closing?-13*f:Math.min(h-7-Y,36*f*f)-3*sin(f*Math.PI);
            const v=y+Y+sy,w=(closing?4:4+8*R(val,17))*scale;
            if(w<1)continue;
            const q=dir*w*f*.7;
            poly([[x-w,v-q],[x+w,v+q],[x+.7*w,v+q+w*.53],[x-w*.62,v-q+w*.77]],f>.56?1:8);
            poly([[x-w,v-q],[x-w*.75,v-w*.56-q],[x+.69*w,v-w*.48+q],[x+w,v+q],[x-.11*w,v+.19*w]],f>.72?2:f>.5?10:j%3?11:29);
            if(f<.54)line(x-w*.76,v-q-w*.45,x+.58*w,v+q-w*.45,closing?14:13);
            if(j%2&&f<.69)dot(x+w+3,v-f*12,f<.32?15:6);
          }
        }
      }
    });

    // A glowing hairline tears along the floor. Heat lifts the crust and exposes
    // dark rolling clinker, molten eddies and lava spatter between the two banks.
    effect(11,[
      '#18121d','#261826','#352031','#44233a','#622a35','#7c302e','#9d3929','#be4625',
      '#d75d28','#f37c2d','#ff9d39','#ffc152','#ffdf7f','#fff5ac','#371f23','#5e3230',
      '#93503b','#c37042','#553338','#6c433d','#975646','#ffac62','#563948','#322737',
      '#453445','#483d4a','#735652','#bd8a62','#f6bc7f','#b46548','#812e2a','#ec6334'
    ],d=>{
      const {t,zones,still,rand,mod,clamp,smooth,line,oval,box,dot,arc,poly}=d;
      const {sin,cos,round:ri,floor:F,abs,min,max}=Math;
      const u=still?0:F(t*22)/22;
      const rnd=(x,y)=>rand(x,y,871),flow=(x,range,seed)=>{
        const q=F(x/range),a=rnd(q,seed);
        return a+(rnd(q+1,seed)-a)*(x/range-q);
      };
      const mid=zones[0].y+zones[0].h/2,widths=new Uint8Array(W);
      for(const z of zones){
        const age=t-z.on,left=z.off-t;
        if(age<-.95||left<-.36)continue;
        for(let x=z.x;x<z.x+z.w;x++){
          const side=abs(x-(z.x+z.w/2))/z.w;
          const crack=smooth((age+.93-.67*side-.09*flow(x,8,14))/.53);
          if(!crack)continue;
          const center=ri(mid+11*(flow(x,8,1)-.5)+5*(flow(x,3,5)-.5));
          const pre=smooth((age+.22-.26*side)/.21),cool=smooth((left+.11-.08*side)/.16);
          const open=pre*cool,fade=clamp((left+.34)*4);
          const jag=flow(x,5,7);
          if(open<.92&&fade>0){
            const width=crack*fade*(1.5+3*jag),a=ri(width);
            if(a<1)continue;
            box(x,center-a,1,a*2+1,0);
            if(crack>.42)box(x,center-a+1,1,max(1,2*a-1),left>.09?5:23);
            if(a>1)dot(x,center,left>.09?(crack>.79?10:7):16);
          }
          if(!open)continue;
          const top=ri((z.y+(jag-.5)*6+(flow(x,2,69)-.5)*3+sin(x*.17)) *open+center*(1-open));
          const bottom=ri((z.y+z.h+6*(flow(x,8,4)-.5)+3*(flow(x,3,7)-.5))*open+center*(1-open));
          const h=bottom-top;
          if(h<2)continue;
          widths[x]=h;
          const slice=F(x/11),b=rnd(slice,17);
          box(x,top-1,1,h+3,0);
          if(h<6){dot(x,center,left<0?6:11);continue}
          const cap=min(F(h/3),ri(3+5*b+2*jag)),bed=top+cap,tail=bottom-3;
          const m=mod(x,11);
          box(x,top,1,cap,m<2?0:1);
          if(m>1)box(x,top,1,cap-1,m<4?3:2);
          dot(x,top,m<2?0:m>6?24:25);dot(x,bed-1,4);
          box(x,bottom-2,1,3,1);
          dot(x,bottom,3);dot(x,bottom-1,m<5?18:2);
          const heat=clamp(left*3.4+.15),via=x-u*38;
          const q=(sin(x*.053-u*3.5)+sin(x*.097+u*2.7)*.56)*.44;
          const noise=flow(via+cos(.11*x-u)*8,7,49);
          const pool=tail-bed;
          box(x,bed,1,pool+1,4+ri((1+noise*2)*heat));
          if(pool<5)continue;
          const wave=ri(pool*(.39+.22*q+.21*noise)),r=min(ri(pool*.25),ri(2+noise*3));
          const wy=bed+wave;
          box(x,wy-r,1,2*r+1,5+ri((3+q)*heat));
          box(x,wy-ri(r*.45),1,r+1,6+ri((3+noise+q*.6)*heat));
          if(noise>.48)dot(x,wy+1,heat>.79?11:8);
          // Small convection veins circulate at a different rate from the core.
          const curl=flow(x+u*23,5,13);
          if(curl>.33){
            const py=bed+ri((.65+sin(.17*x+u*5)*.16)*pool);
            box(x,py,1,2,6+ri(heat*3));dot(x,py,curl>.61&&heat>.55?10:6);
          }
          dot(x,bed,5+ri((1+noise*2)*heat));
          dot(x,tail,heat>.68?6:5);
          if(m>1&&b>.57)dot(x,tail+1,16);
          if(m>3&&m<7&&b>.74)dot(x,top+1,16);
        }
        // Heat fractures radiate into old mortar and recede before ground returns.
        for(let j=0;j<Math.ceil(z.w/11);j++){
          const X=z.x+ri(5+11*j+4*rnd(j,z.x)),s=j%2?1:-1;
          if(X>=z.x+z.w)continue;
          const warm=smooth((age+.58-rnd(j,2)*.4)/.47)*smooth((left+.32)/.42);
          if(!warm)continue;
          const Y=mid+s*widths[X]/2,reach=warm*(7+15*rnd(X,0));
          let px=X,py=Y;
          for(let k=1;k<=4;k++){
            const tx=ri(X+k*(rnd(X,35)-.5)*6+7*(rnd(X,k)-.5));
            const ty=ri(Y+s*k*reach/4);
            line(px,py,tx,ty,k<3?0:23,k<3?2:1);
            if(k<4)line(px,py,tx,ty,k===1&&left>.34?8:k===3?18:15);
            if(k===2&&rnd(X,k)>.47)line(tx,ty,tx+5,ty-s*4,23);
            px=tx;py=ty;
          }
        }
      }
      // Vertical cuts are tapered, the upper and lower ledges meet in
      // scorched buttresses. A few stones jut out over each end of the rift.
      for(const z of zones)for(const s of [-1,1]){
        const x=s<0?z.x:z.x+z.w-1;
        if(widths[x]<15||widths[x+s])continue;
        const center=mid+ri(3*(rnd(x,3)-.5));
        const span=F(widths[x]/2);
        for(let yy=-span-4;yy<span+4;yy++){
          const cut=ri(8*(abs(yy)/span)**2+2*flow(yy,3,x+39)+rnd(yy,x)-4);
          const a=center+yy,b=x-s*cut;
          if(cut>=0)box(s<0?x-2:b,a,cut+3,1,-1);
          else box(s<0?b:b+cut,a,-cut+1,1,abs(yy)<6?7:3);
          box(b-1,a,3,1,1);
          dot(b-s,a,abs(yy)<span*.61?5:2);
          if(abs(yy)<span*.57)dot(b-2*s,a,abs(yy)<span*.33?8:6);
          if(yy%5!==0)dot(b+s,a,yy%2?24:25);
        }
        line(x-4*s,center-span+2,x+s,center-span-3,0);
        line(x+s,center-span-3,x+4*s,center-span-4,16);
      }
      // Loose basalt rafts split the flow into meandering incandescent channels.
      for(let j=0;j<45;j++){
        const v=rnd(j,1),x=ri(16+mod(rnd(j,2)*(W-32)+u*(5+v*9),(W-32)));
        const w=ri(2+6*rnd(j,3)),h=ri(1+3*v);
        if(widths[x-w]<22||widths[x+w]<22)continue;
        const y=ri(mid+1+sin(u*4+j)*1.3+(rnd(j,4)-.48)*15);
        poly([[x-w,y],[x-w*.47,y-h],[x+w*.5,y-h+1],[x+w,y+1],[x-w*.27,y+h]],v>.2?3:5);
        line(x-w+1,y,x+w*.5,y+h,5);line(x-w+1,y-1,x-w*.5,y-h,16);
        if(v>.48)line(x-w*.33,y+h,x+.6*w,y+h-1,9);
      }
      for(let j=0;j<14;j++){
        const x=ri(22+31.2*j+10*rnd(j,0));
        if(widths[x]<26)continue;
        const seed=rnd(j,18),f=mod(u*(.63+seed*.74)+seed*19,1);
        const r=Math.ceil(5*smooth(min(1,f*2))),y=ri(mid+10*rnd(j,1));
        if(f<.4){
          oval(x,y,r,ri(r*.68),7);
          arc(x,y,r,r*.76,3,6.2,10);
          if(f>.22)arc(x,y,r-1,r*.76-1,3.7,4.8,12);
        }else if(f<.77){
          const radius=ri(6+(f-.4)*10);
          arc(x,y,radius,radius*.3,.05,2.4,9);
          arc(x,y,radius,radius*.3,3.4,6,10);
          const step=(f-.4)/.37;
          for(let n=0;n<4;n++){
            const xx=x+(rnd(j,n)-.5)*step*20;
            const yy=y-step*(1-step)*(24+52*rnd(j,n+4));
            oval(xx,yy,n===1?2:1,1,8);dot(xx,yy-1,11);
          }
        }
      }
      // Floating ash and a short volcanic jet where the banks split.
      for(const z of zones){
        if(t<z.on-.23||t>z.off+.34)continue;
        for(let n=0;n<z.w*.37;n++){
          const x=z.x+ri(rnd(n,z.x)*z.w),age=t-z.on;
          const f=mod((u-z.on)*(.73+rnd(n,8))+.14*rnd(n,z.x+17)+n*.24,1);
          if(f>.86||z.off-t<f*.3-.13||age<f*.55-.16)continue;
          const yy=mid-6-f*(15+36*rnd(n,51)),xx=x+f*9*sin(f*3+n);
          if(age<.42&&n%5===0&&f<.5&&!still){
            line(xx,yy,xx-3,yy+5,6,2);dot(xx,yy,12);
          }else{
            if(n%4===1&&f<.5)dot(xx,yy+1,7);
            dot(xx,yy,f<.36?11:f<.58?9:16);
          }
        }
      }
    });

    }
    {
    // The spider throws each knot, then throws the radial anchor lines. Individual
    // scallops cinch tight from the outside in. Cutting one knot releases only its web.
    effect(9,[
      '#181525','#37263f','#523751','#805769','#b9788d','#f4acb3',
      '#382e50','#51496b','#706788','#887f9e','#a19ac0','#c9c9eb','#fef8f2',
      '#1c2c3d','#1d4d54','#277674','#40ad99','#73e9bf','#c3ffe1','#ffedbb'
    ],d=>{
      const {t,zones,still,line,oval,dot,arc,star,poly,rand,clamp,smooth,mod,origin}=d;
      const {sin,cos,PI,floor}=Math,tau=PI*2,age=still?0:floor(t*17)/17;
      if(t<=.03||t>=6.6)return;
      for(const z of zones){
        if(z.kind!=='web')continue;
        const side=z.link-1,plate=zones.find(p=>p.key===z.link);
        const X=plate.x+plate.w/2,Y=plate.y+plate.h/2;
        const off=d.release(z),cut=clamp((t-off)/.34),fade=smooth((plate.off+.34-t)/.34);
        const cast=smooth((t-.03-side*.04)/.28),swell=smooth((t-.18)/.39);
        if(!cast)continue;
        const x=origin.x+(X-origin.x)*cast,y=origin.y+(Y-origin.y)*cast-19*sin(PI*cast);
        if(t<.56){
          const chord=smooth((t-.3)/.26);
          line(origin.x+(x-origin.x)*chord,origin.y+(y-origin.y)*chord,x,y,8);
          if(cast<1){oval(x,y,4,3,0);oval(x,y,3,2,10);dot(x-1,y-1,12)}
        }
        if(cut<.999&&t>.2){
          const ends=[[0,4],[33,0],[80,7],[104,1],[153,0],[186,4],[182,42],[188,80],[180,110],
            [185,166],[148,165],[104,159],[66,168],[31,160],[3,166],[0,125],[5,90],[1,43]];
          const n=ends.length,twist=side?-.75:1;
          const rays=ends.map(([u,v],i)=>{
            const wave=sin(3*age+i*1.6+side)*1.5,amount=side&&i%5?5:1;
            return [z.x+(side?z.w-u:u)+wave+amount*(rand(i,side)-.5),
              z.y+v+sin(i+age*2.2)+amount*(rand(i,side,3)-.5)];
          });
          function ray(i,f){
            const [u,v]=rays[i%n],drift=f*(1-f)*twist;
            return [X+(u-X)*f+drift*(sin(age*4+i)*4+4),Y+(v-Y)*f+drift*(6+cos(age*3+i)*3)];
          }
          const pull=smooth(cut);
          // The knots can already be severed before the outer web has settled.
          const weave=Math.min(t,off);
          for(let i=0;i<n;i++){
            const k=smooth((weave-.205-rand(i,side)*.14)/.29);
            if(!k)continue;
            const r0=k*pull,a=ray(i,r0),b=ray(i,k),c=ray(i,(k+r0)/2);
            c[1]+=sin(cut*PI)*10*sin(i*1.39);
            line(a[0],a[1]+1,c[0],c[1]+1,1);line(c[0],c[1]+1,b[0],b[1]+1,1);
            line(...a,...c,i%3===0?10:9);line(...c,...b,i%2?8:9);
            if(k<1)star(...b,1,11);
            if(k===1){
              const dx=(X-b[0])*.13,dy=(Y-b[1])*.13;
              line(b[0]-dy*.36,b[1]+dx*.36,b[0]+dx*(1-pull),b[1]+dy*(1-pull),7);
              dot(...b,11);
            }
          }
          const mesh=[.91,.755,.60,.47,.34,.235];
          for(let j=0;j<mesh.length;j++){
            const points=rays.map((_,i)=>ray(i,mesh[j]+(rand(i,j,side)-.5)*.055));
            for(let i=0;i<n;i++){
              const noise=rand(i,j+27,side);
              if(noise<.035&&j!==0)continue;
              const knot=smooth((weave-.405-.058*j-.14*noise)/.16);
              const breakage=clamp(cut*2.3-(5-j)*.17-noise*.4);
              if(knot<=0||breakage>=1)continue;
              const [ax,ay]=points[i],[bx,by]=points[(i+1)%n],mx=(ax+bx)/2,my=(ay+by)/2;
              const tug=(.057+.067*noise+.013*sin(4*age+i+j))*(1+.65*breakage);
              const qx=mx+(X-mx)*tug,qy=my+(Y-my)*tug+1.1;
              function sample(f){const a=f*(1-f)*4;return [ax+(bx-ax)*f+(qx-mx)*a,ay+(by-ay)*f+(qy-my)*a]}
              let prior=sample(0);
              const shine=mod(age*.54+side*.43+i/n+j*.08,1);
              const ink=shine<.05?10:noise<.26?7:noise>.71?9:8;
              for(let s=1;s<=4;s++){
                const f=s*.25*knot,next=sample(f);
                if(Math.abs(f-.5)>.4*breakage-.01)line(...prior,...next,ink);
                prior=next;
              }
              if(noise>.68&&j<4&&knot===1&&!breakage){
                const [u,v]=sample(.45+.15*sin(age*1.5+i+side));
                dot(u,v+2,6);dot(u,v+1,10);dot(u,v,11);dot(u-1,v+1,9);dot(u+1,v+1,8);
                if(shine<.081)star(u,v,shine<.04?2:1,12);
              }
            }
          }
          if(cut){
            for(let i=0;i<28;i++){
              const a=i*2.4,r=10+cut*(21+rand(i,side)*44);
              const u=X+cos(a)*r,v=Y+sin(a)*r*.86+12*cut*cut;
              line(u,v,u-5*cos(a)*(1-cut),v-5*sin(a)*(1-cut),i%3?10:17);
            }
          }
        }
        // Braided, four-lobed clasp. Its two loose tails retract on severing.
        const size=swell*fade*(1-smooth(cut));
        if(size>.05){
          if(cut<.999){
            oval(X,Y+2,16*size,13*size,0);oval(X,Y,15*size,13*size,13);
            for(let a=0;a<4;a++){
              const angle=a*PI/2,ux=cos(angle)*size,uy=sin(angle)*size;
              const U=X+ux*8,V=Y+uy*8;
              arc(U,V,6*size,6*size,angle-2.35,angle+2.35,15,3);
              arc(U,V,6*size,6*size,angle-2.22,angle+1.32,17);
              dot(X+10*(ux-uy),Y+10*(uy+ux),11);
            }
          }
          const rot=tau*smooth(cut)*.25;
          for(let i=0;i<2;i++){
            const a=(i?1:-1)*PI*.25+rot;
            for(let k=0;k<3;k++){
              let p=null;
              for(let q=0;q<=32;q++){
                const u=cos(tau*q/32)*size*13,v=sin(tau*q/32)*size*(4-k*.45);
                const b=[X+u*cos(a)-v*sin(a),Y+u*sin(a)+v*cos(a)];
                if(p)line(...p,...b,[0,16,18][k],k===0?5:k===1?3:1);
                p=b;
              }
            }
          }
          oval(X,Y,5*size,5*size,0);oval(X,Y,4*size,4*size,15);
          if(!cut){
            const b=2+sin(6*age);
            star(X,Y,b+1,17);star(X,Y,1,18);
            if(t>=plate.on)dot(X,Y,12);
          }
        }
      }
    });

    // A continuous star field exists behind the whole room. Only the open fissures
    // reveal it. Two braids of starlight catch on the banks and form the crossings.
    {
      let veil;
      effect(12,[
        '#0b0c25','#111334','#171949','#25205f','#352878','#533595','#7748ab','#af5eae',
        '#183364','#2f5594','#5b83c8','#859ff1','#a6dfff','#e1f4ff','#fffde4',
        '#1e1735','#433364','#664c9b','#8678e4','#b5a9ff','#edc4ff',
        '#241d2e','#754457','#bb7652','#edab69','#ffe49c',
        '#10233a','#1d536c','#228483','#58ceb1','#95ffcf','#e9ffe5'
      ],d=>{
        const {t,zones,still,box,dot,line,star,poly,oval,arc,clamp,smooth,rand,mod}=d;
        const {sin,cos,PI,round,floor,min,max,abs}=Math,tau=2*PI,clock=still?.5:floor(t*22)/22;
        if(t<=.06||t>=6.74)return;
        const shutter=smooth((6.72-t)/.34),seal=zones.find(z=>z.link),unseal=d.open(seal)?d.release(seal):Infinity;
        // Hand-shaped nebula with two strands of interstellar dust, sampled once.
        if(!veil){
          veil=new Uint8Array(128*(H+10));
          for(let y=0;y<H+10;y++){
            const center=57+30*sin(y*.042)+14*cos(y*.118)+6*sin(y*.185);
            for(let x=0;x<128;x++){
              const drift=4*sin(.3*x+.18*y)+4*cos(.32*y-.09*x);
              const u=abs(x-center+drift),v=abs(x-55-47*sin(3.6+.029*y)-8*cos(.086*y)-drift*.74);
              const n=rand(x,y)+rand(x>>1,y>>1)*.95+rand(x>>2,y>>2)*.75;
              let ink=floor(clamp(2.8-u*.052+n*.8-1.7,0,3));
              if(u<31&&u-4*n<19)ink=floor(clamp(4.8-u*.13+n*1.26,2,7));
              if(v<14&&v+6*n<18)ink=v+n*2<5?10:v+n*2<9?9:8;
              if(rand(x,y,9)>.982)ink=rand(x,y,5)>.72?12:18;
              veil[y*128+x]=ink;
            }
          }
        }
        const gap=(y,a,b)=>y<=a+2||y>=b-3;
        let rowL=new Int16Array(H),rowR=new Int16Array(H);
        function rift(y0,y1,on,off,key){
          const start=smooth((t-on+.83)/.68),end=smooth((t-off+.035)/.36);
          if(!start||end>=1)return;
          const phase=smooth((t-on+.34)/.43),lo=round(y0),hi=round(y1);
          for(let y=lo;y<hi;y++){
            const u=(y-lo)/(hi-lo),seed=rand(y>>1,key);
            const open=smooth((t-on+.4-.13*abs(u-.4))/.32);
            const torn=sin(y*.47+key*3)*1.8+sin(.23*y)*1.2+(seed-.5)*3;
            const center=CX+torn*(3.4-2.4*open);
            const w=(53*open+start*2)*(1-end);
            if(!w||start<.9*abs(2*u-1))continue;
            const tip=gap(y,lo,hi)?3:0;
            const l=round(center-w+tip+2*rand(y>>2,11)),r=round(center+w-tip-2*rand(y>>2,5));
            if(r<=l)continue;
            rowL[y]=l;rowR[y]=r;
            const v=(y+round(4*sin(clock*.63)+5))<<7;
            const shift=round(4*cos(clock*.45));
            box(l-1,y,r-l+3,1,15);
            if(w>5){
              for(let x=l;x<=r;x++)dot(x,y,veil[v+clamp(x-CX+64+shift,0,127)]);
            }
            for(const s of [-1,1]){
              const x=s<0?l:r,b=rand(y>>2,key,s),pulse=sin(ageOf(y)+s*3.4);
              const edge=round(1+2*b);
              box(s<0?x-2:x-edge+1,y,edge+2,1,b<.2?16:17);
              dot(x,y,pulse>.55?12:pulse>.12?19:18);
              if(b>.54)dot(x-s,y,20);
              if(seed>.7&&w>13)box(x+(s>0?-4:1),y,4,1,16);
            }
            if((y===lo||y===hi-1)&&open>.45){
              for(let x=l;x<r;x++){
                const rough=rand(x>>1,key,y),s=y===lo?1:-1;
                const yy=y+s*floor(rough*4);
                box(x,s>0?y:yy,1,1+abs(yy-y),16);
                dot(x,yy,rough>.65?19:17);
              }
            }
          }
          function ageOf(y){return .16*y+clock*4}
          for(let i=0;i<14;i++){
            const s=i%2?1:-1,q=rand(i,key,44),f=mod(clock*.51+q,1),x=CX+s*round(51*phase*(1-end)+3+f*8);
            const y=y0+rand(i,key,3)*(y1-y0)-f*5;
            if(q>start*(1-end)||q<.17)continue;
            if(f<.32&&start>.4)line(x,y,x+s*2,y-2,17);
            dot(x,y,f>.6?17:19);
          }
        }
        const fissure=(start,key,end=start,off=start.off)=>rift(start.y,end.y+end.h,start.on,off,key);
        fissure(zones[0],1);
        fissure(zones[4],3);
        if(t<unseal)fissure(zones[1],2,zones[3]);
        else{
          fissure(zones[1],2);
          fissure(zones[3],2);
          fissure(seal,2,seal,unseal);
        }
        for(let i=0;i<68;i++){
          const y=round(29+rand(i,2)*(H-58)+sin(clock*.55+i)*3),x=round(CX-48+rand(i,33)*96+cos(clock*.42+i)*2);
          if(!rowL[y]||x<rowL[y]+6||x>rowR[y]-6)continue;
          const phase=sin(clock*(1.4+rand(i)*2)+8*i);
          if(phase>.32){
            star(x,y,phase>.9?3:1,i%3?11:19);
            dot(x,y,14);
            if(phase>.93)line(x,y-1,x,y+1,13);
          }
        }
        const routes=[[[0,4],[23,-5],[44,-2],[59,7],[90,-4],[108,1],[137,-5],[154,5],[179,-1]],
          [[2,-3],[29,3],[47,-6],[76,4],[103,-7],[119,-3],[141,6],[160,2],[184,-5]]];
        for(let k=0;k<2;k++){
          const z=zones[5+k],y=z.y+z.h/2,dir=k?-1:1,bank=k?z.x+z.w:z.x;
          const build=smooth((t-.27-k*.08)/.71),len=round(188*build*smooth((6.72-t-k*.032)/.31));
          if(!len)continue;
          for(let j=0;j<=len;j++){
            const x=bank+dir*j,a=j/188,tip=clamp(min(j,len-j)/13);
            const w=(13.5+1.2*sin(j*.099+clock*1.3)+.5*sin(j*.23-clock))*shutter*(.46+.54*tip);
            const loft=1.35*sin(2*PI*a+clock);
            // Open weave leaves the floor visible and frays at both ends.
            for(let m=-floor(w);m<=floor(w);m++){
              const e=abs(m)/w,n=rand(x,m,k),yy=y+m;
              const s=rand(x>>2,m>>1,k),current=sin(j*.065-clock*2.4+m*.35);
              if(n>shutter*tip*(.45+e*.34+current*.18))continue;
              dot(x,yy,e<.55?(s<.85?2:8):current>.55?9:s<.65?8:4);
            }
            for(const s of [-1,1]){
              const yy=y+s*w+loft;
              const pulse=mod(j-53*clock+s*14,87);
              dot(x,yy,pulse<15?12:18);dot(x,yy+s,3);
              const braid=y+s*(w-2.6+sin(j*.128+clock*2.2)*2.9)+loft;
              dot(x,braid,pulse<12?14:10);
              if(pulse<8&&j%4===0)dot(x,braid+s*3,13);
            }
          }
          const run=routes[k],pulse=mod(clock*.48+k*.35,1);
          for(let i=0;i<run.length;i++){
            const [u,v]=run[i],x=bank+dir*u,Y=y+v;
            if(u>len||shutter<.13)break;
            if(i){
              const [U,V]=run[i-1];
              line(bank+dir*U,y+V,x,Y,2,2);line(bank+dir*U,y+V,x,Y,23);
            }
            const q=abs(pulse-u/188),r=(1.7+(i%3===1?1.45:0)+max(0,1-q*11)*2.2)*shutter;
            star(x,Y,r+1,2);
            if(i%3===1){
              const a=r*.72;
              poly([[x-a,Y],[x,Y-r-1],[x+a,Y],[x,Y+r+2]],24);
            }
            star(x,Y,r,i%3===1?25:13);dot(x,Y,14);
          }
          const u=188*pulse;
          if(u<=len&&shutter>.42){
            const n=run.findIndex(p=>p[0]>=u);
            if(n>0){
              const [a,v]=run[n-1],[b,w]=run[n];
              star(bank+dir*u,y+v+(w-v)*(u-a)/(b-a),2,13);
            }
          }
          if(len<188)star(bank+dir*len,y,4*shutter,20);
          for(const u of [1,187]){
            if(u>len)continue;
            const s=u===1?dir:-dir,x=bank+dir*u;
            const scale=clamp(len/18)*shutter;
            for(const v of [-1,1]){
              const p=(i,j)=>[x+i*s*scale,y+j*v*scale];
              poly([p(-5,2),p(4,4),p(15,15),p(5,13),p(0,9)],21);
              poly([p(-5,3),p(3,5),p(14,14),p(4,12)],23);
              line(...p(-5,3),...p(4,12),25);
              line(...p(3,5),...p(10,12),17);
              line(...p(6,6),...p(19,13),24);
              dot(...p(20,13),14);
            }
          }
        }
        // A second luminous route materialises only when the plate is engaged.
        if(t>=unseal&&t<6.65){
          const w=round(95*smooth((t-unseal)/.36)),strength=clamp((t-unseal)/.16)*shutter;
          if(w>0&&strength>.14)for(const side of [-1,1]){
            for(const s of [-1,1]){
              for(let i=0;i<w;i++){
                const x=CX+side*(95-i),trail=mod(i-clock*58+24*s,94);
                const width=6+6*sin(i/190*PI)+1.4*sin(i*.12+clock*2);
                const Y=seal.y+seal.h/2+s*width;
                if(rand(i,s,side)<strength*.79)dot(x,Y,trail<9?30:28);
                const h=rand(i>>1,s,21);
                if(h>.75)dot(x,Y+s*(1+3*h),18);
                if(trail<8)dot(x,Y-s*2,29);
                if(trail<1&&i>16)star(x,Y,1,30);
              }
              if(w<95)star(CX+side*(95-w),seal.y+seal.h/2+s*10,3,30);
            }
          }
        }
        for(const z of zones)if(z.kind==='plate'){
          const x=z.x+16,y=z.y+16,arrive=smooth((t-.08)/.49),q=arrive*shutter;
          if(q<.06)continue;
          const engaged=d.pressed(z),rise=smooth((t-unseal)/.24);
          const angle=(1-arrive)*PI*.45+rise*PI*.25;
          oval(x,y+2,16*q,14*q,0);oval(x,y,15*q,14*q,26);
          arc(x,y,14*q,13*q,0,tau,22,2);arc(x,y,12*q,11*q,0,tau,engaged?16:28);
          for(let i=0;i<4;i++){
            const a=i*PI*.5+angle;
            const at=(f,h)=>[x+q*(f*cos(a)-h*sin(a)),y+q*(f*sin(a)+h*cos(a))];
            poly([at(0,0),at(4,4),at(15,0),at(4,-4)],engaged?17:29);
            poly([at(0,0),at(4,4),at(15,0)],engaged?18:30);
            poly([at(6,8),at(8,6),at(13,13)],24);
            dot(...at(11,11),25);
          }
          star(x,y,q*(2+sin(clock*4)),engaged?20:31);
          if(t>=unseal&&t<unseal+.38){
            const f=(t-unseal)/.38;
            for(let i=0;i<9;i++)star(x+cos(i*2.4)*(13+14*f),y+sin(i*2.4)*(13+14*f),2*(1-f),30);
          }
        }
      });
    }

    }
    return {raster,effects};
  })();
  const floors=new WeakMap();
  let sheet;
  function sourceTexels(bg){
    if(!bg||(!bg.width&&!bg.naturalWidth))return null;
    if(floors.has(bg))return floors.get(bg);
    let px=null;
    try{
      const temp=document.createElement('canvas');
      temp.width=W;temp.height=H;
      const ctx=temp.getContext('2d');
      ctx.drawImage(bg,0,0);
      px=ctx.getImageData(0,0,W,H).data;
    }catch{/* Cross-origin restrictions are safe to ignore. Art supplies its own fallback floor. */}
    floors.set(bg,px);
    return px;
  }
  function terrain(c,stage,still,bg,t=stage.time){
    if(!stage?.zones?.length||!stage.visual||t<0)return;
    if(!sheet){
      const tile=document.createElement('canvas');tile.width=W;tile.height=H;
      const ctx=tile.getContext('2d'),bitmap=ctx.createImageData(W,H);
      const paint=floorArt.raster(new Uint32Array(bitmap.data.buffer));
      sheet={tile,ctx,bitmap,paint};
    }
    const {zones,unlocked,visual:v}=stage;
    const {tile,ctx,bitmap,paint}=sheet;
    // Retain the time at which each latch snapped so rewinding a preview
    // gives exactly the same unravelling as walking over the latch in game.
    const pressed=z=>!!(z.key&&unlocked&(1<<(z.key-1)));
    const release=z=>open(stage,z)?Math.min(z.off,v.released[z.link]??0):z.off;
    paint({idx:v.idx,t,still,zones,unlocked,origin:v.origin,floor:v.floor,
      open:z=>!!open(stage,z),pressed,release,floorPixels:sourceTexels(bg)});
    ctx.putImageData(bitmap,0,0);
    c.save();c.imageSmoothingEnabled=false;c.drawImage(tile,0,0);c.restore();
  }
  const sprites=new Map();
  const hurtInk=[255,73,76,255];
  function sprite(rank,index,frame,red=false){
    const key=rank+index+'-'+frame+(red?'-hurt':'');
    if(sprites.has(key))return sprites.get(key);
    const {size,inks,poses}=FlorabyssArt[rank][index];
    const surface=document.createElement('canvas');
    surface.width=surface.height=size;
    const ctx=surface.getContext('2d'),bitmap=ctx.createImageData(size,size);
    const pixels=atob(poses[frame]);
    let lastInk=-1;
    for(let i=0;i<pixels.length;i++){
      const c=pixels.charCodeAt(i);
      if(c){bitmap.data.set(red?hurtInk:inks[c-1],i*4);lastInk=i}
    }
    // Transparent margins vary by pose. Register the opaque sole just once.
    surface.footRow=lastInk<0?size-1:Math.floor(lastInk/size);
    ctx.putImageData(bitmap,0,0);
    sprites.set(key,surface);
    return surface;
  }

  return {at,sprite,motion,placed,guide,guidePath,terrain,blocks,press,walk,ground,exists,hard};
})();
