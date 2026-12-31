# The EARLIFTER room

A spatial mixing studio for the headset and the browser. Built on [openDAW](https://github.com/andremichelle/openDAW) 0.0.192.

## Run
- `room-tone.html` is the whole app in one file. Open it in Chrome or Edge on a computer.
- For a headset, serve the file over https (any static host) and open that address in the headset's browser. Browsers only give a page the headset on https or localhost.

## Reset, solo and mute

- Every slider that has been moved shows a small ↺ beside its value. Press it to put that one axis back: distance, around, height, turned, tipped, rolled over, each side of the size, spin, speed and the rest. If that axis had a recorded move, the move goes too. Double-clicking the slider, or a knob or fader on the desk, does the same.
- **Reset** beside the tools (key 0) undoes what the tool in hand does: place, turn or size. Shift with it resets place, turn, size and motion together.
- **Stop all its movement** in Flight ends paths, spin, spring, being shoved and recorded moves.
- Undo brings any of it back.
- M mutes and O solos the chosen sound. With Ctrl or Command held, a click on any mute or solo works on all: the first click clears them all, the next sets them all. Ctrl+M and Ctrl+O do it from the keys (on a Mac, Command+M belongs to the system, so click instead). Shift+M and Shift+O always clear.

## Keeping the sound going

The engine checks every sound as it plays. One that breaks is started afresh by itself and the rest carry on. The page checks the engine once a second: if the audio device closes, stalls or goes silent, it is started again at the same place in the song. If the computer cannot keep up, fine detail in the live sound is eased first. Prints always keep all of it.

## UHJ by default

Listening and printing both start in UHJ stereo, and the UHJ guide starts switched on. Choose anything else and a note says so: UHJ is recommended for standard stereo and music releases.

## Every sound in particles

**Particles** in the top bar (key P) splits every sound at once. Press it again and every sound is whole, the size it was, where it stands. The clouds are remembered, so switching back on brings them back as you shaped them. In a headset the same switch is under Sound, Shape and at the top of Setups.

**Particles never overlap** shows above the tools whenever anything is split, and is on to begin with. It does two things. Each particle keeps a space of its own. And no two split sounds hold the same pitch at once: sound is cut into 16 slices of pitch, and in each slice the one that is louder at your chair holds it while the others drop about 30 dB until it is free. The particles that step back dim. Measured on the Hydrogen tracks, energy shared between sounds fell from 12% to 0.1%. The price is that a quiet part can sound thinner under a loud one. Under Shape the two halves can be switched separately. It works on split sounds, not on echoes, copies or whole ones. Sessions saved earlier with split sounds open with the pitch half off, so they sound as they did.

## Under you

In the open places the true floor is 12 metres down, so sounds can go under your feet. A see-through guide floor stays at foot height with the UHJ map on it; Space turns it off or sets how solid it looks. The board is solid: a close sound dragged down past it goes beneath it and is hidden by it. Ordinary stereo and UHJ carry no height, so under you is heard as such on headphones (binaural) or in an ambisonic file.

Open ground has no echo at all. You hear the sound itself, its travel through the air, and whatever comes off the things you build.

## Presets, packages and whole mixes

Setups has three tabs. **Places** puts every sound on the points of a chosen layout. **Packages** has 16 whole mixes, and below them treatments for each family of instruments in your song, such as Thicken guitars. A family only shows when the song has it. **Arrangements** sets out ready-made scenes of walls and rooms. Each sound also has its own shelf of presets for its instrument. "Even out the loudness" matches the sounds before you start.

## Dolby Atmos

Print, then Dolby Atmos master (ADM), makes one 48 kHz, 24 bit ADM WAV at -18 LUFS or a little under if the peaks need it. Single sounds are moving objects. Rooms, boards, copies, particles and very broad sounds go into a 7.1.2 bed and six fixed objects. It has been checked with the EBU's open ADM reader, not with Dolby's tools, and has no Dolby metadata block. Open it in a program with an Atmos renderer, listen, and deliver the file you save from there. Atmos has no speakers below you, so sounds under the floor are heard at ear height.

## Headset controls
| Do this | With |
|---|---|
| Hold a sound, move and turn it | grip, trigger or pinch while pointing at it |
| Pull it close, push it away | draw your arm in or out, or stick up and down while holding |
| Stretch it | hold it with both hands and pull. Along one side stretches that side, across a corner grows all of it |
| Faders, knobs, buttons, slate | trigger |
| Play, pause | A or X |
| Hide the slate / back to the chair | B / Y |
| Walk / turn | left stick / right stick |

## Computer controls
Drag to move, scroll to pull closer, `1` Move, `2` Turn, `3` Stretch (Shift: roll / all sides), `V` from above, `Space` play, `Ctrl+Z` undo.

**Steer** (on by default) gives the keys to the chosen sound: `W` `S` away and nearer, `A` `D` around you, `↑` `↓` rise and sink, `←` `→` turn, `Q` `E` smaller and bigger, `Shift` faster. With Steer off, `WASD` walks you round the room.

`R` records moves while the song plays. `T` opens the tracks: drag clips to move them, their ends to trim, the round handles to fade; `X` splits at the line, `Delete` removes, `Ctrl+D` copies, Alt-drag copies in place, drag on the ruler sets a loop, double-click the ruler clears it. Ctrl-scroll zooms.

## Build
    npm install
    node build.mjs

`dist/room-tone.html` is the single file, `dist/site/` the same app with its files beside it.

- `src/field.js` what objects, obstacles and spaces are, and where they are at time t. Shared by sound and picture.
- `src/engine.worklet.js` the spatial engine. `src/audio.js` listening modes and printing.
- `src/instruments.js` the 51 instrument models, how names are recognised, the orb.
- `src/song.js` clips, movement lanes, cutting. `src/tracks.js` the track view.
- `src/opendaw-host.js` openDAW project files, played by openDAW's WebAssembly engine into one stem per channel.
- `src/demo-song.js` the demo, written as an openDAW project with openDAW's instruments.
- `src/studio.js`, `src/bodies.js`, `src/slate.js`, `src/panels.js`, `src/app.js` the rooms, the bodies, the panels, the app.

## Songs to play with

Under Setups and Session: **Hydrogen** by Software-Entwicklungskit, from *Everything is Free*, an album given to the public domain (CC0) with all its stems. About a minute of it, in 9 parts.

## Soundproofing and rooms

The **Build** tab holds everything that decides where sound may go.

- **Draw it on the floor**: choose a piece, then drag. Wall ends catch each other. Shift keeps to 15 degree steps, Escape stops. In a headset, point at the floor and hold the trigger.
- **Walls**: sound that cannot get through goes round the ends, over the top or through a doorway, and is heard from the last corner it turned. The dashed line shows the way the chosen sound is taking.
- **Send it or silence it**: reflectors throw sound on, a speaking tube carries it from one mouth to the other, a hush swallows it. "Works on" limits a piece to the sounds you pick.
- **Rooms**: up to six at once, each with its own reverb. Inside one, its tail surrounds you; from outside you hear it through the doorway.

- **Structures**: a metal cone, whisper dome, steel pipe, silo and glass house. Any room can take any shape and lining.

| Shape | What it does to the echo |
|---|---|
| Box | an even tail |
| Cone | smears it and throws it out of the mouth; a sound in the throat comes out louder in front, fainter behind |
| Dome | gathers it into beats |
| Pipe | repeats from end to end, open at both; small ones hum |
| Tower | close walls and a long way up |

- **Baffling**: hang baffles with the slider, or stand curtains, foam, diffusers or walls inside. Each counts by its area and what it is made of (Sabine's rule), and the panel says how much of the echo it soaks up. Pieces limited to certain sounds do not count, and the main space is not changed by them.

It is a floor-plan model: `src/routes.js` finds the shortest open way in two dimensions, plus one hop over a single wall.

## Saving

**Save** (Ctrl or Cmd S) writes a `.room` file: the whole room and every recording in it. After the first time it goes back to the same file without asking. Add Shift to save as a new one. **Open** is Ctrl or Cmd O. Where a browser has no file window, Save downloads the file.

Recordings are held and saved in 32-bit float, so 24-bit files keep every bit. Files that only have 16 bits stay at 16. Everything runs at 48 kHz.

The browser also keeps a safety copy about a second behind each change, so a refresh brings everything back, and one step behind it: the last unsaved session you replaced. That copy goes if you clear the browser's data, so the file is the one to trust.

## Placing for UHJ

**Guide** (G) draws the lines that hold up when a UHJ print is played in plain stereo. Carried sounds catch on a line within 3 degrees and let go after 6, so you can slide along one; hold Alt to pass freely. "Keep its distance" holds a sound to its arc instead.

| Line | Angle | Left against right | Speakers | Mono, against centre |
|---|---|---|---|---|
| Centre | 0 | 0 dB | 35 degrees apart | 0 dB |
| Halfway | 27 | 6 dB | 32 | -0.2 dB |
| Clean edge | 61.7 | 17.6 dB | in step | -1.1 dB |
| Widest | 71.6 | 20.3 dB | 42 | -1.4 dB |
| Past the speaker | 90 | 14.9 dB | 98 | -2.1 dB |
| Behind | 135 | 5.7 dB | 115 | -4.1 dB |
| Straight behind | 180 | 0 dB | 115 | -5.0 dB |

The clean edge is a cone round straight ahead, so its angle closes in as a sound rises. `src/guide.js` works all of this out from the encoder's equations. The reading counts the sound's whole body but not its echoes.

## The desk
`src/console.js` holds the electronics: a biased op-amp (or class A and transformer) stage on every strip, and summing, crosstalk and tape on the stereo bus. It began as a Mixbus-style worklet by Cherry Garcia.

## Licence
AGPL-3.0-or-later, as openDAW is. If you put this online, keep the source available to its users.
Head filters: Omnitone, Google, Apache-2.0. three.js: MIT. Barlow: OFL.

## Open ground, perspective and composition

Sessions and songs start on Open ground: a wide paved square with the UHJ map laid in the floor. Warm paving is the stage (the front 180 degrees), cool paving is behind you. Rings mark 4, 8, 16, 32 and 64 metres. The old rooms are still under Space.

**Guide** (key G) shows either the UHJ lines or a composition: Vanishing point, Triangle, Long table, Golden section, Mirror, One figure bare wall, Round window. Each composition is a set of places marked strong, steady, soft, far or accent. Drag a sound near a place and it is caught, or press an empty place to send the chosen sound there. "Set the whole song on it" (Setups) places every part by what it is. A sound sent far away gets back seven tenths of the loudness the distance takes, so it can still be made out. The panel names the first weak point in the picture and offers to mend it.

## Glass round the desk

Each sound is a light on the glass in the direction you hear it from. From above or in a headset, drag a light to turn that sound round you at the same distance. From the chair, the mirror at the top of the front pane shows what is behind you; drag a light along it. Turn it off under Space.

Inside the circle the mix holds still. Lean, step or look around and you still hear it from the chair, exactly as it will print, so it can be judged at any time. Walk out through the glass and you hear it from where you stand. In a headset the sounds stay in their places as your head turns. Switch this off under Space.

## Waves, squeezing and the weave

**Waves** (key F): every sound in its own colour, low to high and left to right as it lands in a UHJ print, what clashes, and fixes to press.

Take hold of the wave in the right-hand picture. Toward the middle squashes it, outward opens it. The ratio and a note on what is changing are shown as you go. Squeezes stack: each works on the whole sound, the boom, the middle or the bite, and catches hits, words or phrases.

**Weave** (key B): the chosen sound as thirty threads, a third of an octave each. Pull one up to take that pitch out, sweep sideways for several, press a pulled one to put it back.

## Tape

**Tape** (key C) puts the chosen sound in front of you as one strip of tape.

- Cut: swipe down through the strip, or point and press S. In a headset, chop down through it with your hand, no button held. Cuts land on the beat unless Snap is off or Alt is held.
- Move: drag a piece. The tape between its old place and its new one closes up, so the length does not change and everything outside the move stays in time with the other tracks. Drop it in the middle of a piece and that piece opens to take it. Drop it on blank tape and nothing else moves.
- Glue: let go. A white patch marks a join between different parts. Two parts that belong together become one piece again.
- Take out: pull a piece well off the strip and let go, or click it and press Delete. The gap stays.
- Copy: press "Copy a piece" or hold Alt, then drag. Copies lay over what is there, or push the rest along if you choose.
- "Hear the join" plays from just before the last cut or join. Wheel zooms, shift and wheel runs the tape along; in a headset the thumbstick does both.

Recorded movement of a sound through the room belongs to the song's time, not to the tape, so it stays where it was.

## Match

**Match** compares your mix with a finished song you like. The song stays on your device. Both are heard as UHJ stereo in thirds of an octave: tone, width, and left against right. You get a numbered list of what to move, turn, flip across, spin round or give a different body, with the reason, and arrows in the room showing where. Do one, or have it all done; it then listens again. The lead and the low notes are kept ahead, and small moves are preferred. EQ is offered only for what is left. "An everyday balance" is a plain general curve for when you have no song; it guides tone and leaves width to you.

## Classic stereo, in space

Under Guide and Setups: Left centre right, Early sixties, Drummer's seat, Doubled guitars, Radio pop, Orchestra, Jazz trio, Wall of sound. Each old pan setting becomes the direction that gives the same difference between the speakers in a UHJ print. Hard over is about 15 dB, the most UHJ can give.

## Recording a move by holding

Press on a sound and keep still until its name shows a red dot, then move it. The movement is recorded in time with the song, which starts if it was stopped. Let go to stop. Undo takes it back; in a headset, steeple your hands (fingertips together, or the tips of the controllers) for half a second. A sound that is simply dragged is not recorded.

## Effects as things

The shelf under Sound, Effects has the standard effects, each done with something in the room:

| Effect | What it is here |
|---|---|
| High pass | a porthole: low notes cannot get through a small hole |
| Low pass | a blanket: each one halves how high the sound reaches |
| Band pass, telephone | both at once |
| Flanger | a real board sliding behind the sound |
| Chorus | two real doubles that drift, so their pitch bends |
| Rotary speaker | the sound whirling on the spot |
| Tremolo | a fan turning in the way, in time |
| Auto pan | a pendulum |
| Echo | a cliff at the distance that answers on the beat |
| Distortion, bit crusher | a small amplifier; gravel |

Pull the brass ring in front of a sound inward, or the pale hem above it down. Hold still on either for a moment before moving it and the sweep is recorded.

**Particles** (Shape, or the shelf): a sound is cut into sixteen bands of pitch and each band goes out from specks of its own, 4 to 160 in all. Set them out as a cloud, a rainbow, a tower, a ring or a wall; still, or swirling on the spot. Stretch the sound to spread them. The bands add up again to exactly the original, so a cloud packed into a point sounds as it did before. **Particles never overlap** is on unless you turn it off, with a switch above the tools whenever a sound is split. All split sounds are looked at together: crowded specks are eased apart, specks of the same pitch from different sounds are kept at least about seven degrees apart as heard from the chair where there is room, and each speck's swirl is held inside its own space, so no two can touch. A stereo track sends its left side to some specks and its right to others.

**Presets** are listed for each kind of instrument at the top of the same tab. They change the treatment, not the place. "Save as my preset" keeps what you have done, for use on any sound; it is stored in the session file and in this browser.

## Effects

Sound, then Effects. Say what is wrong and it gives the thing to try in the room first, then the effect. Every effect carries a note on whether a mix made of real places needs it. "Hear it without its effects" switches them all off.

## Printing

Print follows whatever you are listening to (binaural, UHJ stereo and so on) unless you choose another format.

## Knowing the instruments

Each sound's instrument comes from its picture if you chose one, else from its name, else from listening to it: where its weight lies, whether it hits or holds, how many notes it carries and whether they slide as a voice does. "Tell instruments by ear" ignores the names. It tells kick, snare, hats, kit, bass, solo voice, backing voices, guitar, piano, horn, mallets and pads apart; it cannot tell a string pad from a synth pad. If it is wrong, choose the picture yourself.

With "Snap every sound to its point" on, pressing a composition or a classic layout sends the whole song there at once.

**M** mutes the chosen sound and **O** solos it. With Shift, each lets every sound out.

## Play: an instrument in the air

**Play** opens a theremin that lives in the room as a sound of its own, so it can be moved, split, trailed or turned into an orchestra.

| Your hand | Mouse | What it does |
|---|---|---|
| forward and back | up and down the map | pitch |
| up and down | right and left | loudness |
| open | button held | sounds |
| fist | button let go | silence at once |
| palm tipped up or down | wheel | opens or closes the tone |
| more fingers raised | hold 2, 3, 4, 5 | more notes of the chord |
| second hand | right-click holds a note; more fingers on a touch screen | a second note |

"Left hand plays the bass" gives the left hand a sound of its own, one note at a time. **Record** writes what you play in time with the song; each pass is laid over the last. "Save the notes as MIDI" is for other programs.

**Shape the tone** shows one cycle of the wave. Press it and pull it like clay, or take the handles at its ends. The guide says what the tone is like, which of 27 instruments it is nearest, the one change that brings it nearer, and where the opposite change would lead. Start from a plain wave or lift one out of a sound in the mix.

## Many: one sound made many

Sound, then **Many**. Up to 48 copies, each with its own place and moment.

- **Thicken**: pairs, arcs, stacks, walls, a whole sky, a stadium. Copies are 9 to 60 ms late and drift by a few hundredths of a semitone, so they fuse with the sound and do not hollow it out.
- **Trails**: first far off, each one nearer, the last one here; or down from the sky, over your head, winding in. The copies begin early, so the near one still lands on the beat (3 seconds early at most).
- **Baffles**: boards stood in set patterns, each throwing the sound back at the moment the real path would take.
- **Halls**: the sound stays close and dry, and the walls answer one by one before the tail.
- **Ensembles**: strings, full orchestra, woodwind, brass, choir, quartet. The note is followed and each player sounds it with the harmonics of their own instrument. For one line at a time; chords and drums are recoloured instead.

## Renaissance stages

Twelve compositions under Setups: pyramid, corridor, altarpiece, apse, balconies, smoke and distance, out of the dark, golden asymmetry, frieze, dome, great diagonal, palace proportions. "Dress the parts too" also sets sizes, haze, amps and movement. Sounds stacked straight above each other are pointed out, because UHJ and stereo have no height.

## Movement and bursts

Thirty-one ways of moving copied from animals, people and things (Flight), for a whole sound or for each particle (Shape). People can step on the beat. Loud moments can throw particles outward, from a glow to an explosion. "Dragging moves" chooses what comes along when you take hold of a particle: the whole cloud, a handful, one pitch or one speck.

## Lab

Sand on a plate or a drumskin, a laser on a balloon, a dish of water, a candle by a speaker, and a camera that sees the air around you, all worked out from the physics and driven by the mix, one sound, a test tone or the microphone. The air camera shows notes below about 450 Hz.

## Sessions from other programs

Session, "Choose a session folder", or drop the folder on the room.

- **REAPER** (.rpp): tracks, edits, fades, levels, pans, folders, mutes, tempo. Not plug-ins, envelopes, stretching or MIDI.
- **Pro Tools**: the session file is a closed format. Use File, Export, Session Info as Text in Pro Tools, save it in the session folder, and tracks and edits come in from that. Without it, recordings are placed by their time stamps.
- **Logic** (.logicx): recordings placed by their time stamps, and the tempo. For edits, use File, Export, All Tracks as Audio Files.
- **.mogg**: all channels, named if the song list (.dta) comes with it. Scrambled ones are refused.

## Mid-side

A second way to plain stereo, beside UHJ. The middle leans ahead and keeps what is behind you about 11 dB down; the sides are left against right, as wide as the Mid-side width slider in Print says. In mono the sides cancel and the middle is untouched. Unlike UHJ, it cannot be opened back into surround.
