import React, { useMemo, useState } from 'react';
import { StudentProfile } from '../types/vocab';

const PIN_KEY = 'wonder_world_parent_local_pin_v1';

interface Props { profiles: StudentProfile[]; }

function fmtDate(value: string) {
  return new Date(value + (value.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((row) => row.map((cell) => '"' + String(cell ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.click();
  URL.revokeObjectURL(url);
}
export const ParentDashboardView: React.FC<Props> = ({ profiles }) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState('');
  const [childId, setChildId] = useState(profiles[0]?.id ?? '');
  const [showAll, setShowAll] = useState(false);
  const storedPin = typeof window !== 'undefined' ? window.localStorage.getItem(PIN_KEY) : null;
  const child = profiles.find((p) => p.id === childId) ?? profiles[0];
  const stats = useMemo(() => {
    if (!child) return { learned: 0, attempts: 0, correct: 0, studyDays: 0, minutes: 0, average: 0 };
    const days = Object.values(child.dailyActivity ?? {});
    const attempts = child.examHistory ?? [];
    const questions = days.reduce((n, d) => n + (d.questionsAttempted ?? 0), 0);
    const correct = days.reduce((n, d) => n + (d.correctAnswers ?? 0), 0);
    return {
      learned: child.learnedWordIds?.length ?? 0,
      attempts: attempts.length,
      correct,
      studyDays: days.filter((d) => (d.questionsAttempted ?? 0) + d.wordsLearned + d.quizzesCompleted + d.gamesPlayed > 0).length,
      minutes: days.reduce((n, d) => n + d.minutesStudied, 0),
      average: questions ? Math.round((correct / questions) * 100) : 0,
    };
  }, [child]);
  const history = [...(child?.examHistory ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const weakTopics = Object.entries(child?.topicStats ?? {}).sort((a, b) => {
    const pa = a[1].attempted ? a[1].correct / a[1].attempted : 0;
    const pb = b[1].attempted ? b[1].correct / b[1].attempted : 0;
    return pa - pb;
  }).slice(0, 5);

  const unlock = () => {
    setError('');
    if (!/^\d{4,6}$/.test(pin)) { setError('Enter a 4–6 digit PIN.'); return; }
    if (!storedPin) {
      if (pin !== confirmPin) { setError('PIN entries do not match.'); return; }
      window.localStorage.setItem(PIN_KEY, pin);
      setUnlocked(true);
      return;
    }
    if (pin !== storedPin) { setError('Incorrect Parent PIN.'); return; }
    setUnlocked(true);
  };
  const resetPin = () => {
    if (!window.confirm('Reset this device’s Parent PIN? Anyone with this device can then set a new PIN.')) return;
    window.localStorage.removeItem(PIN_KEY);
    setPin(''); setConfirmPin(''); setUnlocked(false); setError('');
  };
  const shareReport = () => {
    if (!child) return;
    const message = [
      'WONDER WORLD – Parent Progress Report',
      'Student: ' + child.name + ' (' + child.studentClass + ')',
      'Words mastered: ' + stats.learned,
      'Tests completed: ' + stats.attempts,
      'Question accuracy: ' + stats.average + '%',
      'Active study days: ' + stats.studyDays,
      'Study time recorded: ' + stats.minutes + ' minutes',
      'Generated: ' + new Date().toLocaleDateString('en-IN'),
    ].join('\n');
    window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
  };
  const exportReport = () => {
    if (!child) return;
    const rows = [
      ['Date', 'Test', 'Class/Level', 'Questions', 'Correct', 'Incorrect', 'Unanswered', 'Score %'],
      ...history.map((a) => [fmtDate(a.date), a.title, a.level, String(a.totalQuestions), String(a.correctCount), String(a.incorrectCount), String(a.unansweredCount), String(a.percentage)]),
    ];
    downloadCsv('wonder-world-parent-report-' + child.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.csv', rows);
  };

  if (!unlocked) return (
    <section className="max-w-xl mx-auto rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-6 sm:p-8">
      <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 grid place-items-center text-2xl">👨‍👩‍👧</div>
      <h1 className="text-2xl font-extrabold text-center text-slate-900 dark:text-white">Parent Dashboard</h1>
      <p className="text-sm text-center text-slate-500 dark:text-slate-400 mt-2">View your child’s learning progress, test history and areas needing support.</p>
      <div className="mt-6 space-y-3">
        <label className="block text-sm font-semibold"> {storedPin ? 'Enter Parent PIN' : 'Create Parent PIN (4–6 digits)'}
          <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" type="password" maxLength={6} className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-lg tracking-[0.4em]" placeholder="••••" />
        </label>
        {!storedPin && <label className="block text-sm font-semibold">Confirm PIN
          <input value={confirmPin} onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" type="password" maxLength={6} className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-lg tracking-[0.4em]" placeholder="••••" />
        </label>}
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        <button onClick={unlock} className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold p-3">{storedPin ? 'Unlock Parent Dashboard' : 'Create PIN & Continue'}</button>
      </div>
      <p className="mt-5 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-xl p-3">Device-only access lock: this PIN is stored in this browser and is not cloud authentication. It does not protect data from someone who can inspect browser storage. For secure parent access across phones, connect Firebase Authentication and Firestore.</p>
    </section>
  );

  if (!child) return <div className="p-8 text-center">No student profile found. Create a student profile first.</div>;

  return (
    <section className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-r from-indigo-700 via-blue-700 to-cyan-600 text-white p-5 sm:p-7 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><div className="text-xs font-bold tracking-widest text-blue-100">WONDER WORLD · FAMILY CONNECT</div><h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Parent Dashboard</h1><p className="text-sm text-blue-100 mt-1">A clear view of your child’s learning journey.</p></div>
          <button onClick={() => setUnlocked(false)} className="rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold">Lock Panel</button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <label className="text-sm font-semibold">Select child
            <select value={child.id} onChange={(e) => setChildId(e.target.value)} className="ml-2 rounded-lg bg-white text-slate-900 p-2 max-w-[220px]">{profiles.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.studentClass}</option>)}</select>
          </label>
          <button onClick={shareReport} className="rounded-xl bg-white text-indigo-700 px-3 py-2 text-sm font-bold">Share WhatsApp Report</button>
          <button onClick={() => window.print()} className="rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold">Print Report</button>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ['Words mastered', stats.learned, '📚'],
          ['Tests completed', stats.attempts, '📝'],
          ['Question accuracy', stats.average + '%', '🎯'],
          ['Active study days', stats.studyDays, '📅'],
        ].map(([label, value, icon]) => <div key={String(label)} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4"><div className="text-xl">{icon}</div><div className="text-2xl font-extrabold mt-2 text-slate-900 dark:text-white">{value}</div><div className="text-xs text-slate-500 dark:text-slate-400">{label}</div></div>)}
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-bold text-lg text-slate-900 dark:text-white">Learning overview</h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Recorded study time</span><strong>{stats.minutes} min</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Learning streak</span><strong>{child.streakDays} days</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Learning stars</span><strong>{child.stars}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Learning coins</span><strong>{child.coins}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Last active</span><strong>{fmtDate(child.lastActiveDate)}</strong></div>
          </div>
          <p className="text-xs text-slate-400 mt-4">Study time and active days are based on activity recorded by this app, not device monitoring or formal school attendance.</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-bold text-lg text-slate-900 dark:text-white">Topics needing attention</h2>
          {weakTopics.length ? <div className="mt-3 space-y-3">{weakTopics.map(([topic, v]) => <div key={topic}><div className="flex justify-between text-sm"><span>{topic}</span><strong>{v.attempted ? Math.round(v.correct / v.attempted * 100) : 0}%</strong></div><div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-1 overflow-hidden"><div className="h-full bg-rose-500 rounded-full" style={{ width: (v.attempted ? v.correct / v.attempted * 100 : 0) + '%' }} /></div><div className="text-xs text-slate-400">{v.correct}/{v.attempted} correct</div></div>)}</div> : <p className="text-sm text-slate-500 mt-3">Topic-wise analysis will appear after practice tests are completed.</p>}
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-5 flex flex-wrap justify-between gap-3 items-center"><div><h2 className="font-bold text-lg text-slate-900 dark:text-white">Test & practice history</h2><p className="text-xs text-slate-500">Most recent attempts first</p></div><div className="flex gap-2"><button onClick={exportReport} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm font-semibold">Export CSV</button><button onClick={() => setShowAll(!showAll)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm font-semibold">{showAll ? 'Show latest 5' : 'Show all'}</button></div></div>
        {history.length ? <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 dark:bg-slate-800 text-slate-500"><tr><th className="text-left p-3">Date</th><th className="text-left p-3">Test</th><th className="text-right p-3">Score</th><th className="text-right p-3">Result</th></tr></thead><tbody>{(showAll ? history : history.slice(0, 5)).map((a) => <tr key={a.id} className="border-t border-slate-100 dark:border-slate-800"><td className="p-3 whitespace-nowrap">{fmtDate(a.date)}</td><td className="p-3 min-w-[150px]">{a.title}</td><td className="p-3 text-right">{a.correctCount}/{a.totalQuestions}</td><td className="p-3 text-right font-bold">{a.percentage}%</td></tr>)}</tbody></table></div> : <p className="p-5 text-sm text-slate-500">No test attempts recorded yet.</p>}
      </div>
      <div className="flex flex-wrap justify-between items-center gap-3"><p className="text-xs text-slate-500">Report data comes from this browser’s saved student profile.</p><button onClick={resetPin} className="text-xs text-rose-600 underline">Reset device Parent PIN</button></div>
    </section>
  );
};
