"""Rebuild the match, set and draft index. Use --raw-dir for an audited source import.

The input archive contains team/scoreboard and ban fields only. The reviewed
half-game index in normalized-observations is the sole join to public picks.
Never combine games on date, map, row order or a guessed team name.
"""
import argparse
from collections import Counter, defaultdict
import gzip
from hashlib import sha256
import html
import json
from pathlib import Path
import re
import sqlite3

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
BASE = ROOT / 'research/refresh/2026-12-27/tournament'
SOURCE = ROOT / 'research/refresh/2026-12-28/tournament'
ARCHIVE = SOURCE / 'series-input.json.gz'
POINTS = [(5, 0), (3, 1), (2, 2), (1, 3), (0, 5)]  # hunter, survivor


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def load(path):
    raw = path.read_bytes()
    return json.loads(gzip.decompress(raw) if path.suffix == '.gz' else raw)


def save(path, value):
    raw = (json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
    path.write_bytes(gzip.compress(raw, mtime=0) if path.suffix == '.gz' else raw)


def team_key(name):
    return name.strip().casefold()


def clean(name):
    return re.sub('[「」『』“”"\\s]', '', name or '')


def import_snapshot(raw_dir, sources, match_log, prior):
    # Do not redistribute raw pages or databases. Capture only the columns used below.
    bw = []
    scope = load(SOURCE / 'scope.json')
    for source in sources:
        if source['id'] == 'match-log':
            continue
        file = raw_dir / (source['id'] + '.db')
        assert digest(file) == source['sha256'], file
        con = sqlite3.connect(file.resolve().as_uri() + '?mode=ro', uri=True)
        con.row_factory = sqlite3.Row
        con.execute('PRAGMA trusted_schema=OFF')
        games = {}
        masks = {}
        for r in con.execute('SELECT * FROM matches_meta ORDER BY tournament,seq,match_id'):
            key = (r['tournament'], r['match_id'])
            teams = [r['home_team'], r['away_team']]
            winner = [team_key(t) for t in teams].index(team_key(r['winner']))
            games[key] = [*key, teams, winner, []]
            masks[key] = r['disabled_rounds'].split(','), r['disabled_halves'].split(',')
        for r in con.execute('SELECT * FROM records ORDER BY tournament,match_id,match_num,half'):
            key = (r['tournament'], r['match_id'])
            label, half = r['match_num'], r['half']
            disabled, halves = masks[key]
            if label in disabled or label+'_'+half in halves:
                continue
            teams = list(map(team_key, games[key][2]))
            sides = [team_key(r[k]) for k in ('hunter_team', 'survivor_team')]
            hunter = teams.index(sides[0]) if sorted(sides) == sorted(teams) else None
            hb = [r[f'h_ban1_{i}'] for i in range(1, 4)]
            gs = [r[f'gban_p{i}_{j}'] for i in range(1, 5) for j in range(1, 5)]
            gh = [r[f'gban_h{i}'] for i in range(1, 5)]
            def present(items):
                return [v for v in items if clean(v) not in ('', '-', '空', '0')]
            games[key][4].append([label, half, hunter, present(hb), present(gs), present(gh)])
        # Only replace headers for fixtures whose reviewed rows changed.
        for key in dict.fromkeys(tuple(x[:2]) for x in scope['bwiki'][source['id']]):
            bw.append(games[key])
        con.close()

    headers = {}
    for match in match_log['matches']:
        if not match['rounds']:
            continue
        if str(match['id']) in prior['matchLog']:
            continue
        file = raw_dir / 'matches' / ('matches-' + str(match['id']))
        assert digest(file) == match['sha256'], file
        body = file.read_text().split('class="match-body"')[0]
        rows = re.findall(r'<th scope="row">([^<]+)</th>(.*?)</tr>', body, re.S)
        assert len(rows) == 2, file
        teams = [html.unescape(name) for name, _ in rows]
        states = re.findall(r'<div class="match-team(?: ([^"]*))?">', body)
        assert len(states) == 2
        winner = states.index('is-winner') if states.count('is-winner') == 1 else None
        sides = {}
        for team, (_, line) in enumerate(rows):
            for side, number, half, score in re.findall(
                r'<td class="is-(hunter|survivor)[^"]*" title="Set (\d+) (前半|後半) / [^"]+">(\d+)</td>', line
            ):
                k = 'SET '+number+' · '+half
                sides.setdefault(k, {})[side] = [team, int(score)]
        headers[str(match['id'])] = [teams, winner, sides]
    save(ARCHIVE, dict(bwiki=bw, matchLog=headers))


def build(raw_dir):
    source = load(SOURCE / 'normalized-observations.json.gz')
    match_log = load(SOURCE / 'match-log.json.gz')
    prior = load(BASE / 'series-input.json.gz')
    if raw_dir:
        import_snapshot(raw_dir, source['sources'], match_log, prior)
    snap = load(ARCHIVE)
    # Preserve earlier match IDs and join the new scoreboards by provider
    # keys. Round 436-2 was withheld previously, so its header already exists.
    old = load(BASE / 'normalized-observations.json.gz')
    for key, records in source['observations'].items():
        records[:0] = old['observations'][key]
    combined = {tuple(g[:2]):g for g in prior['bwiki']}
    for g in snap['bwiki']:
        key = tuple(g[:2])
        if key in combined:
            assert combined[key] == g, key
        combined[key] = g
    snap['bwiki'] = list(combined.values())
    snap['matchLog'] = {**prior['matchLog'], **snap['matchLog']}
    prior_log = load(BASE.parent / 'match-log.json.gz')
    logs = {m['id']:m for m in prior_log['matches']}
    for m in match_log['matches']:
        if m['id'] in logs and logs[m['id']]['rounds']:
            assert m['sha256'] == logs[m['id']]['sha256']
            assert all(x in logs[m['id']]['rounds'] for x in m['rounds'])
        else:
            logs[m['id']] = m
    match_log['matches'] = list(logs.values())
    matches = load(DIST / 'matches.json')
    roster = {c['id']: c['side'] for c in load(DIST / 'data.json')['characters']}
    names = {clean(n): cid for cid, c in load(ROOT / 'research/search/characters.json')['characters'].items()
             for n in [c['name']] + c['aliases']}
    for item in load(ROOT / 'research/ranked/character-map-cn.json'):
        names[clean(item['originalName'])] = item['characterId']
    names.update({'心兽': 'c11', '神童': 'c60', '邦邦': names['26号守卫'], '守墓人·': names['守墓人'], '啦啦队员': names['拉拉队员']})
    issues = Counter()

    def ids(values, side):
        result = [names[clean(v)] for v in values]
        if not all(roster.get(x) == side for x in result) or len(set(result)) != len(result):
            issues['invalidBanList'] += 1
            return None
        return result

    # Published bans are a multiset: independent games can use identical drafts.
    def ban_key(b):
        return b[0], b[1], b[2], tuple(sorted(b[3])), b[4]

    bank = Counter(map(ban_key, load(DIST / 'bans-observed.json')))
    obs = source['observations']
    bw = {tuple(i['identity']): i for i in obs['bwiki'] if 'coreIndex' in i}
    ml = {i['id']: i for i in obs['match-log'] if 'coreIndex' in i}
    survivor = {}
    for group in (ml, bw):
        for item in group.values():
            i = item['coreIndex']
            if i in survivor or 'observed' not in item:
                continue
            key = ban_key(item['observed'])
            if bank[key] > 0:
                bank[key] -= 1
                survivor[i] = item['observed'][3]
    # A few older drafts do not have provider ids. Only attach a remaining
    # observation when both the eligible half and remaining draft are unique.
    by_key = defaultdict(list)
    for i, row in enumerate(matches):
        if i not in survivor:
            by_key[row[0], row[1], row[2], row[4]].append(i)
    unused = Counter((a, b, c, t) for (a, b, c, _, t) in bank.elements())
    for (a, b, c, picks, t), count in bank.items():
        k = a, b, c, t
        if count == 1 and unused[k] == 1 and len(by_key[k]) == 1:
            i = by_key[k][0]
            if not set(picks).intersection(matches[i][3]):
                survivor[i] = list(picks)
                issues['uniquelyLinkedArchivedDrafts'] += 1
    issues['unlinkedSurvivorBans'] = sum(bank.values()) - issues['uniquelyLinkedArchivedDrafts']
    # Team and ban evidence keyed by actual recorded half, including orphaned halves.
    hb = {}
    conflicts = set()
    global_bans = {}
    owners = {}
    games = {}

    def observe_ban(i, items, first):
        value = ids(items, '감시자') if items else ([] if first else None)
        if value is None or i in conflicts:
            return
        if matches[i][2] in value:
            issues['hunterBanOverlapsPick'] += 1
            return
        if i in hb and set(hb[i]) != set(value):
            conflicts.add(i)
            hb.pop(i)
            issues['conflictingHunterBans'] += 1
        else:
            hb[i] = value

    def game(ref, teams, winner):
        return dict(ref=ref, teams=teams, winner=winner, slots={}, dispute=False)

    def slot(g, position, ix, hunter):
        if ix is None or hunter is None:
            g['slots'].setdefault(position, None)
            return
        previous = g['slots'].get(position)
        if previous is not None and previous != (ix, hunter):
            g['dispute'] = True
            g['slots'][position] = None
            issues['ambiguousSlots'] += 1
            return
        g['slots'][position] = (ix, hunter)

    for event, mid, teams, winner, records in snap['bwiki']:
        g = game([event, mid], teams, winner)
        key = (event, mid)
        games[key] = g
        for label, half, hunter, bans, gs, gh in records:
            position = (label, int(half == '下'))
            item = bw.get((event, mid, label, half))
            i = item and item['coreIndex']
            slot(g, position, i, hunter)
            if i is not None:
                observe_ban(i, bans, label == 'BO1')
                if gs or gh:
                    global_bans[i] = [ids(gs, '생존자'), ids(gh, '감시자')]
                assert i not in owners
                owners[i] = key, position, hunter

    # Merge providers via common, already reconciled core ids, never by match dates.
    for match in match_log['matches']:
        if not match['rounds']:
            continue
        mid = str(match['id'])
        teams, winner, line = snap['matchLog'][mid]
        records = []
        anchors, permutations, labels = set(), set(), {}
        for r in match['rounds']:
            number, half = re.fullmatch(r'SET (\d+) · (前半|後半)', r['set']).groups()
            label = 'BO'+number
            position = label, int(half == '後半')
            item = ml.get(r['id'])
            i = item and item['coreIndex']
            hunter = None
            if i is not None:
                raw = line.get(r['set'], {})
                h, s = raw.get('hunter'), raw.get('survivor')
                if h and s and h[0] != s[0] and (h[1], s[1]) == POINTS[matches[i][6]]:
                    hunter = h[0]
                else:
                    issues['unverifiedLineScore'] += 1
                bans = [n for b in r['bans'] if b['label'] == 'HUNTER BAN' for n in b['characters']]
                observe_ban(i, bans, number == '1')
                if i in owners:
                    parent, pos, other = owners[i]
                    anchors.add(parent)
                    if other is not None and hunter is not None:
                        permutations.add(other ^ hunter)
                    if pos[1] == position[1]:
                        labels[label] = pos[0]
            records.append((position, i, hunter))
        if not anchors:
            g = game([mid], teams, winner)
            games[mid] = g
            for pos, i, hunter in records:
                slot(g, pos, i, hunter)
        elif len(anchors) == 1 and len(permutations) == 1:
            g = games[next(iter(anchors))]
            flip = next(iter(permutations))
            if winner is not None and winner ^ flip != g['winner']:
                g['dispute'] = True
                issues['winnerConflicts'] += 1
            for (label, side), i, hunter in records:
                if i in owners or i is None or hunter is None:
                    continue
                position = labels.get(label, label), side
                slot(g, position, i, hunter ^ flip)
        else:
            issues['unresolvedCrossSource'] += 1
    return export(games, matches, survivor, hb, global_bans, issues)


def export(games, matches, survivor, hb, global_bans, issues):
    series, source_map = [], []
    used = set()
    for g in games.values():
        entries = g['slots']
        sets = []
        labels = sorted(set(x[0] for x in entries))
        for label in labels:
            a, b = entries.get((label, 0)), entries.get((label, 1))
            if not a or not b:
                issues['missingHalfOrTeam'] += 1
                continue
            x, y = matches[a[0]], matches[b[0]]
            if a[1] == b[1] or x[:2] != y[:2] or x[4] != y[4] or None in (x[6], y[6]):
                issues['invalidSet'] += 1
                continue
            if a[0] in used or b[0] in used:
                raise AssertionError(('duplicate half', a, b))
            used.update((a[0], b[0]))
            # Index the reviewed public arrays without repeating the 10 picks.
            sets.append([0 if label == '加赛' else int(label[2:]), a[0], b[0], a[1]])
        if not sets:
            issues['noVerifiedSet'] += 1
            continue
        first = matches[sets[0][1]]
        assert all(matches[t[1]][0] == first[0] and matches[t[1]][4] == first[4] for t in sets)
        regular = [t[0] for t in sets if t[0]]
        complete = (not g['dispute'] and len(sets) == len(labels) and len(regular) >= 2
                    and regular == list(range(1, len(regular)+1)) and g['winner'] in (0, 1))
        if not complete:
            issues['partialSeries'] += 1
        if complete:
            # Where the set counts decide the match, the winner must agree.
            results = []
            for _, ix, iy, hunter in sets:
                score = [0, 0]
                for idx, side in ((ix, hunter), (iy, hunter ^ 1)):
                    h, s = POINTS[matches[idx][6]]
                    score[side] += h
                    score[side ^ 1] += s
                results.append(score[g['winner']] - score[g['winner'] ^ 1])
            advantage = sum((v > 0) - (v < 0) for v in results)
            assert advantage > 0 or advantage == 0 and sum(results) >= 0, g['ref']
        series.append([*g['teams'], g['winner'] if complete else None, sets])
        source_map.append(g['ref'])
    # Separately displayed restrictions must agree with previous picks by
    # that same team. A conflicting global field never changes an active ban.
    verified = {}
    for _, _, _, sets in series:
        previous = [set(), set()]
        for _, x, y, hunter in sets:
            for i, team in ((x, hunter), (y, hunter ^ 1)):
                row = matches[i]
                if i in global_bans:
                    restriction = []
                    for values, who, picks, active in (
                        (global_bans[i][0], team ^ 1, row[3], survivor.get(i)),
                        (global_bans[i][1], team, [row[2]], hb.get(i))
                    ):
                        if values and (not set(values) <= previous[who] or
                                       set(values).intersection(picks) or set(values).intersection(active or [])):
                            issues['inconsistentGlobalRestriction'] += 1
                            values = None
                        restriction.append(values)
                    if any(restriction):
                        verified[i] = restriction
                previous[team].add(row[2])
                previous[team ^ 1].update(row[3])
    global_bans = verified
    drafts = []
    for i in range(len(matches)):
        row = [survivor.get(i), hb.get(i)]
        if i in global_bans:
            row.extend(global_bans[i])
        drafts.append(row)
    complete = [s for s in series if s[2] is not None]
    sizes = dict(matches=len(complete), sets=sum(len(s[3]) for s in series),
                 setsInMatches=sum(len(s[3]) for s in complete),
                 halves=len(matches), survivorDrafts=len(survivor),
                 hunterDrafts=sum(bool(b) for b in hb.values()), noHunterSlot=sum(not b for b in hb.values()),
                 globalRestrictions=len(global_bans))
    save(DIST / 'tournament-series.json', dict(schema=1, counts=sizes, series=series, drafts=drafts))
    save(SOURCE / 'series-sources.json.gz', source_map)
    report = dict(checkedAt='2026-12-28', counts=sizes, checks=issues,
                  leagueCounts=dict(Counter(matches[s[3][0][1]][4] for s in complete)),
                  inputs={p.name: digest(p) for p in (ARCHIVE, SOURCE / 'normalized-observations.json.gz',
                          SOURCE / 'match-log.json.gz', DIST / 'matches.json', DIST / 'bans-observed.json')},
                  baselineInputs={str(p.relative_to(ROOT)):digest(p) for p in (BASE/'series-input.json.gz',
                                  BASE/'normalized-observations.json.gz', BASE.parent/'match-log.json.gz')},
                  outputSha256=digest(DIST / 'tournament-series.json'))
    (SOURCE / 'series-coverage.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
    print(sizes, issues, report['leagueCounts'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raw-dir', type=Path)
    build(parser.parse_args().raw_dir)
