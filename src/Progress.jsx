import React, { useState } from 'react';
import { muscleGroups, resistanceTypes, performance, formatDate, volume, countSets } from './data.js';
import { muscleProgress, exercisePoints } from './progress.js';
const niceNumber = n => n.toLocaleString(undefined, { maximumFractionDigits: 1 });
const percent = n => (n > 0 ? '+' : '') + niceNumber(n) + '%';
export default function Progress({ data, history, completed, progressId, setProgressId, go }) {
  const [group, setGroup] = useState('Chest');
  const exercises = new Map();
  for (const [, d] of history) for (const e of d.exercises) if (!exercises.has(e.id)) exercises.set(e.id, e.name);
  const id = exercises.has(progressId) ? progressId : exercises.keys().next().value;
  const [resistance, setType] = useState('weight');
  const points = id ? exercisePoints(data, id, resistance) : [];
  const records = points.slice().sort((a, b) => resistance === 'duration' ? Number(b.best.duration) - Number(a.best.duration) : ['bodyweight', 'reps'].includes(resistance) ? Number(b.best.reps) - Number(a.best.reps) : Number(b.best.weight) - Number(a.best.weight) || Number(b.best.reps) - Number(a.best.reps));
  const muscle = muscleProgress(data, group);
  const metric = s => Number(resistance === 'duration' ? s.duration : resistance === 'weight' ? s.weight || 0 : s.reps);
  return <>
    <div className="page-heading"><p className="eyebrow">Built by consistency</p><h1>Progress</h1><p>Your saved workouts. Your actual progress.</p></div>
    <div className="stats-grid"><div className="panel stat"><strong>{completed.length}</strong><span>Completed workouts</span></div><div className="panel stat"><strong>{niceNumber(completed.reduce((n, [, d]) => n + volume(d), 0))}<small> lb</small></strong><span>Weight × reps volume</span></div></div>
    <section className="panel" aria-label="Muscle group progress">
      <h2>Muscle groups</h2>
      <label className="field">Muscle group<select aria-label="Muscle group" value={group} onChange={e => setGroup(e.target.value)}>{muscleGroups.map(g => <option key={g}>{g}</option>)}</select></label>
      {muscle.change !== null ? <div className="record"><p className="eyebrow">Average comparable change</p><strong>{percent(muscle.change)}</strong><small>{muscle.comparable} exercise{muscle.comparable === 1 ? '' : 's'} with repeat measurements</small></div> : <p className="empty">More comparable sessions needed. Log the same exercise and measurement in at least two completed workouts.</p>}
      <p className="meta">Each exercise compares with its own first comparable session, then contributes equally to this average. Pounds compare only at the same rep count; reps and seconds compare within their own exercise. Numbered levels are listed separately and excluded from the percentage.</p>
      {muscle.exercises.map(e => <article className="muscle-exercise" key={e.id}><div className="row"><strong>{e.name}</strong><span className="link-text">{e.change === null ? e.resistance === 'level' ? 'Levels only' : 'Baseline' : percent(e.change)}</span></div>
        <small>{resistanceTypes[e.resistance]}{e.fixedReps !== null ? ' · ' + e.fixedReps + ' reps each' : ''}</small>
        <p>{formatDate(e.baseline.date)}: {performance(e.baseline.set)}</p>
        {e.points.length > 1 && <p>{formatDate(e.latest.date)}: {performance(e.latest.set)}</p>}
        <small>{e.points.length} comparable session{e.points.length === 1 ? '' : 's'}{e.resistance === 'level' ? ' · same machine only; no ratio assumed' : ' · compare using consistent form and equipment'}</small>
      </article>)}
      {!muscle.exercises.length && <p className="meta">No completed measurements for {group.toLowerCase()} yet.</p>}
      {group === 'Core' && <p className="meta">Historical Abdominal Crunch entries keep their original label and Core classification until you confirm a correction.</p>}
    </section>
    <section className="panel"><h2>Individual exercise</h2>{exercises.size ? <>
      <label className="field">Exercise<select aria-label="Exercise" value={id} onChange={e => setProgressId(e.target.value)}>{[...exercises].map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      <label className="field">Resistance type<select aria-label="Resistance type" value={resistance} onChange={e => setType(e.target.value)}>{Object.entries(resistanceTypes).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      {records.length ? <div className="record"><p className="eyebrow">Personal record · best recorded set</p><strong>{performance(records[0].best)}</strong><small>{formatDate(records[0].date, { month: 'short', day: 'numeric', year: 'numeric' })}</small></div> : <p className="empty">No completed sets for this exercise and resistance type yet.</p>}
      <p className="meta">{resistance === 'level' ? 'Numbered settings are shown as recorded, without proportional bars. Compare only on the same machine.' : resistance === 'duration' ? 'Best recorded hold duration per completed workout, in seconds.' : 'Best set per completed workout. Pounds rank by resistance, then reps; unweighted exercises rank by reps.'}</p>
      {points.slice(-12).map(({ date, best }) => <div className="progress-point" key={date}><small>{formatDate(date)}</small><strong>{performance(best)}</strong>{resistance !== 'level' && <div className="bar-track"><span style={{ width: Math.max(2, 100 * metric(best) / Math.max(1, ...points.map(p => metric(p.best)))) + '%' }} /></div>}</div>)}
    </> : <p className="empty">Log your first workout to start tracking progression.</p>}</section>
    <section className="panel"><h2>Workout history</h2>{history.filter(([, d]) => d.type !== 'Rest' && (d.completed || countSets(d))).map(([date, day]) => <button className="list-item" key={date} onClick={() => go('workout/' + date)}><span><strong>{day.type} Day</strong><small>{formatDate(date, { month: 'short', day: 'numeric', year: 'numeric' })} · {countSets(day)} sets</small><small>{niceNumber(volume(day))} lb volume</small></span><span className={'status ' + (day.completed ? 'complete' : '')}>{day.completed ? 'Completed' : 'In progress'}</span></button>)}{!history.some(([, d]) => d.completed || countSets(d)) && <p className="empty">No workouts logged yet.</p>}<p className="meta">Weight volume = pounds × reps. Levels, bodyweight, reps-only and duration entries never contribute to weight volume.</p></section>
  </>;
}
