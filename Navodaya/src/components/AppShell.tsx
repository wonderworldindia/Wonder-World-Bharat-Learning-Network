import React, { useState } from 'react';
import wonderCanvasSky from '../assets/images/bg_wonder_canvas_sky_1796905745023.jpg';
import iconWonderWorld from '../assets/images/icon_wonder_world_1796902521772.jpg';
import {
  BookOpen,
  Compass,
  FileSpreadsheet,
  Gamepad2,
  GraduationCap,
  Home,
  Menu,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Target,
  Video,
  Volume2,
  VolumeX,
  Wrench,
  Users,
  X,
} from 'lucide-react';
import { LanguageMode, StudentProfile, ViewId } from '../types/vocab';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  languageMode: LanguageMode;
  onChangeLanguage: (mode: LanguageMode) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  onOpenVoiceStudio: () => void;
  onOpenWorksheets: () => void;
  profile: StudentProfile;
  fullscreen?: boolean;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeView,
  onNavigate,
  languageMode,
  onChangeLanguage,
  darkMode,
  onToggleDarkMode,
  soundMuted,
  onToggleSound,
  onOpenVoiceStudio,
  onOpenWorksheets,
  profile,
  fullscreen = false,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryDesktopNav: { id: ViewId; label: string }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'studio', label: 'Word Studio' },
    { id: 'explorer', label: 'Explorer' },
    { id: 'games', label: 'Games' },
    { id: 'exam', label: 'Exam' },
    { id: 'parent', label: 'Parent' },
  ];

  const mobileTabs: { id: ViewId; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'studio', label: 'Studio', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'explorer', label: 'Explore', icon: <Compass className="w-5 h-5" /> },
    { id: 'games', label: 'Games', icon: <Gamepad2 className="w-5 h-5" /> },
    { id: 'exam', label: 'Exam', icon: <GraduationCap className="w-5 h-5" /> },
  ];

  const navigateAndClose = (id: ViewId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  if (fullscreen) {
    return (
      <div className="relative min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 -z-0 overflow-hidden">
          <img
            src={wonderCanvasSky}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-35 dark:opacity-12"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#f5edff]/80 via-[#f8f3ff]/88 to-[#eee5ff]/96 dark:from-slate-950/88 dark:via-slate-950/92 dark:to-slate-950/96" />
        </div>
        <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-6">{children}</main>
        <OfflineIndicator />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16 md:pb-0">
      {/* Subtle Ambient Wonder World Scenic Sky Canvas */}
      <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src={`${import.meta.env.BASE_URL}src/assets/images/bg_wonder_canvas_sky_1796905745023.jpg`}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-20 dark:opacity-10"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#f5edff]/82 via-[#f1e7ff]/88 to-[#e9dcff]/94 dark:from-slate-950/85 dark:via-slate-950/90 dark:to-slate-950/95" />
      </div>

      {/* Desktop Top Navigation Bar — Strict 3-Zone Contract */}
      <header className="no-print hidden md:block sticky top-0 z-30 bg-[#fffaff]/92 dark:bg-[#24153e]/94 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="font-display text-lg font-extrabold tracking-tight text-[#6d35c5] dark:text-[#c5a5ff] whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          >
            WONDER WORLD
          </button>

          {/* Zone 2: 5 Clean Single-line Nav Links */}
          <nav aria-label="Primary navigation" className="flex items-center gap-7 text-sm font-medium">
            {primaryDesktopNav.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-[#6d35c5] dark:text-[#c5a5ff] border-[#8b5bd6] font-semibold'
                      : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('tutor')}
              className="px-4 py-2 rounded-xl bg-[#ff5b46] hover:bg-[#ed4938] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              AI Tutor
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Sticky Top App Bar (52px — keeps aggregate sticky <= 13% of mobile height) */}
      <header className="no-print md:hidden sticky top-0 z-30 h-[52px] bg-[#fffaff]/96 dark:bg-[#24153e]/96 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="font-display text-base font-extrabold tracking-tight text-[#6d35c5] dark:text-[#c5a5ff] whitespace-nowrap shrink-0"
        >
          WONDER WORLD
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open more modules menu"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Workspace Secondary Toolbar (Desktop & Tablet — keeps Top Bar clean while exposing Practice, Tools, Worksheets, Teacher, Language, Voice & Dark Mode) */}
      <div className="no-print relative z-20 hidden md:block bg-[#fffaff]/90 dark:bg-[#24153e]/82 backdrop-blur-sm border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                activeView === 'practice'
                  ? 'bg-[#ff5b46] text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              Practice Centre
            </button>
            <button
              type="button"
              onClick={() => onNavigate('video-lessons')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                activeView === 'video-lessons'
                  ? 'bg-[#ff5b46] text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Video
                className={`w-3.5 h-3.5 ${
                  activeView === 'video-lessons' ? 'text-white' : 'text-rose-600 dark:text-rose-400'
                }`}
              />
              AI Video Class
            </button>
            <button
              type="button"
              onClick={onOpenWorksheets}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
              Worksheet Generator
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tools')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                activeView === 'tools'
                  ? 'bg-[#ff5b46] text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              Smart Tools
            </button>
            <button
              type="button"
              onClick={() => onNavigate('teacher')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                activeView === 'teacher'
                  ? 'bg-[#ff5b46] text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              Teacher Panel
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Language Mode Segmented Control */}
            <div
              role="group"
              aria-label="Language display mode"
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'hi', label: 'हिंदी' },
                  { id: 'both', label: 'Eng + हिंदी' },
                ] as { id: LanguageMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguage(opt.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    languageMode === opt.id
                      ? 'bg-white dark:bg-slate-900 text-[#6d35c5] dark:text-[#c5a5ff] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenVoiceStudio}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              Voice Studio
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundMuted ? 'Unmute game sound effects' : 'Mute game sound effects'}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <PWAInstallButton />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</main>

      {/* Official Academic Brand Footer on Every Main Screen */}
      <footer className="no-print relative z-10 border-t border-slate-200/90 dark:border-slate-800 bg-[#fffaff]/94 dark:bg-[#24153e]/94 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <img
              src={iconWonderWorld}
              alt="Wonder World Emblem"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0 hidden sm:block"
            />
            <div>
              <div className="font-display text-sm font-bold text-[#6d35c5] dark:text-[#c5a5ff] tracking-tight">
                WONDER WORLD – LEARNING HUB
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                POWERED BY VISHWA TECH GROUP · GUIDED BY VISHWENDRA SIR 6350248088
              </div>
            </div>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Student: <strong className="text-slate-800 dark:text-slate-200">{profile.name}</strong> ·{' '}
            {profile.studentClass} · {profile.stars} Stars · {profile.coins} Coins
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Navigation (56px) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center"
      >
        {mobileTabs.map((tab) => {
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active
                  ? 'text-blue-600 dark:text-[#c5a5ff] font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {tab.icon}
              <span className="text-[10px] leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Overflow Menu Drawer */}
      {mobileMenuOpen && (
        <div className="no-print md:hidden fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
          <div className="w-80 max-w-[85vw] bg-white dark:bg-slate-900 h-full overflow-y-auto p-5 flex flex-col gap-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <div className="font-display font-bold text-[#6d35c5] dark:text-[#c5a5ff]">WONDER WORLD</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Guided by Vishwendra Sir</div>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              {[
                { id: 'video-lessons' as ViewId, label: 'AI Teacher Video Class', icon: <Video className="w-4 h-4 text-rose-600" /> },
                { id: 'practice' as ViewId, label: 'Practice Centre (9 Modes)', icon: <Target className="w-4 h-4" /> },
                { id: 'tutor' as ViewId, label: 'AI Vocabulary Teacher', icon: <Sparkles className="w-4 h-4" /> },
                { id: 'tools' as ViewId, label: 'Smart Tools & Worksheets', icon: <Wrench className="w-4 h-4" /> },
                { id: 'teacher' as ViewId, label: 'Teacher Control Panel', icon: <Settings className="w-4 h-4" /> },
                { id: 'parent' as ViewId, label: 'Parent Dashboard & Reports', icon: <Users className="w-4 h-4 text-indigo-600" /> },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateAndClose(item.id)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-semibold text-left ${
                    activeView === item.id
                      ? 'bg-[#ff5b46] text-white'
                      : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenWorksheets();
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-semibold text-left text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Printable Worksheet Generator
              </button>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Display Language</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'en', label: 'English' },
                    { id: 'hi', label: 'हिंदी' },
                    { id: 'both', label: 'Bilingual' },
                  ] as { id: LanguageMode; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeLanguage(opt.id)}
                    className={`min-h-[40px] rounded-lg text-xs font-semibold border ${
                      languageMode === opt.id
                        ? 'bg-[#ff5b46] text-white border-[#8b5bd6]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenVoiceStudio();
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-cyan-600" />
                  Voice Studio
                </span>
                <span className="text-xs text-slate-400">Open</span>
              </button>

              <PWAInstallButton />
            </div>

            <div className="mt-auto text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-200 dark:border-slate-800">
              POWERED BY VISHWA TECH GROUP
              <br />
              GUIDED BY VISHWENDRA SIR 6350248088
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};
