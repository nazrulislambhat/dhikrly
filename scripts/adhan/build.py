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
    full = f"{OUT}/{s['id']}.mp3"
    norm = 'loudnorm=I=-16:TP=-1.5:LRA=11'
    run('ffmpeg', '-y', '-i', trimmed, '-af', f'{norm},afade=t=out:st={max(duration(trimmed) - 1.5, 0)}:d=1.5',
        '-ac', '1', '-b:a', '64k', full)
    entry = {**s, 'sha1_seen': sha, 'file': full, 'seconds': round(duration(full), 1),
             'bytes': os.path.getsize(full), 'silences': [(round(a, 2), round(b, 2) if b else None)
                                                          for a, b in silences(full)][:12]}
    if s['kind'] == 'regular':
        # The first «الله أكبر، الله أكبر» ends at the first real pause after 4 s.
        pause = next((a for a, b in silences(full, '-30dB', '0.7') if a > 4), None)
        if pause:
            short = f"{OUT}/{s['id']}-short.mp3"
            run('ffmpeg', '-y', '-i', full, '-t', f'{pause + 0.4:.2f}', '-af',
                f'afade=t=out:st={max(pause - 0.2, 0):.2f}:d=0.6', '-b:a', '64k', short)
            entry['short'] = {'file': short, 'seconds': round(duration(short), 1), 'cut_at': round(pause, 2)}
    report.append(entry)

# Transcripts, to check each cut and that the Fajr adhāns say «الصلاة خير من النوم».
try:
    from faster_whisper import WhisperModel
    model = WhisperModel('small', device='cpu', compute_type='int8')
    for e in report:
        for key, path in [('transcript', e['file'])] + ([('short_transcript', e['short']['file'])] if 'short' in e else []):
            segs, _ = model.transcribe(path, language='ar', beam_size=1)
            e[key] = [(round(x.start, 1), round(x.end, 1), x.text.strip()) for x in segs]
except Exception as ex:  # transcripts are a check, not part of the files
    report.append({'transcript_error': repr(ex)})

json.dump(report, open(f'build-adhan/report.json', 'w'), ensure_ascii=False, indent=1)
print(json.dumps(report, ensure_ascii=False, indent=1))
