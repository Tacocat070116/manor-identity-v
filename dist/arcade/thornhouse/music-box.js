'use strict';
// Rooms use their floor and garden index. Boss scores follow the rank and portrait row.
const FlorabyssTracks=[
  {"id":"zone-0-0","name":"흰장미의 난간","rank":"zone","index":0,"floor":0,"theme":"지상","number":1,"duration":52.04819277108433,"title":"아침을 건네는 장미","description":"난간 너머로 해가 들 때마다 세 음의 인사가 한 옥타브 위에서 돌아온다.","tonic":72,"scale":"major","bpm":83,"ticks":6,"pattern":"waltz","color":"pearl","chords":"1563412563412551","melody":["3.5..3","2..G.2","1.3.56","5...3.","4.6..5","3..21.","2..4.3","2...G.","a.6.5.","7.5..3","6..4.2","3...5.","4.21.2","5.7..6","5..2.G","1...13"]},
  {"id":"zone-0-1","name":"낙화의 다리","rank":"zone","index":1,"floor":0,"theme":"지상","number":2,"duration":49.87012987012987,"title":"다리 끝에 남은 봄","description":"꽃잎처럼 세 음씩 내려앉는 선율에 나무판을 밟는 가벼운 저음을 붙였다.","tonic":69,"scale":"dorian","bpm":77,"ticks":8,"pattern":"broken","color":"wood","chords":"1473154134627451","melody":["5..32.1.","4..21.F.","G.2.4..2","3...E...","15.32.1.","2..G.E..","F.1.4.32","1.......","3..57.5.","6.4.2...","a..65.3.","4..21..2","G.2.4.7.","6..42.F.","5..2G..2","1....E.."]},
  {"id":"zone-0-2","name":"해바라기 들녘","rank":"zone","index":2,"floor":0,"theme":"지상","number":3,"duration":45,"title":"바람개비는 정오에","description":"바람이 불 때마다 한 바퀴 도는 짧은 분산화음 위로 해바라기가 고개를 든다.","tonic":67,"scale":"mixolydian","bpm":96,"ticks":6,"pattern":"orbit","color":"wood","chords":"1415714546451541","melody":["1.35.3","4.64..","5.3.12","2....E","G.24.2","3.53..","4.6.a6","5...3.","6..4.5","a.6..5","4.2.46","5...2.","3.5.1.","2..GE.","F.12.4","3.1..."]},
  {"id":"zone-0-3","name":"물빛 정원","rank":"zone","index":3,"floor":0,"theme":"지상","number":4,"duration":52.68292682926829,"title":"흰 돛의 자장가","description":"세 박씩 차오르는 파도 위에 얇게 울리는 높은 음을 띄웠다.","tonic":70,"scale":"lydian","bpm":82,"ticks":9,"pattern":"ripple","color":"crystal","chords":"1251362546132541","melody":["5...3.2..","4.6..4.2.","7...5..32","3.....1..","3..57.5..","6...3.1..","2..4..6.4","5........","a..6..4..","6.5.3..21","5...3.2..","7..5..3..","6..42.G..","2...G.E..","F.1.4..21","1........"]},
  {"id":"zone-0-4","name":"석양의 포도원","rank":"zone","index":4,"floor":0,"theme":"지상","number":5,"duration":40.563380281690144,"title":"유리잔에 잠긴 노을","description":"포도 덩굴을 닮은 긴 꾸밈음이 오래된 종탑의 느린 종소리와 겹친다.","tonic":68,"scale":"harmonic","bpm":71,"ticks":6,"pattern":"pendulum","color":"brass","chords":"1645315163746151","melody":["E.1.3.","6...5.","4..32.","G...E.","3.5.7.","a...3.","2..G.2","1.....","a..653","7...5.","4..2G.","F...4.","6.531.","3..1.E","G..2.G","1....."]},
  {"id":"zone-0-5","name":"달맞이 초원","rank":"zone","index":5,"floor":0,"theme":"지상","number":6,"duration":59.07692307692308,"title":"달이 그린 원","description":"낮게 가라앉은 저음 사이로 들꽃에 걸린 반딧불처럼 짧은 고음이 깜박인다.","tonic":71,"scale":"minor","bpm":65,"ticks":8,"pattern":"hush","color":"frost","chords":"1374617563421751","melody":[".1..5...",".3....7.","2..G.2..","F...1...",".3..6...",".5....a.","7..4.2..","E.......","a..56...","7..35..3","4...1..4","2.4..2..","3..5..31","G...4.2.","E..2..G.","1......."]},
  {"id":"zone-0-6","name":"단풍의 별궁","rank":"zone","index":6,"floor":0,"theme":"지상","number":7,"duration":48,"title":"가을 궁정의 편지","description":"산등성이를 오르는 다섯 음에 답하듯 낮은 왈츠가 낙엽을 흩뜨린다.","tonic":70,"scale":"major","bpm":90,"ticks":6,"pattern":"waltz","color":"velvet","chords":"1634253146513451","melody":["1.235.","6...31","7.53..","4..6.4","2.4.62","5...7.","3..2G.","1.....","6.a.6.","5.3.1.","2.57.5","a..5..","7.5.3.","6.4..1","2..G.2","1...E."]},
  {"id":"zone-1-0","name":"잠긴 회랑","rank":"zone","index":0,"floor":1,"theme":"지하 1층","number":8,"duration":50.526315789473685,"title":"두 줄기의 물","description":"왼쪽과 오른쪽의 음이 엇갈리며 아치 아래 두 수로를 따라 흐른다.","tonic":67,"scale":"dorian","bpm":76,"ticks":8,"pattern":"current","color":"pearl","chords":"1741375164257351","melody":["1..2.5..","G.2...4.","F..1.4..","3...2.1.","3..5.7..","4.2...G.","E.2..G..","1.......","6..3.a..","4.6...4.","2..F.2..","5...7.5.","7..4.2..","3.5..3..","2..GE..G","1......."]},
  {"id":"zone-1-1","name":"녹슨 심장","rank":"zone","index":1,"floor":1,"theme":"지하 1층","number":9,"duration":52.5,"title":"황동의 맥박","description":"두 번 짧게 뛰고 멈추는 쇳소리로 녹슨 펌프의 불규칙한 회전을 그렸다.","tonic":66,"scale":"harmonic","bpm":96,"ticks":7,"pattern":"pulse","color":"brass","chords":"1156145146523151","melody":["11..5.3","E1..3..","G2..5.2","31..6..","11..5.3","4.16.4.","25..G.2","1......","44..6.4","a6..3..","75..2.G","F2..4..","35..7.5","31..E..","G2..5.2","1...E.."]},
  {"id":"zone-1-2","name":"밤이끼 동굴","rank":"zone","index":2,"floor":1,"theme":"지하 1층","number":10,"duration":45.71428571428571,"title":"젖은 이끼의 숨","description":"동굴의 먼 울림 사이로 떨어지는 한 방울을 높은 음과 낮은 음이 주고받는다.","tonic":69,"scale":"minor","bpm":63,"ticks":6,"pattern":"chime","color":"velvet","chords":"1671147563417651","melody":["5....1","3...6.","2....G","1.....","3....5","4...1.","G....2","E.....","6....3","7...5.","a....6","5.....","4.2..G","F...3.","2....G","1....."]},
  {"id":"zone-1-3","name":"푸른 예배당","rank":"zone","index":3,"floor":1,"theme":"지하 1층","number":11,"duration":56.470588235294116,"title":"가라앉은 성가","description":"길게 남는 첫 음 아래로 음들이 겹치며 물에 잠긴 예배당을 채운다.","tonic":67,"scale":"minor","bpm":68,"ticks":8,"pattern":"pedal","color":"frost","chords":"1351645147364151","melody":["1...3.5.","7...5...","2..35..2","3.......","6...3.1.","4...1...","5..27..5","1.......","4...6.a.","7...4..2","3..57..5","6.......","4...2.1.","3...1...","G..2E..G","1......."]},
  {"id":"zone-1-4","name":"적벽 수문","rank":"zone","index":4,"floor":1,"theme":"지하 1층","number":12,"duration":58.18181818181818,"title":"문이 열리는 순간","description":"수문을 세 번 두드린 뒤 거센 물살이 짧은 음계로 쏟아진다.","tonic":68,"scale":"phrygian","bpm":99,"ticks":8,"pattern":"march","color":"brass","chords":"1215742167451121","melody":["1.1.1..E","2.4.62..","5.432.1.","E...G...","G.G.G..2","4.6.a6..","4.321.F.","1.......","6.6.a..6","7.4.2...","4.642.1.","5...2...","1.3.51..","3..21..E","F.2.4..2","1...E..."]},
  {"id":"zone-1-5","name":"수련의 안뜰","rank":"zone","index":5,"floor":1,"theme":"지하 1층","number":13,"duration":59.178082191780824,"title":"연잎 위의 낮잠","description":"물 위에서 흔들리는 연잎을 따라 선율이 반 박자씩 뒤로 밀린다.","tonic":71,"scale":"major","bpm":73,"ticks":6,"pattern":"ripple","color":"pearl","chords":"1425165163142541","melody":[".31.5.",".64.1.",".42.F.","E..G..",".53.1.",".63.5.",".72.G.","1.....",".a6.3.",".75.3.",".53.2.","4..61.",".42.F.",".52.G.",".41.F.","1....."]},
  {"id":"zone-1-6","name":"별을 가둔 우물","rank":"zone","index":6,"floor":1,"theme":"지하 1층","number":14,"duration":50.23255813953489,"title":"우물에 빠진 은하","description":"별 하나가 수면에 닿으면 여섯 음의 궤도가 넓어졌다가 사라진다.","tonic":70,"scale":"lydian","bpm":86,"ticks":9,"pattern":"orbit","color":"crystal","chords":"1625375142635121","melody":["1..5..a..","6..3...1.","2.46..4..","5........","3..7..b..","7..4...2.","5.72..G..","1........","4..6..a..","b..6...4.","a.65..3..","7...5....","5..2..G..","1..3...5.","4.21..G..","1........"]},
  {"id":"zone-2-0","name":"엉킨 뿌리 묘역","rank":"zone","index":0,"floor":2,"theme":"지하 2층","number":15,"duration":51.891891891891895,"title":"뿌리가 기억하는 발소리","description":"땅 밑에서 되풀이되는 낮은 음에 뒤엉킨 뿌리처럼 두 갈래의 선율이 감긴다.","tonic":66,"scale":"phrygian","bpm":74,"ticks":8,"pattern":"braid","color":"wood","chords":"1621452176451251","melody":["E..1.21.","F..1..3.","2.E.F..2","1.......","F..4.64.","5..2..E.","2.1.F..2","1...E...","G..4.74.","6..3..1.","4.2.F..4","5.......","3..1.21.","2..F..2.","E.G.2..G","1......."]},
  {"id":"zone-2-1","name":"망각의 성골당","rank":"zone","index":1,"floor":2,"theme":"지하 2층","number":16,"duration":47.213114754098356,"title":"이름이 닳은 비문","description":"빈 아치마다 한 번씩 울리는 종이 사라진 이름의 자리를 남긴다.","tonic":69,"scale":"minor","bpm":61,"ticks":6,"pattern":"hush","color":"velvet","chords":"1435746131642751","melody":["1.....","4...1.","3.5...","E.....","2.....","4...6.","3.1...","1.....","7.....","5...3.","6.3...","4.....","2...F.","G...4.","2.G...","1....."]},
  {"id":"zone-2-2","name":"포자의 동굴","rank":"zone","index":2,"floor":2,"theme":"지하 2층","number":17,"duration":60,"title":"푸른 균사의 꿈","description":"일곱 박 안에서 거꾸로 자라는 음형과 희미한 종소리가 서로를 따라간다.","tonic":68,"scale":"dorian","bpm":84,"ticks":7,"pattern":"broken","color":"frost","chords":"1472345161742531","melody":["1.5.3..",".4..61.","G.4.2..",".2..4..","3.7.5..",".6..a4.","5.2.G..","1......","a.3.6..",".5..31.","7.2.4..",".6..4..","2.F.2..",".5..72.","3.1.E..","1......"]},
  {"id":"zone-2-3","name":"애도의 장미원","rank":"zone","index":3,"floor":2,"theme":"지하 2층","number":18,"duration":56.84210526315789,"title":"시든 꽃의 무도회","description":"한 박을 비워 둔 느린 왈츠로 주인 없는 장미원을 그렸다.","tonic":69,"scale":"harmonic","bpm":76,"ticks":6,"pattern":"waltz","color":"velvet","chords":"1645315164731551","melody":["3.21..","6..53.","4.21..","G...2.","3.57..","a..53.","2.GE..","1.....","6.5a..","4..61.","7.42..","3...5.","a.53..","2..G2.","5.2G..","1....."]},
  {"id":"zone-2-4","name":"수정의 납골묘","rank":"zone","index":4,"floor":2,"theme":"지하 2층","number":19,"duration":57.599999999999994,"title":"침상에 맺힌 수정","description":"낮은 석판 위에서 차가운 고음이 육각형을 따라 번져 나간다.","tonic":72,"scale":"minor","bpm":75,"ticks":6,"pattern":"orbit","color":"crystal","chords":"1375465136742151","melody":["1.35..","7..35.","4.2G..","5.....","6.41..","3..61.","2.5G..","1.....","3.57..","a..65.","7.42..","4.....","6.42..","3..15.","2.GE..","1....."]},
  {"id":"zone-2-5","name":"철쇄의 봉인지","rank":"zone","index":5,"floor":2,"theme":"지하 2층","number":20,"duration":45,"title":"일곱 번째 봉인","description":"사슬 두 고리가 서로 걸리는 소리를 다섯 박의 끊긴 행진으로 옮겼다.","tonic":67,"scale":"phrygian","bpm":80,"ticks":5,"pattern":"march","color":"brass","chords":"1125142167452121","melody":["E1..E","1.31.","F2..F","5..2.","E1..E","4.64.","F2..F","1....","16..3","2.74.","F4..1","5..2.","42..F","31..E","F2..E","1...."]},
  {"id":"zone-2-6","name":"심연의 천문대","rank":"zone","index":6,"floor":2,"theme":"지하 2층","number":21,"duration":54.857142857142854,"title":"바닥 없는 별자리","description":"낭떠러지를 건너는 넓은 도약 뒤에 먼 별빛처럼 작은 응답이 돌아온다.","tonic":69,"scale":"dorian","bpm":70,"ticks":8,"pattern":"chime","color":"pearl","chords":"1374652146371541","melody":["E...5...","3..7..5.","G...4...","F..6..4.","1...a...","5..2..G.","F...2...","1.......","4...a...","6..3..1.","3...7...","G..4..2.","1...5...","2..G..E.","F..1..4.","1......."]},
  {"id":"mini-0","name":"종꽃지기","rank":"mini","index":0,"floor":null,"theme":"미니보스","number":22,"duration":60,"title":"첫 종이 갈라질 때","description":"한 번 울린 꽃종 소리가 두 음으로 갈라져 서로 대답한다.","tonic":72,"scale":"dorian","bpm":96,"ticks":6,"pattern":"chime","color":"brass","chords":"1451375146432551","melody":["5...31","4..61.","2...75","3.....","7...53","4..2G.","5.2.G2","1...3.","6...41","a..63.","4...61","7..53.","2.46.4","5.72..","2.GE..","1...E."]},
  {"id":"mini-1","name":"유리나방","rank":"mini","index":1,"floor":null,"theme":"미니보스","number":23,"duration":50.97345132743363,"title":"비늘로 쓴 쪽지","description":"유리 가루가 날릴 때마다 두 음씩 붙어 날던 선율이 흩어진다.","tonic":71,"scale":"lydian","bpm":113,"ticks":8,"pattern":"braid","color":"crystal","chords":"1251643142751651","melody":["13.53.13","24.64.24","57.27.52","31...E..","36.a6.36","46.a4.21","35.75.32","1.......","46.64.a6","24.42.64","72.47.42","57...2..","35.a5.31","63.16.31","25.72.G2","1......."]},
  {"id":"mini-2","name":"촛농수녀","rank":"mini","index":2,"floor":null,"theme":"미니보스","number":24,"duration":54.683544303797476,"title":"녹아내리는 기도","description":"세 심지가 하나씩 꺼질 때마다 같은 악구의 마지막 음이 낮아진다.","tonic":68,"scale":"harmonic","bpm":79,"ticks":9,"pattern":"pendulum","color":"velvet","chords":"1645315163412551","melody":["a..a..a75","6..6..653","4..4..421","2...G....","7..7..753","5..3..321","2..G..E.G","1........","6.5.3...1","3.5.7...5","4.6.4...2","3..1..E..","2..F..421","5..2..G..","G..2..G..","1........"]},
  {"id":"mini-3","name":"이끼뿔사슴","rank":"mini","index":3,"floor":null,"theme":"미니보스","number":25,"duration":55.922330097087375,"title":"이끼를 밟는 네 발","description":"빠른 발굽 소리 사이로 나뭇가지처럼 갈라지는 선율이 들린다.","tonic":67,"scale":"minor","bpm":103,"ticks":8,"pattern":"march","color":"wood","chords":"1367451164132551","melody":["1.E1.35.","3.G3.57.","6.36.a6.","4.2.G...","F.14.64.","E.G2.52.","3.21.EG.","1...3...","6..a65.3","4..642.1","5..135.1","7.53.G..","2.F2.46.","5.G2.57.","2.GE..G.","1......."]},
  {"id":"mini-4","name":"골무버섯","rank":"mini","index":4,"floor":null,"theme":"미니보스","number":26,"duration":56.47058823529412,"title":"골무 안의 행진","description":"짧게 통통 튀는 다섯 박이 기울어진 버섯 고리를 돈다.","tonic":70,"scale":"mixolydian","bpm":85,"ticks":5,"pattern":"broken","color":"wood","chords":"1412573146142751","melody":["13.5.","46.4.","31.E.","2F.2.","52.7.","4.2G.","3.G3.","1...E","46.a.","63.1.","51.3.","4.F4.","26.4.","G4.2.","EG.2.","1...."]},
  {"id":"mini-5","name":"수련무희","rank":"mini","index":5,"floor":null,"theme":"미니보스","number":27,"duration":55.38461538461538,"title":"연못에 접은 부채","description":"부채가 열리는 세 박과 닫히는 세 박 사이에 수면의 잔떨림을 넣었다.","tonic":72,"scale":"major","bpm":104,"ticks":6,"pattern":"waltz","color":"pearl","chords":"1651425141634521","melody":["135.a5","631.3.","257.52","31...E","146.a6","642.F.","752.G2","1.....","4.6a64","3.5a53","6.a653","7.53..","4.614.","5.72..","2.4F.G","1....E"]},
  {"id":"mini-6","name":"가시집게","rank":"mini","index":6,"floor":null,"theme":"미니보스","number":28,"duration":60.54054054054055,"title":"엇물리는 톱니","description":"낮은 집게와 높은 집게가 서로 다른 박에서 맞물린다.","tonic":66,"scale":"phrygian","bpm":111,"ticks":7,"pattern":"pulse","color":"brass","chords":"1215452167124511","melody":["1..51.E","2.4..F2","1..31.E","5.2..G.","4..64.1","5.7..25","2..42.F","1...E..","6..36.a","7.4..G2","3..15.3","2.F..2.","4..16.4","5.2..G.","3..21.E","1......"]},
  {"id":"mini-7","name":"황금해시계","rank":"mini","index":7,"floor":null,"theme":"미니보스","number":29,"duration":42.666666666666664,"title":"한낮을 가리키는 바늘","description":"같은 박을 짚는 저음 위에서 선율이 한 칸씩 자라 정오에 닿는다.","tonic":69,"scale":"harmonic","bpm":90,"ticks":8,"pattern":"pedal","color":"crystal","chords":"1523415163547511","melody":["1...E.1.","2...G.2.","4...F.2.","5...3...","6...4.6.","a...5.3.","7...5.2.","1...G...","a..6.3.6","7..5.3.5","5..7.2.5","4..6.1.4","G...2.4.","2...5.G.","3.2.1.E.","1......."]},
  {"id":"mini-8","name":"고사리문어","rank":"mini","index":8,"floor":null,"theme":"미니보스","number":30,"duration":57.85714285714286,"title":"감겼다가 풀리는 잎","description":"말린 촉수처럼 짧은 음형이 되감겼다가 반대편으로 풀린다.","tonic":67,"scale":"dorian","bpm":112,"ticks":9,"pattern":"current","color":"pearl","chords":"1473251164127351","melody":["1.351.53.","4.164.61.","G.24G.42.","3..5.....","2.462.64.","5.725.27.","3.513.15.","1...E....","6.3a6.a3.","4.6a4.a6.","5.315.13.","2..4.....","7.247.42.","3.753.57.","5.2G5.G2.","1........"]},
  {"id":"mini-9","name":"석류심장","rank":"mini","index":9,"floor":null,"theme":"미니보스","number":31,"duration":54.857142857142854,"title":"열매 안의 심장","description":"두 번씩 몰아치는 박동 사이에서 붉은 씨앗처럼 고음이 터진다.","tonic":70,"scale":"minor","bpm":105,"ticks":8,"pattern":"pulse","color":"velvet","chords":"1615375164174351","melody":["11..5.31","33..6.53","11..5.13","22..G...","55..7.53","44..2.4.","22..5.72","11......","66..a.65","44..6.41","55..3.1.","77..4.2.","44..6.42","33..5.3.","22..G.EG","1......."]},
  {"id":"mini-10","name":"서리부엉이","rank":"mini","index":10,"floor":null,"theme":"미니보스","number":32,"duration":52.6829268292683,"title":"흰 깃의 사냥","description":"날개를 펼치는 긴 고음 아래로 짧은 저음이 눈보라처럼 파고든다.","tonic":71,"scale":"minor","bpm":82,"ticks":6,"pattern":"hush","color":"frost","chords":"1374615143126571","melody":["5....1","7...53","4....2","6...41","a..653","5....3","2..G.E","1.....","6....4","7...53","a....5","4..2F.","6....1","5...72","4..2.G","1....."]},
  {"id":"mini-11","name":"향로지기","rank":"mini","index":11,"floor":null,"theme":"미니보스","number":33,"duration":48,"title":"향로 곁의 재","description":"교대로 흔들리는 청동의 여운과 가늘게 사라지는 재를 낮은 종으로 그렸다.","tonic":66,"scale":"harmonic","bpm":80,"ticks":8,"pattern":"pendulum","color":"brass","chords":"1516415163452151","melody":["E..1..3.","2..G..E.","1..3..5.","6..3....","4..1..F.","E..1..3.","G..2..5.","1.......","3..6..a.","7..5..3.","6..4..1.","2..G....","F..2..4.","3.21..E.","2..G..E.","1......."]},
  {"id":"mini-12","name":"검은접목사","rank":"mini","index":12,"floor":null,"theme":"미니보스","number":34,"duration":47.10280373831775,"title":"뒤집힌 장미의 마디","description":"이어질 것 같던 악구가 갑자기 끊기고 반대 방향으로 다시 자란다.","tonic":69,"scale":"phrygian","bpm":107,"ticks":7,"pattern":"broken","color":"wood","chords":"1245132167421521","melody":["135....","642..F.","416....","752..G.","531....","357..3.","246..42","1......","a63....","247..G.","641....","246..4.","513....","725..2.","42F..2.","1......"]},
  {"id":"mid-0","name":"수문직조자","rank":"mid","index":0,"floor":null,"theme":"중간보스","number":35,"duration":48.932038834951456,"title":"물시계의 씨실","description":"높고 낮은 두 가락이 일곱 박 안에서 물실처럼 엇갈린다.","tonic":69,"scale":"dorian","bpm":103,"ticks":7,"pattern":"braid","color":"pearl","chords":"1471147534651471","melody":["5.3.1.2","4.1.643","2.G.4.2","3..21..","5.3.153","6.4.a65","7.4.2.4","5..42..","3.5.7.5","4.6.a.6","a.6.3.6","7.5.2..","a.5.3.2","6.4.1.3","4.2.G.2","1...E12"]},
  {"id":"mid-1","name":"서리등대","rank":"mid","index":1,"floor":null,"theme":"중간보스","number":36,"duration":57.85714285714286,"title":"얼어붙은 세 줄기","description":"세 음씩 솟는 가락이 등대의 빛을 따라 돌다가 공중에서 얼어붙는다.","tonic":72,"scale":"lydian","bpm":112,"ticks":9,"pattern":"orbit","color":"frost","chords":"1251125632526155","melody":["1..3..5.4","2..4..6..","7...652.3","5........","1..3..5.4","2..4..6.5","7..b..5.7","a........","3.57..c..","b.64..2..","G.25..7.5","6....54..","a.76..3..","5.43..1..","2.45..7.b","5...42G.."]},
  {"id":"mid-2","name":"월식나방","rank":"mid","index":2,"floor":null,"theme":"중간보스","number":37,"duration":50.23255813953489,"title":"달을 접는 날개","description":"날개를 접을 때마다 짧은 꾸밈음이 어두운 선율 속으로 사라진다.","tonic":71,"scale":"minor","bpm":86,"ticks":6,"pattern":"ripple","color":"velvet","chords":"1637164537643755","melody":["5.435.","3.21..","G135.3","2...34","5.435.","6.a6..","4.31.4","2.....","7.657.","4.57..","a.76.5","4...12","3.2G3.","4.2G..","E.G2.4","5....3"]},
  {"id":"mid-3","name":"회전초 사제","rank":"mid","index":3,"floor":null,"theme":"중간보스","number":38,"duration":44.44444444444444,"title":"바퀴에 갇힌 해","description":"다섯 박의 끝이 다음 첫 음을 재촉하며 가시가 굴러간다.","tonic":67,"scale":"mixolydian","bpm":108,"ticks":5,"pattern":"broken","color":"wood","chords":"1714171546274717","melody":["1235.","42G2.","1353.","4.31.","1235.","42G2.","3.5a.","7.65.","6.4a6","3.6a.","4.264","2.G2.","4.6a6","7.42.","3.21G","G.2G."]},
  {"id":"mid-4","name":"자개잠수종","rank":"mid","index":4,"floor":null,"theme":"중간보스","number":39,"duration":53.83177570093457,"title":"진주가 가라앉는 동안","description":"잠수종을 울리는 낮은 음 사이로 진주 같은 세 음이 떠오른다.","tonic":68,"scale":"major","bpm":107,"ticks":12,"pattern":"chime","color":"pearl","chords":"1563415563421655","melody":["E.....3.5a..","G....52....3","1.....3.6a.7","5...3.G.....","F.....1.46..","E....13....4","5....67.b7..","2...........","a...763....1","G...357....5","6....54.31..","2....34.....","3.5a..5....3","1.36..3....1","2.57..2....G","E......G.2.."]},
  {"id":"mid-5","name":"유리온상","rank":"mid","index":5,"floor":null,"theme":"중간보스","number":40,"duration":51.891891891891895,"title":"거울꽃이 깨질 때","description":"거울처럼 대칭이던 꽃의 선율에 한 박씩 틈이 벌어진다.","tonic":73,"scale":"major","bpm":111,"ticks":8,"pattern":"broken","color":"crystal","chords":"1425143563426515","melody":["3.4554.3","1.4664.1","246..642","5...2.5.","3.4554.3","1.46.4.1","35.77.53","2....G..","6.7aa7.6","5.7cc7.5","46.a.a64","2.4.6.4.","6.a..7.6","5.2..G.2","3...1.35","2...5.4."]},
  {"id":"mid-6","name":"용광로지기","rank":"mid","index":6,"floor":null,"theme":"중간보스","number":41,"duration":46.08,"title":"쇠집게의 숨","description":"집게가 맞부딪치는 두 음 사이로 용탕처럼 반음이 흘러내린다.","tonic":68,"scale":"phrygian","bpm":125,"ticks":8,"pattern":"march","color":"brass","chords":"1217121462426172","melody":["11..5.31","22..4.62","11...31G","GG..2...","11..5.31","22..4.62","33.21.G1","4.....45","6.a63.56","6.4.2.46","4.146.54","2....42.","a.a.6.31","5.5.3.21","G.G.2.4.","2....G2."]},
  {"id":"mid-7","name":"형광포자군","rank":"mid","index":7,"floor":null,"theme":"중간보스","number":42,"duration":54.45378151260504,"title":"어둠 속의 발아","description":"한 점의 불빛에서 음이 하나씩 늘어나 포자 고리로 번진다.","tonic":70,"scale":"dorian","bpm":119,"ticks":9,"pattern":"braid","color":"crystal","chords":"1145134762416745","melody":["3........","3.5......","4.6a.....","5.7b..7..","3.5a..5.3","3.57..5.3","4.6a..64.","2.....G12","3.6a3.6.a","4.6b4.6.b","4.6a4.6.a","5....31..","a.63....6","7.42....4","6.41.....","2.......G"]},
  {"id":"mid-8","name":"침묵의 종탑","rank":"mid","index":8,"floor":null,"theme":"중간보스","number":43,"duration":50.526315789473685,"title":"울리지 않은 시각","description":"두 탑의 추가 서로 다른 높이를 오가다 한 마디 동안 멎는다.","tonic":67,"scale":"harmonic","bpm":76,"ticks":8,"pattern":"hush","color":"velvet","chords":"1515146541456455","melody":["E...3...","G...2...","E...5.43","2.......","E...3...","F...4...","6...a.6.","5.......","1..64...","3..51...","1..64.31","2.......","a...6...","4...1.4.","7...2...","........"]},
  {"id":"mid-9","name":"철쭉가면","rank":"mid","index":9,"floor":null,"theme":"중간보스","number":44,"duration":53.83177570093457,"title":"가면 안쪽의 봄","description":"꽃뿔처럼 갈라지는 왈츠가 후반부에 방향을 뒤집는다.","tonic":69,"scale":"harmonic","bpm":107,"ticks":6,"pattern":"waltz","color":"wood","chords":"1415641541654155","melody":["3.5a.5","4.6a.6","5.31.3","2....7","a.63.1","4.6a.6","5.31.3","2...G2","6.41.4","5.31.3","3.6a.6","7....5","4.1F.1","3.5a.5","7.52.7","5...42"]},
  {"id":"mid-10","name":"매듭가오리","rank":"mid","index":10,"floor":null,"theme":"중간보스","number":45,"duration":44.03669724770643,"title":"되돌아오는 너울","description":"길게 편 날개의 선율 끝에 두 번의 짧은 박이 매듭을 짓는다.","tonic":71,"scale":"mixolydian","bpm":109,"ticks":10,"pattern":"current","color":"pearl","chords":"1754176424654717","melody":["5....31.35","4....2G.24","2..5.7b.75","6.....4...","5....31.35","4...247.42","3..6.a6.31","4.....1...","2.46..b.64","1.46..a.64","3.6a..c.a6","5.....2...","a...641.46","7...42G.24","3...15a.53","2....G2.4."]},
  {"id":"mid-11","name":"백야의 눈","rank":"mid","index":11,"floor":null,"theme":"중간보스","number":46,"duration":54.63414634146341,"title":"한 점에 갇힌 낮","description":"멀리 벌어진 두 음이 동공처럼 중앙으로 좁혀진다.","tonic":72,"scale":"lydian","bpm":123,"ticks":7,"pattern":"orbit","color":"frost","chords":"1271527132524155","melody":["1.a.1..","2.6.2..","4.7.4.3","5.5.5..","2.b.2..","4.6.4..","7.4.7.6","5.5.5..","c.7.5.3","b.6.4.2","7.5.2.G","4.2.6..","6.4.6.4","5.3.5.3","2.5.7.5","5.....G"]},
  {"id":"mid-12","name":"심해우물","rank":"mid","index":12,"floor":null,"theme":"중간보스","number":47,"duration":51.42857142857143,"title":"닻이 닿지 않는 곳","description":"낮은 닻소리 위로 소용돌이치는 선율이 한 층씩 가라앉는다.","tonic":66,"scale":"phrygian","bpm":112,"ticks":12,"pattern":"pedal","color":"brass","chords":"1621746523647212","melody":["1......35a.7","6....53.6a..","6.42...246.4","3.....1.....","7...42G....2","6...41F....1","3.1F...136.5","2.....E.....","b.a6.42.46..","7.53.G3.57..","6.31.F1.36..","4...1.F.....","4.2G....24.7","6.42....46.4","3.1E....13.1","2.....F....2"]},
  {"id":"boss-0","name":"심연의 꽃왕","rank":"boss","index":0,"floor":null,"theme":"층 보스","number":48,"duration":62.608695652173914,"title":"가시관의 대관식","description":"점음표 행진 위로 화관이 피어나고, 펼쳐진 선율이 한 음씩 오므라든다.","tonic":69,"scale":"harmonic","bpm":92,"ticks":8,"pattern":"march","color":"brass","chords":"1645162541654251","melody":["1..35..7","a..65.31","4..621.6","7...5..7","a..57..5","6..314.6","4.326..4","2..7G...","4.565.46","5.7a3..5","a..cb.a6","7...2.45","6..54.32","4..32..4","5.2.7.25","1....3GE"]},
  {"id":"boss-1","name":"일식의 성녀","rank":"boss","index":1,"floor":null,"theme":"층 보스","number":49,"duration":51.42857142857143,"title":"해가 눈을 감을 때","description":"찬가가 그림자에 잠겨 한 박씩 사라지다 마지막 날갯짓에 되살아난다.","tonic":74,"scale":"minor","bpm":84,"ticks":9,"pattern":"hush","color":"frost","chords":"3764176534671451","melody":["7..6.55..","4..32....","3..1.....","F.....E..","5..3.23..","4..2.1G..","1..3..6..","5.....5.6","7.6a.77..","6.56.45..","6.53..1.3","4.32..G..","3..21.5..","6..54.1..","2.3G..2.4","1.....3.5"]},
  {"id":"boss-2","name":"향로의 집행관","rank":"boss","index":2,"floor":null,"theme":"층 보스","number":50,"duration":55.38461538461538,"title":"재 속의 기도","description":"향로가 오갈 때마다 종소리에 한 박 늦은 메아리가 답한다.","tonic":66,"scale":"phrygian","bpm":78,"ticks":6,"pattern":"pendulum","color":"brass","chords":"1217124263412712","melody":["1..5..","2..6.5","1.15.5","G..4..","1..5.3","2..6.4","4.41.1","2..G..","6..a.6","7..5.3","6.46.4","5..3.1","6..4.2","4..2.G","3.15.3","2....G"]},
  {"id":"boss-3","name":"산호 대공","rank":"boss","index":3,"floor":null,"theme":"층 보스","number":51,"duration":45.71428571428571,"title":"해류를 거느린 자","description":"세 음씩 자라는 산호 사이로 파도가 밀려들고, 썰물에 음의 순서가 뒤집힌다.","tonic":67,"scale":"mixolydian","bpm":126,"ticks":12,"pattern":"current","color":"pearl","chords":"1741174563474751","melody":["E1313553.2..","G2424674.2.G","F1414665.4.3","5..3..1.3.5.","13535a53.213","24747b74.217","46146a65.4.6","7..2..5...45","a.6.3.6.3.1.","7.5.3.5.2.3.","6.4.1.4.1.4.","2.4.7.4..2..","a64a646.5.4.","7427424.3.2.","5.67..2..G..","1..5..3...GE"]},
  {"id":"boss-4","name":"유리나방 황후","rank":"boss","index":4,"floor":null,"theme":"층 보스","number":52,"duration":46.23853211009175,"title":"금이 간 만화경","description":"두 날개가 거울처럼 반대로 접히고, 깨진 음들이 유리비로 쏟아진다.","tonic":70,"scale":"lydian","bpm":109,"ticks":7,"pattern":"broken","color":"crystal","chords":"1232176532176251","melody":["3.5aa53","4.6bb64","5.7cc75","6..4..2","a.5335a","7.42247","6.31136","5..2..7","cba7.5.","ba65.4.","a75.35.","742.4.7","a65.31.","64.24.6","72.57.2","3.1...2"]},
  {"id":"boss-5","name":"천년의 묘목","rank":"boss","index":5,"floor":null,"theme":"층 보스","number":53,"duration":48,"title":"천 번째 봄의 등불","description":"텅 빈 나무의 속처럼 벌어진 두 음 사이를 작은 꽃등이 하나씩 채운다.","tonic":69,"scale":"dorian","bpm":80,"ticks":8,"pattern":"pedal","color":"wood","chords":"1417146734124714","melody":["E...5...","F...6...","E..15...","G..24...","E.135..3","F.146..4","1.346.5.","2...G.12","3.5.7..5","4.6.a..6","5.7.a.53","4..26...","6.54a..6","7.542..G","3..15..3","1...F..."]},
  {"id":"boss-6","name":"흑조의 지휘자","rank":"boss","index":6,"floor":null,"theme":"층 보스","number":54,"duration":47.603305785123965,"title":"검은 깃의 카덴차","description":"지휘봉이 세 박자를 긋는 사이 검은 깃털이 휘돌다 마지막 마디에서 멈춘다.","tonic":72,"scale":"harmonic","bpm":121,"ticks":6,"pattern":"waltz","color":"velvet","chords":"1451642516451251","melody":[".51.35",".64.16",".752G2","3.1...",".a6.35",".a4.56",".64264","5...G.","1357a5","3.6.a3","4.64a6","7.5.2G","1.3531","2.4642","G257a7","a....."]},
  {"id":"boss-7","name":"침몰한 종탑","rank":"boss","index":7,"floor":null,"theme":"층 보스","number":55,"duration":57.83132530120482,"title":"바다가 삼킨 시각","description":"긴 종소리 사이로 파문이 한 겹씩 퍼지고 끝내 종탑이 저음 속으로 가라앉는다.","tonic":67,"scale":"minor","bpm":83,"ticks":10,"pattern":"chime","color":"velvet","chords":"1637163741654171","melody":["a....5...3","6....3....","7....5...3","4....2....","a..757.5.3","6..535.3.1","7..535.3.2","4..323.2.G","6...4a..6.","5...3a..5.","3...163.1.","2...G52.G.","4....1...F","3....1...E","2....G....","1....E...."]},
  {"id":"boss-8","name":"백야의 망루","rank":"boss","index":8,"floor":null,"theme":"층 보스","number":56,"duration":48,"title":"백야의 눈금","description":"다섯 칸을 도는 빛이 높이를 바꿔 가며 같은 음으로 돌아온다.","tonic":70,"scale":"lydian","bpm":100,"ticks":5,"pattern":"orbit","color":"pearl","chords":"1231231521762351","melody":["5.135","6.245","7.355","a..53","6.425","7.535","a.535","7..25","b4.65","a3.55","742.5","631.5","424.5","535.7","2.7.2","3.1.."]},
  {"id":"boss-9","name":"장막의 거미","rank":"boss","index":9,"floor":null,"theme":"층 보스","number":57,"duration":54.857142857142854,"title":"두 가닥의 장막","description":"높은 선율과 낮은 선율이 번갈아 실을 걸고, 두 가닥이 가까워지며 매듭을 짓는다.","tonic":68,"scale":"minor","bpm":105,"ticks":8,"pattern":"braid","color":"wood","chords":"1645164537642561","melody":["5E.15E.1","6F.16F.1","4F.16F.1","5E.G5E.2","5.1.3E51","6.3.1F63","6.4.1F46","7.5.2G52","7.35.375","7.24.247","6.13.163","6.14.146","6242424.","5G2G525.","3131631.","3.211..."]},
  {"id":"boss-10","name":"달을 낚는 자","rank":"boss","index":10,"floor":null,"theme":"층 보스","number":58,"duration":61.132075471698116,"title":"초승달의 낚싯줄","description":"솟구쳤다 휘어지는 달의 선율을 한 박씩 당기며 팽팽한 낚싯줄을 그린다.","tonic":71,"scale":"dorian","bpm":106,"ticks":9,"pattern":"ripple","color":"crystal","chords":"1471627541236451","melody":["1..2.3.53","4..6.a.65","2..4.7.54","3....1...","3..46a.6.","4..26b.6.","4..247.42","5....G...","6.a.6.45.","5.a.5.32.","4.6.4.21.","3.5.7.53.","1.3.6a..6","4.6.a6..4","2.5.7..52","1.....E.G"]},
  {"id":"boss-11","name":"화산의 정원사","rank":"boss","index":11,"floor":null,"theme":"층 보스","number":59,"duration":54.193548387096776,"title":"잿더미에 심은 불","description":"짧은 두 타격이 균열을 내면 반음 간격으로 맞붙은 불씨가 번진다.","tonic":69,"scale":"phrygian","bpm":124,"ticks":7,"pattern":"pulse","color":"brass","chords":"1241124567124321","melody":["11.2.1.","22.4.3.","44.6.5.","5..32.1","11.2.31","22.4.62","44.6.a6","55.72..","6.56a.6","7.67a.7","a.7a5.3","4.34.62","6.45.64","5.34.53","4.23.42","31.21.E"]},
  {"id":"boss-12","name":"별무덤의 사제","rank":"boss","index":12,"floor":null,"theme":"층 보스","number":60,"duration":50.97345132743364,"title":"별을 묻고 새벽을 열다","description":"하나씩 떨어진 별들이 궤도를 따라 되오르며 새벽의 문을 연다.","tonic":71,"scale":"dorian","bpm":113,"ticks":12,"pattern":"orbit","color":"frost","chords":"1341671243217414","melody":["a....75..3..","7....53..2..","6....41..F..","E.....1.....","3..1.36..5.3","4..2.47..6.4","5..3.5a..7.5","6..4.26.....","4.6.a.6.4..6","3.5.7.5.3..5","2.4.6.4.2..4","1.3.5.3.1..3","G..2..47.5.4","F..1..46.5.4","E..1..35.7.a","6.....4..5.."]}
];

// One note score feeds the in-game player, the listening room and the album master.
function makeBoxScore(s,rate=32000){
 const modes={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],harmonic:[0,2,3,5,7,8,11],dorian:[0,2,3,5,7,9,10],phrygian:[0,1,3,5,7,8,10],lydian:[0,2,4,6,7,9,11],mixolydian:[0,2,4,5,7,9,10]};
 // attack, decay, brilliance, body, resonator length, stereo scatter
 const palette={crystal:[1.8,1.21,1.08,.87,.82,.75],velvet:[4.2,1.20,.48,1.1,1.13,.54],brass:[2,1.35,.87,1.17,1.01,.53],wood:[2.3,.76,.67,1.18,.76,.46],pearl:[3.4,1.03,.79,.98,1.06,.65],frost:[2.7,1.41,.93,.75,1.36,.87]};
 const [attack,sustain,tint,body,resonance,scatter]=palette[s.color],steps=modes[s.scale],beat=30/s.bpm,N=s.ticks;
 const bars=Math.max(16,Math.min(32,Math.round((s.id.startsWith('zone')?50:53)/beat/N/8)*8));
 const length=Math.round(bars*N*beat*rate);
 const l=new Float32Array(length),r=new Float32Array(length);
 const deg=n=>s.tonic+12*Math.floor(n/7)+steps[(n%7+7)%7];
 const part=ch=>ch==='.'?null:('ABCDEFG1234567abcdefg'.indexOf(ch)-7);
 let seed=2399;for(let v of s.id)seed=Math.imul(seed^v.charCodeAt(0),16777619);
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const bank=new Map();
 function sample(midi,role){
  const code=midi*10+role;
  if(bank.has(code))return bank.get(code);
  const freq=440*Math.pow(2,(midi-69)/12),tone=role===0?1:role===1?.68:role===2?.45:.85;
  const tail=Math.min(3.9,Math.max(.76,sustain*2.72*(role===2?.98:role===1?.76:1)*Math.pow(440/freq,.34)));
  const out=new Float32Array(Math.round(rate*tail));
  const tau=2*Math.PI/rate;
  // A steel tooth has a round fundamental, a short inharmonic strike, and a
  // quieter detuned mode transmitted through the resonating wooden bed.
  const modes=[[1,.76*body,1],[1.0014,.17,.92],[2.002,.265*tone*tint,.49],[3.013,.135*tone*tint,.39],[4.016,.054*tone*tint,.26],[5.42,.082*tint*tone,.106],[6.28,.105*tone*tint,.135],[8.94,.033*tone*tint,.09]];
  for(const [ratio,level,hold] of modes){
    const speed=ratio*freq*tau;
    if(speed>2.68)continue;
    const amp=Math.exp(-7/(out.length*hold)),co=2*Math.cos(speed)*amp,b=amp*amp;
    let u=level*Math.sin(speed),v=0;
    const end=Math.min(out.length,Math.ceil(hold*out.length*1.27));
    for(let i=0;i<end;i++){out[i]+=u;const t=u*co-b*v;v=u;u=t}
  }
  const rise=Math.ceil(attack*rate/1000),stop=Math.round(.038*rate);
  let metal=0,state=midi+71*role;
  for(let i=0;i<stop;i++){
    state=Math.imul(16807,state)>>>0;
    metal=metal*.56+(state/4294967296-.5)*.44;
    out[i]=out[i]*Math.min(1,i/rise)+metal*.24*Math.exp(-i/(.0042*rate))*tone;
  }
  for(let i=1;i<=256;i++)out[out.length-i]*=i/256;
  bank.set(code,out);return out;
 }
 function play(t,d,vol,role=0,pan=0,accidental=0){
   let midi=deg(d)+accidental;
   if(midi<40)midi+=12;
   if(midi>89)midi-=12;
   const buf=sample(midi,role),weight=Math.pow(440/(440*2**((midi-69)/12)),.16);
   const swing=['waltz','ripple','current'].includes(s.pattern)&&t%2===1?.046:0;
   const delay=(t+swing)*beat+.007*(random()-.5);
   let head=(Math.round(delay*rate)+length)%length;
   const gain=vol*weight*(.94+.12*random()),p=Math.max(-.85,Math.min(.85,scatter*(pan+(midi-64)*.015)));
   const a=gain*Math.sqrt((1-p)/2),b=gain*Math.sqrt((1+p)/2);
   for(let j=0;j<buf.length;j++){l[head]+=buf[j]*a;r[head]+=buf[j]*b;if(++head===length)head=0}
 }
 // Relative scale steps (0 root, 2 third, 4 fifth, 7 octave). Silence is
 // deliberate, especially in the tolling and held-bass patterns.
 const patterns={
   pendulum:[0,null,4,null,7,null,4,null,9,null,4,null],
   waltz:[0,null,9,4,7,null,0,null,9,4,7,null],
   ripple:[0,4,9,null,7,4,2,null,0,4,9,null],
   chime:[0,null,null,7,null,null,4,null,null,9,null,null],
   pedal:[0,null,7,null,0,null,9,null,0,null,11,null],
   march:[0,null,7,4,0,null,9,null,4,null,7,9],
   pulse:[0,7,null,null,4,7,null,null,0,7,null,9],
   braid:[0,7,4,9,null,4,11,7,0,7,4,9],
   orbit:[0,4,9,11,9,4,0,4,9,11,9,4],
   hush:[0,null,null,null,9,null,null,null,7,null,null,null],
   broken:[0,null,4,9,null,2,null,7,11,null,4,7],
   current:[0,4,null,7,9,null,11,9,null,7,4,null]
 };
 const pat=patterns[s.pattern],rich=s.id.startsWith('boss'),gentle=s.id.startsWith('zone');
 for(let z=0;z<bars;z++){
  const variant=(bars===24&&z>=8&&z<16)||(bars===32&&z>=16);
  const bar=bars===24&&z>=8?z-8:z%16,begin=z*N;
  const root=Number(s.chords[bar])-1,base=root-14;
  const line=s.melody[bar],bPart=bar>=8,cadence=(bar+1)%4===0,final=z===bars-1;
  const phase=z%4,shape=[.95,1,.985,.92][phase]*(bPart?1.05:.95);
  for(let j=0;j<N;j++){
    const tick=begin+j,n=part(line[j]),strong=j===0||j===(N%3===0?3:4);
    const offset=pat[j];
    if(offset!==null&&!(final&&j>N*.5)&&!(cadence&&j===N-1)){
      const degree=s.pattern==='pedal'&&offset===0?-14:base+offset;
      const accent=(strong?.4:.285)*(variant?1.03:.92)*(gentle?.9:1);
      play(tick,degree,accent*shape,offset===0?2:1,offset===0?-.35:.22);
      if(j===0&&(phase===0||rich||variant)&&s.pattern!=='hush')play(tick+.036,base+4,.178*shape,1,.34);
    }
    if(n!==null){
      let lift=variant&&bar<8&&n<0?7:0;
      const v=shape*(strong?.88:.73)*(j===N-1?.88:1);
      // A tiny falling grace note marks the start of selected answered phrases.
      if((variant||rich)&&phase===2&&j===0&&n<=6&&s.pattern!=='hush')play(tick-.31,n+lift+1,.27,3,.27);
      play(tick,n+lift,v,0,0);
      if((variant||bPart&&rich)&&strong&&!final&&n>=1)play(tick+.055,n+lift-7,.225,1,-.33);
      if((s.pattern==='chime'||s.pattern==='hush'||s.pattern==='pendulum')&&j<2&&n<6){
        play(tick+Math.min(N-1,2.5),n,.16,3,.73)
      }
    }
    // A breathing counter-line responds between the teeth of the melody.
    if((variant||bPart)&&!final&&n===null&&j>0&&(j%3===1||j===N-2)&&!cadence){
      const idx=base+[9,11,7,11][(bar+j)%4];play(tick+.03,idx,variant?.253:.183,3,-.44)
    }
    if(variant&&j===0&&phase%2===1&&!final)play(tick+.055,base+11,.177,3,.6);
    if(variant&&j===N-1&&!final&&phase===2&&s.pattern!=='hush')play(tick+.44,base+9,.17,3,.35)
  }
  if(cadence&&(variant||rich)&&!final){
    play(begin+N-1,base+4,.21,1,-.18);
    play(begin+N-.5,base+7,.16,1,.13)
  }
 }
 // Stereo early reflections and four damped cross-fed resonances. Prime
 // the delays from the end of the piece so loop seams have no dry gap.
 const la=new Float32Array(length),ra=new Float32Array(length);
 const delays=[.0413,.0577,.0711,.0973],feedback=gentle?.54:s.color==='brass'?.52:.49;
 for(let k=0;k<4;k++){
   const D=Math.round(rate*delays[k]*resonance),buf=new Float32Array(D);
   let cursor=0,f=0;
   for(let i=-Math.round(rate*1.5);i<length;i++){
     const j=i<0?i+length:i;
     f=.53*f+.47*buf[cursor];
     buf[cursor]=(k%2?l[j]:r[j])*.88+(k%2?r[j]:l[j])*.12+f*feedback;
     if(i>=0){la[i]+=f*(k%2?.145:.05);ra[i]+=f*(k%2?.05:.145)}
     if(++cursor===D)cursor=0
   }
 }
 let power=0;
 for(let i=0;i<length;i++){l[i]+=la[i];r[i]+=ra[i];power+=l[i]**2+r[i]**2}
 const gain=(gentle?.115:.126)/Math.sqrt(power/(2*length));
 for(let i=0;i<length;i++){
   const a=l[i]*gain,b=r[i]*gain;
   l[i]=a/Math.sqrt(1+1.35*a*a);r[i]=b/Math.sqrt(1+1.35*b*b)
 }
 return {l,r,rate,bars}
}

class ThornMusicBox {
 constructor(remember=true){
  this.volume=.28;this.cache=new Map();this.saved=new Map();this.track=null;this.remember=remember;
  this.wanted=false;this.voice=null;this.offset=0;this.pending=null;this.error=false;
  this.master=null;this.tail=null;this.timer=null;this.fadeSeconds=.5
 }
 static trackFor(floor,room){
  if(room&&!room.clear&&['mini','mid','boss'].includes(room.type)){
   const boss=room.bossIdentity,idx=boss?.row??boss?.review?.index??boss?.index;
   return room.type+'-'+(idx>=0&&idx<13?idx:10+floor)
  }
  return 'zone-'+(floor||0)+'-'+(room?.gardenIndex??0)
 }
 at(v){return (v.startOffset+v.source.context.currentTime-v.started)%v.buffer.duration}
 get position(){
  return this.voice?.key===this.track?this.at(this.voice):this.offset
 }
 setVolume(n){
  if(!Number.isFinite(n))return;
  this.volume=Math.min(1,Math.max(0,n/100));
  if(this.master){
   const m=this.master.gain,now=this.master.context.currentTime;
   m.cancelScheduledValues(now);m.setTargetAtTime(this.volume,now,.018)
  }
 }
 cancel(){
  clearTimeout(this.timer);this.timer=null;
  if(!this.pending)return;
  this.pending.dispose();this.pending=null
 }
 rememberZone(v){
  if(this.remember&&v?.key.startsWith('zone-'))this.saved.set(v.key,this.at(v))
 }
 quiet(v){
  const now=v.source.context.currentTime,p=v.gain.gain,amp=p.value;
  if(typeof p.cancelAndHoldAtTime==='function')p.cancelAndHoldAtTime(now);
  else{p.cancelScheduledValues(now);p.setValueAtTime(amp,now)}
  p.linearRampToValueAtTime(0,now+.04);
  try{v.source.stop(now+.041)}catch{}
 }
 stop(){
  this.cancel();
  if(this.tail){this.quiet(this.tail);this.tail=null}
  if(!this.voice)return;
  this.offset=this.position;this.rememberZone(this.voice);
  this.quiet(this.voice);this.voice=null
 }
 reset(){this.stop();this.track=null;this.saved.clear();this.wanted=false;this.offset=0}
 seek(t){
  const ctx=this.voice?.source.context,key=this.track,was=this.wanted;
  this.stop();this.offset=Math.max(0,t);
  if(ctx&&was)this.sync(ctx,true,key)
 }
 render(context,key){
  const s=FlorabyssTracks.find(a=>a.id===key);
  if(!s){this.error=true;return}
  let worker,url,timer;
  const job={dispose:()=>{clearTimeout(timer);worker?.terminate();worker=null;if(url)URL.revokeObjectURL(url);url=null}};
  this.pending=job;
  const accept=({l,r,rate})=>{
   if(this.pending!==job)return;
   this.cancel();
   try{
    const b=context.createBuffer(2,l.length,rate);
    b.getChannelData(0).set(l);b.getChannelData(1).set(r);
    this.cache.set(key,b);
    while(this.cache.size>2)this.cache.delete(this.cache.keys().next().value);
    if(this.wanted&&this.track===key)this.sync(context,true,key)
   }catch(e){this.error=true;console.error(e)}
  };
  const fallback=()=>{
   if(this.pending!==job)return;
   job.dispose();
   timer=setTimeout(()=>{if(this.pending!==job)return;
    try{accept(makeBoxScore(s))}catch(e){this.cancel();this.error=true;console.error(e)}
   },0)
  };
  try{
   const source=makeBoxScore.toString()+';self.onmessage=e=>{const {l,r,rate}=makeBoxScore(e.data);self.postMessage({l,r,rate},[l.buffer,r.buffer])}';
   url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));worker=new Worker(url);
   worker.onmessage=e=>accept(e.data);worker.onerror=e=>{e.preventDefault();fallback()};worker.postMessage(s)
  }catch{fallback()}
 }
 // Both sources share exactly the same audio-clock interval. The common volume
 // control is downstream, so moving its slider preserves the two envelopes.
 fade(v,now,incoming){
  const param=v.gain.gain,steps=32;
  param.cancelScheduledValues(now);param.setValueAtTime(incoming?0:1,now);
  for(let i=1;i<=steps;i++){
    const u=i/steps;
    param.linearRampToValueAtTime(Math.sin((incoming?u:1-u)*Math.PI/2),now+this.fadeSeconds*u)
  }
 }
 sync(context,wanted,key='zone-0-0'){
  this.wanted=!!wanted;this.error=false;
  if(key!==this.track){
   this.cancel();
   this.track=key;this.offset=this.saved.get(key)||0
  }
  if(!wanted||context?.state!=='running'){this.stop();return}
  if(this.pending||this.timer||this.voice?.key===key)return;
  const buffer=this.cache.get(key);
  // Keep the old loop playing while the worker renders the next one.
  if(!buffer){this.render(context,key);return}
  const old=this.voice;
  if(old&&context.currentTime<old.started+this.fadeSeconds){
    // Rapid skips only queue the most recent request. Never stack three loops.
    const ms=Math.ceil(1000*(old.started+this.fadeSeconds-context.currentTime));
    this.timer=setTimeout(()=>{
      this.timer=null;
      if(this.wanted&&this.track===key)this.sync(context,true,key)
    },ms+2);
    return
  }
  if(!this.master){
   this.master=context.createGain();this.master.gain.value=this.volume;this.master.connect(context.destination)
  }
  this.cache.delete(key);this.cache.set(key,buffer);
  const source=context.createBufferSource(),gain=context.createGain();
  source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(this.master);
  const now=context.currentTime;
  this.offset=this.offset%buffer.duration;
  const v={source,gain,started:now,startOffset:this.offset,buffer,key};
  source.onended=()=>{if(this.tail===v)this.tail=null;source.disconnect();gain.disconnect()};
  if(old){
   this.rememberZone(old);this.fade(old,now,false);this.tail=old;
   old.source.stop(now+this.fadeSeconds)
  }
  this.fade(v,now,true);source.start(now,this.offset);this.voice=v
 }
}

if(typeof module!=='undefined')module.exports=ThornMusicBox;
