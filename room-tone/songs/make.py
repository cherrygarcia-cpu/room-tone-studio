# Cuts the four album songs from the artist's stems (github.com/ichbinsoftware/everythingisfree, CC0 1.0) and writes src/songs.json.
#   python3 songs/make.py path/to/everythingisfree
import json, os, re, subprocess, sys, tempfile, numpy as np
SR = 48000; ROOT = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "assets")
# name, stems that make it, picture, the part it takes in the ready-made setups, where it stands in its own: angle, metres, height, size, more
SONGS = {
 "hydrogen": ("Hydrogen", "1.Hydrogen", 132, 14, 19, "lead voice and harmonies over a synth groove", "Big studio", [
  ("Lead vocal", ["VOX LEAD"], "voice", "Guitar", 0, 2.0, 1.6, .35, {}),
  ("Drums", ["MAIN DRUMS"], "drums", "Kick", 0, 3.4, 1.1, .9, {}),
  ("Break", ["DRUMS BREAK 2"], "drums", "Snare", -34, 3.4, 1.2, .7, {}),
  ("Hats", ["HH"], "hat", "Hats", 24, 2.8, 1.8, .3, {}),
  ("Synth", ["MINILOGUE SYNTH"], "synth", "Bass", 40, 3.2, 1.3, 1.1, {}),
  ("Harmonies", ["BGVOX HARMONY"], "choir", "Choir pad", -70, 4.0, 2.0, 1.6, {"shape": "Sheet"}),
  ("Aahs", ["BGVOX AAHH"], "choir", "Horn", 75, 4.0, 2.2, 1.6, {"shape": "Sheet"}),
  ("Grain clouds", ["MICROCOSM EFFECT"], "spark", "Bowed glass", 150, 3.4, 2.4, 1.2, {"shape": "Cloud", "motion": "Orbit", "speed": .02}),
  ("Beeps", ["BEEPS"], "bells", "Bells", -120, 2.6, 2.2, .25, {"motion": "Wander", "speed": .1, "reach": .8})]),
 "lithium": ("Lithium", "2.Lithium", 124, 14, 19, "the big one: house drums, distorted arpeggio, five layers of voices", "Big studio", [
  ("Lead vocal", ["VOX LEAD"], "voice", "Guitar", 0, 2.0, 1.6, .35, {}),
  ("Kick", ["KICK", "OFF KICK"], "kick", "Kick", 0, 3.2, 1.0, .7, {}),
  ("House beat", ["HOUSE BEAT"], "drums", "Snare", -22, 3.4, 1.2, .9, {}),
  ("Breaks", ["BREAK BEAT", "CRUSH BREAK", "TOM BREAK"], "drums", "Hand drums", 28, 3.6, 1.2, .9, {}),
  ("Hats and cymbals", ["ALT HH", "HATS", "HAT FILL", "CRASH FADE"], "hat", "Hats", 18, 2.6, 1.9, .3, {}),
  ("Toms and snares", ["TOMS", "SNARE BUILD"], "toms", "Hand drums", -52, 3.2, 1.2, .8, {}),
  ("Synth", ["MINILOGUE_SYNTH"], "synth", "Bass", 46, 3.0, 1.3, 1.0, {}),
  ("Distorted arpeggio", ["ARP DIST"], "electric", "Horn", -96, 3.4, 1.8, .8, {"motion": "Swing", "speed": .05, "reach": 1}),
  ("Backing voices", ["BGVOX MAIN"], "choir", "Choir pad", 72, 3.4, 1.9, 1.4, {"shape": "Sheet"}),
  ("Backing voices left", ["BGVOX 1", "BGVOX 2"], "choir", "Choir pad", -74, 3.4, 1.9, 1.4, {"shape": "Sheet"}),
  ("Backing voices high", ["BGVOX 3"], "choir", "Bells", 118, 3.4, 2.4, 1.0, {}),
  ("Glitched harmony", ["BGVOX HARMONY GLITCH"], "spark", "Bowed glass", 180, 3.6, 2.2, 1.4, {"shape": "Cloud", "motion": "Orbit", "speed": .03}),
  ("Piano and pads", ["FILL PIANO", "ECHO PAD", "MELODY PAD"], "piano", "Horn", -140, 4.0, 1.4, 1.5, {})]),
 "potassium": ("Potassium", "4.Potassium", 90, 5, 8, "slow and wide: keys, mallets, deep pad, broken beats", "Cathedral", [
  ("Lead vocal", ["VOX LEAD"], "voice", "Guitar", 0, 2.0, 1.6, .35, {}),
  ("Pad and bass", ["PAD + BASS"], "synthbass", "Bass", 0, 5.0, 1.4, 2.6, {"shape": "Sheet"}),
  ("Synth", ["MINILOGUE_SYNTH"], "synth", "Horn", 48, 3.2, 1.4, 1.0, {}),
  ("Drums", ["BREAKBEAT", "END DRUMS", "KICK HATS", "TRAP BEAT"], "drums", "Kick", -14, 3.2, 1.1, .9, {}),
  ("Snare", ["SNARE"], "snare", "Snare", 12, 2.8, 1.3, .4, {}),
  ("Hats", ["HATS"], "hat", "Hats", 30, 2.6, 1.8, .3, {}),
  ("Keys", ["KEYS"], "epiano", "Hand drums", -50, 2.8, 1.3, .9, {}),
  ("Mallets", ["MALLET"], "mallets", "Bells", 86, 2.8, 1.6, .7, {}),
  ("Backing voices", ["BGVOX ALT"], "choir", "Choir pad", -92, 3.6, 2.0, 1.6, {"shape": "Sheet"}),
  ("Grain clouds", ["MICROCOSM_EFFECT"], "spark", "Bowed glass", 170, 4.0, 2.4, 1.6, {"shape": "Cloud", "motion": "Orbit", "speed": .02}),
  ("Riser", ["BUILD"], "spark", "Hand drums", -150, 4.0, 1.6, .6, {"motion": "Spiral", "speed": .05, "reach": 1.5})]),
 "caesium": ("Caesium", "6.Caesium", 130, 11, 15, "six vocal parts: put a choir round yourself", "Cathedral", [
  ("Lead vocal", ["VOX LEAD"], "voice", "Guitar", 0, 1.9, 1.6, .35, {}),
  ("Main voices", ["BGVOX MAIN"], "choir", "Choir pad", -38, 3.0, 1.8, 1.2, {"shape": "Sheet"}),
  ("Second voices", ["BGVOX ALT"], "choir", "Horn", 38, 3.0, 1.8, 1.0, {}),
  ("Harmony", ["BGVOX HARMONY"], "choir", "Choir pad", -84, 3.2, 2.0, 1.4, {"shape": "Sheet"}),
  ("High voices", ["BGVOX HIGH"], "choir", "Bells", 84, 3.2, 2.6, 1.2, {}),
  ("Echoing voices", ["BGVOX ECHO"], "choir", "Bowed glass", 180, 4.6, 2.6, 2.0, {"shape": "Cloud"}),
  ("Synth", ["MINILOGUE_SYNTH"], "synth", "Bass", 0, 4.4, 1.3, 1.6, {}),
  ("Kick", ["KICK"], "kick", "Kick", 0, 3.2, 1.0, .7, {}),
  ("Break", ["BREAK"], "drums", "Snare", 18, 3.4, 1.2, .8, {}),
  ("Hats", ["ALT HATS"], "hat", "Hats", -18, 2.6, 1.8, .3, {}),
  ("Scratches", ["FILL SCRATCH"], "talk", "Hand drums", 58, 2.8, 1.3, .5, {}),
  ("Grain clouds", ["MICROCOSM_EFFECT"], "spark", "Hand drums", -135, 3.6, 2.2, 1.2, {"shape": "Cloud", "motion": "Orbit", "speed": .03})])}
def load(path): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
book = {}
for key, (title, folder, bpm, a, z, say, space, parts) in SONGS.items():
    first, last = round(a * 32 * 60 / bpm * SR), round(z * 32 * 60 / bpm * SR); n = last - first; made = []
    for name, stems, look, part, angle, far, up, size, more in parts:
        x = sum(load(f"{ROOT}/src/{folder}/{folder}_Stem_{s}.m4a")[first:last] for s in stems).copy()
        # a touch of fade where the cut is, and a second and a half to go out on
        ramp = round(.004 * SR); x[:ramp] *= np.linspace(0, 1, ramp)[:, None]; out = round(1.5 * SR); x[-out:] *= (np.cos(np.linspace(0, np.pi, out)) * .5 + .5)[:, None]; made.append(x)
    top = max(abs(x).max() for x in made); gain = .89 / top; rows = []
    for x, (name, stems, look, part, angle, far, up, size, more) in zip(made, parts):
        x = x * gain; mid, side = np.sqrt(((x[:, 0] + x[:, 1]) ** 2).mean()), np.sqrt(((x[:, 0] - x[:, 1]) ** 2).mean()); mono = side < .2 * mid
        env = np.sqrt((x[:len(x) // 4800 * 4800] ** 2).reshape(-1, 4800, 2).mean((1, 2))); heard = env[env > env.max() * .03]; loud = 20 * np.log10(np.sqrt((heard ** 2).mean()))
        file = f"{key}-{re.sub(r'[^a-z0-9]+', '-', name.lower())}"
        data = (x.mean(1, keepdims=True) if mono else x).astype(np.float32)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1" if mono else "2", "-i", "-", "-c:a", "libmp3lame", "-q:a", "4", "-map_metadata", "-1", f"{OUT}/{file}.mp3"], input=data.tobytes(), check=True)
        rows.append({"name": name, "file": file, "look": look, "part": part, "loud": round(float(loud), 1), "at": [angle, far, up, size], "more": more, "from": stems})
        print(f"{key:10} {name:22} {'mono  ' if mono else 'stereo'} {loud:6.1f} dB  heard {len(heard) / len(env) * 100:3.0f}%  {os.path.getsize(f'{OUT}/{file}.mp3') / 1e6:.2f} MB")
    book[key] = {"title": title, "by": "Software-Entwicklungskit", "say": say, "bpm": bpm, "frames": n, "space": space, "tracks": rows}
json.dump(book, open(os.path.join(HERE, "..", "src", "songs.json"), "w"), indent=1)
