import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, legacyRoutines, routines, migrate, validateBackup, updateSet, addSessionSet, performance, volume, previousWorkout, storageKey, groupsFor, isComplete } from '../src/data.js';
import { writeStoredData } from '../src/storage.js';
import { muscleProgress, exercisePoints } from '../src/progress.js';

function v2Fixture() {
  return {
    version: 2, templates: structuredClone(legacyRoutines), preferences: { 'Abdominal crunches': 'level', 'Chest press': 'level' },
    showDifficulty: false, notes: [{ id: 'synthetic-note', category: 'Improvement', text: 'Keep my original notebook', context: 'exercise / Legs', createdAt: '2026-11-21T15:00:00Z' }],
    noteDraft: { category: 'Idea', text: 'Synthetic draft', context: 'calendar', createdAt: '2026-11-22T15:00:00Z' },
    extraSetting: { retained: true },
    days: {
      '2026-11-20': { type: 'Legs', completed: true, exercises: structuredClone(legacyRoutines.Legs), sets: {
        'Abdominal crunches:0': { weight: '7', reps: '12', done: true, resistance: 'level', difficulty: 'hard' },
        'Hip thrust:0': { weight: '100', reps: '10', done: true, resistance: 'weight', difficulty: 'moderate' },
      } },
      '2026-11-22': { type: 'Push', completed: false, exercises: structuredClone(legacyRoutines.Push), sets: {
        'Chest press:0': { weight: '8', reps: '11', done: false, resistance: 'level', difficulty: 'easy' },
      } },
      '2026-12-02': { type: 'Legs', completed: false, exercises: structuredClone(legacyRoutines.Legs), sets: {} },
      '2026-12-03': { type: 'Rest', completed: false, exercises: [], sets: {} },
    },
  };
}
test('v2 -> v3 preserves historical and active records byte-for-byte, settings, schedule, preferences and feedback', () => {
  const old = v2Fixture(), raw = JSON.stringify(old), next = migrate(old);
  assert.equal(JSON.stringify(old), raw, 'migration must not mutate its input');
  assert.equal(next.version, 3);
  for (const date of ['2026-11-20', '2026-11-22', '2026-12-03']) assert.deepEqual(next.days[date], old.days[date]);
  for (const key of ['preferences', 'showDifficulty', 'notes', 'noteDraft', 'extraSetting']) assert.deepEqual(next[key], old[key]);
  assert.deepEqual(Object.keys(next.days), Object.keys(old.days));
  assert.equal(next.days['2026-12-02'].type, 'Legs');
  assert.deepEqual(next.templates.Legs, routines.Legs);
  assert.deepEqual(next.days['2026-12-02'].exercises, routines.Legs);
  assert.equal(next.days['2026-11-20'].exercises.at(-1).id, 'Abdominal crunches');
  assert.equal(next.days['2026-11-20'].sets['Abdominal crunches:0'].weight, '7');
  assert.deepEqual(groupsFor(next.days['2026-11-20'].exercises.at(-1)), ['Core']);
  assert.equal(volume(next.days['2026-11-20']), volume(old.days['2026-11-20']));
  assert.deepEqual(exercisePoints(next, 'Hip thrust', 'weight'), exercisePoints(old, 'Hip thrust', 'weight'));
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(next))), next, 'v3 backup round-trip must be lossless and migration idempotent');
});
test('customized Leg Day remains customized; corrected default never deletes historical exercises', () => {
  const old = v2Fixture(); old.templates.Legs[0].sets = 4;
  const next = migrate(old);
  assert.deepEqual(next.templates.Legs, old.templates.Legs);
  assert.deepEqual(next.days['2026-11-20'], old.days['2026-11-20']);
  assert.equal(routines.Legs.some(e => ['Hip thrust', 'Abdominal crunches'].includes(e.id)), false);
  assert.deepEqual(routines.Legs.map(e => e.name), ['Leg Press', 'Seated Leg Curl', 'Leg Extension', 'Hip Adduction', 'Hip Abduction', 'Calf Raise']);
});
test('autosave marks measured sets complete without Done and preserves partial input and difficulty', () => {
  const data = blank();
  data.days['2026-12-01'] = { type: 'Push', completed: false, exercises: structuredClone(data.templates.Push), sets: {} };
  const a = updateSet(data, '2026-12-01', 'Chest press', 0, { weight: '65.' });
  assert.equal(a.days['2026-12-01'].sets['Chest press:0'].done, false);
  const b = updateSet(a, '2026-12-01', 'Chest press', 0, { reps: '12', difficulty: 'hard' });
  assert.equal(b.days['2026-12-01'].sets['Chest press:0'].done, true);
  assert.equal(volume(b.days['2026-12-01']), 780);
  const c = updateSet(b, '2026-12-01', 'Chest press', 0, { reps: '' });
  assert.equal(c.days['2026-12-01'].sets['Chest press:0'].done, false);
  assert.equal(c.days['2026-12-01'].sets['Chest press:0'].difficulty, 'hard');
  assert.equal(validateBackup(c), true);
  assert.deepEqual(data.days['2026-12-01'].sets, {});
});
test('extra sets belong only to a dated workout, survive restore, and cannot modify completed sessions', () => {
  let data = blank(); data.days['2026-12-01'] = { type: 'Bodyweight', completed: false, exercises: structuredClone(data.templates.Bodyweight), sets: {} };
  data = addSessionSet(data, '2026-12-01', 'bodyweight-plank');
  data = updateSet(data, '2026-12-01', 'bodyweight-plank', 3, { duration: '45', difficulty: 'moderate' });
  assert.equal(data.days['2026-12-01'].exercises.at(-1).sets, 4);
  assert.equal(data.templates.Bodyweight.at(-1).sets, 3);
  const set = data.days['2026-12-01'].sets['bodyweight-plank:3'];
  assert.equal(set.done, true);
  assert.equal(performance(set), '45 sec · Moderate');
  assert.equal(volume(data.days['2026-12-01']), 0);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(data))), data);
  data.days['2026-12-01'].completed = true;
  assert.equal(addSessionSet(data, '2026-12-01', 'bodyweight-plank'), data);
  assert.equal(updateSet(data, '2026-12-01', 'bodyweight-plank', 3, { duration: '60' }), data);
});
test('duration validation and previous-session comparison remain distinct from reps and pounds', () => {
  const data = blank(); data.days['2026-11-30'] = { type: 'Bodyweight', completed: true, exercises: structuredClone(routines.Bodyweight), sets: {
    'bodyweight-plank:0': { duration: '60', reps: '', weight: '', done: true, resistance: 'duration', difficulty: 'easy' }
  } };
  assert.equal(validateBackup(data), true);
  assert.equal(previousWorkout(data, '2026-12-01', 'bodyweight-plank')[0], '2026-11-30');
  assert.equal(isComplete(data.days['2026-11-30'].sets['bodyweight-plank:0']), true);
  for (const bad of ['-1', '0', '1.5', 'NaN']) {
    const copy = structuredClone(data); copy.days['2026-11-30'].sets['bodyweight-plank:0'].duration = bad;
    assert.equal(validateBackup(copy), false);
  }
});
function put(data, date, exercise, set) {
  data.days[date] ||= { type: 'Push', completed: true, exercises: [], sets: {} };
  const day = data.days[date];
  if (!day.exercises.some(e => e.id === exercise.id)) day.exercises.push({ ...exercise, sets: 3, reps: '10' });
  day.sets[exercise.id + ':' + Object.keys(day.sets).filter(k => k.startsWith(exercise.id + ':')).length] = { weight: '', reps: '10', done: true, ...set };
}
test('muscle normalization averages within-exercise ratios, never sums incompatible raw measurements', () => {
  const data = blank();
  const chest = { id: 'Chest press', name: 'Chest Press' }, pushups = { id: 'bodyweight-pushup', name: 'Push-ups' }, pec = { id: 'Pec deck', name: 'Pec Deck' };
  put(data, '2026-11-01', chest, { resistance: 'weight', weight: '100' });
  put(data, '2026-12-01', chest, { resistance: 'weight', weight: '110' });
  put(data, '2026-11-01', pushups, { resistance: 'bodyweight', reps: '10' });
  put(data, '2026-12-01', pushups, { resistance: 'bodyweight', reps: '12' });
  put(data, '2026-11-01', pec, { resistance: 'level', weight: '3' });
  put(data, '2026-12-01', pec, { resistance: 'level', weight: '9' });
  const result = muscleProgress(data, 'Chest');
  assert.equal(result.comparable, 2);
  assert.ok(Math.abs(result.change - 15) < .0001, '10% and 20% changes should average to 15%');
  assert.equal(result.exercises.find(e => e.id === 'Pec deck').change, null);
  assert.equal(muscleProgress(blank(), 'Chest').change, null);
});
test('pounds compare at fixed repetitions, changing rep ranges alone produces no fabricated group progress', () => {
  const data = blank(), e = { id: 'Chest press', name: 'Chest Press' };
  put(data, '2026-11-01', e, { resistance: 'weight', weight: '100', reps: '10' });
  put(data, '2026-12-01', e, { resistance: 'weight', weight: '120', reps: '8' });
  assert.equal(muscleProgress(data, 'Chest').change, null);
  put(data, '2026-12-01', e, { resistance: 'weight', weight: '105', reps: '10' });
  assert.ok(Math.abs(muscleProgress(data, 'Chest').change - 5) < .0001);
});
test('duration groups compare holds within their own exercise and require separate completed sessions', () => {
  const data = blank(), e = { id: 'bodyweight-plank', name: 'Plank' };
  put(data, '2026-11-01', e, { resistance: 'duration', duration: '30', reps: '' });
  put(data, '2026-11-01', e, { resistance: 'duration', duration: '40', reps: '' });
  assert.equal(muscleProgress(data, 'Core').change, null);
  put(data, '2026-12-01', e, { resistance: 'duration', duration: '60', reps: '' });
  assert.equal(muscleProgress(data, 'Core').change, 50);
  assert.equal(volume(data.days['2026-12-01']), 0);
});
test('first v3 save retains original raw v2 backup on-device, without resetting original key', () => {
  const old = v2Fixture(), raw = JSON.stringify(old), map = new Map([[storageKey, raw]]);
  const storage = { getItem: k => map.get(k) || null, setItem: (k, v) => map.set(k, v) };
  const next = migrate(old);
  writeStoredData(storage, next);
  assert.equal(map.get(storageKey + ':before-v3'), raw);
  assert.deepEqual(JSON.parse(map.get(storageKey)), next);
  writeStoredData(storage, updateSet(next, '2026-11-22', 'Chest press', 0, { reps: '12' }));
  assert.equal(map.get(storageKey + ':before-v3'), raw);
});
test('failed migration snapshot write leaves original data untouched', () => {
  const raw = JSON.stringify(v2Fixture());
  const storage = { getItem: k => k === storageKey ? raw : null, setItem: () => { throw new Error('quota'); } };
  assert.throws(() => writeStoredData(storage, migrate(JSON.parse(raw))), /quota/);
  assert.equal(storage.getItem(storageKey), raw);
});
