import { groupsFor, isLogged } from './data.js';

// Records are derived, never stored as mutable PRs. Old records remain available.
export function exercisePoints(data, id, resistance, reps) {
  return Object.entries(data.days).filter(([, d]) => d.completed).sort(([a], [b]) => a.localeCompare(b)).flatMap(([date, day]) => {
    const sets = Object.entries(day.sets).filter(([key, s]) => key.startsWith(id + ':') && isLogged(s) &&
      s.resistance === resistance && (reps === undefined || Number(s.reps) === reps)).map(([, s]) => s);
    if (!sets.length) return [];
    const best = sets.slice().sort((a, b) => {
      if (resistance === 'duration') return Number(b.duration) - Number(a.duration);
      if (['weight', 'level'].includes(resistance)) return Number(b.weight || 0) - Number(a.weight || 0) || Number(b.reps) - Number(a.reps);
      return Number(b.reps) - Number(a.reps);
    })[0];
    return [{ date, best }];
  });
}
export function muscleProgress(data, group) {
  const series = new Map();
  for (const [date, day] of Object.entries(data.days).sort(([a], [b]) => a.localeCompare(b))) {
    if (!day.completed) continue;
    for (const exercise of day.exercises) {
      if (!groupsFor(exercise).includes(group)) continue;
      for (const [key, s] of Object.entries(day.sets)) {
        if (!key.startsWith(exercise.id + ':') || !isLogged(s)) continue;
        const r = s.resistance, fixedReps = ['weight', 'level'].includes(r) ? Number(s.reps) : null;
        const value = r === 'duration' ? Number(s.duration) : ['weight', 'level'].includes(r) ? Number(s.weight) : Number(s.reps);
        if (!(value > 0)) continue;
        const seriesKey = JSON.stringify([exercise.id, r, fixedReps]);
        if (!series.has(seriesKey)) series.set(seriesKey, { id: exercise.id, name: exercise.name, resistance: r, fixedReps, byDate: new Map() });
        const item = series.get(seriesKey), previous = item.byDate.get(date);
        if (!previous || value > previous.value) item.byDate.set(date, { date, value, set: s });
      }
    }
  }
  // One contribution per exercise. Prefer the unit/rep series with most comparable sessions;
  // ties favor the most recently logged series. Levels are shown, but never ratio-normalized.
  const chosen = new Map();
  for (const item of series.values()) {
    const points = [...item.byDate.values()];
    const candidate = { ...item, points, baseline: points[0], latest: points.at(-1) };
    delete candidate.byDate;
    const old = chosen.get(item.id);
    if (!old || points.length > old.points.length || points.length === old.points.length && candidate.latest.date > old.latest.date) chosen.set(item.id, candidate);
  }
  const exercises = [...chosen.values()].map(item => ({
    ...item,
    change: item.points.length >= 2 && item.resistance !== 'level' ? (item.latest.value / item.baseline.value - 1) * 100 : null,
  }));
  const comparable = exercises.filter(e => e.change !== null);
  return { exercises, comparable: comparable.length, change: comparable.length ? comparable.reduce((sum, e) => sum + e.change, 0) / comparable.length : null };
}
