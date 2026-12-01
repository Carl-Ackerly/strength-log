import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { legacyRoutines } from '../src/data.js';

const startServer = () => spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173'], { stdio: 'inherit' });
let server = startServer(), browser;
const base = 'http://127.0.0.1:4173/strength-log/';
const key = 'strength-log:v1:/strength-log/';
await mkdir('test-results', { recursive: true });
async function ready() {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(base)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Preview server unavailable');
}
try {
  await ready();
  browser = await (process.env.BROWSER === 'webkit' ? webkit : chromium).launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US', timezoneId: 'America/New_York', isMobile: true, hasTouch: true, serviceWorkers: 'allow' });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  const button = name => page.getByRole('button', { name, exact: true });
  const heading = name => page.getByRole('heading', { name, exact: true }).waitFor();
  const nav = async (name, title = name) => { await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name, exact: true }).click(); await heading(title); };
  const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  await page.goto(base);
  await page.getByRole('heading', { name: /Your training/ }).waitFor();
  assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(0, 0, 0)');
  assert.equal(await page.getByText('Rest timer', { exact: true }).count(), 0);
  await nav('Workouts');
  await button('Open for today').first().click();
  await page.getByRole('button', { name: /Machine Chest Press/ }).click();
  await heading('Machine Chest Press');
  assert.equal(await page.locator('.active-set').count(), 1);
  assert.equal(await page.locator('input[type=checkbox]').count(), 0, 'no separate Done checkbox');
  assert.equal(await page.getByLabel('Set 2 reps', { exact: true }).count(), 0, 'only active set inputs are rendered');
  const setButton = await button('Next Set').boundingBox();
  const bottomNav = await page.getByRole('navigation', { name: 'Main navigation' }).boundingBox();
  assert.ok(setButton.y + setButton.height <= bottomNav.y, 'set navigation is visible above the iPhone bottom navigation');
  await page.getByLabel('Resistance type', { exact: true }).selectOption('level');
  await page.getByLabel('Set 1 level', { exact: true }).fill('7');
  await page.getByLabel('Set 1 reps', { exact: true }).fill('12');
  await button('Set 1 Moderate').click();
  let data = await read(), today = Object.keys(data.days)[0];
  assert.deepEqual(data.days[today].sets['Chest press:0'], { weight: '7', reps: '12', duration: '', done: true, resistance: 'level', difficulty: 'moderate' });
  await button('Next Set').click(); await heading('Set 2 of 3');
  await page.getByLabel('Set 2 level', { exact: true }).fill('8');
  await page.getByLabel('Set 2 reps', { exact: true }).fill('10');
  await page.reload(); await heading('Set 2 of 3');
  assert.equal(await page.getByLabel('Set 2 level', { exact: true }).inputValue(), '8');
  await button('Previous Set').click(); await heading('Set 1 of 3');
  assert.equal(await page.getByLabel('Set 1 reps', { exact: true }).inputValue(), '12');
  assert.equal(await button('Set 1 Moderate').getAttribute('aria-pressed'), 'true');
  await button('Set 1 Moderate').click();
  assert.equal(await button('Set 1 Moderate').getAttribute('aria-pressed'), 'false');
  await button('Set 1 Moderate').click();
  await button('Add set to this workout').click(); await heading('Set 4 of 4');
  await page.getByLabel('Set 4 level', { exact: true }).fill('9');
  await page.getByLabel('Set 4 reps', { exact: true }).fill('8');
  data = await read();
  assert.equal(data.days[today].exercises[0].sets, 4);
  assert.equal(data.templates.Push[0].sets, 3);
  assert.match(await page.locator('.upcoming-exercise').innerText(), /Incline Chest Press/);
  await button('Next Exercise').click(); await heading('Incline Chest Press');
  await page.getByLabel('Set 1 weight', { exact: true }).fill('50');
  await page.getByLabel('Set 1 reps', { exact: true }).fill('10');
  await button('Previous Exercise').click(); await heading('Machine Chest Press');
  assert.equal(await page.getByLabel('Set 1 level', { exact: true }).inputValue(), '7');
  await button('Open Feedback Notebook').click();
  await page.getByLabel('Category', { exact: true }).selectOption('Bug');
  await page.getByLabel('Note', { exact: true }).fill('Synthetic v1.1 browser feedback');
  await button('Close Feedback Notebook').click(); await page.reload(); await heading('Machine Chest Press');
  await button('Open Feedback Notebook').click();
  assert.equal(await page.getByLabel('Note', { exact: true }).inputValue(), 'Synthetic v1.1 browser feedback');
  await button('Save note').click(); await button('Close Feedback Notebook').click();
  await button('Settings and backup').click(); await heading('Settings & backup');
  await page.getByRole('checkbox', { name: /Set difficulty controls/ }).uncheck();
  await page.goBack(); await heading('Machine Chest Press');
  assert.equal(await button('Set 1 Moderate').count(), 0);
  data = await read(); assert.equal(data.days[today].sets['Chest press:0'].difficulty, 'moderate');
  await button('Back to Exercise List').click(); await heading('Push Day');
  await button('Finish workout').click();
  await nav('Progress');
  await page.getByLabel('Resistance type', { exact: true }).selectOption('level');
  await page.getByText('Level 9 × 8', { exact: true }).first().waitFor();
  assert.match(await page.locator('.stats-grid').innerText(), /500 lb/);
  await button('Settings and backup').click(); await heading('Settings & backup');
  const [backup] = await Promise.all([page.waitForEvent('download'), button('Export backup').click()]);
  const backupPath = await backup.path(), exported = JSON.parse(await readFile(backupPath, 'utf8'));
  assert.equal(exported.version, 3);
  assert.equal(exported.days[today].exercises[0].sets, 4);
  assert.equal(exported.notes[0].text, 'Synthetic v1.1 browser feedback');
  await page.getByLabel('Restore backup file', { exact: true }).setInputFiles(backupPath);
  await page.getByRole('heading', { name: /Your training/ }).waitFor();

  const offsetDate = days => { const d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() + days); return d; };
  const dateKey = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  async function schedule(date, type) {
    await page.goto(base + '#/calendar'); await heading('Calendar');
    await button('Today').click();
    const current = new Date(today + 'T12:00:00');
    for (let m = 12 * (date.getFullYear() - current.getFullYear()) + date.getMonth() - current.getMonth(); m > 0; m--) await button('Next month').click();
    const label = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) + ', No workout planned';
    await button(label).click();
    await button(type).click();
    await button('Open workout').click(); await heading(type + ' Day');
  }
  const tomorrow = dateKey(offsetDate(1));
  await schedule(offsetDate(1), 'Push');
  await page.getByRole('button', { name: /Machine Chest Press/ }).click(); await heading('Machine Chest Press');
  await page.getByText('Last: Level 7 × 12 · Moderate', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Set 1 level', { exact: true }).inputValue(), '', 'never auto-increase or fill resistance');
  for (const width of [320, 390, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [route, title] of [['exercise/' + tomorrow + '/0', 'Machine Chest Press'], ['calendar', 'Calendar'], ['progress', 'Progress'], ['workouts', 'Workouts']]) {
      await page.goto(base + '#/' + route); await heading(title);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, route + ' overflow at ' + width);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await schedule(offsetDate(2), 'Bodyweight');
  const bodyDate = dateKey(offsetDate(2));
  await page.getByRole('button', { name: /Push-ups/ }).click(); await heading('Push-ups');
  assert.equal(await page.getByLabel('Resistance type', { exact: true }).inputValue(), 'bodyweight');
  await page.getByLabel('Set 1 reps', { exact: true }).fill('15');
  await page.goto(base + '#/exercise/' + bodyDate + '/5'); await heading('Plank');
  assert.equal(await page.getByLabel('Resistance type', { exact: true }).inputValue(), 'duration');
  await page.getByLabel('Set 1 seconds', { exact: true }).fill('45');
  await button('Add set to this workout').click(); await heading('Set 4 of 4');
  await page.getByLabel('Set 4 seconds', { exact: true }).fill('60');
  await page.reload(); await heading('Set 4 of 4');
  assert.equal(await page.getByLabel('Set 4 seconds', { exact: true }).inputValue(), '60');
  data = await read();
  assert.equal(data.templates.Bodyweight[5].sets, 3);
  assert.equal(data.days[bodyDate].sets['bodyweight-plank:3'].resistance, 'duration');
  assert.equal(data.days[bodyDate].sets['bodyweight-plank:3'].done, true);
  await page.screenshot({ path: 'test-results/active-set-mobile.png', fullPage: true });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
  });
  await new Promise(resolve => { server.once('exit', resolve); server.kill(); });
  await page.reload(); await heading('Set 4 of 4');
  assert.equal(await page.getByLabel('Set 4 seconds', { exact: true }).inputValue(), '60');
  await button('Previous Set').click(); await heading('Set 3 of 4');
  server = startServer(); await ready();
  assert.deepEqual(errors, []);
  await context.close();

  // Automatically migrate an installed v2 dataset, preserving all recorded snapshots.
  const fixture = {
    version: 2, templates: structuredClone(legacyRoutines), preferences: { 'Chest press': 'level' }, showDifficulty: false,
    notes: [{ id: 'fixture-note', text: 'Synthetic retained feedback', category: 'Idea', context: 'calendar', createdAt: '2026-11-20T15:00:00Z' }],
    noteDraft: { category: 'Bug', text: 'Retained draft', context: 'home' },
    days: {
      '2026-11-01': { type: 'Push', completed: true, exercises: structuredClone(legacyRoutines.Push), sets: { 'Chest press:0': { weight: '100', reps: '10', resistance: 'weight', done: true, difficulty: 'hard' }, 'Pec deck:0': { weight: '3', reps: '12', resistance: 'level', done: true } } },
      '2026-11-20': { type: 'Push', completed: true, exercises: structuredClone(legacyRoutines.Push), sets: { 'Chest press:0': { weight: '110', reps: '10', resistance: 'weight', done: true, difficulty: 'moderate' }, 'Pec deck:0': { weight: '9', reps: '12', resistance: 'level', done: true } } },
      '2026-11-21': { type: 'Legs', completed: true, exercises: structuredClone(legacyRoutines.Legs), sets: { 'Abdominal crunches:0': { weight: '7', reps: '12', resistance: 'level', done: true, difficulty: 'easy' }, 'Hip thrust:0': { weight: '80', reps: '10', resistance: 'weight', done: true } } },
      '2026-12-15': { type: 'Legs', completed: false, exercises: structuredClone(legacyRoutines.Legs), sets: {} },
    },
  };
  const upgrade = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US' });
  await upgrade.addInitScript(({ key, fixture }) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(fixture)); }, { key, fixture });
  const p = await upgrade.newPage(); p.on('dialog', d => d.accept());
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(base + '#/progress'); await p.getByRole('heading', { name: 'Progress', exact: true }).waitFor();
  await p.getByRole('region', { name: 'Muscle group progress' }).getByText('+10%', { exact: true }).first().waitFor();
  await p.getByLabel('Muscle group', { exact: true }).selectOption('Inner thighs');
  await p.getByText('No completed measurements for inner thighs yet.', { exact: true }).waitFor();
  await p.getByLabel('Exercise', { exact: true }).selectOption('Hip thrust');
  await p.getByText('80 lb × 10', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Settings and backup', exact: true }).click();
  await p.getByRole('heading', { name: 'Settings & backup', exact: true }).waitFor();
  await p.getByRole('checkbox', { name: /Set difficulty controls/ }).check(); // first v3 write
  const migrated = await p.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  for (const date of ['2026-11-01', '2026-11-20', '2026-11-21']) assert.deepEqual(migrated.days[date], fixture.days[date]);
  assert.deepEqual(migrated.notes, fixture.notes);
  assert.deepEqual(migrated.preferences, fixture.preferences);
  assert.deepEqual(migrated.noteDraft, fixture.noteDraft);
  assert.equal(migrated.days['2026-12-15'].type, 'Legs');
  assert.equal(await p.evaluate(key => localStorage.getItem(key + ':before-v3'), key), JSON.stringify(fixture));
  await p.goto(base + '#/exercise/2026-11-21/5'); await p.getByRole('heading', { name: 'Abdominal Crunch Machine', exact: true }).waitFor();
  assert.equal(await p.getByLabel('Set 1 level', { exact: true }).inputValue(), '7');
  await p.screenshot({ path: 'test-results/historical-record-mobile.png', fullPage: true });
  // Restore old v1 backups through the actual UI, including historical third sets.
  const legacy = { version: 1, mode: 'log', seconds: 90, days: { '2026-01-02': { type: 'Push', completed: true, sets: { 'Pec deck:2': { weight: '50', reps: '10', done: true } } } } };
  await writeFile('test-results/legacy-fixture.json', JSON.stringify(legacy));
  await p.getByRole('button', { name: 'Settings and backup', exact: true }).click();
  await p.getByLabel('Restore backup file', { exact: true }).setInputFiles('test-results/legacy-fixture.json');
  await p.getByRole('heading', { name: /Your training/ }).waitFor();
  await p.goto(base + '#/exercise/2026-01-02/4/2'); await p.getByRole('heading', { name: 'Set 3 of 3', exact: true }).waitFor();
  assert.equal(await p.getByLabel('Set 3 weight', { exact: true }).inputValue(), '50');
  assert.deepEqual(errors, []);
  await upgrade.close();
  console.log('PASS: focused autosave, set/exercise navigation, extra sets, all units including duration, group normalization, v1/v2/v3 recovery, historical snapshots, feedback, responsive widths and offline reload.');
} catch (error) {
  console.error(error);
  if (browser) for (const c of browser.contexts()) for (const page of c.pages()) {
    console.error('Failure page:', page.url(), await page.locator('body').innerText().catch(() => 'unavailable'));
    await page.screenshot({ path: 'test-results/failure.png', fullPage: true }).catch(() => {});
    await writeFile('test-results/failure.html', await page.content()).catch(() => {});
  }
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
