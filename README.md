# EARLIFTER

A recording program whose mixing desk is a room. Every track is an object: pick it up, carry it nearer or further, left, right, overhead or under your feet, and you hear it move.

It joins two programs. Recording, editing, plug-ins and playback come from [SoundCraft](https://github.com/storytold/soundcraft), changed here to give each track a real place in the room. The room is the EARLIFTER room, in `room-tone/`.

This is an unofficial version, based on SoundCraft by the ArtCraft team, who did not make or approve it.

**It is an early test.** SoundCraft itself is unfinished. Work on copies of your sessions.

## Download

Take the newest build from the [Releases](../../releases) page:

- **EARLIFTER-Windows.zip**: Windows 10 or 11, 64-bit
- **EARLIFTER-Mac-Intel.zip**: Intel Macs, macOS 11 (Big Sur) or later
- **EARLIFTER-Mac-Apple-silicon.zip**: M1 Macs and later

The builds are not signed with a paid certificate, so the first start needs a word from you:

- **Windows:** unzip, open `EARLIFTER.exe`, and if Windows warns you, choose More info, then Run anyway.
- **Mac:** unzip, move the app to Applications, then right-click it and choose Open, then Open again. On macOS 15 or later, open it once, then allow it in System Settings, Privacy & Security.

## Use

1. Start EARLIFTER. The recording window opens, and the room opens in your browser. Chrome or Edge is best.
2. Click Enter in the room. Your tracks are standing there.
3. Move, mute, solo, play and stop on either side. The other follows.
4. Print in the room saves the mix twice in Music, EARLIFTER: as UHJ stereo for release, and as 16-channel ambisonics to keep.

The first time the room joins a session it sets the main output to third-order ambisonics.

## In the recording window

- **Window › Open the Room** (Cmd+Shift+R) opens the room in your browser again, if you closed it.
- **Built-in plug-ins open as hardware.** You see their workings move: the leveller's lamp and photocell, the compressor's gate or clamp, the limiter's ceiling, the tape machine's reels, the plate's steel sheet, the echo chamber, the tape echo's loop, the two-deck flanger, the rotary cabinet. Beside each, *What you will hear* shows what the settings do to where the track seems to be in the room and on a UHJ stereo print.
- **Window › Guide: How Do I…** (Cmd+Shift+H): goals that lead to a mix, step by step, every built-in plug-in in plain words with an Insert button, and what each AudioSuite process does. With *Tips on knobs*, hovering any knob or parameter name says what it does.
- **Takes:** the Takes key on a track header shows its takes as lanes under what plays (labelled PLAYS), newest on top. Each take has Listen (hear it in place of what plays; Back returns), Use (put the selection, or all of it, in), stars and delete. Clicking a take selects; dragging across one uses that part. Every join gets a short crossfade, and the pieces in use are lit in their take's colour.
- **Guitar and bass gear:** a boost, an overdrive, a distortion and a fuzz pedal, a guitar amp (clean, crunch and high-gain channels, the classic passive tone stack, presence, master, sag, four cabinets and four microphone placements) and a bass amp (clean lows under a crossover, drive above, EQ, cabinets, DI blend), all written from how the circuits behave. Each window draws the note's wave in and out, the harmonics it adds (even and odd), the tone stack's curve and the cabinet's response, and says in words what you are hearing and why. The Captured Amp, which plays `.nam` captures of real gear, gets a face too. The Guide's *Guitar and bass tones* page has starting points (blues edge of breakup, classic rock crunch, tight high gain, funk clean, vintage fuzz, Motown bass, rock bass with grit), each with why, that insert their whole chain.
- **Where the gear is:** Window › Mix, click an empty insert slot on a track, then type *amp* or *pedal*, or open the Harmonic group. Or Window › Guide › *Guitar and bass tones* and press Insert on a preset.
- **Every offline process as a unit:** every process on the AudioSuite menu (and the Guide's AudioSuite tab, where each has an **Open** button) opens as its own piece of gear: an enamelled faceplate in its family's colours (dynamics, tone, time and pitch, dirt, space, utility), its name engraved, a window that draws a short sound before and after it with the knobs as they sit, and a knob or a row of lit keys for each setting. Tone shapers draw their curve instead.
- **Standard view:** the switch at the top of every unit's window (plug-ins and offline processes alike) goes back to plain sliders, and stays so in every window until you switch back.
- **Tips:** the Tips switch beside it opens what the unit does and how to use it, step by step, and how its knobs work.
- **Easy:** Window › Easy Recording and Mixing (also the first tab of the Guide) shows only the everyday jobs, one button each: new track, arm, hear the input, set good levels, record; make it louder safely, fade the ends, cut the silence, quiet the noise between notes; even out a voice, shape the tone, soften S sounds, put it in a room, add an echo, warm it up, guitar and bass tones; a limiter on the master, clear mutes and solos, bounce the mix. Tips under each say how.
- **UHJ from the desktop app:** with Setup › I/O › Main output on an Ambisonics order, stereo speakers and headphones hear the mix as first-order UHJ, the same encoder as the room's print (front sharp, what is behind carried a quarter turn out of step), and the K-14 and correlation meters read that. File › Bounce Mix has **UHJ stereo** (on by itself for an Ambisonics mix): a two-channel file that plays on any speakers and a UHJ decoder opens back into surround; off writes every Ambisonics channel. Automation: `file.bounce_mix` with `fold_down: "uhj"`. Compressors and the limiter are linked across channels and EQ is linear, so both are safe on the master; units that bend the wave (tape, the pedals, the amps, crushers) say so in their window when they sit on the master or an Ambisonics bus, since they would smear where sounds sit: put them on the tracks.
- **Panning in the room:** a track that stands in the room (the room or the headset put it there), or any track when the mix goes out as Ambisonics, pans on every Mix strip with a picture of the room from above, as the room's UHJ view draws it: you in the middle facing the front, the front half lit (stereo from UHJ keeps it sharp), the half behind dim (blurred in stereo), rings every two metres, the sound as a dot in its own colour and size, its height beside it, and its direction and distance under it. Drag the dot, or use the arrow keys, and the room and the headset follow.
- **Window › Gain Staging** explains what gain staging is and why, sets every audio track's input trim so its loud parts arrive at 0 VU (-18 dBFS) with peaks under -6 dBFS (optionally every fader to 0 dB too), and shows each track before and after. New tracks are staged by themselves as soon as they have audio. The same is in the room: Desk › *Set every track to 0 VU*.
- **On the master,** every plug-in shows Mastering readouts in place of the room picture: loudness over the whole song and the last 3 seconds, true peak, punch (peak to loudness), gain reduction, K-14 and mono safety, each with its target, a good/fix mark and what to do. Its knobs explain themselves with mastering numbers.
- Each track's lane in the edit window looks like a track on tape, with a splice mark where each clip begins and ends.
- **Multitracks in .mogg** open like any audio (File › Import › Audio, or the file browser): each part becomes its own track, named from the song list (.dta) beside it — drums, bass, guitar, vocals, keys and the backing — or in stereo pairs with no list. Scrambled ones are refused.
- **Takes from the room:** a take recorded with the microphone in the room lands in EARLIFTER as a new track, at the place it was recorded. The files are kept in `room-takes` in EARLIFTER's settings folder.
- **Window › Loudness, K-14 and Correlation**: the loudness readings, with a K-14 meter and a correlation meter read from what you hear (the UHJ fold of the Ambisonics mix).
- **The Mix window is a console.** Every strip has a CONSOLE section: EQ and filters (insert H, its curve drawn on the strip), dynamics (insert I: leveller, FET or VCA, with an amber bar for how far it is turning the sound down) and tape (insert J: drag sideways to push it). Click a part to open it as hardware; an empty part fills itself with a flat EQ, a gentle leveller or lightly pushed tape. The master's section adds K-14 and correlation. The DESK bar over the strips has *Strip on every track*, *Tape on buses and master*, *Set every track to 0 VU* (the Gain Staging window opens to show what moved) and *Console only*. Shift-click a fader to gang it; moving any ganged fader moves them all, in one Undo step. Strips have brushed-metal faceplates, ridged fader caps and walnut end cheeks. View › Mix Window › *Console Strip* and *Tape Reel* turn the section and the reel on and off.
- The room's channel strips, desk drive, bus tape, master section and master tape go to SoundCraft's own plug-ins in insert slots 8 to 10 of each track (and of the master), so the Mac's sound follows them. Leave those three slots to the room.

## Console only

In the recording window, **Window › Console Only** (or the button on the DESK bar) brings the Mix window forward with only the plug-in inserts (so amps, pedals and every other unit open from the board), the console strips, pans and faders, and the multitrack running on a reel above them: a lane per track past the head, the reels turning, a counter in hours, minutes and seconds. Drag the tape to scrub. With **Scrub sound** on (on the DESK bar), dragging plays the song at the speed you pull it; backwards plays in short pieces stepping back.

In the room, Console only puts you close to the board, every fader in reach and in sight (walk on from there; **Close to the board** brings you back); in the headset it moves you to stand at it. **Board only** is just the board, close up, with no tape and no room. Console only has its own row of tools: **Record moves** (fader moves are only a ride, not kept, unless this is on), **Scrub sound**, **Effects** (the chosen track's effects), **Desk**, **Mutes off**, **Solos off**, **Gang all**, **Strip** and **Buses and master** (the rack beside the desk), **Set every track to 0 VU**, **Sort into buses**, the **Room** switch (on, its backdrop alone, or darkness: only the desk and the tape stay), **Put the tape away**, and **Leave**.

In the headset, the tape machine stands in the room. Squeeze it to carry it anywhere. Squeeze it with both hands and pull them apart to make it, and its waveforms, as big as you like (or point at it and push the stick up and down; sideways zooms the tape). Wave an open hand left or right in front of the tape to rock it past the head; circle the hand to roll it, clockwise forward, the faster you circle the faster it goes. Its buttons switch the room and put it away; a TAPE tab on the desk brings it back.

In the room, **Console** (or K) shows just the mixing board, with the whole multitrack running on a reel of tape above it. Each lane has M (mute), S (solo) and G (gang). Shift-click a fader to gang it: moving any ganged fader moves them all together. Drag the tape to move through the song; with Scrub sound on you hear it go by.

## Mix in a headset (Quest)

1. With EARLIFTER open, a **Headset** box in the corner of the room shows an address such as `https://192.168.1.20:8443` and a six-digit code. The Mac and the headset must be on the same Wi-Fi.
2. Open that address in the Quest's browser. The certificate is made on your Mac, so the browser warns once: choose Advanced, then Proceed.
3. Type the code. The headset is remembered after that.
4. The tracks come over one by one, and the headset plays the room itself, with everything the room can do. Moves, mutes and solos you make there go back to the Mac. When you edit a track on the Mac, only that track is sent again.

Only paired headsets can reach the room. To forget them all, delete `paired-headsets.txt` in `~/Library/Application Support/EARLIFTER`.

## The room

The room starts as clean open ground, and the mix is always held still in the circle (inside the glass you hear it from the chair, as it will print). Other places are under Setups › Spaces. The UHJ guide lines are on from the start; G turns them off. The top bar is Sound, Play, Build, Setups, Session, Print and Particles. **Particles** has every sound at once, or choose a track and set its own particles. **Match** is in Session. The desk belongs to the console: Console only › **Desk** has how it is built, strip drive, tape, crosstalk, the thickness of the air, the guide floor, the glass and far sounds staying in time; Console only › **Strip** is each track's channel strip. Each sound's effects are under Setups › Effects. The Space and Lab tabs are gone.

**Elements in the air** (Build): sand, snow, mist, spray, leaves, feathers, glass dust and ash. Each answers as that material would: small grains let the lows by and catch the highs, so what passes is duller and what comes back is a scattered hiss (bright for sand and glass dust, almost nothing for snow and feathers). Choose how it moves — hanging in the air (a cloud, ring, spiral, sheet, column or waves) or blowing (drifting, swirling, in gusts, in a figure eight, rising or falling) — how scattered it is, how thick, and the wind. Blowing, what it throws back shimmers with the wind.

**The song bar** shows the whole song, start to end, with the head where you are. Click anywhere to go there. Click and drag, and it turns into running tape that rocks past the head (heard, with Scrub sound on). Ctrl or Cmd and the wheel zoom in; a sideways scroll then moves along; double-click shows the whole song again.

**Console faders** turn the level without bending the pitch: a sound pulled nearer or further by a fader arrives at its new distance too slowly to be heard as a Doppler slide.

**Effects** (top bar): standard effects, each done with a real thing in the room — copies (doubling, chorus, a choir of one, a backing pair), echoes (slapback, a valley echo, tape echo), rooms (gated reverb, a hall behind), movement (flanger, phaser, rotary speaker, auto-pan, stutter), tone (telephone, old radio, megaphone, under water, distant) and dirt (distortion, overdrive). They stack: press as many as you like; taking one off lays the rest on again. Below them, each effect by hand, with every effect that is on shown together. In the headset, pinch both hands (or squeeze both grips) in the air with a sound chosen and pull them apart or together to open or close its filter.

**Tips** (top right) opens a menu: the cards on or off, How do I…, Hear it done, Start the tour, Words and Keys. Every view that opens over the room has an × at its top right (the tracks, the waves, the tape bench, the instrument, the Tips menu, the tour, the picture window); Console only has Leave.

**Tips › Hear it done:** a tour of 53 stops, each saying how the same effect is made in an ordinary two-speaker mix and listing every part used here. *Watch the tour play by itself* runs it like a film. *Copy its palette* takes a stop's parts to paste onto your own sound. A sound is made here from nothing, then something is done to it: the effects every mixer knows, the same done with things in the room, the unusual (sand blowing round the drums, a fan, a revolving door, snow), and what only a room like this can do (every pitch in its own place, a sound behind you or under the floor, as big as a mountain). Each stop says what you hear and how it is done, and has Plain to hear it without. End the tour and your session comes back; Keep this keeps the stop.

**The picture:** Session › *Choose a video to watch with the mix*, or drop a video file on the room. It plays on a screen standing in the room, in step with the song: it plays, pauses and follows every click and scrub. Set where in the song it starts (or *Start it here*), its size, distance and height, show it in a window over the room too, or bring its own soundtrack in as a sound. In the headset, squeeze the screen to carry it anywhere; point at it and push the stick up or down to size it. A **360** video goes all the way round you, and a **180** video across the front, as a sky you stand inside: place each sound where its thing is in the picture. A 180 picture is the half UHJ carries most clearly, and behind you stays open and dark for sounds of your own. Stereo pictures (top and bottom, or side by side) give each eye its own half in the headset. The kind is guessed from the file (2:1 is taken as 360; names with 180, 360, TB or SBS are read) and can be changed in Session, with *Turn the picture* to line its front up with the mix and *Hide the ground and walls* (the sounds, the desk and the guide lines stay). The video is not kept inside a saved .room: choose it again after opening one.

**New session:** **New** in the top bar, or Session › *New session*, empties the room: no sounds, nothing built, the clean open ground. What was open, saved or not, is kept a step back: Session › *Bring back the last session* fetches it again.

**Open recent:** **Open** in the top bar lists Open a file…, New session, Bring back the last session, and the recent sessions (also at the foot of Session). Each one is a file this browser may open again (Chrome and Edge), or a copy the browser keeps itself whenever you save, open something else or start a new session, which works in every browser, the headset's included: the newest of each name, eight at most.

**Amps and pedals:** the same gear as the desktop app's, the same circuits behaving the same way: a boost, an overdrive, a distortion, a fuzz and a compressor pedal, a guitar amp (Clean, Crunch and High gain, the classic tone stack, presence, master, sag, four cabinets, four microphone placements) and a bass amp (clean lows under a crossover, drive above, EQ, cabinets, DI blend). Open them from Sound › Body › *Amps and pedals*, from **Amps and pedals** on the console's tools, from the palette (each unit is listed there, with × and →), or from the palette's + under *Amps and pedals*. They sit in the rack as gear: stompboxes with a lit footswitch and a window drawing what the clipping does to the wave, amp heads with their channel, cabinet and microphone and a window drawing the tone stack and the cabinet's curve. Arrows move a unit in the chain, × takes it out. *Starting tones* puts a whole chain on the sound: blues edge of breakup, classic rock crunch, tight high gain, funk clean, vintage fuzz lead, Motown bass, rock bass with grit. Tips on every knob say what it does and how. The sound still plays from its place in the room, through the room. (The chain is not sent to a linked desktop app yet; put the same gear on the track there.)

**Choosing and seeing:**
- **The chosen sound** wears a thick dark ring with a bright edge, drawn over everything. Its row in the list turns light.
- **Several at once:** in the list, Ctrl (Cmd on a Mac) and a click adds a sound to the ones in hand. Shift and a click takes in every sound between. Each row lights up as it is taken in hand; nothing else in the list moves.
  - Moving or turning the chosen one carries the rest with it.
  - M and O mute and solo them all.
  - Ctrl or Cmd with M mutes everything, or unmutes everything if anything is muted. Ctrl or Cmd with O unsolos everything. Ctrl or Cmd, Shift and O opens a session.
  - A muted channel is red in the list and a soloed one yellow, with an M or S tag.
- **View** (or I): show or hide the specks, the cones that show which way each sound points, the lines to the floor, the names, the drawn paths and the ring. You can also fade the sounds not in hand.
- **J:** only the sound or sounds in hand stay in view, and J again shows everything. Nothing in View changes what is heard.
- **The palette** (L) is shaped like a painter's palette, with a dab of paint for every part on the sound (yellow effects, red parts of the sound, blue things in the room, green the place). Its **+** opens every effect that can go on one track, in trees: Standard effects, Effects by hand, Things in the room, The sound itself, with a box to find one by name or by what it does. Click a sound to see every part acting on it, each with × to take it away and → to open its controls. Copy, Paste over and Paste on top move a whole palette between sounds. In the headset, bring the palms together to copy and the fists together to paste.
- **Tools:** 1, 2 or 3 picks up Move, Turn or Stretch, and pressing the same number again puts it down. 4 to 9 are Steer, Walk only, Guide, Record, Waves and Weave. Every button in the row shows its key, and Reset (0) sits under the row.
- **Things kept for one sound** (put there by an effect or a preset, or set so in their controls) are drawn as a ghost: almost clear, with their edges in their sound's colour, and every other sound passes through them. **Join another sound** lets one more sound use it. **Introduce it to the room** puts it in the world for every sound, like a bus they all go through, and it is drawn solid. **Keep it for … only** takes it back.
- **Going through the sounds:** Tab goes to the next sound and Shift Tab to the one before; ◀ Back and Next ▶ over the list do the same. With sounds soloed, it goes through the soloed ones only. **Solo follows** solos each sound in turn, alone, to audition the tracks one by one. **Turn to it** (on to start) turns your view to each one. In Console only the view stays on the desk.
- **The desk keeps you mixing:** moving a fader, pan or any desk control no longer turns your view to that sound, opens its panel or brings up its palette.
- **Carrying:** Ctrl or Cmd and a click on a sound picks it up, along with any others in hand. Walk and turn, and it comes with you, keeping its place in front of you. Click again or press Esc to set it down. In the headset, keep the trigger or the pinch on a sound and travel.
- **Resetting:** Z puts the chosen sound back to its first size. Double-click a sound to straighten its turn; with a Turn lane, that writes a point at that moment. Sound › Shape › *Make this its resting pose* sets what both go back to. Home or **Centre me** puts you back in the chair.
- **Touch screens:** the Walk and Look sticks appear on a phone or tablet. A double tap is a double-click; a long press shows a tip.

## Moving round the room

- **N, or Walk only:** nothing in the room can be chosen or lit up, so the keys and the mouse only ever move you. The desk still works.
- **Walking:** W A S D walk and strafe; the arrows turn you left and right and look up and down. With a sound chosen and Steer on, the same keys move the sound instead; hold **Shift** and they always move you, and a Shift-click or Shift-drag on a sound only looks round (the tools' second ways — Turn's other axis, Stretch every way, a handful of specks — are on Alt).
- **Speed:** **[** slower, **]** faster, for walking, turning and steering (also in Session). In the headset the stick goes as fast as it is pushed, and when you walk by circling a hand, the other hand sets the pace: a fist is slow, an open hand fast.
- **In the headset:** circle an open hand in front of you to walk where you are looking: clockwise forward, the other way back, faster as you circle faster (near the tape machine the same circling rolls the tape instead). With controllers, hold both triggers and push a stick to travel, whatever the stick would otherwise move.
- **Turning to what you choose:** choosing a sound you cannot see (from the list or the tracks) turns you to look at it, outside Console only. The note that says so has **Look back** and **Stop turning me**; Session › *Turn to face a sound I choose* switches it back on. Your own arrows or mouse look take over at once.
- **Click to steer:** click a sound and the keys steer it; click the sky or the ground and they walk you again. Session › *Click a sound to steer it* turns this off.
- **Renaming:** double-click a track's name in the list, in Tracks, or on the tape in Console only (or use Rename on the console row, or the Name box in Particles and Setups › Effects). Enter keeps it, Esc does not, Undo takes it back. Linked to EARLIFTER, the track is renamed there too. (The whole thing is now called **EARLIFTER**, the app included: on first start it moves its settings and paired headsets over from the old Room Tone Studio folders. New prints go to Music › EARLIFTER; earlier ones stay in Music › Room Tone Studio. Its opening page is a listener, mouth open, with long rocker hair, whose eyes follow the ambisonic figure (a circle holding five circles) as it drifts above his head; two strings from it hold his long ears up and lean them after it. The orb sounds as the page opens, floating round your head where the figure floats round his, encoded as UHJ (wear headphones); where the browser holds sound back, it starts at the first click or key and fades as you go in. A still of it is the page's preview picture and icon.)
- **Esc** lets go of the chosen sound, so the keys walk you again (with a sound chosen and Steer on, W A S D move the sound).
- **Drawing:** the view goes above the floor; W A S D slide over it, the arrows turn and tilt it. **Done drawing** (or Esc) stops and takes you back to the view you were in.
- **Loop:** drag along the ruler in Tracks to loop a part (half a second or longer); double-click the ruler to loop the whole song again; Undo takes a new loop back. A room linked to EARLIFTER starts with the loop off.

## What does not work yet

- On the Mac, position, distance and size reach the sound, and so do the strips, the desk's drive and tape, and the master section (as SoundCraft's plug-ins). Crosstalk does not yet. Materials, shapes, turning, effects, particles, copies, walls and rooms do not yet.
- A sound that flies is followed as it plays, but a print hears it standing still.
- Live sound is a plain stereo pair. UHJ is made when printing.
- Changes on the Mac reach the headset when the song is stopped, a few seconds after the edit.

## Build it yourself

On a Mac: install Apple's command line tools (`xcode-select --install`) and Rust (https://rustup.rs), then run `bash scripts/build-on-mac.sh`. It leaves the app in `dist`.

Step by step: `scripts/prepare.sh` fetches SoundCraft at a fixed version and applies `patches/`. Then, in `build/soundcraft`: `cargo build --release --locked -p soundcraft`. The recipe in `.github/workflows/build.yml` makes all three downloads. `app/room-tone.html` is built from `room-tone/` with `npm install` and `node build.mjs`.

## License

AGPL-3.0-or-later for the whole, because the EARLIFTER room is built on [openDAW](https://github.com/andremichelle/openDAW). SoundCraft's own parts stay MIT or Apache-2.0. See `NOTICE.md`.
