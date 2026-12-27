"""Builds the adhān files the app downloads (public/adhan/).

Runs in CI (.github/workflows/adhan-assets.yml), where the sources can be
reached. For each source: download, check its SHA-1, take the audio, trim the
silence at both ends (and anything after `end` seconds), make it mono and
loudness-normalise it. Each regular adhān also gets a short version: the
opening «الله أكبر، الله أكبر», cut at the first pause. A transcript of every
file goes into report.json so the cuts and the Fajr line can be checked.
"""
import hashlib, json, os, re, subprocess, sys, urllib.request

OUT = 'public/adhan'
UA = 'DhikrlyAssetBuilder/1.0 (https://dhikrly.com; nazrul@dhikrly.com)'
os.makedirs(OUT, exist_ok=True)
os.makedirs('build-adhan', exist_ok=True)


def run(*a):
    return subprocess.run(a, check=True, capture_output=True, text=True)


def duration(p):
    return float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p).stdout)


def silences(p, noise='-32dB', d='0.6'):
    err = subprocess.run(['ffmpeg', '-i', p, '-af', f'silencedetect=noise={noise}:d={d}', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    return list(zip(starts, ends + [None] * (len(starts) - len(ends))))


from faster_whisper import WhisperModel

model = WhisperModel('small', device='cpu', compute_type='int8')
TAKBIR = re.compile('[اأآ]ك[بي]ر')


def pcm(p):
    """16 kHz mono floats, decoded by ffmpeg (no PyAV needed)."""
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def words(p):
    segs, _ = model.transcribe(pcm(p), language='ar', beam_size=5, word_timestamps=True, vad_filter=False)
    return [(round(w.start, 2), round(w.end, 2), w.word.strip()) for seg in segs for w in (seg.words or [])]


report = []
for s in json.load(open('scripts/adhan/sources.json')):
    raw = f"build-adhan/{s['id']}.src"
    req = urllib.request.Request(s['url'], headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=120) as r, open(raw, 'wb') as f:
        f.write(r.read())
    sha = hashlib.sha1(open(raw, 'rb').read()).hexdigest()
    if s.get('sha1') and sha != s['sha1']:
        sys.exit(f"{s['id']}: SHA-1 {sha} is not the one checked on Commons ({s['sha1']})")
    wav = f"build-adhan/{s['id']}.wav"
    cut = ['-t', str(s['end'])] if s.get('end') else []
    run('ffmpeg', '-y', '-i', raw, *cut, '-vn', '-ac', '1', '-ar', '44100', wav)
    # Trim silence at the start and the end.
    trimmed = f"build-adhan/{s['id']}.trim.wav"
    run('ffmpeg', '-y', '-i', wav, '-af',
        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.3,'
        'areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.5,areverse',
        trimmed)
    # Field recordings have crowd sound before the adhān: start a second
    # before the first «الله أكبر».
    w = words(trimmed)
    if s.get('trim_to_words') and w:
        first = next((a for a, b, t in w if TAKBIR.search(t)), w[0][0])
        tight = f"build-adhan/{s['id']}.tight.wav"
        # Only the start: the transcript of a crowded recording can stop
        # short of the last words, so the end keeps the silence trim.
        run('ffmpeg', '-y', '-i', trimmed, '-ss', f'{max(first - 1, 0):.2f}', tight)
        trimmed = tight
        w = words(trimmed)
    full = f"{OUT}/{s['id']}.mp3"
    norm = 'loudnorm=I=-16:TP=-1.5:LRA=11'
    run('ffmpeg', '-y', '-i', trimmed, '-af', f'{norm},afade=t=out:st={max(duration(trimmed) - 1.5, 0)}:d=1.5',
        '-ac', '1', '-b:a', '64k', full)
    entry = {**s, 'sha1_seen': sha, 'file': full, 'seconds': round(duration(full), 1),
             'bytes': os.path.getsize(full), 'silences': [(round(a, 2), round(b, 2) if b else None)
                                                          for a, b in silences(full)][:12]}
    entry['words'] = w
    if s['kind'] == 'regular':
        # The short adhān is the opening «الله أكبر، الله أكبر»: up to the end of
        # the second «أكبر», or the cut set by hand in sources.json.
        takbirs = [b for a, b, t in w if TAKBIR.search(t)]
        pause = s.get('short_end') or (takbirs[1] + 0.5 if len(takbirs) >= 2 else None)
        entry['short_from'] = 'sources.json' if s.get('short_end') else 'words' if pause else None
        if pause:
            short = f"{OUT}/{s['id']}-short.mp3"
            run('ffmpeg', '-y', '-i', full, '-t', f'{pause + 0.4:.2f}', '-af',
                f'afade=t=out:st={max(pause - 0.2, 0):.2f}:d=0.6', '-b:a', '64k', short)
            entry['short'] = {'file': short, 'seconds': round(duration(short), 1), 'cut_at': round(pause, 2),
                              'words': words(short)}
    report.append(entry)

json.dump(report, open(f'build-adhan/report.json', 'w'), ensure_ascii=False, indent=1)
print(json.dumps(report, ensure_ascii=False, indent=1))
