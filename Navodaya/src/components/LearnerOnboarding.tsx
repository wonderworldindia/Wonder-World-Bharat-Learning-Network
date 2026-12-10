import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, GraduationCap, Sparkles, UserRound } from 'lucide-react';
import wonderWorldLogo from '../assets/images/icon_wonder_world_1796902521772.jpg';
const welcomeIllustration = `${import.meta.env.BASE_URL}wonder-world-welcome.svg`;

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
    <main className="min-h-[100dvh] w-full overflow-hidden bg-gradient-to-b from-[#a981e8] via-[#b493ed] to-[#eee7ff] text-[#211342]">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col px-5 pb-8 pt-7 sm:px-8">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black tracking-[0.16em] text-white drop-shadow">WONDER WORLD INDIA</span>
          <span className="rounded-full bg-white/35 px-3 py-1 text-xs font-extrabold text-[#38206f]">{step + 1} / 3</span>
        </div>

        <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-white shadow-inner">
          <div className="h-full rounded-full bg-[#ff5b46] transition-all duration-500" style={{ width: `${((step + 1) / 3) * 100}%` }} />
        </div>

        {step > 0 && (
          <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} className="mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#211342] shadow-[0_5px_0_#d9d0eb]" aria-label="Go back">
            <ArrowLeft className="h-6 w-6" />
          </button>
        )}

        {step === 0 && (
          <section className="flex flex-1 flex-col items-center justify-center pb-8 text-center">
            <div className="mb-5 flex w-full max-w-[min(78vw,340px)] items-center justify-center">
              <img src={welcomeIllustration} alt="Wonder World India welcome illustration" className="h-auto w-full object-contain drop-shadow-xl" fetchPriority="high" />
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/30 px-4 py-2 text-sm font-bold text-white">
              <Sparkles className="h-4 w-4" /> WELCOME TO
            </div>
            <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl">WONDER WORLD INDIA</h1>
            <p className="mt-4 text-2xl font-bold text-[#28144f]">Kids All-in-One</p>
            <p className="mt-2 text-xl font-semibold text-[#28144f]/90">Learn • Play • Explore</p>
          </section>
        )}

        {step === 1 && (
          <section className="flex flex-1 flex-col justify-center pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-32 w-32 shrink-0 items-center justify-center sm:h-40 sm:w-40">
                <img src={wonderWorldLogo} alt="Wonder World India" className="h-full w-full object-contain drop-shadow-lg" />
              </div>
              <div className="relative flex-1 rounded-[2rem] bg-white px-5 py-6 shadow-lg">
                <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rotate-45 bg-white" />
                <p className="relative text-xl font-bold leading-snug sm:text-2xl">Hello!</p>
                <p className="relative mt-1 text-xl font-bold leading-snug sm:text-2xl">What's your child's <span className="text-[#ff5b46]">name?</span></p>
              </div>
            </div>
            <p className="mt-12 text-center text-lg font-bold text-[#3d2876]">This is how Wonder World India will welcome them</p>
            <label htmlFor="learner-name" className="sr-only">Child's name</label>
            <div className="mt-5 flex items-center gap-3 rounded-[1.7rem] border-2 border-white bg-white px-5 py-5 shadow-md focus-within:border-[#ff5b46]">
              <UserRound className="h-7 w-7 shrink-0 text-slate-500" />
              <input id="learner-name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) next(); }} placeholder="Child's Name / बच्चे का नाम" autoComplete="given-name" className="w-full bg-transparent text-xl font-medium text-slate-700 outline-none placeholder:text-slate-400" />
            </div>
            {!name.trim() && <p className="mt-2 text-center text-sm font-medium text-[#3d2876]">Please enter child's name to continue.</p>}
          </section>
        )}

        {step === 2 && (
          <section className="flex flex-1 flex-col justify-center pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-32 w-32 shrink-0 items-center justify-center sm:h-40 sm:w-40">
                <img src={wonderWorldLogo} alt="Wonder World India" className="h-full w-full object-contain drop-shadow-lg" />
              </div>
              <div className="relative flex-1 rounded-[2rem] bg-white px-5 py-6 shadow-lg">
                <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rotate-45 bg-white" />
                <p className="relative text-xl font-bold leading-snug sm:text-2xl">Which <span className="text-[#ff5b46]">class</span> is</p>
                <p className="relative mt-1 break-words text-xl font-bold leading-snug sm:text-2xl">{name} in?</p>
              </div>
            </div>
            <div className="mb-3 mt-9 flex items-center gap-2 text-lg font-extrabold text-[#3d2876]">
              <GraduationCap className="h-6 w-6" /> Select a Class / अपनी कक्षा चुनें
            </div>
            <div className="grid max-h-[37vh] grid-cols-3 gap-2 overflow-y-auto rounded-2xl pr-1">
              {CLASS_OPTIONS.map((item) => (
                <button key={item} type="button" onClick={() => setStudentClass(item)} aria-pressed={studentClass === item} className={`min-h-[66px] rounded-2xl border-[3px] px-2 py-3 text-sm font-extrabold shadow-sm transition-all sm:text-base ${studentClass === item ? 'border-[#ff5b46] bg-[#fff0ed] text-[#28144f]' : 'border-white bg-white text-slate-700'}`}>
                  {item}
                </button>
              ))}
            </div>
            <p className="mt-3 text-center text-sm font-semibold text-[#3d2876]">Selected: {studentClass}</p>
          </section>
        )}

        <button type="button" onClick={next} disabled={step === 1 && !name.trim()} className="mt-auto flex min-h-[68px] w-full items-center justify-center gap-3 rounded-[1.8rem] bg-[#ff5945] px-6 py-4 text-xl font-black tracking-wide text-white shadow-[0_7px_0_#c83b31] transition active:translate-y-1 active:shadow-[0_3px_0_#c83b31] disabled:cursor-not-allowed disabled:bg-rose-300 disabled:shadow-[0_7px_0_#d78b91]">
          {step === 2 ? "LET'S START" : 'NEXT'} <ArrowRight className="h-5 w-5" />
        </button>
        <p className="mt-5 text-center text-xs font-bold tracking-wide text-[#3d2876]/75">POWERED BY VISHWA TECH GROUP</p>
      </div>
    </main>
  );
};
