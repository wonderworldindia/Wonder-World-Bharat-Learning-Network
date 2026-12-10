import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, GraduationCap, Sparkles, UserRound } from 'lucide-react';

const CLASS_OPTIONS = [
  'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11', 'Class 12',
  'JNVST Class 6', 'JNVST Class 9', 'Sainik School', 'Army School',
];

interface Props {
  onComplete: (name: string, studentClass: string) => void;
}

export const LearnerOnboarding: React.FC<Props> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [studentClass, setStudentClass] = useState('Class 6');

  const next = () => {
    if (step === 1 && !name.trim()) return;
    if (step < 2) setStep((s) => s + 1);
    else onComplete(name.trim(), studentClass);
  };

  return (
    <main className="min-h-[100dvh] w-full overflow-y-auto bg-gradient-to-b from-violet-500 via-purple-400 to-violet-100 text-violet-950 flex flex-col">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-1 flex-col px-5 pb-7 pt-8 sm:px-8">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-white/25 px-3 py-1 text-xs font-bold tracking-[0.18em] text-white">WONDER WORLD INDIA</span>
          <span className="text-sm font-bold text-white">{step + 1} / 3</span>
        </div>

        <div className="mt-7 h-2.5 overflow-hidden rounded-full bg-white/70 shadow-inner">
          <div className="h-full rounded-full bg-[#ff5a45] transition-all duration-500" style={{ width: `${((step + 1) / 3) * 100}%` }} />
        </div>

        {step > 0 && (
          <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} className="mt-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-violet-950 shadow-md" aria-label="Go back">
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}

        <section className="flex flex-1 flex-col justify-center py-8">
          <div className="mx-auto mb-7 flex h-36 w-36 items-center justify-center rounded-[2rem] border border-white/70 bg-white/90 p-4 shadow-xl sm:h-44 sm:w-44">
            <img src="/src/assets/images/icon_wonder_world_1796902521772.jpg" alt="Wonder World India logo" className="h-full w-full rounded-2xl object-contain" />
          </div>

          {step === 0 && (
            <div className="text-center">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/25 px-4 py-2 text-sm font-bold text-white"><Sparkles className="h-4 w-4" /> Welcome to Wonder World India</div>
              <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">Kids All-in-One</h1>
              <p className="mt-3 text-xl font-semibold text-violet-950/85 sm:text-2xl">Learn • Play • Explore</p>
              <p className="mx-auto mt-5 max-w-sm text-base text-violet-950/75">A joyful learning journey for every curious learner.</p>
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="mb-6 rounded-3xl bg-white px-6 py-5 shadow-lg">
                <p className="text-2xl font-extrabold">Hello, learner!</p>
                <p className="mt-1 text-lg font-semibold">What is your child's name?</p>
              </div>
              <label htmlFor="learner-name" className="mb-2 block text-sm font-bold text-violet-950">CHILD'S NAME / बच्चे का नाम</label>
              <div className="flex items-center gap-3 rounded-2xl border-2 border-white bg-white px-4 py-4 shadow-md focus-within:border-[#ff5a45]">
                <UserRound className="h-6 w-6 shrink-0 text-slate-500" />
                <input id="learner-name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) next(); }} placeholder="Enter child's name" autoComplete="given-name" className="w-full bg-transparent text-lg font-medium text-slate-800 outline-none placeholder:text-slate-400" />
              </div>
              {!name.trim() && <p className="mt-2 text-sm font-medium text-violet-950/70">Please enter a name to continue.</p>}
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="mb-6 rounded-3xl bg-white px-6 py-5 shadow-lg">
                <p className="text-2xl font-extrabold">Which class is {name} in?</p>
                <p className="mt-1 text-base font-medium text-slate-600">अपनी कक्षा चुनें</p>
              </div>
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-violet-950"><GraduationCap className="h-5 w-5" /> SELECT CLASS / कक्षा चुनें</div>
              <div className="grid max-h-[42vh] grid-cols-3 gap-2 overflow-y-auto pr-1">
                {CLASS_OPTIONS.map((item) => (
                  <button key={item} type="button" onClick={() => setStudentClass(item)} className={`min-h-14 rounded-2xl border-2 px-2 py-3 text-sm font-bold shadow-sm transition-all ${studentClass === item ? 'border-[#ff5a45] bg-[#fff0ed] text-violet-950 ring-2 ring-[#ff5a45]/20' : 'border-white bg-white text-slate-700 hover:border-violet-200'}`}>
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <button type="button" onClick={next} disabled={step === 1 && !name.trim()} className="mt-auto flex min-h-[66px] w-full items-center justify-center gap-3 rounded-[1.6rem] bg-[#ff5945] px-6 py-4 text-xl font-black tracking-wide text-white shadow-[0_7px_0_#c83b31] transition active:translate-y-1 active:shadow-[0_3px_0_#c83b31] disabled:cursor-not-allowed disabled:bg-rose-300 disabled:shadow-[0_7px_0_#d78b91]">
          {step === 2 ? "LET'S START" : 'NEXT'} <ArrowRight className="h-5 w-5" />
        </button>
        <p className="mt-5 text-center text-xs font-semibold tracking-wide text-violet-950/65">POWERED BY VISHWA TECH GROUP</p>
      </div>
    </main>
  );
};
