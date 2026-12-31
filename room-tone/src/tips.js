// Tips: what every control does, how to get where you want to go, and the words of sound. H (or the Tips button)
// switches them on and off; ? opens the guide. Point at anything while they are on and a card says what it is, how to
// use it, what it would be called in an ordinary DAW, and how it was done on tape. Written for someone who has never mixed.
const ON = "roomtone.tips", SEEN = "roomtone.tips.seen"

// ---- every control -------------------------------------------------------------------------------------------------
// t: title, does: what it does, how: how to use it, daw: its name in an ordinary DAW, tape: how a tape studio did it,
// words: glossary entries that go with it.
export const TIPS = {
    // the bar along the top
    "m:sound": {t: "Sound", does: "Everything about the sound you have chosen: where it stands, its shape and body, what it is made of, the forces on it, its effects and how it moves.", how: "Click a sound in the room first, then open Sound. The tabs along the top of the panel go from where it is (Place) to how it moves (Flight).", daw: "The channel strip of one track: pan, fader, inserts and automation, all in one place.", words: ["Pan", "Fader", "Insert"]},
    "m:play": {t: "Play", does: "An instrument in the air that you play with your hands or the mouse, and the tone it plays with.", how: "Choose an instrument, then move over the lines of light. Forward is higher, up is louder. Record keeps what you play as a new sound.", daw: "A virtual instrument on an instrument track, with its synth's tone controls.", words: ["Sine wave", "Sawtooth", "ADSR"]},
    "m:space": {t: "Space", does: "The place you are mixing in: open ground, a studio, a stairwell, a cathedral, a cave. Its echo is shared by every sound.", how: "Pick a place under Where you are, then set how much it answers, how big it is and how soft its walls are.", daw: "The shared reverb on an aux return that every track sends to.", tape: "The echo chamber: a speaker in a tiled room, picked up by a microphone and mixed back in.", words: ["Reverb", "Echo chamber", "Room modes"]},
    "m:desk": {t: "Desk", does: "The mixing desk every sound passes through before it enters the room: how it is built, how hard it is driven, and tape on the whole mix.", how: "Straight wire is clean. Solid state and Class A iron add the colour of a console when pushed. Tape rounds the peaks of the whole mix.", daw: "Console emulation and tape saturation plug-ins on every channel and on the master.", tape: "Driving the console and the tape machine a little hot, for warmth.", words: ["Saturation", "Headroom", "Tape"]},
    "m:way": {t: "Build", does: "Walls, rooms, screens and tubes you stand in the room so they decide where sound can go: what it bounces off, what blocks it, what rings.", how: "Turn on Draw it on the floor, choose a piece, then drag where it goes. Walls join end to end.", daw: "There is no ordinary equivalent: it does with real obstacles what filters, ducking and reverbs fake.", words: ["Absorber", "Diffuser", "Comb filtering"]},
    "m:setups": {t: "Setups", does: "Ready-made compositions and treatments: press one and every sound goes to the place that suits its instrument.", how: "Places sets where sounds stand. Packages change how they are treated. Arrangements load a whole finished layout. Undo brings yours back.", daw: "Mix templates and channel-strip presets.", words: ["Anchor", "Stereo image"]},
    "m:match": {t: "Match", does: "Brings your mix toward a song you like, by moving things first rather than piling on effects.", how: "Choose a song file to match. It stays on this device.", daw: "Referencing: comparing your mix against a finished commercial song.", words: ["Reference", "Fletcher–Munson"]},
    "m:lab": {t: "Lab", does: "Sand, a laser, water, a candle and air, worked by your own mix as it plays, so you can see what sound does to real things.", how: "Pick a rig; it stands in front of you while the song plays.", words: ["Transient", "Sub-bass"]},
    "m:files": {t: "Session", does: "The song you are working on: its name, saving and opening, and bringing sounds in.", how: "Drop audio files, a zip of stems or a session folder (REAPER, Logic, Pro Tools) on the room, or choose them here.", daw: "File: new, open, save, import audio.", words: ["Stem"]},
    "m:export": {t: "Print", does: "Writes the finished mix to a file: UHJ stereo for release, binaural for headphones, ambisonics to keep, or a Dolby Atmos master.", how: "UHJ stereo is the one for music releases: it plays on any stereo and a UHJ decoder opens it back into surround.", daw: "Bounce Mix, or Export.", tape: "Printing the mix down to a two-track master tape.", words: ["UHJ", "Bounce", "Dither", "Ambisonics"]},
    "#tipsbtn": {t: "Tips", does: "A menu: these cards on and off, How do I…, Hear it done (the tour of effects), the words of sound, and every key.", how: "H switches the cards, ? opens the guide."},
    "#dust": {t: "Particles", does: "The particles tab: every sound at once, or choose a track and set its own particles: how many, how they spread, how they hold together.", how: "P opens it. Shift P puts every sound into particles, and back", daw: "Granular processing, or a wide pad made by effects.", words: ["Granular"]},
    "#save": {t: "Save", does: "Saves the session.", how: "Ctrl or Cmd and S. Add Shift to save it as a new file.", daw: "File › Save."},
    "#saveas": {t: "Save as", does: "Keeps this file as it is and carries on in a new one.", how: "Ctrl or Cmd, Shift and S.", daw: "File › Save As (or Save Copy In)."},
    "#undo": {t: "Undo", does: "Takes back the last change, recorded moves included.", how: "Ctrl or Cmd and Z. In a headset, steeple your hands (fingertips together) for half a second.", daw: "Edit › Undo."},
    "#viewbtn": {t: "View", does: "Switches between sitting in the chair and looking down from above.", how: "Press V. From above you can see the whole layout at once.", daw: "Like switching between the Mix and Edit windows: one view to hear from, one to arrange in."},
    "#vr2": {t: "Headset", does: "Enters the room in a VR headset.", how: "In the headset, reach and grab sounds with your hands; every gesture has a mouse equivalent."},
    "#vr": {t: "Enter in the headset", does: "Opens the room in a VR headset, life size.", how: "Grab sounds with your hands. Steeple your hands to undo."},
    "#ar2": {t: "My room", does: "Mixes in your own room, with the sounds standing among your furniture (on headsets that can see through)."},
    "#ar": {t: "Mix in my own room", does: "The sounds stand in your real room, seen through the headset's cameras."},
    "#enter": {t: "Enter the studio", does: "Starts the room and its sound. Browsers only allow sound after you press something."},
    "#shut": {t: "Close", does: "Closes the panel."},
    "#pface": {t: "Picture and name", does: "Changes the picture a sound is shown as, and its name.", how: "Pictures are chosen from the name, or by ear when the name says nothing."},
    "#uhjback": {t: "Use UHJ", does: "Puts listening back on UHJ stereo, the way your mix will sound as a stereo release.", words: ["UHJ"]},
    "#uhjoff": {t: "Keep this", does: "Keeps the listening you chose and hides the note about UHJ."},
    "#apart": {t: "Particles apart", does: "Holds the particles of a split sound apart, or lets them drift together."},
    "#grip": {t: "Grip", does: "What moves when you drag a particle: one, or a handful. Alt swaps for one drag.", words: ["Granular"]},
    "#consolebar": {t: "Console tools", does: "Only what a mix on faders needs: record moves, mutes and solos off, gang, the chosen strip, buses and master, gain staging, buses, the room switch and the tape.", how: "Fader moves are a ride unless Record moves is on."},
    "m:effects": {t: "Effects", does: "Standard effects — doubling, chorus, slapback, gated reverb, flanger, telephone and more — each done with a real thing in the room, any number at once. Below them, each effect by hand.", how: "Choose the track, then press as many as you like. Take them all off, or Undo."},
    "#centrebtn": {t: "Centre me", does: "Back in the chair, looking straight ahead at the middle of the mix. In Console only, back at the board.", how: "Home, at any time. In the headset, the left controller's lower button, or this."},
    "#palettebtn": {t: "Palette", does: "Shows everything making the chosen sound: each effect, each part of the room working on it, the place. × takes one away, → opens its controls. Copy and paste a palette onto another sound.", how: "L, or this button. In the headset: palms together to copy, fists together to paste on top."},
    "#walkonly": {t: "Walk only", does: "Nothing in the room can be chosen or lit up: the keys and the mouse only move you. The desk still works.", how: "N, or this button. W A S D walk, the arrows look round. Press it again to choose things.", daw: "Like locking the edit so a stray click changes nothing."},
    "#drawdone": {t: "Done drawing", does: "Stops drawing and takes you back to the view you were in.", how: "Esc does the same."},
    "#steer": {t: "Steer", does: "On: the keys move the sound you have chosen. Off: they walk you round the room.", how: "W and S near and far, A and D round you, arrow up and down for height, left and right to turn it, E and Q bigger and smaller. Off, or with Shift held: W A S D walk and strafe, the arrows turn you and look up and down. In the headset: circle an open hand in front of you to walk (clockwise forward, the other way back), or hold both triggers and push a stick."},
    "#guidebtn": {t: "Guide", does: "Lines on the floor that show where each direction lands in plain stereo and in a UHJ print: centre, halfway, the clean edge, the widest, behind.", how: "Press G. Keep the sounds that matter most (lead voice, kick, bass, snare) in the green front zone.", daw: "There is none: an ordinary pan knob cannot tell you how a sound behind you will print.", words: ["UHJ", "Anchor", "Mono"]},
    "#rec": {t: "Record", does: "Arms recording of moves: whatever you change while the song plays is kept, in time with it.", how: "Press R, play, then move sounds. Or just press on a sound and keep still until a red dot shows, then move it.", daw: "Automation in Latch or Touch mode.", tape: "Two engineers riding the faders live during the mixdown, rehearsing it until it was right.", words: ["Automation"]},
    "#wavesbtn": {t: "Waves", does: "Shows every sound's own wave: which sounds clash in the same notes, and which are being squeezed.", how: "Press F. Where two waves overlap, move one of the sounds: higher, further, or round to the side.", daw: "A spectrum analyser and a masking meter, side by side.", words: ["Masking", "Compression", "Spectrogram"]},
    "#weavebtn": {t: "Weave", does: "Pulls pitches out of a sound like threads, so a muddy or harsh part can be lifted out and put somewhere else.", how: "Press B, then pull a thread away from the sound.", daw: "EQ, or splitting a track by frequency onto two tracks.", words: ["EQ", "Boxy"]},
    "#weaveback": {t: "Put every thread back", does: "Returns every pulled thread to its sound."},
    "#tapebtn": {t: "Tape", does: "One track as a strip of tape: cut it, lift a piece, glue it in elsewhere.", how: "Press C. S cuts at the line, Delete removes the piece you chose, drag a piece to move it.", daw: "The Edit window: the timeline with clips you cut and move.", tape: "The razor blade and the splicing block, with the cut marked in wax pencil.", words: ["Splice", "Crossfade"]},
    "#tracksbtn": {t: "Tracks", does: "A normal track layout in front of the desk, for cutting and arranging.", how: "Press T. X splits at the line, Ctrl or Cmd and D copies, Delete removes what is picked.", daw: "The Edit window's track list and timeline.", words: ["Comping", "Playlist"]},
    "#home": {t: "Back to the start", does: "Goes back to the start of the song.", daw: "Return to zero."},
    "#play": {t: "Play", does: "Plays or stops the song.", how: "Space bar.", daw: "The transport's Play and Stop."},
    "#loop": {t: "Loop", does: "Plays the song round and round, or the part you marked.", how: "Drag along the ruler in Tracks to loop a part. Double-click the ruler to loop the whole song again. Undo takes a new loop back.", daw: "Loop playback."},
    "#listen": {t: "Listen as", does: "How you hear the room: UHJ stereo (as it will be released), headphones (binaural, follows your head), mid-side or a microphone pair.", how: "Mix on UHJ when the release is stereo; switch to Headphones to hear height and behind clearly.", daw: "The monitor path, or a monitoring plug-in.", words: ["UHJ", "Binaural", "Mid-side"]},
    "#vol": {t: "Volume", does: "How loud you hear it. It changes nothing in the mix or the print.", daw: "The monitor level knob."},
    "#scrub": {t: "Song position", does: "Where you are in the song. Drag to go anywhere.", daw: "The timeline ruler and playhead."},
    "#reset": {t: "Reset", does: "Undoes what the tool in your hand does: back in front of you, straightened, or its first size. Shift resets everything about the sound.", how: "Press 0."},
    "tool:Move": {t: "Move", does: "Dragging a sound moves it round you.", how: "Press 1. Press it again to put the tool down: then dragging only looks round.", daw: "Panning and fader, in one drag."},
    "tool:Turn": {t: "Turn", does: "Dragging a sound turns it, so it faces you or away. A sound that faces away is duller, like a guitar amp turned from the microphone.", how: "Press 2.", words: ["Off-axis"]},
    "tool:Stretch": {t: "Stretch", does: "Dragging a sound makes it bigger or smaller. Small is a point, big is wide and wrapped round you.", how: "Press 3.", daw: "Stereo width.", words: ["Stereo image"]},
    "k:KeyW": {t: "W: nearer", does: "Brings the chosen sound nearer: louder, clearer, more direct.", daw: "Fader up, a touch less reverb send.", words: ["Depth"]},
    "k:KeyS": {t: "S: further", does: "Sends the chosen sound further away: quieter, softer, more of the room around it.", daw: "Fader down, darker, more reverb.", words: ["Depth", "Pre-delay"]},
    "k:KeyA": {t: "A: round to the left", does: "Moves the chosen sound round you to the left, at the same distance.", daw: "Pan left."},
    "k:KeyD": {t: "D: round to the right", does: "Moves the chosen sound round you to the right.", daw: "Pan right."},
    "k:KeyQ": {t: "Q: smaller", does: "Shrinks the chosen sound toward a point: tight and focused, safest for kick and bass.", daw: "Narrower stereo width."},
    "k:KeyE": {t: "E: bigger", does: "Makes the chosen sound bigger, until it wraps round you.", daw: "Wider stereo width, without a widener that collapses in mono."},
    "k:ArrowUp": {t: "Up: higher", does: "Raises the chosen sound. Height lets sounds sit apart without cutting them with EQ.", words: ["Height"]},
    "k:ArrowDown": {t: "Down: lower", does: "Lowers the chosen sound, below your feet if you like."},
    "k:ArrowLeft": {t: "Left: turn", does: "Turns the chosen sound to its left.", words: ["Off-axis"]},
    "k:ArrowRight": {t: "Right: turn", does: "Turns the chosen sound to its right."},
    // the tabs of a sound
    "tab:Place": {t: "Place", does: "Where the sound stands: how near, how far round, how high, which way it faces, how strong it is at the source.", daw: "Pan, fader and gain."},
    "tab:Shape": {t: "Shape", does: "Its shape and size, and splitting it into particles.", daw: "Stereo width and spread."},
    "tab:Body": {t: "Body", does: "What it is made of and how it rings, its surface, and playing it through an amplifier of any size.", daw: "Saturation, amp simulation and resonance.", tape: "Re-amping: playing a track out through a real amplifier and recording it again.", words: ["Saturation", "Re-amping"]},
    "tab:Forces": {t: "Forces", does: "The sound's own force moving things: loud moments pushing it away, a heavy door that opens only when it pushes hard. This is where levelling happens.", daw: "Compression, gating and ducking.", words: ["Compression", "Gate", "Ducking"]},
    "tab:Effects": {t: "Effects", does: "Effects shown as things: a porthole for a high pass, a blanket for a low pass, and the rest, each with a word on whether a mix made of real places needs it.", daw: "Insert effects.", words: ["EQ", "High pass", "Low pass"]},
    "tab:Many": {t: "Many", does: "One sound as many: a troupe of copies, each a little different.", daw: "Doubling and chorus.", tape: "ADT: a second tape machine playing the voice a few milliseconds late.", words: ["ADT", "Doubling"]},
    "tab:Flight": {t: "Flight", does: "Gives a sound a life of its own: it walks, flies, spins or follows a path you draw.", daw: "Automated panning and modulation.", words: ["Automation", "Leslie"]},
    // rows in the panels, by their label
    "row:Near or far": {t: "Near or far", does: "How far the sound is from your ear. Nearer is louder, brighter and drier; further is quieter and has more of the room.", daw: "The fader, with reverb and a little high cut together.", words: ["Depth", "Pre-delay"]},
    "row:Around you": {t: "Around you", does: "Its direction round you: ahead, to the side, behind.", daw: "The pan knob, extended all the way round.", words: ["Pan"]},
    "row:Height": {t: "Height", does: "How high it is, from under your feet to overhead.", how: "Kick and bass low, voice at ear height, hats and air above."},
    "row:Turned": {t: "Turned", does: "Which way it faces. Facing away is softer and duller.", words: ["Off-axis"]},
    "row:Tipped": {t: "Tipped", does: "Whether it looks up or down."},
    "row:Rolled over": {t: "Rolled over", does: "Rolls it onto its side."},
    "row:Aim": {t: "Aim", does: "Whether it spills all round or beams forward like a horn.", words: ["Polar pattern"]},
    "row:Placement guide": {t: "Placement guide", does: "Shows the floor lines for stereo and UHJ.", words: ["UHJ"]},
    "row:Snap every sound to its point": {t: "Snap every sound to its point", does: "When you press a composition, every sound goes straight to its place in it."},
    "row:Tell instruments by ear": {t: "Tell instruments by ear", does: "Listens to each sound to tell what instrument it is, instead of going by its name."},
    "row:Guide to": {t: "Guide to", does: "Which guide is drawn on the floor: the UHJ lines, or a composition from painting (vanishing point, triangle, golden section…)."},
    "row:Renaissance stages": {t: "Renaissance stages", does: "Places the whole song like a Renaissance painting: the front half is the stage, behind you is for accents."},
    "row:Classic stereo, in space": {t: "Classic stereo, in space", does: "Familiar stereo layouts (early sixties, drummer's seat, radio pop, orchestra) set out in the room."},
    "row:Set it on a line": {t: "Set it on a line", does: "Puts the sound exactly on one of the guide lines, from Centre (strongest, safest in mono) to Straight behind (air only).", words: ["Mono", "Anchor"]},
    "row:Strength at the source": {t: "Strength at the source", does: "How loud the sound is where it stands, before distance does anything.", daw: "Clip gain, or the input trim.", tape: "The preamp's trim."},
    "row:Pushed into the desk": {t: "Pushed into the desk", does: "Drives the sound harder into its strip's own amplifier, for colour, with the same loudness out.", daw: "Input drive on a console emulation.", words: ["Saturation"]},
    "row:Shape": {t: "Shape", does: "The shape the sound takes: sphere, cube, a long line, a zigzag, a spiral…"},
    "row:Whole size": {t: "Whole size", does: "How big the sound is, from a coin to a mountain.", daw: "Stereo width."},
    "row:Runs along its body": {t: "Runs along its body", does: "Whether the sound plays all at once, or travels from one end of its body to the other."},
    "row:Made of": {t: "Made of", does: "What the sound's body is made of, which decides how it rings.", words: ["Resonance"]},
    "row:How much it rings": {t: "How much it rings", does: "How long and how strongly its body rings."},
    "row:Surface": {t: "Surface", does: "Its surface, which colours the sound that leaves it."},
    "row:Play it through an amplifier": {t: "Play it through an amplifier", does: "Plays the sound out through an amplifier as big as the sound: a matchbox radio or a house.", how: "A tiny amplifier cuts the lows and highs so a part cuts through; a huge one adds weight.", daw: "Amp simulation, or band-pass filtering.", tape: "Re-amping.", words: ["Re-amping", "Bracketing EQ"]},
    "row:Spring": {t: "Spring", does: "Loud moments push the sound away and quiet ones let it lean in, so it stays level.", daw: "A compressor.", words: ["Compression"]},
    "row:Weight": {t: "Weight", does: "How quickly the spring answers: a feather snaps back, an anvil sways.", daw: "Attack and release."},
    "row:Heavy door": {t: "Heavy door", does: "A door that opens only when the sound pushes hard enough, so quiet spill between notes stays shut out.", daw: "A noise gate.", words: ["Gate"]},
    "row:Shoved aside by": {t: "Shoved aside by", does: "Another sound that shoves this one out of the way when it plays, like a guitar stepping back for the voice.", daw: "Side-chain ducking.", words: ["Ducking"]},
    "row:Speed": {t: "Speed", does: "How fast it moves."},
    "row:Reach": {t: "Reach", does: "How far it travels."},
    "row:Spin on the spot": {t: "Spin on the spot", does: "Spins the sound where it stands, like a rotating speaker.", words: ["Leslie"]},
    "row:Where you are": {t: "Where you are", does: "The place round you, and the echo it gives every sound.", words: ["Reverb"]},
    "row:How much it answers": {t: "How much it answers", does: "How loud the place's echo is.", daw: "Reverb return level."},
    "row:Size of the place": {t: "Size of the place", does: "How big the place is: bigger means a longer echo.", daw: "Reverb time, or decay."},
    "row:Softness of the walls": {t: "Softness of the walls", does: "Bare stone rings bright; velvet soaks up the highs.", daw: "Reverb damping."},
    "row:Thickness of the air": {t: "Thickness of the air", does: "Fog takes the highs off sounds that are far away.", daw: "Air absorption."},
    "row:Hold the mix still in the circle": {t: "Hold the mix still in the circle", does: "Inside the glass you hear the mix from the chair, as it will print, wherever you lean. Walk out and you hear it from where you stand."},
    "row:Glass round the desk": {t: "Glass round the desk", does: "Every sound as a light on the glass in its own direction, and a mirror at the top for what is behind you."},
    "row:Far sounds stay in time": {t: "Far sounds stay in time", does: "Off: sound takes as long to reach you as it really would, so far sounds arrive late."},
    "row:Built with": {t: "Built with", does: "How the desk is built: straight wire (clean), solid state, or class A iron (warm when pushed).", words: ["Saturation"]},
    "row:Strip drive": {t: "Strip drive", does: "How hard every sound is driven through the desk before it enters the room.", words: ["Saturation", "Headroom"]},
    "row:Tape": {t: "Tape", does: "Tape on the whole mix: rounds the peaks and thickens the bottom.", tape: "Mixing down to tape and letting it compress the peaks.", words: ["Tape"]},
    "row:Crosstalk": {t: "Crosstalk", does: "Treble leaking between left and right, as on an old console."},
    "row:Show the sound waves": {t: "Show the sound waves", does: "Same as Waves (F): each sound's wave, what clashes and what is squeezed.", words: ["Masking"]},
    "row:Draw it on the floor": {t: "Draw it on the floor", does: "Lets you draw walls and pieces on the floor by dragging.", how: "Shift keeps to 15 degree steps; Escape stops."},
    "row:Format": {t: "Format", does: "What the print is: UHJ stereo for release, Atmos for streaming services that take it, binaural for headphones, ambisonics to keep.", words: ["UHJ", "Binaural", "Ambisonics"]},
    "row:Depth": {t: "Depth", does: "Bits per sample: 16 for CD, 24 for masters, 32 float for keeping everything.", words: ["Bit depth", "Dither"]},
    "row:Heard from": {t: "Heard from", does: "Prints the mix as heard from the chair, or from where you stand now."},
    "row:Bring peaks to -1 dB": {t: "Bring peaks to −1 dB", does: "Turns the print up or down so its loudest peak is 1 dB under the top, leaving room for streaming conversions.", words: ["Headroom"]},
    "row:Name": {t: "Name", does: "The session's name, used for its files."},
    "row:Instrument": {t: "Instrument", does: "Which instrument the hands play."},
    "row:Notes to land on": {t: "Notes to land on", does: "Pulls your playing toward the notes of a scale, so it stays in tune."},
    "row:Home note": {t: "Home note", does: "The key of the scale."},
    "btn:Mute": {t: "Mute", does: "Silences this sound.", how: "M.", daw: "Mute."},
    "btn:Unmute": {t: "Unmute", does: "Lets it be heard again.", how: "M."},
    "btn:Solo": {t: "Solo", does: "Hears only this sound (and anything else soloed).", how: "O.", daw: "Solo.", words: ["Solo"]},
    "btn:Remove": {t: "Remove", does: "Takes the sound out of the room. Undo brings it back."},
    "btn:Reset place": {t: "Reset place", does: "Puts the sound back in front of you."},
    "btn:Reset turn": {t: "Reset turn", does: "Straightens it so it faces you."},
    "btn:Stop motion": {t: "Stop motion", does: "Stops everything that moves it."},
    "btn:Face me": {t: "Face me", does: "Turns it to face you."},
    "btn:Record a flight": {t: "Record a flight", does: "Records a path: drag or carry the sound through the air and it repeats your movement.", daw: "Drawing pan automation.", words: ["Automation"]},
    "btn:Print to WAV": {t: "Print to WAV", does: "Writes the mix to a WAV file in the format chosen above.", daw: "Bounce Mix.", words: ["Bounce"]},
    "btn:Save": {t: "Save", does: "Saves the session.", how: "Ctrl or Cmd and S."},
    "btn:Open": {t: "Open", does: "Opens a saved session.", how: "Ctrl or Cmd and O."},
    "#consolebtn": {t: "Console only", does: "Just the mixing board and the multitrack on a reel of tape: for mixing on faders alone.", how: "Press K. Each lane on the tape has M (mute), S (solo) and G (gang). Shift-click a fader to gang it; moving any ganged fader moves them all. Drag the tape to move through the song.", daw: "The Mix window, with the tracks above it.", tape: "A console in front of a 24-track machine.", words: ["Bus", "Automation"]},
    "tab:Strip": {t: "Strip", how: "In Console only (K), the Strip button on the console row.", does: "The track's channel strip, as on a console: trim, filters, a four-band EQ, a leveller, compressor or limiter, and out to a mix bus. The rack below the room shows it as hardware.", daw: "The channel strip of a console-style DAW, with EQ and dynamics built in.", words: ["EQ", "Compression", "Bus"]},
    "hw:input": {t: "Input", does: "How loud the track arrives at its strip, on a VU meter. 0 VU is −18 dBFS, the level every stage after it is set for.", how: "Play the song, then press Set to 0 VU, or turn Trim until the needle swings round 0 on the loud parts.", daw: "Clip gain or input trim, watched on a VU meter.", tape: "Setting the level to the tape machine's calibration tone.", words: ["Gain staging", "VU"]},
    "rig:boost": {t: "Boost pedal", does: "Turns the guitar up before the amp, clean, with a touch of treble if you want it. Into a driven amp it tightens the low end and adds gain.", how: "Put it first. Boost sets how much; Level what comes out. For tighter high gain, boost into the amp rather than turning the amp's Gain up.", daw: "A clean boost pedal before the amp sim.", words: ["Gain staging"]},
    "rig:overdrive": {t: "Overdrive pedal", does: "Soft clipping that bites only above about 720 Hz, so the low end stays tight and the mids come forward.", how: "Low Drive and Level up pushes an amp harder; high Drive is a crunch of its own. Tone sets how bright the clipping is.", daw: "A mid-hump overdrive pedal.", words: ["Distortion"]},
    "rig:distortion": {t: "Distortion pedal", does: "Hard clipping: bright, buzzing odd harmonics, all of the signal driven.", how: "Drive for how much, Tone to tame the fizz, Level to match the bypassed volume so the switch only changes the colour.", daw: "A hard-clipping distortion pedal.", words: ["Distortion"]},
    "rig:fuzz": {t: "Fuzz pedal", does: "A starved transistor: lopsided clipping with even harmonics, and a sputter as notes die.", how: "Fuzz for how much, Bias to starve it (more sputter and gate), Tone for the top end. Into a clean amp.", daw: "A fuzz pedal.", words: ["Distortion"]},
    "rig:compressor": {t: "Compressor pedal", does: "Evens the playing out: loud notes are held back so quiet ones come forward.", how: "Put it first. Lower Threshold until the loud strums dip, Ratio 4 for a firm hold, fast Attack for an even pick, Release to taste.", daw: "A compressor pedal before the amp.", words: ["Compression"]},
    "rig:guitar_amp": {t: "Guitar amp", does: "Valve preamp stages (one on Clean, two on Crunch, three on High gain), the classic tone stack, a power stage that sags, a cabinet and a microphone.", how: "Choose the channel, set Gain for the grit, then shape with Bass, Mid, Treble (they interact like the real circuit), Presence for bite, Master and Sag for how it squashes when you dig in. The window draws the tone stack in amber and the cabinet in blue.", daw: "An amp sim with a cabinet impulse.", words: ["Amp", "Distortion"]},
    "rig:bass_amp": {t: "Bass amp", does: "Clean lows under a crossover, drive only above it, EQ, a cabinet, and a blend with the clean DI.", how: "Blend sets amp against DI; Drive adds growl above the crossover only, so the bottom stays solid. Mid near 800 Hz helps it cut on small speakers.", daw: "A bass amp sim blended with the DI.", words: ["Amp"]},
    "rig:foot": {t: "Footswitch", does: "Turns the pedal on or off; the red lamp is lit when it is on.", how: "Click it, or press Space or Enter when it has focus.", daw: "The bypass switch."},
    "rig:add": {t: "Amps and pedals", does: "Adds a pedal or an amp to this sound's chain, or puts a whole starting tone on it.", how: "Pedals go before the amp. Each unit's arrows move it in the chain; × takes it out. Undo takes back any change.", daw: "Inserting amp and pedal plug-ins in order."},
    "hw:trim": {t: "Trim", does: "Turns the track up or down before anything else on the strip.", how: "Aim for the needle around 0 on the loud parts. Double-click to put it back to 0 dB.", daw: "Input trim.", words: ["Gain staging"]},
    "hw:sweet": {t: "Set to 0 VU", does: "Listens to how loud the track has been while the song played, and trims it so it meets the strip at 0 VU.", how: "Play at least the loudest part of the song first.", words: ["Gain staging"]},
    "hw:eq": {t: "Filters and four-band EQ", does: "High pass, low pass, and four bands: low and high shelves (or bells), and two bells in the middle with their own width.", how: "Drag the dots in the window, or turn the knobs: red are the mids, blue the shelves, cream the filters. Cut before you boost.", daw: "A console channel EQ.", room: "Changing tone also changes where a sound seems to be: the treble between 4 and 10 kHz carries the ear's cues for height and behind. Watch What you will hear.", words: ["EQ", "High pass", "Low pass", "Height"]},
    "hw:eqwin": {t: "The EQ's window", does: "The curve all the filters and bands add up to, over a map of what each part of the range is called. The dashed box is where your ears read height and behind.", how: "Drag a dot sideways for its frequency and up or down for boost or cut."},
    "hw:hp": {t: "High pass", does: "Takes away everything below its frequency, 12 dB an octave: rumble, handling noise, low spill.", how: "Raise it until the track starts to thin, then back off a little.", daw: "A high-pass (low-cut) filter.", room: "Low notes have no direction for the ear. Clearing them from tracks that do not need them leaves the room's bass clear and lets the rest be placed more sharply.", words: ["High pass"]},
    "hw:lp": {t: "Low pass", does: "Takes away everything above its frequency.", daw: "A low-pass (high-cut) filter.", room: "Below about 6 kHz a sound loses the cues for height and behind: it sinks toward ear level, and from behind it may seem to come from in front. In stereo it only gets darker.", words: ["Low pass", "Height"]},
    "hw:lf": {t: "Low band", does: "Lifts or cuts the bottom: a shelf, or a bell if Low bell is on.", daw: "Low shelf."},
    "hw:lmf": {t: "Low mid band", does: "A bell in the lower middle: where body, mud and boxiness live.", how: "Cut a little around 250 to 500 Hz to clear mud.", words: ["Boxy"]},
    "hw:hmf": {t: "High mid band", does: "A bell in the upper middle: presence and bite.", room: "A lift around 2 to 5 kHz brings a sound nearer and sharpens where it is.", words: ["Upper mids"]},
    "hw:hf": {t: "High band", does: "Lifts or cuts the top: a shelf, or a bell if High bell is on.", room: "More air makes a sound seem nearer and easier to place above and behind you; less sends it back and down."},
    "hw:freq": {t: "Band frequency", does: "Where the band works."},
    "hw:q": {t: "Width", does: "How wide the bell is: low Q is broad and gentle, high Q narrow, for picking out one ring."},
    "hw:bell": {t: "Bell or shelf", does: "Shelf: everything past the frequency moves. Bell: only round it."},
    "hw:eqin": {t: "EQ in", does: "Switches the four bands in and out to compare. The filters stay."},
    "hw:dyn": {t: "Dynamics", does: "Turns the loud parts down: a leveller rides the phrase, a compressor catches every hit, a limiter stops peaks at a ceiling.", words: ["Compression"]},
    "hw:leveller": {t: "Optical leveller", does: "A lamp lights a photocell; the louder the sound, the brighter the lamp and the more it is turned down. The cell lets go slowly, and slower the longer it was lit, so it rides a whole phrase.", how: "Turn Peak reduction up until the needle moves 3 to 6 dB on the loud parts.", daw: "An opto compressor, used to level vocals and bass.", room: "Holding the level steady also removes a distance cue: a far sound that never gets quieter stops sounding far.", words: ["Opto compressor", "Compression"]},
    "hw:compressor": {t: "FET compressor", does: "A transistor turns the sound down fast enough to catch the very front of a drum. Push more in with Input; the output is turned down to match.", how: "Ratio 4 for a gentle hold, 20 for a wall. All in pushes every ratio at once: savage, distorted, and loved on room mics and drums.", daw: "A fast FET compressor.", room: "Squashing the fronts of notes removes what your ears locate a sound by, so it spreads out and is harder to point at.", words: ["FET compressor", "Compression", "Transient"]},
    "hw:limiter": {t: "Peak limiter", does: "Nothing above the ceiling gets out.", how: "Bring the ceiling down until the ladder lights on the loudest hits only.", daw: "A peak limiter.", words: ["Clipping", "Headroom"]},
    "hw:lamp": {t: "Lamp and photocell", does: "The leveller's insides: the lamp glows with the sound's level and the cell turns it down. The orange ring is the cell's memory: after long hard work it lets go more slowly."},
    "hw:peakred": {t: "Peak reduction", does: "How much the lamp lights for a given level, so how much the loud parts come down."},
    "hw:gain": {t: "Gain", does: "Turns the strip's output up or down after the dynamics. The strip already makes up most of what it took off, so the next stage sees about 0 VU."},
    "hw:transfer": {t: "Transfer curve", does: "Level in along the bottom, level out up the side. The bend is where the compressor starts; the red dot is the track right now."},
    "hw:input-drive": {t: "Input", does: "How hard the sound is driven into the compressor's fixed threshold. More in, more squeeze."},
    "hw:speed": {t: "Speed", does: "How fast it grabs and lets go. Fast keeps peaks down and can make it pump; slow lets the front of each note through."},
    "hw:ratio": {t: "Ratio", does: "For every so many dB over the threshold, one comes out: 4 is gentle, 20 is nearly a limiter."},
    "hw:allin": {t: "All in", does: "Every ratio button pressed at once: heavy, distorted squeeze with a lot of attitude."},
    "hw:ceiling": {t: "Ceiling", does: "The highest the limiter lets a peak go."},
    "hw:bus": {t: "Out to", does: "Which mix bus the strip feeds: Drums, Bass, Music, Vocals or Effects, or straight to the master.", how: "Each bus has its own tape and glue on the Desk.", daw: "Assigning a track's output to a bus or group.", room: "A bus here glues its members in level but leaves each one in its own place. In stereo, a bus is one summed picture.", words: ["Bus"]},
    "hw:hear": {t: "What you will hear", does: "Left: the room from above, you in the middle facing up. The faint dot is where the sound is; the red one is where your ears will tend to put it with these settings, blurred as much as it will be hard to pin down. The column is its height. Right: the same sound on plain stereo, which has no height and no behind.", how: "Turn a knob and watch the dot move. The words underneath say why."},
    "hw:busunit": {t: "Mix bus", does: "Everything sent to this bus prints through its own tape machine, then its glue turns the members down together when they pile up.", how: "A little Tape for warmth on drums and bass; Glue so the parts move as one.", daw: "A bus or group with tape saturation and a bus compressor.", tape: "Bouncing the drums to their own tracks through a hot tape machine.", room: "Glue listens to all its members but sends one gain back to each, so each keeps its own place.", words: ["Bus", "Tape", "Saturation"]},
    "hw:tapedrive": {t: "Tape drive", does: "How hard the bus is pushed into tape: rounder fronts, a little warmth, a small lift in the deep bass. Quiet passes almost untouched.", words: ["Tape", "Saturation"]},
    "hw:glue": {t: "Glue", does: "A gentle leveller on the whole bus, so its members move together.", words: ["Compression"]},
    "hw:stageall": {t: "Set every track to 0 VU", does: "Gain staging for the whole desk: listens to how loud each track runs while the song plays, then trims each strip so its loud parts arrive at 0 VU (-18 dBFS).", how: "Play the song for a few seconds, ideally a loud part, then press it.", daw: "Setting every channel's input trim before mixing.", tape: "Lining every channel up to the calibration tone before a session.", room: "Gain staging changes no one's place: distance still sets how loud each sound is in the room; this only makes every strip's plug-ins work where they are built to.", words: ["Gain staging", "VU"]},
    "hw:sort": {t: "Sort every track into a bus", does: "Sends each track to the bus its name suggests: drums, bass, vocals, effects, the rest to music."},
    "hw:master": {t: "Master section", does: "One leveller, compressor or limiter on the whole mix, both sides at once, then the tape on the whole mix.", daw: "Master bus processing.", words: ["Mastering"]},
    "hw:masteramount": {t: "Amount", does: "How much the master dynamics work."},
    "hw:mastertape": {t: "Master tape", does: "The same as Tape above: tape on the whole mix.", words: ["Tape"]},
    "hw:meters": {t: "K-14 and correlation", does: "K-14 shows average loudness, with 0 at 14 dB under full scale: mix with the loud parts around 0, and keep out of the red. Correlation shows how alike the two sides are: +1 is mono, 0 wide, below 0 parts cancel in mono.", room: "In a UHJ print, the sounds behind you are carried as out-of-phase differences, so they pull correlation down. Below about −0.3, mono listeners lose them.", words: ["UHJ", "Mono", "K-14"]},
    "btn:Record in the booth": {t: "Record in the booth", does: "Records a new sound from your microphone.", daw: "Record-enable a track and record.", words: ["Punch-in"]}
}

// ---- how do I… -------------------------------------------------------------------------------------------------------
// each step may open a panel (open, tab) and point at a control (show: a selector)
export const GOALS = [
    {g: "Hear it the way the stereo release will sound", steps: [{s: "Set Listen as to UHJ stereo.", show: "#listen"}, {s: "Turn on the Guide (G) to see where each direction lands in stereo.", show: "#guidebtn"}]},
    {g: "Make one sound louder, or bring it forward", steps: [{s: "Click the sound."}, {s: "Press W to bring it nearer, or use Near or far.", open: "sound", tab: "Place"}, {s: "For loudness only, without coming nearer, use Strength at the source."}]},
    {g: "Move something left or right", steps: [{s: "Click the sound, then press A or D. Or use Around you.", open: "sound", tab: "Place"}]},
    {g: "Put something behind me, or overhead", steps: [{s: "Around you to 180 for behind; Height for overhead.", open: "sound", tab: "Place"}, {s: "Behind is for accents: pads, echoes and rooms. Keep the lead voice, kick, bass and snare in front."}]},
    {g: "Make something wider", steps: [{s: "Click it and press E, or use Whole size.", open: "sound", tab: "Shape"}, {s: "Keep kick and bass small (Q): a point keeps the low end solid in mono."}]},
    {g: "Get rid of rumble, or dull a harsh sound", steps: [{s: "First try moving it: further away or turned from you softens it; something in its way shadows the highs."}, {s: "Then Effects: the porthole (high pass) for rumble, the blanket (low pass) for harshness.", open: "effects"}]},
    {g: "Keep a vocal at an even level", steps: [{s: "Forces › Spring: loud moments push it back, quiet ones let it lean in.", open: "sound", tab: "Forces"}, {s: "Waves (F) shows how much it is being squeezed.", show: "#wavesbtn"}]},
    {g: "Stop two sounds fighting over the same notes", steps: [{s: "Press F for Waves: overlapping waves clash.", show: "#wavesbtn"}, {s: "Move one: higher, further, or round to the side. Only then reach for EQ, or pull a thread out with Weave (B).", show: "#weavebtn"}]},
    {g: "Add reverb, or make it sound like a real place", steps: [{s: "Build › a small room, a hall or a pocket, and stand the sound inside it. The open ground itself stays clean.", open: "way"}, {s: "Or Effects › Echoes: slapback, a valley echo or tape echo, each done with a real wall.", open: "effects"}]},
    {g: "Make a sound move during the song", steps: [{s: "Press on the sound and keep still until a red dot shows by its name, then move it: the move is recorded in time with the song."}, {s: "Or Flight: give it a way of moving, or Record a flight.", open: "sound", tab: "Flight"}, {s: "Undo takes back a recorded move."}]},
    {g: "Cut, move or remove part of a track", steps: [{s: "Tape (C) shows one track as a strip: S cuts, drag moves, Delete removes.", show: "#tapebtn"}, {s: "Tracks (T) shows them all: X splits, Ctrl or Cmd and D copies.", show: "#tracksbtn"}]},
    {g: "Mute or solo a sound", steps: [{s: "Click it, then M to mute, O to solo."}]},
    {g: "Undo a mistake", steps: [{s: "Ctrl or Cmd and Z. In a headset: steeple your hands for half a second.", show: "#undo"}]},
    {g: "Lay out the whole song in one go", steps: [{s: "Setups › Places: press a composition and each sound goes where its instrument belongs.", open: "setups"}]},
    {g: "Sound more like a record I like", steps: [{s: "Session › Match: choose that song, and it suggests moves before effects.", open: "files"}]},
    {g: "Give it the warmth of a console or tape", steps: [{s: "Console › Desk: Built with Solid state or Class A iron, a little Strip drive, and Tape on the whole mix.", open: "desk"}]},
    {g: "Bring my own tracks in", steps: [{s: "Drop files or a session folder on the room, or Session › Drop or choose sounds.", open: "files"}]},
    {g: "Save my work", steps: [{s: "Ctrl or Cmd and S.", show: "#save"}]},
    {g: "Finish and export the mix", steps: [{s: "Print: UHJ stereo for a release, Binaural for headphones only, Ambisonic to keep a master you can open into surround later.", open: "export"}]},
    {g: "Check the mix holds up in mono", steps: [{s: "Turn on the Guide (G): sounds on the Centre line keep full strength in mono; Straight behind is 5 dB down.", show: "#guidebtn"}]},
    {g: "Ride several faders at once in the headset", steps: [{s: "With hand tracking, reach out and rest your fingertips on the fader caps: each tip pushes its own fader, so both hands can ride up to ten at once."}, {s: "Poke a mute, solo or select button with a fingertip to press it. Pinch a knob and twist your wrist to turn it."}, {s: "Shift-click faders on the computer (or G on a lane in Console only) to gang them: moving one moves them all."}]},
    {g: "Mix in my Quest", steps: [{s: "In EARLIFTER on the computer, the Headset box in the corner gives an address and a code."}, {s: "Open the address in the Quest browser, accept the certificate once, type the code. The tracks come over and the headset plays them itself."}, {s: "Then Enter in the headset."}]}
]

// ---- the words of sound ----------------------------------------------------------------------------------------------
// what it is, then the picture of it in Audia, the world of the Audionomicon, then where it lives here
export const WORDS = {
    "Noise floor": ["The quiet hiss underneath everything: tape, preamps, the air of the room.", "A flat tundra of grey frost; footprints glow only when a sound rises above it."],
    "Sine wave": ["One pure frequency with no overtones.", "A seamless glass orb that floats up as its pitch rises."],
    "Harmonics": ["The overtones above a note's fundamental that give it its character.", "Feathers unfurling behind the note, one for every overtone."],
    "Transient": ["The sharp attack at the very start of a sound: a stick, a pluck, a click.", "A porcelain lightning flash lasting a single millisecond."],
    "ADSR": ["Attack, decay, sustain, release: how a note starts, settles, holds and dies.", "A four-part caterpillar whose posture is the envelope."],
    "Sawtooth": ["A buzzing wave full of every harmonic.", "Serrated copper ribbons slicing through mist."],
    "Square wave": ["A hollow, woody wave with only odd harmonics.", "Clacking mahogany blocks on an invisible grid."],
    "Triangle wave": ["A soft, flute-like wave whose overtones fade quickly.", "Folded paper birds swaying gently."],
    "FM": ["Frequency modulation: one wave bending another's pitch, for bells and metallic tones.", "Liquid chrome that erupts into spikes as the modulation deepens."],
    "Granular": ["Cutting sound into tiny grains and scattering or freezing them.", "A hovering swarm of rainbow splinters.", "Particles (P) does this with any sound."],
    "Pink noise": ["Noise with equal energy per octave, softer at the top than white noise.", "Rose-tinted rain sheets between white blizzards and brown thunderheads."],
    "Sub-bass": ["20 to 60 Hz: felt more than heard.", "A heaving plain of slow velvet tar where sub-whales breach."],
    "Bass": ["60 to 250 Hz: kick and bass guitar. Too much of it is mud.", "Springy kettledrum hills, choked with brown mud when crowded."],
    "Boxy": ["250 to 500 Hz: the cardboard, hollow region that clouds a mix.", "Damp valleys full of honking toads.", "Weave (B) can lift this part out."],
    "Midrange": ["500 Hz to 2 kHz: voices, snare bodies, guitars, pianos.", "A sunlit city of terraces where melody-ribbons weave."],
    "Upper mids": ["2 to 5 kHz: presence and bite, and where harshness and fatigue live.", "Glass cliffs swarming with harsh hornets."],
    "Sibilance": ["5 to 10 kHz: S and T sounds, hats and cymbals.", "A forest of silver icicles where snakes hiss steam.", "Turn a sound away, or throw a blanket over it."],
    "Air": ["10 to 20 kHz: breath and sparkle.", "Silk curtains drifting in the upper atmosphere."],
    "Anchor": ["The four sounds that hold a mix together in the middle: lead vocal, bass, kick and snare.", "A four-pillared iron citadel dead centre on the horizon.", "Keep them on the Centre line of the Guide."],
    "Dynamic microphone": ["A rugged microphone for loud sources: snares, guitar amps.", "A stubby iron diving bell that shrugs off blasts."],
    "Condenser microphone": ["A sensitive microphone that catches every breath; needs phantom power.", "A chrome lighthouse with a gold silk sail inside."],
    "Ribbon microphone": ["A smooth, dark microphone with a thin metal ribbon.", "A lantern whose aluminium leaf flutters at the slightest breeze."],
    "Polar pattern": ["Which directions a microphone hears: cardioid (front), omni (all round), figure of eight (front and back).", "A heart-shield, a glass sphere, an hourglass.", "Aim does the same for a sound: spill all round or beam forward."],
    "DI": ["Direct injection: a guitar or bass plugged straight into the desk, no room.", "A humming blue trapdoor that bypasses the air."],
    "Headroom": ["The space between the loudest peak and the point where it clips.", "Analogue has a soft honey cushion above 0 VU; digital has a razor-thin crimson ceiling at 0 dBFS."],
    "Clipping": ["Distortion when a signal goes past the top. Gentle in analogue, ugly in digital.", "The crimson iron ceiling of the digital valley."],
    "Saturation": ["The warm distortion of tubes, transformers and tape driven a little hot.", "Sacred fire, not a serpent: harmonics that flatter the wave.", "Console › Desk › Strip drive, and Pushed into the desk."],
    "Room modes": ["Notes that boom or vanish because of a room's size.", "Glowing arches locked between parallel walls."],
    "Comb filtering": ["The hollow, phasey sound when two copies of a sound arrive a little apart.", "Zebra stripes carved across a creature by its own reflection.", "Walls you Build can cause it; move them."],
    "Absorber": ["Soft material that soaks up sound, especially bass.", "Velvet sponges drinking the bass fog.", "Build › Curtain, Foam baffle."],
    "Diffuser": ["A shaped surface that scatters reflections so the room sounds lively but not harsh.", "Wooden staircases that break beams into starlight.", "Build › Diffuser."],
    "Depth": ["How far away a sound seems: level, brightness and how much room is round it.", "", "Near or far does all of it in one move (W and S)."],
    "Pre-delay": ["The gap before a reverb starts, keeping a voice clear in front of its echo.", "", "Distance and the size of the place set it here."],
    "Reverb": ["The echo of a space, many reflections blurring together.", "Skies of woven reflections.", "Space, and the rooms you Build."],
    "Echo chamber": ["A real tiled room with a speaker and a microphone, used for reverb before plug-ins.", "A tiled vault strung with ceramic drainpipes.", "Build › Tiled passage or Iron chamber."],
    "Plate reverb": ["A large steel sheet set ringing, for bright, smooth reverb.", "A hammered steel sheet rippling like mercury."],
    "Convolution": ["Reverb made from a recording of a real space's echo.", "A dome holding the fingerprints of real palaces and caves."],
    "Shimmer": ["Reverb pitched up an octave, for an ethereal wash.", "Raindrops falling upward, brighter by an octave."],
    "Gated reverb": ["A big reverb cut off suddenly: the eighties snare.", "Obsidian clouds that snap into silence."],
    "Delay throw": ["Sending just the last word of a line to an echo.", "The word catapulted off a cliff into echoing eternity.", "Record a move that sends a copy far away for one moment."],
    "Wow and flutter": ["Slow and fast wobbles in tape speed.", "Light beams that shimmer into soft doubled rainbows."],
    "Splice": ["Cutting tape with a razor and joining it.", "A brass anvil where the ribbon is marked in wax and cut.", "Tape (C)."],
    "Tape loop": ["A length of tape joined end to end, repeating forever.", "A ribbon looping round a sand-filled jam jar."],
    "Varispeed": ["Changing tape speed, and with it pitch and time.", "A gloved thumb slowing a spinning spool."],
    "Reversal": ["Playing a sound backwards: reverse cymbals, sucking chords.", "Broken glass leaping back into goblets."],
    "ADT": ["Artificial double tracking: a copy a few milliseconds late, gently wobbling, so one voice sounds like two.", "A twin-reel mirror box that clones the singer.", "Sound › Many."],
    "Doubling": ["Two takes, or two copies, of the same part, for thickness.", "", "Sound › Many."],
    "Opto compressor": ["A gentle, program-dependent compressor (LA-2A).", "A tube-warmed brass snail with a glowing bulb."],
    "FET compressor": ["A very fast, punchy compressor (1176).", "A spring-box that grabs transients in under a millisecond."],
    "Compression": ["Turning the loud parts down so the level stays even.", "Squeezing.", "Forces › Spring, and Waves shows the squeeze."],
    "Parallel compression": ["Mixing a heavily squashed copy under the dry sound, to add weight without losing the attack.", "Four aqueducts rejoining in one chorus.", "Many, with one copy squeezed hard and set behind."],
    "Gate": ["Shuts a sound off below a threshold, to silence spill between hits.", "A wooden drawbridge slamming shut over the snow.", "Forces › Heavy door."],
    "Ducking": ["Turning one sound down whenever another plays.", "A mist curtain that parts when a traveller speaks.", "Forces › Shoved aside by."],
    "EQ": ["Turning frequency ranges up or down. Cut before you boost.", "A velvet-gloved crane: subtract before thou addest.", "Effects, Weave, and moving the sound."],
    "Bracketing EQ": ["Cutting both the lows and highs a part does not need.", "", "A small amplifier does this: Body › Play it through an amplifier."],
    "High pass": ["Lets the highs through, stops the lows. Also called a low cut.", "", "Effects › High pass: the porthole."],
    "Low pass": ["Lets the lows through, stops the highs. Also called a high cut.", "", "Effects › Low pass: the blanket."],
    "Re-amping": ["Playing a recorded track out through an amplifier and recording it again.", "", "Body › Play it through an amplifier."],
    "Off-axis": ["A sound heard from the side of its source is duller: a guitar cabinet turned from the microphone.", "", "Turn (2) or the arrow keys."],
    "Leslie": ["A rotating speaker cabinet, swirling an organ or guitar.", "", "Flight › Spin on the spot."],
    "Exciter": ["Adds new high harmonics for sparkle.", "A prism injecting sparkle from the midrange."],
    "Noise reduction": ["Dolby and its kin: brighten before tape, darken after, and the hiss goes.", "A two-headed alchemist who reverses his own spell."],
    "Sample rate": ["How many times a second sound is measured: 44.1 kHz for CD, 48 kHz for video.", "A quartz pendulum ticking 48,000 times a second."],
    "Bit depth": ["How finely each sample is measured: 16 bits for CD, 24 for masters.", "Mosaic tiles polished into sapphire."],
    "Dither": ["A whisper of noise added when reducing bit depth, so quiet fades stay smooth.", "Fairy dust on the floor of a smaller doorway."],
    "Lossy codec": ["MP3, AAC: files made smaller by throwing away what masking hides.", "A customs inspector discarding the invisible."],
    "Masking": ["A loud sound hiding a quieter one in the same notes.", "", "Waves (F) shows it."],
    "Spectrogram": ["A picture of sound over time: pitch up the side, loudness as heat.", "Mountain ranges of glowing data."],
    "Stem": ["One track, or one group, printed on its own: drums, vocals, bass…", "", "EARLIFTER sends each track to a headset as a stem."],
    "Stem separation": ["Splitting a finished mix back into parts with AI.", "A holographic prism slicing the baked cake."],
    "Stereo image": ["Where sounds seem to sit between the speakers, and how wide.", "", "Here it is the whole room round you."],
    "Pan": ["Placing a sound between the left and right speakers.", "", "Around you, A and D."],
    "Fader": ["A track's volume slider.", "", "Near or far, W and S."],
    "Insert": ["An effect placed directly in a track's path.", "", "Effects, Body and Forces."],
    "Mid-side": ["Splitting stereo into the middle (what both speakers share) and the sides (what differs).", "", "Listen as › Mid-side."],
    "Mono": ["One channel: both speakers the same. Every mix should still work in mono.", "The iron-spined judge of balance.", "The Guide's Centre line keeps full strength in mono."],
    "XY pair": ["Two microphones crossed at one point for a solid stereo image (Blumlein).", "Two crossed lanterns sharing one heart."],
    "Ambisonics": ["Recording or mixing a whole sphere of sound, independent of speakers: W is all round, X front-back, Y left-right, Z up-down.", "A celestial sphere far beyond two flat wings.", "The room mixes in third-order ambisonics."],
    "Binaural": ["Two channels for headphones that carry height and behind, by how your ears and head shape sound.", "A ghost-head lens folding the dome into two earpieces.", "Listen as › Headphones; Print › Binaural."],
    "UHJ": ["A way to fold surround into two stereo channels that plays normally on any stereo and can be decoded back into surround.", "", "Listen as › UHJ, Print › UHJ, and the Guide lines."],
    "Fletcher–Munson": ["At low volume we hear less bass and treble; loud, they bloom.", "Biomes that shrink and swell as the lantern dims."],
    "Reference": ["A finished song you compare your mix with.", "A crystal doorway to a sunlit benchmark city.", "Match."],
    "Automation": ["Recorded changes over time: levels, pans, effects.", "The Rider of the Mix leaning across moving faders.", "Hold still on a sound until the red dot, then move; or Record (R)."],
    "Bounce": ["Printing tracks or the whole mix to a new file.", "Five rivers solidifying into one golden ingot.", "Print."],
    "Bypass": ["Switching an effect off to compare.", "A split-second grey wireframe flash."],
    "Comping": ["Building one best take from pieces of several.", "A tailor stitching the brightest jewels from seven takes.", "Tracks (T) and Tape (C)."],
    "Playlist": ["Alternate takes kept on one track.", ""],
    "Crossfade": ["Fading one clip out as the next fades in, to hide a join.", "", "Tape (C): Hear the join plays across your last cut."],
    "Cue mix": ["The headphone mix a performer hears while recording.", "Private ear-lanterns, one for each musician."],
    "De-esser": ["Tames harsh S sounds.", "Velvet mittens over the snakes' fangs."],
    "Punch-in": ["Recording over just one part of a take.", "A glass guillotine swapping a bruised bar for a new one."],
    "Mastering": ["The last polish of a finished mix for release.", "Master jewellers in a hushed observatory."],
    "Solo": ["Hearing one track alone.", "A theatrical beam on one creature while the world goes dark.", "O."],
    "Tape": ["Magnetic tape: warm, compresses peaks gently, wobbles a little.", "Two spinning reels pulling a ribbon of rust-oxide taffy.", "Console › Desk › Tape."],
    "Resonance": ["How much a body rings at its own notes.", "", "Body › Made of, How much it rings."],
    "Gain staging": ["Setting each stage's level so the next one gets what it was designed for: not so low it is noisy, not so high it distorts.", "", "Every strip is set for 0 VU (−18 dBFS); Set to 0 VU on the Input."],
    "VU": ["A meter with a heavy needle that reads average loudness, as ears do, rather than peaks.", "", "On every strip's Input; 0 VU is −18 dBFS here."],
    "Bus": ["A path several tracks are sent down together, to be treated as one.", "A riverbed where five streams run together before the sea.", "Five mix buses on the Desk, each with tape and glue."],
    "K-14": ["A loudness meter where 0 sits 14 dB under full scale, so mixes keep room for their peaks.", "", "On the Desk, beside the correlation meter."],
    "Height": ["Where a sound sits above or below you; stacking sounds in height lets them share a range without EQ.", "", "Height, and the arrow keys."]
}

// ---- the layer itself -------------------------------------------------------------------------------------------------
const css = `
#tipsbtn{margin-left:auto}#tipsbtn[aria-pressed=true]{outline:2px solid #ffc766;outline-offset:-2px}
#tipcard{position:fixed;z-index:60;max-width:340px;background:#15171cf2;color:#eee;border:1px solid #ffc76688;border-radius:10px;padding:10px 12px;font:14px/1.45 'Barlow Semi Condensed',system-ui,sans-serif;box-shadow:0 8px 30px #0008;pointer-events:none;display:none}
#tipcard b{font-size:16px;color:#ffc766;display:block;margin-bottom:2px}#tipcard p{margin:4px 0}#tipcard i{color:#9fb3c8;font-style:normal}
#tipcard .w{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}#tipcard .w span{background:#ffffff14;border-radius:4px;padding:1px 6px;font-size:12px}
#tipguide{position:fixed;z-index:61;top:56px;right:12px;width:min(420px,92vw);max-height:calc(100vh - 80px);display:none;flex-direction:column;background:#15171cf7;color:#eee;border:1px solid #ffffff22;border-radius:12px;font:15px/1.45 'Barlow Semi Condensed',system-ui,sans-serif;box-shadow:0 10px 40px #000a}
#tipguide header{display:flex;gap:6px;padding:10px;border-bottom:1px solid #ffffff18;align-items:center}#tipguide header button{background:#ffffff10;color:#eee;border:0;border-radius:6px;padding:6px 10px;font:inherit}
#tipguide header button[aria-pressed=true]{background:#ffc766;color:#111}#tipguide input{flex:1;min-width:0;background:#0d0e12;color:#eee;border:1px solid #ffffff22;border-radius:6px;padding:6px 8px;font:inherit}
#tipguide .body{overflow:auto;padding:6px 12px 14px}#tipguide details{border-bottom:1px solid #ffffff12;padding:6px 0}#tipguide summary{cursor:pointer;font-weight:600}
#tipguide ol{margin:6px 0 4px 18px;padding:0}#tipguide li{margin:4px 0}#tipguide li button{margin-left:6px;background:#c8372d;color:#fff;border:0;border-radius:4px;padding:1px 7px;font:12px inherit}
#tipguide dt{font-weight:600;color:#ffc766;margin-top:10px}#tipguide dd{margin:2px 0 0}#tipguide dd i{color:#9fb3c8;font-style:normal;display:block}#tipguide dd em{color:#bfe3c8;font-style:normal;display:block}
#tipguide kbd{background:#ffffff18;border-radius:4px;padding:0 5px;font:13px ui-monospace,monospace}
.tippulse{animation:tippulse 1.2s ease-out 3;outline:3px solid #ffc766!important;outline-offset:2px}@keyframes tippulse{50%{outline-color:transparent}}
#tipnote{position:fixed;z-index:59;left:50%;bottom:70px;transform:translateX(-50%);background:#15171cee;color:#eee;padding:8px 14px;border-radius:8px;font:14px 'Barlow Semi Condensed',system-ui,sans-serif;border:1px solid #ffc76666}
`
const KEYS = [["Space", "play or stop"], ["W S", "walk forward, back (with a sound steered: nearer, further)"], ["A D", "step left, right (steered: round to the left, right)"], ["↑ ↓", "look up, down (steered: higher, lower)"], ["← →", "turn left, right (steered: turn it)"], ["Q E", "steered: smaller, bigger"], ["Z", "the chosen sound back to its first size"], ["Shift", "the keys and the mouse always move you: a Shift-click on a sound looks round and leaves it where it is"], ["[ ]", "slower, faster: walking, turning and steering"], ["Alt-drag", "Turn on its other axis, Stretch every way at once, a handful of specks"], ["N", "walk only"], ["Home", "centre me: back in the chair, looking at the middle"], ["L", "the palette on or off"], ["I", "what you see: specks, pointing cones, floor lines, names, paths"], ["J", "just the sound in hand in view (again: everything)"], ["Ctrl/Cmd-click", "in the list: take another sound in hand (its row lights up); Shift-click: a run of them. Move one, they all move; M and O act on them all"], ["Esc", "let go of the chosen sound"], ["Ctrl/Cmd-click a sound", "pick it up and carry it as you walk and turn; click or Esc sets it down (in the headset: keep the trigger or pinch on it and travel)"], ["1 2 3", "Move, Turn, Stretch; the same again puts the tool down"], ["4 5 6 7 8 9", "Steer, Walk only, Guide, Record, Waves, Weave (each button shows its key)"], ["0", "reset what the tool does (Shift: everything)"], ["M O", "mute, solo"], ["Tab / Shift Tab", "the next sound, the one before (only the soloed ones, if any are); Solo follows solos each in turn; Turn to it turns your view"], ["R", "record moves"], ["G", "floor guide"], ["P", "every sound into particles"], ["F", "waves"], ["B", "weave"], ["C", "tape"], ["T", "tracks"], ["S", "in Tape: cut"], ["X", "in Tracks: split"], ["V", "chair or above"], ["Delete", "remove the chosen sound or piece"], ["Ctrl/Cmd Z", "undo"], ["Ctrl/Cmd S", "save (Shift: save as)"], ["Ctrl/Cmd M", "mute everything, or unmute everything if anything is muted"], ["Ctrl/Cmd O", "unsolo everything"], ["Ctrl/Cmd Shift O", "open a session"], ["K", "console only"], ["Shift-click fader", "gang it"], ["H", "tips on or off"], ["?", "this guide"]]

const textOf = el => (el?.textContent || "").replace(/\s+/g, " ").trim()
const clean = s => s.replace(/\s*\([A-Z]\)$/, "").trim()

export function installTips(app) {
    const $ = id => document.getElementById(id)
    const style = document.createElement("style"); style.textContent = css; document.head.append(style)
    const card = document.createElement("div"); card.id = "tipcard"; card.setAttribute("role", "tooltip"); document.body.append(card)
    const guide = document.createElement("div"); guide.id = "tipguide"; guide.setAttribute("role", "dialog"); guide.setAttribute("aria-label", "Tips"); document.body.append(guide)
    let on = true; try {on = localStorage.getItem(ON) !== "0"} catch (e) {}
    const bar = $("bar"), btn = document.createElement("button"); btn.type = "button"; btn.id = "tipsbtn"; btn.textContent = "Tips"; btn.title = "H. What everything does, and how to get where you want to go"
    if (bar) {bar.append(btn)} else {btn.style.cssText = "position:fixed;top:10px;right:10px;z-index:60"; document.body.append(btn)}
    const set = v => {on = v; btn.ariaPressed = String(on); try {localStorage.setItem(ON, on ? "1" : "0")} catch (e) {} if (!on) {hide()} app.say?.(on ? "Tips are on: point at anything to see what it does. H turns them off, ? opens the guide." : "Tips are off. H brings them back.")}
    btn.ariaPressed = String(on); btn.setAttribute("aria-haspopup", "menu")
    // the Tips button opens a menu, so the guide and the tour are in sight, not behind a key
    const menu = document.createElement("div"); menu.id = "tipsmenu"; menu.setAttribute("role", "menu"); menu.hidden = true
    menu.style.cssText = "position:fixed;top:56px;right:10px;z-index:61;display:flex;flex-direction:column;gap:4px;padding:8px;border-radius:8px;background:#121618f2;box-shadow:0 8px 24px #000a;min-width:240px"
    document.body.append(menu)
    const item = (text, run) => {const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "menuitem"); b.textContent = text; b.style.textAlign = "left"; b.onclick = () => {menu.hidden = true; run()}; menu.append(b); return b}
    const shut = document.createElement("button"); shut.type = "button"; shut.textContent = "×"; shut.setAttribute("aria-label", "Close"); shut.style.cssText = "align-self:flex-end;width:26px;height:26px;padding:0;font-size:17px;line-height:1"; shut.onclick = () => {menu.hidden = true}; menu.append(shut)
    const cards = item("", () => set(!on))
    item("How do I…  (?)", () => openGuide("goals")); item("Hear it done: the tour of effects", () => openGuide("demos")); item("Start the tour now", () => app.tour?.start(0)); item("Watch the tour play by itself", () => app.tour?.start(0, {auto: true})); item("Words", () => openGuide("words")); item("Keys", () => openGuide("keys"))
    btn.onclick = e => {if (e.shiftKey) {openGuide(); return} cards.textContent = on ? "Tips on cards: on (H)" : "Tips on cards: off (H)"; menu.hidden = !menu.hidden; if (!menu.hidden) {cards.focus()}}
    btn.oncontextmenu = e => {e.preventDefault(); openGuide()}
    addEventListener("pointerdown", e => {if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) {menu.hidden = true}}, true)

    // which tip an element is
    const keyOf = el => {
        if (!el || el === document.body) {return null}
        const hw = el.closest("[data-tip]"); if (hw && TIPS[hw.dataset.tip]) {return hw.dataset.tip}
        const m = el.closest("[data-m]"); if (m) {return "m:" + m.dataset.m}
        const k = el.closest("#pad button[data-k]"); if (k) {return "k:" + k.dataset.k}
        const tool = el.closest("#tools button[data-v]"); if (tool) {return "tool:" + tool.dataset.v}
        const tab = el.closest(".row.tabs button"); if (tab) {return "tab:" + textOf(tab)}
        for (let n = el; n && n !== document.body; n = n.parentElement) {if (n.id && TIPS["#" + n.id]) {return "#" + n.id}}
        const b = el.closest(".row button"); if (b && !b.closest(".opts")) {return "btn:" + clean(textOf(b))}
        const row = el.closest(".row"); if (row) {return "row:" + textOf(row.querySelector("label, .sw span, b"))}
        return null
    }
    const fallbackOf = el => {const n = el?.closest?.("[title], [aria-label]"); const row = el?.closest?.(".row"); return {t: textOf(row?.querySelector("label, .sw span, b")) || n?.getAttribute("aria-label") || textOf(n).slice(0, 40), does: n?.title || textOf(row?.querySelector("small")) || ""}}
    const tipFor = el => {const k = keyOf(el); const tip = k && TIPS[k]; if (tip) {return tip} const f = fallbackOf(el); return f.does ? f : null}
    const html = tip => {
        const words = (tip.words ?? []).filter(w => WORDS[w])
        return `<b>${tip.t}</b><p>${tip.does}</p>${tip.how ? `<p><i>How:</i> ${tip.how}</p>` : ""}${tip.daw ? `<p><i>In other DAWs:</i> ${tip.daw}</p>` : ""}${tip.tape ? `<p><i>On tape:</i> ${tip.tape}</p>` : ""}${tip.room ? `<p><i>In the room, not in stereo:</i> ${tip.room}</p>` : ""}${words.length ? `<div class="w">${words.map(w => `<span>${w}</span>`).join("")}</div>` : ""}`
    }
    let timer = 0, shown = null
    const hide = () => {clearTimeout(timer); card.style.display = "none"; shown = null}
    const show = (el, x, y) => {
        const tip = tipFor(el); if (!tip) {hide(); return}
        if (shown !== tip) {card.innerHTML = html(tip); shown = tip}
        card.style.display = "block"
        const r = el.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight
        let left = x ?? r.left, top = (y ?? r.bottom) + 14
        if (top + h > innerHeight - 8) {top = Math.max(8, (y ?? r.top) - h - 14)}
        left = Math.min(Math.max(8, left), innerWidth - w - 8)
        card.style.left = left + "px"; card.style.top = top + "px"
    }
    document.addEventListener("pointerover", e => {
        if (!on || e.pointerType === "touch" || guide.contains(e.target)) {return}
        clearTimeout(timer); const el = e.target, x = e.clientX, y = e.clientY
        if (!tipFor(el)) {hide(); return}
        timer = setTimeout(() => show(el, x, y), shown ? 60 : 350)
    }, true)
    document.addEventListener("pointerdown", hide, true)
    document.addEventListener("focusin", e => {if (on && e.target.matches?.("button, input, select") && !guide.contains(e.target)) {show(e.target)}}, true)
    document.addEventListener("focusout", hide, true)

    // the guide: how do I…, the words, the keys
    let page = "goals"
    const pulse = sel => {const t = document.querySelector(sel); if (!t) {return} t.scrollIntoView?.({block: "nearest"}); t.classList.remove("tippulse"); void t.offsetWidth; t.classList.add("tippulse"); setTimeout(() => t.classList.remove("tippulse"), 3800)}
    const doStep = st => {
        if (st.open) {
            if ((st.open === "sound") && !app.selected && app.scene?.objects?.[0]) {app.select?.(app.scene.objects[0].id)}
            // the desk lives in Console only now
            if (st.open === "desk" && !document.body.classList.contains("console")) {app.consoleOnly?.set(true); document.body.classList.add("paneopen")}
            app.open?.(st.open, false)
            if (st.tab) {setTimeout(() => {const b = [...document.querySelectorAll(".row.tabs button")].find(b => textOf(b) === st.tab); b?.click(); setTimeout(() => pulse(".row.tabs"), 50)}, 120)}
        }
        if (st.show) {setTimeout(() => pulse(st.show), st.open ? 300 : 0)}
    }
    const render = () => {
        const q = (guide.querySelector("input")?.value ?? "").toLowerCase().trim(), hit = s => !q || s.toLowerCase().includes(q)
        const body = guide.querySelector(".body")
        if (page === "goals") {
            body.replaceChildren(...GOALS.filter(x => hit(x.g + x.steps.map(s => s.s).join(" "))).map(x => {
                const d = document.createElement("details"), s = document.createElement("summary"), ol = document.createElement("ol"); s.textContent = x.g
                for (const st of x.steps) {const li = document.createElement("li"); li.textContent = st.s; if (st.open || st.show) {const b = document.createElement("button"); b.type = "button"; b.textContent = "Show me"; b.onclick = () => doStep(st); li.append(b)} ol.append(li)}
                d.append(s, ol); return d
            }))
        } else if (page === "demos") {
            // the tour of effects: a sound made here, then something done to it, stop after stop
            const STOPS = app.tourStops ?? [], intro = document.createElement("p"); intro.textContent = "A sound is made here from nothing, then something is done to it: the effects every mixer knows, the same done with things in the room, then the unusual, then what only a room like this can do. Each stop has Plain, to hear it without. Ending the tour puts your session back."
            const go = document.createElement("button"); go.type = "button"; go.textContent = "Start the tour"; go.onclick = () => {guide.style.display = "none"; app.tour?.start(0)}
            const watch = document.createElement("button"); watch.type = "button"; watch.textContent = "Watch it play by itself"; watch.onclick = () => {guide.style.display = "none"; app.tour?.start(0, {auto: true})}
            const parts = [intro, go, watch]; let group = null, ol = null
            STOPS.forEach((st, i) => {
                if (!hit(st.title + " " + st.is + " " + st.listen + " " + st.parts.join(" ") + " " + st.group)) {return}
                if (st.group !== group) {group = st.group; const h = document.createElement("h4"); h.textContent = group; ol = document.createElement("ol"); parts.push(h, ol)}
                const li = document.createElement("li"); li.textContent = st.title + " "; const b = document.createElement("button"); b.type = "button"; b.textContent = "Hear it"; b.onclick = () => {guide.style.display = "none"; app.tour?.start(i)}; li.append(b); ol.append(li)
            })
            body.replaceChildren(...parts)
        } else if (page === "words") {
            const dl = document.createElement("dl")
            for (const [w, [plain, pic, here]] of Object.entries(WORDS).sort((a, b) => a[0].localeCompare(b[0]))) {
                if (!hit(w + " " + plain + " " + (pic ?? "") + " " + (here ?? ""))) {continue}
                const dt = document.createElement("dt"); dt.textContent = w; dt.id = "word-" + w
                const dd = document.createElement("dd"); dd.append(plain); if (pic) {const i = document.createElement("i"); i.textContent = "In Audia: " + pic; dd.append(i)} if (here) {const em = document.createElement("em"); em.textContent = "Here: " + here; dd.append(em)}
                dl.append(dt, dd)
            }
            body.replaceChildren(dl)
        } else {
            const dl = document.createElement("dl")
            for (const [k, v] of KEYS) {if (!hit(k + " " + v)) {continue} const dt = document.createElement("dt"); dt.innerHTML = k.split(" ").map(x => `<kbd>${x}</kbd>`).join(" "); const dd = document.createElement("dd"); dd.textContent = v; dl.append(dt, dd)}
            body.replaceChildren(dl)
        }
        guide.querySelectorAll("header [data-p]").forEach(b => {b.ariaPressed = String(b.dataset.p === page)})
    }
    guide.innerHTML = `<header><button type="button" data-p="goals">How do I…</button><button type="button" data-p="demos">Hear it done</button><button type="button" data-p="words">Words</button><button type="button" data-p="keys">Keys</button><input type="search" placeholder="Search" aria-label="Search the tips"><button type="button" data-x aria-label="Close">×</button></header><div class="body"></div>`
    guide.querySelectorAll("header [data-p]").forEach(b => {b.onclick = () => {page = b.dataset.p; render()}})
    guide.querySelector("[data-x]").onclick = () => {guide.style.display = "none"}
    guide.querySelector("input").oninput = render
    const openGuide = (to, word) => {if (to) {page = to} guide.style.display = "flex"; render(); if (word) {document.getElementById("word-" + word)?.scrollIntoView()}}
    // a word on a card opens the glossary there
    card.style.pointerEvents = "none"
    addEventListener("keydown", e => {
        if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey || e.altKey) {return}
        if (e.code === "KeyH") {e.stopImmediatePropagation(); set(!on)}
        else if (e.key === "?") {e.stopImmediatePropagation(); guide.style.display === "flex" ? guide.style.display = "none" : openGuide()}
        else if (e.code === "Escape" && !menu.hidden) {menu.hidden = true}
        else if (e.code === "Escape" && guide.style.display === "flex") {guide.style.display = "none"}
    }, true)
    // the first time, say how it works
    try {if (on && !localStorage.getItem(SEEN)) {localStorage.setItem(SEEN, "1"); const n = document.createElement("div"); n.id = "tipnote"; n.textContent = "Tips are on: point at anything to see what it does. H switches them off, ? opens How do I…"; document.body.append(n); setTimeout(() => n.remove(), 9000)}} catch (e) {}
    return {set, openGuide, showAt: (el, x, y) => {if (tipFor(el)) {show(el, x, y)}}, hide: () => hide(), get on() {return on}}
}
