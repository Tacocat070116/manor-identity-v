"""Bind published competition aliases to the reviewed character slots.

Run without arguments to rebuild from the frozen, minimal source observations.
--raw-dir takes the verified SQLite snapshots and public MatchLog result pages.
Neither aliases nor differences in capitalization establish a person's identity.
"""
import argparse
from collections import Counter
import gzip
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
import sqlite3

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
BASE = ROOT / 'research/refresh/2026-12-27/tournament'
SOURCE = ROOT / 'research/refresh/2026-12-28/tournament'
ARCHIVE = SOURCE / 'player-observations.json.gz'
OUTPUT = DIST / 'tournament-players.json'


def load(path):
    raw = path.read_bytes()
    return json.loads(gzip.decompress(raw) if path.suffix == '.gz' else raw)


def save(path, value):
    raw = (json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
    path.write_bytes(gzip.compress(raw, mtime=0) if path.suffix == '.gz' else raw)


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def clean(label):
    return re.sub(r'[「」『』“”"\s]', '', label or '')


def read_matchlog(path, match, wanted):
    """Even on revised pages re-check the date, set, side, map, picks and score."""
    body = path.read_text().replace('<!-- -->', '')
    assert '"startDate":"' + match['date'] + '"' in body
    sections = body.split('<article class="match-round">')[1:]
    records = []
    for r in match['rounds']:
        if r['id'] not in wanted:
            continue
        ix = int(r['id'].split('-')[1]) - 1
        section = sections[ix].split('</article>')[0]
        def first(pattern):
            item = re.search(pattern, section)
            return unescape(item[1]) if item else None
        label = first(r'class="match-round-set">([^<]+)')
        map_name = first(r'class="match-round-map"><a [^>]+>([^<]+)')
        hunter = first(r'class="match-hunter-chara" [^>]+>([^<]+)')
        scores = re.findall(r'class="match-big-stat">(\d+)<', section)
        sv = [unescape(s) for s in re.findall(r'class="match-chara-cell-text"><a [^>]+>([^<]+)', section)]
        if (label != r['set'] or map_name != r['map'] or hunter != r['hunter']
                or sv != [p['name'] for p in r['survivors']]
                or scores != [str(r['hunterScore']), str(r['survivorScore'])]):
            continue
        h = first(r'class="match-hunter-player" [^>]+>([^<]+)')
        names = [unescape(s) for s in re.findall(r'class="match-player-cell"><a [^>]+>([^<]+)', section)]
        if h and len(names) == 4:
            records.append([wanted[r['id']], [hunter, *sv], [h, *names]])
    return records


def snapshot(raw_dir, sources, bw, ml):
    # Every BWIKI item includes the original source URL, match ID, set and side.
    data = []
    for source in sources:
        if source['id'] == 'match-log':
            continue
        file = raw_dir / (source['id'] + '.db')
        assert digest(file) == source['sha256']
        con = sqlite3.connect(file.resolve().as_uri() + '?mode=ro', uri=True)
        con.execute('PRAGMA trusted_schema=OFF')
        con.row_factory = sqlite3.Row
        for r in con.execute('SELECT * FROM records ORDER BY tournament,match_id,match_num,half'):
            key = tuple(r[k] for k in ['tournament', 'match_id', 'match_num', 'half'])
            obs = bw.get(key)
            if obs and obs['source'] == source['url']:
                slots = ['h', 'p1', 'p2', 'p3', 'p4']
                data.append([obs['coreIndex'], [r[x+'_role'] for x in slots], [r[x+'_id'] for x in slots]])
        con.close()
    assert len(data) == len(bw)
    used = {r[0] for r in data}
    wanted = {r['id']:r['coreIndex'] for r in ml.values() if r['coreIndex'] not in used}
    matches = {}
    for file in [BASE.parent/'match-log.json.gz', SOURCE/'match-log.json.gz']:
        for match in load(file)['matches']:
            if any(r['id'] in wanted for r in match['rounds']):
                matches[match['id']] = match
    pages = []
    for mid, match in sorted(matches.items()):
        file = raw_dir / 'matches' / ('matches-'+str(mid))
        rows = read_matchlog(file, match, wanted)
        pages.append(dict(url=match['url'], sha256=digest(file), rows=len(rows)))
        data.extend(rows)
    save(ARCHIVE, dict(observations=sorted(data), pages=pages))


def build(raw_dir):
    sources, bw, ml = [], {}, {}
    for folder in (BASE, SOURCE):
        src = load(folder/'normalized-observations.json.gz')
        sources.extend(src['sources'])
        for r in src['observations']['bwiki']:
            if 'coreIndex' in r:
                bw[tuple(r['identity'])] = r
        for r in src['observations']['match-log']:
            if 'coreIndex' in r:
                ml[r['id']] = r
    if raw_dir:
        snapshot(raw_dir, sources, bw, ml)
    archived = load(ARCHIVE)
    evidence = {r['coreIndex']:r for r in [*ml.values(), *bw.values()]}
    core = load(DIST/'matches.json')
    series = load(DIST/'tournament-series.json')
    aliases = {clean(n):cid for cid,c in load(ROOT/'research/search/characters.json')['characters'].items()
               for n in [c['name']] + c['aliases']}
    for item in load(ROOT/'research/ranked/character-map-cn.json'):
        aliases[clean(item['originalName'])] = item['characterId']
    aliases.update({'心兽':'c11', '神童':'c60', '邦邦':aliases['26号守卫'],
                    '守墓人·':aliases['守墓人'], '啦啦队员':aliases['拉拉队员']})
    teams = {}
    for a, b, _, sets in series['series']:
        for _, x, y, hunter in sets:
            teams[x] = ([a,b][hunter], [a,b][1-hunter])
            teams[y] = teams[x][::-1]
    names = {}
    rows = [None]*len(core)
    seen = set()
    counts = Counter()
    omitted = Counter()
    for i, characters, labels in archived['observations']:
        assert i not in seen and len(characters) == len(labels) == 5
        seen.add(i)
        obs = evidence[i]
        row = core[i]
        expected = obs['row']
        assert row[:3] == expected[:3] and set(row[3]) == set(expected[3]) and row[4:] == expected[4:]
        provider = 'bwiki' if 'identity' in obs else 'matchLog'
        roles = [aliases.get(clean(label)) for label in characters]
        banned_values = ('', '-', '空', '0', '资料缺失', '弃赛', '求生者缺赛')
        slots = []
        for j,cid in enumerate([row[2],*row[3]]):
            # Survivors' displayed pick order can differ from the four
            # individual performance columns. A missing role is not inferred.
            if roles.count(cid) != 1 or (roles.index(cid) == 0) != (j == 0):
                omitted['unmatchedRole'] += 1
                slots.append(None)
                continue
            value = (labels[roles.index(cid)] or '').strip()
            if provider == 'matchLog' and i in teams:
                value = value.removeprefix(teams[i][int(j>0)] + '_')
            if value in banned_values:
                omitted['unspecifiedAlias'] += 1
                slots.append(None)
            else:
                slots.append(value)
        # Avoid joining two occupied slots on an ambiguous nickname.
        duplicates = {s for s in slots if s and slots.count(s)>1}
        if duplicates:
            omitted['duplicateAlias'] += sum(s in duplicates for s in slots)
            slots = [s if s not in duplicates else None for s in slots]
        if not any(slots):
            continue
        rows[i] = [names.setdefault(s,len(names)) if s else None for s in slots]
        counts[provider] += 1
    save(OUTPUT, dict(schema=1,names=list(names),rows=rows))
    coverage = dict(checkedAt='2026-12-28', aliases=len(names), rows=sum(counts.values()),
                    completeRows=sum(bool(r) and None not in r for r in rows),
                    hunterSlots=sum(bool(r) and r[0] is not None for r in rows),
                    survivorSlots=sum(v is not None for r in rows if r for v in r[1:]),
                    sources=counts, matchLogPages=archived['pages'], omitted=omitted,
                    noLinkedSource=len(core)-len(seen),
                    inputs={str(p.relative_to(ROOT)):digest(p) for p in (
                        BASE/'normalized-observations.json.gz', SOURCE/'normalized-observations.json.gz',
                        ARCHIVE, DIST/'matches.json', DIST/'tournament-series.json')},
                    outputSha256=digest(OUTPUT),
                    note='공개 대회 닉네임의 표기를 기준으로 집계합니다. 동명이인과 닉네임 변경을 구분할 수 없습니다. 팀명과 연결된 MatchLog 접두사만 제거하며 원문 대소문자를 유지합니다.')
    (SOURCE/'player-coverage.json').write_text(json.dumps(coverage,ensure_ascii=False,indent=2)+'\n')
    print({key:value for key,value in coverage.items() if key not in ('inputs','matchLogPages')})


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raw-dir', type=Path)
    build(parser.parse_args().raw_dir)
