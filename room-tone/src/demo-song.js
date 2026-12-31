// The demo session, written as a real openDAW project (boxes, tracks, regions, notes) and played by openDAW's own instruments.
import {Option, UUID, PPQN, AudioUnitType, ProjectSkeleton, InstrumentFactories as F, AudioUnitFactory, TrackType, TrackBox, NoteRegionBox, NoteEventCollectionBox, NoteEventBox} from "./opendaw-host.js"

export const BARS = 16, BPM = 84
export const createDemo = () => {
    const skeleton = ProjectSkeleton.empty({createOutputMaximizer: false, createDefaultUser: false})
    const {boxGraph, mandatoryBoxes: {timelineBox}} = skeleton
    boxGraph.beginTransaction()
    timelineBox.bpm.setValue(BPM)
    const Q = PPQN.Quarter, S = Q / 4, B = Q * 4
    const part = (name, factory, notes, tune = () => {}) => {
        const unit = AudioUnitFactory.create(skeleton, AudioUnitType.Instrument, AudioUnitFactory.trackTypeToCapture(boxGraph, TrackType.Notes))
        const device = factory.create(boxGraph, unit.input, name, factory.defaultIcon)
        tune(device, unit)
        const track = TrackBox.create(boxGraph, UUID.generate(), box => {
            box.tracks.refer(unit.tracks); box.target.refer(unit); box.type.setValue(TrackType.Notes); box.index.setValue(0)
        })
        const events = NoteEventCollectionBox.create(boxGraph, UUID.generate())
        NoteRegionBox.create(boxGraph, UUID.generate(), box => {
            box.position.setValue(0); box.duration.setValue(B * BARS); box.loopDuration.setValue(B * BARS); box.label.setValue(name)
            box.events.refer(events.owners); box.regions.refer(track.regions)
        })
        for (const [position, duration, pitch, velocity] of notes) {
            NoteEventBox.create(boxGraph, UUID.generate(), box => {
                box.position.setValue(Math.round(position)); box.duration.setValue(Math.round(duration)); box.pitch.setValue(pitch); box.velocity.setValue(velocity)
                box.events.refer(events.events)
            })
        }
    }
    const bars = f => Array.from({length: BARS}, (_, i) => f(i).map(([at, len, pitch, vel]) => [i * B + at * S, len * S, pitch, vel])).flat()
    // Dm9 | Bbmaj7 | Fadd9 | C6 || Gm9 | Dm/F | Ebmaj7 | A7sus
    const chords = [[50, 57, 60, 64, 65], [46, 53, 57, 62, 65], [41, 53, 57, 60, 67], [48, 52, 55, 57, 64], [43, 53, 58, 62, 69], [41, 50, 57, 62, 65], [39, 55, 58, 62, 67], [45, 52, 55, 62, 64]]
    const chord = i => chords[i % 8]
    const drums = i => i >= 2
    part("Kick", F.OpenDrumKick, bars(i => drums(i) ? [[0, 2, 60, 1], [7, 1, 60, .55], [10, 2, 60, .9], ...(i % 4 === 3 ? [[14, 1, 60, .7]] : [])] : []), d => {d.click.setValue(.3); d.drive.setValue(5); d.decay.setValue(.5)})
    part("Snare", F.OpenDrumSnare, bars(i => i >= 4 ? [[4, 2, 60, .9], [12, 2, 60, 1], ...(i % 2 ? [[15, 1, 60, .3], [9, 1, 60, .22]] : [])] : []))
    part("Hats", F.OpenDrumHat, bars(i => drums(i) ? Array.from({length: 8}, (_, k) => [k * 2 + (k % 2 ? .22 : 0), 1, 60, k % 2 ? .55 : .85]) : []))
    part("Hand drums", F.OpenDrumTom, bars(i => [[0, 1, 48, .9], [3, 1, 55, .6], [6, 1, 52, .75], [8, 1, 48, .5], [11, 1, 55, .7], [13, 1, 60, .5], [14, 1, 52, .8]].filter((_, k) => (i + k) % 5 !== 4)))
    part("Bass", F.Vaporisateur, bars(i => {const r = chord(i)[0] - (chord(i)[0] > 47 ? 12 : 0); return i >= 2 ? [[0, 5, r, 1], [7, 2, r, .7], [10, 3, r + 12, .8], [14, 2, r + 7, .75]] : [[0, 15, r, .8]]}), d => {
        d.cutoff.setValue(380); d.filterEnvelope.setValue(.35); d.decay.setValue(.35); d.sustain.setValue(.6); d.release.setValue(.12); d.oscillators.fields()[1].volume.setValue(-9); d.oscillators.fields()[1].octave.setValue(-1)})
    part("Choir pad", F.Vaporisateur, bars(i => chord(i).slice(1).map((p, k) => [k * .2, 15.6, p + (k === 0 ? 12 : 0), .62])), d => {
        d.cutoff.setValue(1500); d.attack.setValue(.9); d.sustain.setValue(.9); d.release.setValue(1.6); d.unisonCount.setValue(5); d.unisonDetune.setValue(22); d.lfo.rate.setValue(.17); d.lfo.targetCutoff.setValue(.18); d.oscillators.fields()[0].volume.setValue(-15)})
    part("Guitar", F.Guitar, bars(i => {const c = chord(i); return [0, 1, 2, 3, 4, 2, 3, 1].map((k, n) => [n * 2, 3.5, c[k] + (k === 0 && c[0] < 45 ? 12 : 0), n % 4 === 0 ? .9 : .6])}), d => d.mode.setValue(1))
    const tune = [[0, 6, 74, .9], [6, 2, 76, .7], [8, 8, 77, .9], [16, 4, 81, .8], [20, 4, 79, .7], [24, 8, 77, .85], [32, 6, 72, .9], [38, 2, 74, .7], [40, 8, 69, .8], [48, 6, 76, .9], [54, 2, 74, .7], [56, 8, 72, .8]]
    part("Horn", F.Neon, [1, 2, 3].flatMap(p => p === 2 ? [] : tune.map(([a, l, n, v]) => [p * 4 * B + a * S, l * S * .92, n - 12, v])), d => {d.host})
    part("Bells", F.Korpus, bars(i => {const c = chord(i); return i % 2 ? [[2, 6, c[4] + 12, .7], [11, 4, c[3] + 12, .5]] : [[6, 8, c[2] + 24, .6]]}), d => {d.objectA.setValue(3); d.dampingA.setValue(.2)})
    part("Bowed glass", F.Korpus, bars(i => i % 4 === 0 && i > 0 || i === 6 || i === 14 ? [[0, 14, chord(i)[3] + 12, .8], [14, 14, chord(i + 1)[4] + 12, .75]] : []), d => {d.exciter.setValue(3); d.objectA.setValue(2); d.vibrato.setValue(.25)})
    boxGraph.endTransaction()
    return skeleton
}
