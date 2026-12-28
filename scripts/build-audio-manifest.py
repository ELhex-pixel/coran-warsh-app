#!/usr/bin/env python3
"""Build a verified, text-matched audio manifest for adhkar, douas and ruqya.

Sources (all public, no guessing):
  - Seen-Arabic/Morning-And-Evening-Adhkar-DB  (ar.json "audio" field, morning/evening)
  - rn0x/Adhkar-json                          (adhkar.json per-item text + audio)
  - archive.org way2sona_20160320_2316       (continuous morning/evening adhkar, فارس عباد;
    athkar_05 = أذكار الصباح للشيخ فارس عباد, athkar_06 = أذكار المساء للشيخ فارس عباد.
    v91 : remplace la release samirkhalifaa77/mushaf, servie en application/octet-stream
    + attachment sans CORS, rejetée par iOS Safari/AVFoundation ; archive.org sert
    audio/mpeg + CORS * + Range, donc lisible iOS et cachable hors ligne)
  - Abduallahali12/tilawat-audio release ruqyah-backup-20261217 (source des
    3 enregistrements de ruqya retenus en v92 : سعد الغامدي, ناصر القطامي,
    ياسر الدوسري ; originaux copiés tels quels dans audio/ruqya/ du dépôt,
    servis même origine en audio/mpeg par GitHub Pages, lisibles iOS — les
    releases GitHub en octet-stream/attachment étaient rejetées par Safari)

Every URL included in the manifest is checked with an HTTP HEAD request.
Missing or unreachable files are reported, never replaced by a guessed link.
"""
import argparse
import hashlib
import concurrent.futures
import json
import re
import unicodedata
import urllib.error
import urllib.request
from collections import Counter
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / 'content' / 'data'
APP_CONTENT = CONTENT / 'content_v84.json'
MANIFEST = CONTENT / 'audio-manifest-v1.json'
REPORT = CONTENT / 'audio-report-v1.md'

SEEN_URL = 'https://raw.githubusercontent.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB/main/ar.json'
SEEN_REPO = 'https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB'
RN_URL = 'https://raw.githubusercontent.com/rn0x/Adhkar-json/main/adhkar.json'
RN_REPO = 'https://github.com/rn0x/Adhkar-json'
RN_RAW = 'https://raw.githubusercontent.com/rn0x/Adhkar-json/main/'
CONTINUOUS_SOURCE = 'https://archive.org/details/way2sona_20160320_2316'
CONTINUOUS_FILES = [
    {'id': 'adhkar-sabah', 'title': 'أذكار الصباح — فارس عباد',
     'url': 'https://archive.org/download/way2sona_20160320_2316/athkar_05.mp3',
     'size': 9873243, 'source': CONTINUOUS_SOURCE},
    {'id': 'adhkar-masaa', 'title': 'أذكار المساء — فارس عباد',
     'url': 'https://archive.org/download/way2sona_20160320_2316/athkar_06.mp3',
     'size': 9830403, 'source': CONTINUOUS_SOURCE},
]
RUQYA_RELEASE = 'https://github.com/Abduallahali12/tilawat-audio/releases/tag/ruqyah-backup-20261217'
RUQYA_API = 'https://api.github.com/repos/Abduallahali12/tilawat-audio/releases/tags/ruqyah-backup-20261217'
# v92 : seuls les 3 meilleurs shaykhs de ruqya sont gardés (choix YASS), en
# enregistrements ORIGINAUX copiés dans le dépôt (audio/ruqya/), servis même
# origine en audio/mpeg. Le script vérifie taille + sha256 du fichier local
# contre les notes de la release source ; rien n'est deviné ni ré-encodé.
RUQYA_LOCAL = {
    'الشيخ سعد الغامدي 1442': {'shaykh': 'سعد الغامدي', 'path': 'audio/ruqya/ruqyah-ghamdi.mp3'},
    'رقية ناصر القطامي': {'shaykh': 'ناصر القطامي', 'path': 'audio/ruqya/ruqyah-qatami.mp3'},
    'رقية ياسر الدوسري': {'shaykh': 'ياسر الدوسري', 'path': 'audio/ruqya/ruqyah-dosari.mp3'},
}

UA = {'User-Agent': 'qurani-audio-manifest/1.0'}


def fetch(url):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read().decode('utf-8', errors='replace')
        except urllib.error.HTTPError as e:
            if attempt == 2 or e.code < 500:
                raise
    raise RuntimeError('unreachable: ' + url)


def fetch_json(url):
    return json.loads(fetch(url))


def norm(s):
    s = unicodedata.normalize('NFKC', s or '')
    s = re.sub(r'[\u064b-\u065f\u0670\u0640]', '', s)
    for a, b in (('\u0622', '\u0627'), ('\u0623', '\u0627'), ('\u0624', '\u0648'),
                 ('\u0625', '\u0627'), ('\u0649', '\u064a'), ('\u0629', '\u0647')):
        s = s.replace(a, b)
    s = re.sub(r'[^-\u0621-\u064a\u0660-\u0669\s]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def sim(a, b):
    return SequenceMatcher(None, norm(a), norm(b)).ratio()


def audio_num(url):
    m = re.search(r'/(\d+)\.mp3(?:$|\?)', url or '')
    return int(m.group(1)) if m else None


def item_num(item_id):
    m = re.search(r'(\d+)$', item_id or '')
    return int(m.group(1)) if m else None


def build_candidates(app, seen, rn):
    seen_c = []
    for s in seen:
        if s.get('audio') and s.get('content'):
            seen_c.append({'text': s['content'], 'url': s['audio'], 'num': audio_num(s['audio']),
                           'order': s.get('order'), 'type': s.get('type'),
                           'source': SEEN_REPO, 'sourceLabel': 'Morning-And-Evening-Adhkar-DB'})
    rn_c = []
    for g in rn:
        for a in g.get('array', []):
            if a.get('audio') and a.get('text'):
                url = RN_RAW + a['audio'].lstrip('/')
                rn_c.append({'text': a['text'], 'url': url, 'num': audio_num(a['audio']),
                             'category': g.get('category'), 'source': RN_REPO,
                             'sourceLabel': 'Adhkar-json (حمد الدريهم)'})
    return seen_c, rn_c


def pick(app_text, app_id, candidates):
    """Strict association: text similarity + Hisn audio number agreement. Never guesses."""
    num = item_num(app_id)
    best = None
    best_score = -1
    for c in candidates:
        score = sim(app_text, c['text'])
        num_ok = (c['num'] is None or num is None or c['num'] == num)
        exact = score >= 0.97
        same_num = (c['num'] is not None and num is not None and c['num'] == num)
        if exact and num_ok:
            pass
        elif same_num and score >= 0.80:
            pass
        else:
            continue
        rank = score + (0.02 if same_num else 0)
        if rank > best_score:
            best_score, best = rank, (c, round(score, 4))
    return best


def check_url(url):
    req = urllib.request.Request(url, method='HEAD', headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            return {'ok': r.status == 200, 'status': r.status,
                    'type': r.headers.get('Content-Type') or '',
                    'size': int(r.headers.get('Content-Length') or 0)}
    except Exception as e:
        return {'ok': False, 'status': 0, 'type': '', 'size': 0, 'error': str(e)[:120]}


def parse_ruqya_body(body, assets):
    """Map asset filenames to verified titles from the release notes by exact byte size."""
    by_size = {}
    for a in assets:
        by_size.setdefault(int(a['size']), []).append(a)
    out = []
    for line in body.splitlines():
        m = re.match(r'^-\s*(.+?)\.(mp3|m4a)\s+—\s+(\d+)\s+بايت\s+—\s+sha256\s+([0-9a-f]{64})', line.strip())
        if not m:
            continue
        title, ext, size, sha = m.group(1), m.group(2), int(m.group(3)), m.group(4)
        matches = by_size.get(size, [])
        assert len(matches) == 1, f'Ambiguous/missing ruqya asset for size {size}: {matches}'
        asset = matches[0]
        assert asset['name'].endswith('.' + ext), f'Extension mismatch: {asset["name"]} vs {ext}'
        out.append({'title': title, 'sha256': sha, 'size': size,
                    'url': asset['browser_download_url'], 'file': asset['name']})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--verify', action='store_true', help='HTTP HEAD every candidate URL')
    args = ap.parse_args()

    app = json.loads(APP_CONTENT.read_text(encoding='utf-8'))
    seen = fetch_json(SEEN_URL)
    rn = fetch_json(RN_URL)
    seen_c, rn_c = build_candidates(app, seen, rn)
    ruq_rel = fetch_json(RUQYA_API)

    items = {}
    missing = []
    matched_count = Counter()
    # The ruqya release contains full recitations, not per-text audio: never claim a per-text association.
    for it in app['sections']['ruqya']:
        missing.append({'id': it['id'], 'view': 'ruqya', 'group': 'ruqya',
                        'reason': 'release contains full recitations only; no per-text audio mapping'})
    for view in ('adhkar', 'dua'):
        if view == 'adhkar':
            entries = [(it['id'], it['text'], 'adhkar/' + c['key'])
                       for c in app['sections']['adhkar']['categories'] for it in c['items']]
        else:
            entries = [(it['id'], it['text'], 'dua') for it in app['sections']['dua']]
        for app_id, text, group in entries:
            pool = seen_c + rn_c if group.startswith('adhkar/') else rn_c
            primary = seen_c if group.startswith('adhkar/') else rn_c
            hit = pick(text, app_id, primary) or pick(text, app_id, pool)
            if not hit:
                missing.append({'id': app_id, 'view': view, 'group': group,
                                'reason': 'no verified text+number match in upstream sources'})
                continue
            c, score = hit
            items[app_id] = {'url': c['url'], 'score': score, 'source': c['source'],
                             'sourceLabel': c['sourceLabel'], 'view': view, 'group': group}
            matched_count[view] += 1

    continuous = [dict(c) for c in CONTINUOUS_FILES]

    parsed = {r['title']: r for r in parse_ruqya_body(ruq_rel.get('body', ''), ruq_rel['assets'])}
    ruqya = []
    for title, meta in RUQYA_LOCAL.items():
        assert title in parsed, f'Ruqya title missing from release notes: {title}'
        r = parsed[title]
        local = ROOT / meta['path']
        assert local.is_file(), f'Local ruqya file missing: {meta["path"]}'
        data = local.read_bytes()
        assert len(data) == r['size'], f'Ruqya size mismatch: {meta["path"]}'
        assert hashlib.sha256(data).hexdigest() == r['sha256'], f'Ruqya sha256 mismatch: {meta["path"]}'
        ruqya.append({'title': title, 'sha256': r['sha256'], 'size': r['size'],
                      'url': meta['path'], 'file': Path(meta['path']).name,
                      'source': RUQYA_RELEASE, 'shaykh': meta['shaykh'],
                      'originalFile': r['file'], 'originalUrl': r['url']})

    if args.verify:
        # Ruqya locale : déjà vérifiée par taille + sha256 ci-dessus, pas de HEAD.
        urls = sorted(set([v['url'] for v in items.values()] +
                          [c['url'] for c in continuous]))
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
            checks = dict(zip(urls, ex.map(check_url, urls)))
        bad = [(u, checks[u]) for u in urls if not checks[u]['ok']]
        for app_id, rec in list(items.items()):
            chk = checks.get(rec['url'], {'ok': False})
            if not chk['ok']:
                missing.append({'id': app_id, 'view': rec['view'], 'group': rec['group'],
                                'reason': 'link check failed: ' + str(chk.get('status') or chk.get('error'))})
                del items[app_id]
        continuous = [c for c in continuous if checks.get(c['url'], {}).get('ok')]
        print('VERIFIED', len(urls), 'URLs; failed:', len(bad))
        for u, c in bad:
            print('  FAILED', u, c)
    else:
        checks = {}

    for rec in items.values():
        rec.pop('view', None)
    manifest = {
        'version': 1,
        'sources': {
            'seen': SEEN_REPO + '/blob/main/ar.json',
            'rn0x': RN_REPO + '/blob/main/adhkar.json',
            'continuous': CONTINUOUS_SOURCE,
            'ruqya': RUQYA_RELEASE
        },
        'items': items,
        'continuous': continuous,
        'ruqya': ruqya,
        'missing': missing
    }
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    lines = ['# تقرير ملفات الصوت / Audio association report', '',
             '- أذكار الصباح والمساء + الأدعية: مطابقة نصية صارمة مع رقم الحصن في المصدر، دون أي تخمين.',
             '- الاستماع المتواصل: ملفان من archive.org (فارس عباد، audio/mpeg + CORS).',
             '- الرقية: 3 ملفات أصلية فقط (الغامدي، القطامي، الدوسري) منقولة كما هي إلى `audio/ruqya/` في المستودع، بعناوينها الموثقة من ملاحظات إصدار `ruqyah-backup-20261217` وبالتحقق من sha256، دون إسناد أي ملف إلى نص بعينه.',
             '', '## Matched', f'- adhkar: {matched_count["adhkar"]}', f'- dua: {matched_count["dua"]}',
             f'- continuous: {len(continuous)}', f'- ruqya: {len(ruqya)}', '',
             '## Missing / unverified']
    for m in missing:
        lines.append(f'- `{m["id"]}` ({m["group"]}): {m["reason"]}')
    if checks:
        lines += ['', '## Link checks', f'- checked: {len(checks)}',
                  f'- ok: {sum(1 for c in checks.values() if c["ok"])}',
                  f'- failed: {sum(1 for c in checks.values() if not c["ok"])}']
    REPORT.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print('MANIFEST', MANIFEST, 'items', len(items), 'continuous', len(continuous),
          'ruqya', len(ruqya), 'missing', len(missing))
    print('REPORT', REPORT)


if __name__ == '__main__':
    main()
