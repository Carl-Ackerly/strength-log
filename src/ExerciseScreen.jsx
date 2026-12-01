import React from 'react';
import { setKey, exerciseResistance, previousWorkout, resistanceTypes, difficulties, performance, formatDate, isComplete } from './data.js';

export default function ExerciseScreen({ data, date, session, index, setIndex = 0, saveSet, setResistance, addSet, go }) {
  const e = session.exercises[index];
  if (!e) return <section className="panel"><h1>Exercise not found</h1><button onClick={() => go('workout/' + date)}>Back to Exercise List</button></section>;
  const active = Math.max(0, Math.min(Number.isInteger(setIndex) ? setIndex : 0, e.sets - 1));
  const route = n => 'exercise/' + date + '/' + index + '/' + n;
  const previous = previousWorkout(data, date, e.id);
  const type = exerciseResistance(data, e, session);
  const s = session.sets[setKey(e.id, active)] || { weight: '', reps: '', duration: '', done: false, resistance: type };
  const prev = previous?.[1].sets[setKey(e.id, active)];
  const upcoming = session.exercises[index + 1];
  function numberChange(field, value, decimal = false) {
    value = value.replace(',', '.');
    if ((value === '' || (decimal ? /^\d+(?:\.\d*)?$/ : /^[1-9]\d*$/).test(value)) && Number(value) <= 1e8) saveSet(date, e, active, { [field]: value });
  }
  return <>
    <button className="text-button back" onClick={() => go('workout/' + date)}>Back to Exercise List</button>
    <div className="page-heading compact-heading"><p className="eyebrow">{session.type} Day · Exercise {index + 1} of {session.exercises.length}</p><h1>{e.name}</h1><p>Target {e.reps}{type === 'duration' ? ' seconds' : e.reps.includes('per side') ? '' : ' reps'}</p></div>
    <section className="panel active-set" aria-label="Active set">
      <div className="row"><h2>Set {active + 1} of {e.sets}</h2><span className="save-status" role="status">{session.completed ? 'Read only' : isComplete(s) ? 'Saved' : 'Autosave on'}</span></div>
      <p className="previous">Last: {performance(prev)}</p>
      {previous && <p className="meta comparison-date">Completed {formatDate(previous[0])}</p>}
      <label className="field">Resistance type<select aria-label="Resistance type" value={type} disabled={session.completed} onChange={event => setResistance(date, e, event.target.value)}>{Object.entries(resistanceTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <div className={'set-inputs ' + (type === 'duration' ? 'duration-input' : '')}>
        {['weight', 'level'].includes(type) ? <label className="field">{type === 'level' ? 'Machine level' : 'Resistance (lb)'}<input aria-label={'Set ' + (active + 1) + ' ' + (type === 'level' ? 'level' : 'weight')} inputMode={type === 'level' ? 'numeric' : 'decimal'} value={s.weight} placeholder="—" disabled={session.completed} onChange={event => numberChange('weight', event.target.value, type === 'weight')} /></label> : type !== 'duration' ? <div className="resistance-label">{resistanceTypes[type]}</div> : null}
        <label className="field">{type === 'duration' ? 'Duration (seconds)' : e.reps.includes('per side') ? 'Repetitions per side' : 'Repetitions'}<input aria-label={'Set ' + (active + 1) + (type === 'duration' ? ' seconds' : ' reps')} inputMode="numeric" value={type === 'duration' ? s.duration || '' : s.reps} placeholder="—" disabled={session.completed} onChange={event => numberChange(type === 'duration' ? 'duration' : 'reps', event.target.value)} /></label>
      </div>
      {data.showDifficulty && <div className="difficulty" role="group" aria-label={'Set ' + (active + 1) + ' difficulty'}><small>Effort</small>{Object.entries(difficulties).map(([value, [icon, label]]) => <button key={value} className={value} aria-label={'Set ' + (active + 1) + ' ' + label} aria-pressed={s.difficulty === value} disabled={session.completed} onClick={() => saveSet(date, e, active, { difficulty: s.difficulty === value ? null : value })}><span aria-hidden="true">{icon}</span><span>{label}</span></button>)}</div>}
      <div className="set-navigation"><button disabled={active === 0} onClick={() => go(route(active - 1))}>Previous Set</button><button className="primary" disabled={active === e.sets - 1} onClick={() => go(route(active + 1))}>Next Set</button></div>
      {!session.completed && <button className="text-button wide" disabled={e.sets >= 50} onClick={() => { if (addSet(date, e.id)) go(route(e.sets)); }}>Add set to this workout</button>}
      <p className="meta">{type === 'level' ? 'Levels stay separate from pounds and weight volume.' : type === 'duration' ? 'Enter seconds held. No timer is needed.' : 'Resistance and reps save as you type.'}{!session.completed && ' Extra sets apply to this session only.'}</p>
    </section>
    <div className="exercise-controls"><button disabled={index === 0} onClick={() => go('exercise/' + date + '/' + (index - 1))}>Previous Exercise</button><button className="primary" onClick={() => go(upcoming ? 'exercise/' + date + '/' + (index + 1) : 'workout/' + date)}>{upcoming ? 'Next Exercise' : 'Review workout'}</button></div>
    <section className="panel upcoming-exercise"><p className="eyebrow">{upcoming ? 'Up next' : 'Last exercise'}</p><h2>{upcoming?.name || 'Review your workout'}</h2><p className="meta">{upcoming ? upcoming.sets + ' sets · ' + upcoming.reps + (exerciseResistance(data, upcoming, session) === 'duration' ? ' seconds' : upcoming.reps.includes('per side') ? '' : ' reps') : 'Head back to the exercise list to finish your session.'}</p></section>
    {session.completed && <p className="meta">Reopen this workout from the exercise list to edit its saved sets.</p>}
  </>;
}
