export const focus = { Push: 'Chest, shoulders & triceps', Pull: 'Back & biceps', Legs: 'Lower body', Bodyweight: 'Full-body movement & core' };
const routine = rows => rows.map(([id, name, sets, reps]) => ({ id, name, sets, reps }));
export const legacyRoutines = {
  Push: routine([
    ['Chest press', 'Machine Chest Press', 3, '8–12'], ['Incline chest press', 'Incline Chest Press', 3, '8–12'],
    ['Shoulder press', 'Machine Shoulder Press', 3, '8–12'], ['Lateral raises', 'Lateral Raise Machine', 3, '12–15'],
    ['Pec deck', 'Pec Deck', 2, '12–15'], ['Triceps pushdowns', 'Cable Triceps Pushdown', 3, '10–15'],
  ]),
  Pull: routine([
    ['Lat pulldown', 'Lat Pulldown', 3, '8–12'], ['Seated row', 'Seated Row Machine', 3, '8–12'],
    ['High row', 'High Row Machine', 3, '10–12'], ['Reverse pec deck', 'Reverse Pec Deck', 3, '12–15'],
    ['Machine biceps curl', 'Machine Biceps Curl', 3, '10–12'], ['Cable hammer curl', 'Cable Hammer Curl', 2, '12–15'],
  ]),
  Legs: routine([
    ['Leg press', 'Leg Press', 3, '8–12'], ['Seated leg curl', 'Seated Leg Curl', 3, '10–15'],
    ['Leg extension', 'Leg Extension', 3, '10–15'], ['Hip thrust', 'Hip Thrust Machine', 3, '10–12'],
    ['Calf raises', 'Calf Raise Machine', 3, '12–15'], ['Abdominal crunches', 'Abdominal Crunch Machine', 3, '12–15'],
  ]),
};

export const APP_VERSION = '1.1.0';
export const SCHEMA_VERSION = 3;
export const muscleGroups = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quadriceps', 'Hamstrings', 'Glutes', 'Inner thighs', 'Outer thighs', 'Calves', 'Core'];
// Stable IDs keep history independent of display names, templates and future builders.
export const exerciseCatalog = {
  'Chest press': ['Chest'], 'Incline chest press': ['Chest'], 'Shoulder press': ['Shoulders'],
  'Lateral raises': ['Shoulders'], 'Pec deck': ['Chest'], 'Triceps pushdowns': ['Triceps'],
  'Lat pulldown': ['Back'], 'Seated row': ['Back'], 'High row': ['Back'],
  'Reverse pec deck': ['Shoulders'], 'Machine biceps curl': ['Biceps'], 'Cable hammer curl': ['Biceps'],
  'Leg press': ['Quadriceps', 'Glutes'], 'Seated leg curl': ['Hamstrings'], 'Leg extension': ['Quadriceps'],
  'Hip thrust': ['Glutes'], 'Calf raises': ['Calves'], 'Abdominal crunches': ['Core'],
  'Hip adduction': ['Inner thighs'], 'Hip abduction': ['Outer thighs', 'Glutes'],
  'bodyweight-pushup': ['Chest', 'Triceps'], 'bodyweight-pull': ['Back', 'Biceps'],
  'bodyweight-squat': ['Quadriceps', 'Glutes'], 'bodyweight-lunge': ['Quadriceps', 'Glutes'],
  'bodyweight-bridge': ['Glutes', 'Hamstrings'], 'bodyweight-plank': ['Core'],
};
export const groupsFor = exercise => exercise.muscleGroups || exerciseCatalog[exercise.id] || [];
const enrich = e => ({ ...e, muscleGroups: groupsFor(e), resistance: e.resistance || 'weight' });
export const routines = {
  Push: legacyRoutines.Push.map(enrich),
  Pull: legacyRoutines.Pull.map(enrich),
  Legs: routine([
    ['Leg press', 'Leg Press', 3, '8–12'], ['Seated leg curl', 'Seated Leg Curl', 3, '10–15'],
    ['Leg extension', 'Leg Extension', 3, '10–15'], ['Hip adduction', 'Hip Adduction', 3, '12–15'],
    ['Hip abduction', 'Hip Abduction', 3, '12–15'], ['Calf raises', 'Calf Raise', 3, '12–15'],
  ]).map(enrich),
  Bodyweight: [
    { id: 'bodyweight-pushup', name: 'Push-ups', sets: 3, reps: '10–20' },
    { id: 'bodyweight-pull', name: 'Pull-ups or inverted rows', sets: 3, reps: '5–12' },
    { id: 'bodyweight-squat', name: 'Bodyweight squats', sets: 3, reps: '15–20' },
    { id: 'bodyweight-lunge', name: 'Reverse lunges', sets: 3, reps: '10 per side' },
    { id: 'bodyweight-bridge', name: 'Glute bridges', sets: 3, reps: '15' },
    { id: 'bodyweight-plank', name: 'Plank', sets: 3, reps: '30–60', resistance: 'duration' },
  ].map(e => enrich({ ...e, resistance: e.resistance || 'bodyweight' })),
};
export const resistanceTypes = { weight: 'Weight (lb)', level: 'Machine level', bodyweight: 'Bodyweight', reps: 'Reps only', duration: 'Duration (seconds)' };
export const difficulties = { easy: ['⌃⌃', 'Easy'], moderate: ['−', 'Moderate'], hard: ['△', 'Hard'] };
export function dateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}
export const fromKey = key => new Date(key + 'T12:00:00');
export const formatDate = (key, options = { month: 'short', day: 'numeric' }) => fromKey(key).toLocaleDateString(undefined, options);
export const storageKey = 'strength-log:v1:' + (import.meta.env?.BASE_URL || '/strength-log/');
export const setKey = (id, index) => id + ':' + index;
export const blank = () => ({ version: SCHEMA_VERSION, days: {}, templates: structuredClone(routines), preferences: {}, showDifficulty: true, notes: [], noteDraft: { category: 'Idea', text: '', context: '' } });
const positive = v => typeof v === 'string' && /^[1-9]\d*$/.test(v) && Number.isFinite(Number(v));
export const isLogged = s => Boolean(s && positive(s.resistance === 'duration' ? s.duration : s.reps));
export const isComplete = s => isLogged(s) && (!['weight', 'level'].includes(s.resistance || 'weight') || s.weight !== '');
export const countSets = day => Object.values(day?.sets || {}).filter(isLogged).length;
export const doneSets = day => Object.values(day?.sets || {}).filter(isComplete).length;
export const totalSets = day => (day?.exercises || []).reduce((sum, e) => sum + e.sets, 0);
export const trainingSets = day => Object.values(day.sets).filter(s => isLogged(s) && (day.completed || s.done));
export const volume = day => trainingSets(day).reduce((sum, s) => sum + (s.resistance === 'weight' ? Number(s.weight || 0) * Number(s.reps) : 0), 0);
export function performance(s) {
  if (!isLogged(s)) return '—';
  const r = s.resistance || 'weight';
  const effort = s.difficulty ? ' · ' + difficulties[s.difficulty][1] : '';
  if (r === 'duration') return s.duration + ' sec' + effort;
  const prefix = r === 'level' ? (s.weight ? 'Level ' + s.weight + ' × ' : '') : r === 'weight' ? (s.weight ? s.weight + ' lb × ' : '') : r === 'bodyweight' ? 'Bodyweight × ' : '';
  return prefix + s.reps + (r === 'reps' || !prefix ? ' reps' : '') + effort;
}
export function previousWorkout(data, date, id) {
  return Object.entries(data.days).filter(([d, day]) => d < date && day.completed &&
    Object.entries(day.sets).some(([key, s]) => key.startsWith(id + ':') && isLogged(s)))
    .sort(([a], [b]) => b.localeCompare(a))[0];
}
export function exerciseResistance(data, exercise, day) {
  return Object.entries(day?.sets || {}).find(([key]) => key.startsWith(exercise.id + ':'))?.[1].resistance
    || data.preferences[exercise.id] || exercise.resistance || 'weight';
}
export function updateSet(data, date, exerciseId, index, patch) {
  const day = data.days[date], exercise = day?.exercises.find(e => e.id === exerciseId);
  if (!exercise || day.completed || !Number.isInteger(index) || index < 0 || index >= exercise.sets) return data;
  const key = setKey(exerciseId, index);
  const old = day.sets[key] || { weight: '', reps: '', duration: '', done: false, resistance: exerciseResistance(data, exercise, day) };
  const next = { ...old, ...patch };
  next.done = isComplete(next);
  return { ...data, days: { ...data.days, [date]: { ...day, sets: { ...day.sets, [key]: next } } } };
}
export function addSessionSet(data, date, exerciseId) {
  const day = data.days[date], exercise = day?.exercises.find(e => e.id === exerciseId);
  if (!exercise || day.completed || exercise.sets >= 50) return data;
  return { ...data, days: { ...data.days, [date]: { ...day, exercises: day.exercises.map(e => e.id === exerciseId ? { ...e, sets: e.sets + 1 } : e) } } };
}
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const number = (v, integer = false) => typeof v === 'string' && (v === '' || ((integer ? /^[1-9]\d*$/ : /^(?:\d+(?:\.\d*)?|\.\d+)$/).test(v) && Number.isFinite(Number(v))));
const validDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && dateKey(fromKey(d)) === d;
const validExercise = e => object(e) && typeof e.id === 'string' && e.id.length > 0 && e.id.length < 200 && typeof e.name === 'string' && e.name.trim().length > 0 && e.name.length < 200 && Number.isInteger(e.sets) && e.sets > 0 && e.sets <= 50 && typeof e.reps === 'string' && e.reps.length < 80 &&
  (e.resistance === undefined || Object.hasOwn(resistanceTypes, e.resistance)) &&
  (e.muscleGroups === undefined || Array.isArray(e.muscleGroups) && e.muscleGroups.every(g => muscleGroups.includes(g)));
const validExercises = es => Array.isArray(es) && es.length > 0 && es.length <= 100 && es.every(validExercise) && new Set(es.map(e => e.id)).size === es.length;
export function validateBackup(data) {
  if (!object(data) || ![1, 2, 3].includes(data.version) || !object(data.days)) return false;
  if (data.version === 1 && (!['log', 'complete', 'manual'].includes(data.mode) || !Number.isInteger(data.seconds) || data.seconds < 5 || data.seconds > 600)) return false;
  const categories = data.version === 1 ? legacyRoutines : data.templates;
  if (data.version >= 2 && (!object(data.templates) || !Object.keys(legacyRoutines).every(t => validExercises(data.templates[t])) ||
    !Object.values(data.templates).every(validExercises) || data.version === 3 && !validExercises(data.templates.Bodyweight) ||
    !object(data.preferences) || !Object.values(data.preferences).every(v => Object.hasOwn(resistanceTypes, v)) || typeof data.showDifficulty !== 'boolean' ||
    !Array.isArray(data.notes) || !data.notes.every(n => object(n) && typeof n.id === 'string' && ['Bug', 'Improvement', 'Idea'].includes(n.category) && typeof n.text === 'string' && typeof n.context === 'string' && typeof n.createdAt === 'string' && Number.isFinite(Date.parse(n.createdAt))) ||
    (data.noteDraft !== undefined && (!object(data.noteDraft) || !['Bug', 'Improvement', 'Idea'].includes(data.noteDraft.category) || typeof data.noteDraft.text !== 'string' || typeof data.noteDraft.context !== 'string')))) return false;
  return Object.entries(data.days).every(([date, day]) => {
    if (!validDate(date) || !object(day) || !(day.type === 'Rest' && data.version > 1 || Object.hasOwn(categories, day.type)) || typeof day.completed !== 'boolean' || !object(day.sets)) return false;
    if (data.version >= 2 && (day.type === 'Rest' ? !Array.isArray(day.exercises) || day.exercises.length !== 0 || Object.keys(day.sets).length !== 0 : !validExercises(day.exercises))) return false;
    const es = data.version === 1 ? legacyRoutines[day.type].map(e => ({ ...e, sets: 3 })) : day.exercises;
    const keys = new Set(es.flatMap(e => Array.from({ length: e.sets }, (_, i) => setKey(e.id, i))));
    return Object.entries(day.sets).every(([key, s]) => keys.has(key) && object(s) && typeof s.done === 'boolean' && number(s.weight) && number(s.reps, true) && (!s.done || isLogged(s)) &&
      (data.version === 1 || (Object.hasOwn(resistanceTypes, s.resistance) && (!s.difficulty || Object.hasOwn(difficulties, s.difficulty)) && (s.resistance !== 'level' || number(s.weight, true)) &&
        (s.duration === undefined ? s.resistance !== 'duration' : number(s.duration, true)))));
  });
}
const sameLegacyLegs = es => Array.isArray(es) && es.length === legacyRoutines.Legs.length && es.every((e, i) => {
  const old = legacyRoutines.Legs[i];
  return ['id', 'name', 'sets', 'reps'].every(k => e[k] === old[k]);
});
export function migrate(data) {
  if (!validateBackup(data)) throw new Error('Invalid backup');
  let next = structuredClone(data);
  if (data.version === 1) {
    next = { ...blank(), templates: structuredClone(legacyRoutines), days: {} };
    for (const [date, day] of Object.entries(data.days)) {
      next.days[date] = { ...day, exercises: legacyRoutines[day.type].map(e => ({ ...e, sets: 3 })), sets: Object.fromEntries(Object.entries(day.sets).map(([key, s]) => [key, { ...s, resistance: 'weight' }])) };
    }
  }
  if (data.version < 3) {
    if (sameLegacyLegs(next.templates.Legs)) next.templates.Legs = structuredClone(routines.Legs);
    // Unstarted default plans can adopt the corrected routine. Never edit a logged snapshot.
    for (const day of Object.values(next.days)) {
      if (day.type === 'Legs' && !day.completed && Object.keys(day.sets).length === 0 && sameLegacyLegs(day.exercises)) day.exercises = structuredClone(routines.Legs);
    }
    next.templates.Bodyweight ||= structuredClone(routines.Bodyweight);
  }
  next.version = SCHEMA_VERSION;
  next.noteDraft ||= blank().noteDraft;
  if (!validateBackup(next)) throw new Error('Migration produced invalid data');
  return next;
}
export function loadData() {
  const saved = localStorage.getItem(storageKey);
  return saved ? migrate(JSON.parse(saved)) : blank();
}
export function weekDates(date) {
  const d = fromKey(date); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(x.getDate() + i); return dateKey(x); });
}
