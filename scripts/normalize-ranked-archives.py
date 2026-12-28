"""Import the 2026-12-28 win-rate snapshots and check all overlaps before writing.

Run against the dated Homeworkkun data directory containing manifest.json and
S36–38, S41–43, S45–46 .db files. Only the winrate documents are read. No raw
databases are shipped. To reproduce the site use build-ranked.py (offline).
"""
import argparse
from collections import Counter, defaultdict
from datetime import date
from decimal import Decimal
import gzip
from hashlib import sha256
import json
from pathlib import Path
import sqlite3
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
DATE = '2026-12-28'
OUT = ROOT / 'research/refresh' / DATE / 'ranked'
BASE = 'https://website.homeworkkun.top/' + quote('胜率数据') + '/'
SEASONS = (36, 37, 38, 41, 42, 43, 45, 46)  # S44 cumulative source warning still active
FIELDS = ('pick', 'win', 'draw', 'loss', 'ban')
TIERS = {-127: 'all', 8: 'peak7', **{i: str(i) for i in range(1, 8)}}
KINDS = {'season': ('season-cumulative', '시즌 누적', 30),
         'global': ('season-cumulative', '시즌 누적', 30),
         'day': ('daily', '일별', 10), 'week': ('weekly', '주간', 20)}


def load(p):
    raw = p.read_bytes()
    return json.loads(gzip.decompress(raw) if p.suffix == '.gz' else raw)


def save(p, obj):
    archived = p.suffix == '.gz'
    raw = (json.dumps(obj, ensure_ascii=False, separators=(',', ':') if archived else None,
                      indent=None if archived else 2) + '\n').encode()
    p.write_bytes(gzip.compress(raw, mtime=0) if archived else raw)


def digest(p):
    return sha256(p.read_bytes()).hexdigest()


def baseline():
    # Recreate the previously reviewed observations from immutable input snapshots.
    config = load(ROOT / 'research/ranked/refreshes.json')
    roster = {c['id']: c for c in load(ROOT / 'dist/data.json')['characters']}
    names = {entry['originalName']: entry['characterId']
             for entry in load(ROOT / 'research/ranked/character-map-cn.json')}
    data = load(ROOT / 'research/ranked/normalized-inputs.json.gz')
    datasets = {d['id']: d for d in data['cn']['datasets']}
    for spec in config['ranked']:
        path = ROOT / spec['path']
        if path.parent == OUT:
            break
        for d in load(path)['datasets']:
            datasets[d['id']] = d
            if d['server'] == 'cn':
                for row in d['rows']:
                    if 'nameOriginal' in row:
                        names[row['nameOriginal']] = row['characterId']
    checked = {}
    for d in datasets.values():
        if d.get('sameObservationAs') or d.get('status') in config['excludedStatuses']:
            continue
        if int(str(d['season']).removeprefix('S')) not in SEASONS or not d.get('periodEnd'):
            continue
        if d['server'] == 'cn' and int(str(d['season']).removeprefix('S')) < 41:
            continue
        assert d['server'] in ('cn', 'asia')
        key = (d['server'], int(str(d['season']).removeprefix('S')), d['periodStart'], d['periodEnd'], str(d['tier']))
        assert key not in checked
        checked[key] = d
    return roster, names, checked


def values(rows):
    return {r['characterId']: tuple(r[f] for f in FIELDS) for r in rows}


def normalize(row, roster, names):
    cid = names[row['name']]
    side = {1: '감시자', 2: '생존자'}[row['camp_id']]
    assert roster[cid]['side'] == side
    result = dict(characterId=cid, side=side)
    rates = [100 * Decimal(str(row[col])) for col in ('use_rate', 'win_rate', 'ping_rate', 'ban_rate')]
    rates.insert(3, Decimal(100) - rates[1] - rates[2])
    assert all(v.is_finite() and 0 <= v <= 100 for v in rates)
    result.update(zip(FIELDS, map(float, rates)))
    return result


def extract(directory, season, manifest, roster, names, checked, report):
    key = 'S' + str(season)
    archive = manifest['archives'][key]
    file = directory / (key + '.db')
    assert file.name == archive['path'] and file.stat().st_size == archive['bytes']
    assert digest(file) == archive['sha256']
    global_archive = season < 40
    server = 'naeu' if global_archive else 'cn'
    source_id = f'{server}-homework-20261228'
    source = dict(id=source_id,
                  name='作业君 · ' + ('북미·유럽 S36~S38 보관본' if global_archive else '중국 랭킹전 공개 보관본'),
                  url=BASE + ('form_global' if global_archive else 'form'),
                  origin='作业君 공개 랭킹전 승률 자료',
                  notes=('원문에서 북미·유럽으로 명시한 전체 랭크와 최고 7티어 자료입니다. 시즌 번호와 기간은 원문 행을 따릅니다.'
                         if global_archive else '중국 공식 미니프로그램 통계의 공개 전사본입니다. 누적·일별·주간 비율은 서로 합산하지 않습니다.'))
    raw = dict(sourceId=source_id, url=BASE + 'data/' + file.name, format='sqlite', bytes=archive['bytes'],
               sha256=archive['sha256'], rawPublication='local-only', checkedAt=DATE, family='winrate', documents=[])
    group = dict(schemaVersion=1, collectedAt=DATE, sources=[source], datasets=[], rawSources=[raw])
    stats = Counter()
    seen = set()
    conn = sqlite3.connect(file.resolve().as_uri() + '?mode=ro', uri=True)
    conn.execute('PRAGMA trusted_schema=OFF')
    conn.row_factory = sqlite3.Row
    try:
        docs = conn.execute("""SELECT * FROM documents WHERE family='winrate'
            AND (grain='global')=? ORDER BY path""", (global_archive,)).fetchall()
        assert docs
        for doc in docs:
            grain = doc['grain']
            kind, label, priority = KINDS[grain]
            payload = json.loads(doc['envelope'])
            assert payload['success'] is True and payload['code'] == 200
            shard = manifest['shards'][doc['path']]
            assert shard['family'] == 'winrate' and shard['grain'] == grain
            assert shard['content_sha256'] == doc['content_sha256']
            assert shard['season'] == doc['season'] == season
            start, end = doc['period_start'], doc['period_end']
            assert date.fromisoformat(start) <= date.fromisoformat(end) <= date.fromisoformat(DATE)
            if grain == 'day':
                assert start == end
            buckets = defaultdict(list)
            rows = conn.execute("""SELECT grain, area, start_date, end_date, season, part, name, camp_id,
                use_rate, win_rate, ping_rate, ban_rate FROM winrate_fact WHERE path=? ORDER BY ord""",
                                (doc['path'],)).fetchall()
            assert len(rows) == doc['row_count']
            for row in rows:
                assert int(row['season']) == season and row['grain'] == grain
                assert (start, end) == (row['start_date'], row['end_date'])
                if global_archive:
                    assert row['area'] in ('asia', 'naeu') and row['part'] in (-127, 8)
                else:
                    assert row['area'] is None
                area = row['area'] or 'cn'
                tier = TIERS[row['part']]
                buckets[(area, season, start, end, tier)].append(normalize(row, roster, names))
            raw['documents'].append(dict(path=doc['path'], contentSha256=doc['content_sha256'],
                                         rowCount=len(rows), periodKind=kind))
            for cohort, rates in sorted(buckets.items()):
                assert len(values(rates)) == len(rates)
                if cohort in checked:
                    old = checked[cohort]
                    assert values(rates) == values(old['rows']), ('Source mismatch', cohort)
                    stats['unchanged' if old['periodKind'] == kind else 'equivalentPeriod'] += 1
                    stats['overlappingRows'] += len(rates)
                    continue
                area, _, _, _, tier = cohort
                assert cohort not in seen and area == server
                seen.add(cohort)
                sid = f'{area}-s{season}-{start.replace("-", "")}-{end.replace("-", "")}-{tier}'
                doc_url = BASE + 'data/' + quote(shard['path'])
                sides = sorted({r['side'] for r in rates})
                dataset = dict(id=sid, sourceId=source_id, sourceIds=[source_id], server=area,
                               season=season, tier=tier, asOf=end, periodStart=start, periodEnd=end,
                               periodKind=kind, timeLabel=f'S{season} · {label} · {start}~{end}',
                               sourceUrl=doc_url, sourceCollectedAt=DATE, sampleSize=None,
                               pickBasis='source-reported-share' if global_archive else 'selection-share',
                               banBasis='source-reported-share' if global_archive else 'ban-selection-share',
                               priority=priority, availableSides=sides,
                               missingSourceCharacters=sorted(set(roster) - set(values(rates))),
                               derivedMetrics=['loss'], rows=sorted(rates, key=lambda r: r['characterId']))
                group['datasets'].append(dataset)
                stats[kind] += 1
                stats['addedRows'] += len(rates)
                if len(sides) == 1:
                    stats['oneSideOnly'] += 1
    finally:
        conn.close()
    raw['rowCount'] = sum(doc['rowCount'] for doc in raw['documents'])
    assert raw['rowCount'] == stats['addedRows'] + stats['overlappingRows']
    report['seasons'][f'{server}-{key}'] = dict(stats, documents=len(docs), newDatasets=len(seen))
    group['meta'] = dict(complete=True, datasetCount=len(seen), rowCount=stats['addedRows'])
    return group


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raw-dir', type=Path, required=True)
    directory = parser.parse_args().raw_dir
    manifest = load(directory / 'manifest.json')
    assert manifest['generated_at'].startswith(DATE)
    roster, names, checked = baseline()
    report = dict(checkedAt=DATE, url=BASE + 'data/manifest.json', generatedAt=manifest['generated_at'],
                  sha256=digest(directory / 'manifest.json'), seasons={},
                  notes=['동일 서버·시즌·기간·랭크의 기존 자료는 캐릭터와 다섯 비율이 모두 일치할 때만 중복으로 확인했습니다.',
                         '원문의 승률·무승부율·선택 비중·밴 비중을 백분율로 바꾸고 패배율은 100에서 승률과 무승부율을 뺐습니다.',
                         '북미·유럽은 원문 area=naeu만 반영하고 같은 표의 area=asia는 기존 기록과 대조만 했습니다.',
                         '중국 S44 누적 자료는 출처의 오류 경고로 제외했습니다. 미기재 수치를 채우거나 경기 수를 추정하지 않습니다.'])
    OUT.mkdir(parents=True, exist_ok=True)
    for season in SEASONS:
        group = extract(directory, season, manifest, roster, names, checked, report)
        filename = group['datasets'][0]['server'] + f'-s{season}.json.gz'
        save(OUT / filename, group)
        print(filename, group['meta'], flush=True)
    save(OUT / 'coverage.json', report)


if __name__ == '__main__':
    main()
