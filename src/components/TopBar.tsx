import { useState } from 'react';
import {
  BookMarked,
  BookOpen,
  CheckSquare,
  Home,
  Menu,
  Mic,
  NotebookPen,
  Play,
  Search,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';

export type AppSection =
  | 'home'
  | 'trailer'
  | 'heroes'
  | 'voices'
  | 'treasury'
  | 'katerina'
  | 'plays'
  | 'speech'
  | 'items'
  | 'diary'
  | 'quiz';

interface TopBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
}

const DARK_LIVE_NAV_ITEMS: Array<{ id: AppSection; label: string; title: string }> = [
  { id: 'home', label: 'Музей', title: 'Литературный музей — Главная' },
  { id: 'plays', label: 'Пьесы', title: 'Пьесы Островского' },
  { id: 'heroes', label: 'Ожившие герои', title: 'Ожившие герои — персонажи «Грозы»' },
  { id: 'voices', label: 'Голоса Калинова', title: 'Голоса Калинова — песни героев' },
  { id: 'treasury', label: 'Словарь', title: 'Словарная сокровищница' },
  { id: 'katerina', label: 'Эфир с Катериной', title: 'Эфир с Катериной — прямой эфир' },
  { id: 'items', label: 'Объекты', title: 'Распознавание объектов' },
  { id: 'diary', label: 'Дневник', title: 'Личный дневник' },
  { id: 'speech', label: 'Разбор речи', title: 'Игры и разбор речи героя' },
  { id: 'trailer', label: 'Трейлер', title: 'Трейлер постановки «Гроза»' },
];

export const BOARD_NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  sublabel?: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Литературный музей-галерея', icon: Home },
  { id: 'plays', label: 'Пьеса Островского', icon: BookOpen },
  { id: 'heroes', label: 'Ожившие герои', sublabel: 'персонажи грозы', icon: Users },
  { id: 'voices', label: 'Голоса Калины', sublabel: 'и песни героев', icon: Mic },
  { id: 'katerina', label: 'Эфир Катерины', sublabel: 'прямой эфир', icon: Video },
  { id: 'items', label: 'Распознавание объектов', icon: Search },
  { id: 'diary', label: 'Личный дневник', icon: NotebookPen },
  { id: 'speech', label: 'Игры и разбор речи героя', icon: Sparkles },
  { id: 'trailer', label: 'Трейлер', sublabel: 'постановка Гроза', icon: Play },
  { id: 'quiz', label: 'Игры и тест', icon: CheckSquare },
  { id: 'treasury', label: 'Словарная сокровищница', icon: BookMarked },
];

export function TopBar({ activeSection, onNavigate }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDarkLive = activeSection === 'katerina';

  const handleSelect = (section: AppSection) => {
    onNavigate(section);
    setMobileOpen(false);
  };

  /* STRICT EXCEPTION: Keep «Эфир Катерины прямой эфир» TopBar completely unchanged */
  if (isDarkLive) {
    return (
      <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-[#0B0C10]/95 text-white backdrop-blur-md transition-colors duration-200">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-4 py-3 lg:gap-3 lg:px-5">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="cursor-pointer font-serif text-lg xl:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0 text-white transition-colors hover:text-[#F4D46B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F4D46B]"
          >
            Волжский рассвет
          </button>

          <nav
            aria-label="Основная навигация"
            className="hidden lg:flex items-center gap-2 xl:gap-3 text-[11.5px] xl:text-[13px] font-medium"
          >
            {DARK_LIVE_NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.title}
                  onClick={() => handleSelect(item.id)}
                  className={`cursor-pointer py-1 border-b-2 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F4D46B] ${
                    isActive
                      ? 'border-[#E91E63] text-white'
                      : 'border-transparent text-white/65 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSelect('quiz')}
              className="hidden sm:inline-flex cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs xl:text-sm font-medium text-white transition-colors duration-150 hover:bg-white/20 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4D46B]"
            >
              Игры и тест
            </button>

            <button
              type="button"
              aria-label={mobileOpen ? 'Закрыть меню' : 'Открыть меню'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex lg:hidden cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-white/10 bg-[#0B0C10] px-6 py-4 lg:hidden">
            <div className="flex flex-col gap-1.5">
              {DARK_LIVE_NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`cursor-pointer rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#E91E63]/20 text-white'
                        : 'text-white/80 hover:bg-white/10'
                    }`}
                  >
                    {item.title}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleSelect('quiz')}
                className="mt-2 cursor-pointer rounded-lg bg-white/15 px-4 py-2.5 text-left text-sm font-medium text-white transition-colors hover:bg-white/25"
              >
                Игры и тест
              </button>
            </div>
          </div>
        )}
      </header>
    );
  }

  /* DARK ROSE EDITORIAL SIDEBAR (Desktop) + MOBILE HEADER */
  return (
    <>
      {/* Mobile / Tablet Dark Rose Header */}
      <header className="no-print sticky top-0 z-40 border-b border-[#D4A5B5]/25 bg-[#220E17]/95 text-[#F6EAEF] backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="flex cursor-pointer items-baseline gap-2.5 text-left"
          >
            <span className="font-serif text-2xl font-bold tracking-wide text-[#F6EAEF]">
              ГРОЗА
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-[#CFAAB6]">
              Главная страница
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelect('quiz')}
              className="hidden sm:inline-flex cursor-pointer items-center rounded-lg bg-[#8B3F59] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67]"
            >
              Игры и тест
            </button>
            <button
              type="button"
              aria-label={mobileOpen ? 'Закрыть меню' : 'Открыть меню'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-[#D4A5B5]/35 bg-[#321522] p-2 text-[#F6EAEF] hover:bg-[#461E2F]"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#D4A5B5]/25 bg-[#1E0B14] px-4 py-3">
            <nav aria-label="Разделы проекта" className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {BOARD_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-[#8B3F59]/65 text-[#F6EAEF] border border-[#D4A5B5]/40'
                        : 'text-[#CFAAB6] hover:bg-[#321522] hover:text-[#F6EAEF]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#E5C3CE]" />
                    <span>
                      {item.label}
                      {item.sublabel ? ` ${item.sublabel}` : ''}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Desktop Left Dark Rose Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-[272px] xl:w-[288px] shrink-0 flex-col justify-between bg-[#220E17] border-r border-[#D4A5B5]/25 dark-rose-woodgrain sticky top-0 h-screen overflow-y-auto relative z-30">
        {/* Torn-paper collage edge accent along right edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 bottom-0 w-2 bg-gradient-to-b from-[#E5C3CE]/30 via-[#D4A5B5]/18 to-[#E5C3CE]/25 collage-torn-seam-y"
        />

        <div className="px-5 pt-6 pb-4 space-y-5">
          {/* Sidebar Header: ГРОЗА / ГЛАВНАЯ СТРАНИЦА */}
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="block w-full cursor-pointer text-left group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C3CE]"
          >
            <div className="font-serif text-[2.5rem] font-bold leading-none tracking-[0.04em] text-[#F6EAEF] transition-colors group-hover:text-[#E5C3CE]">
              ГРОЗА
            </div>
            <div className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#CFAAB6]">
              Главная страница
            </div>
            <div className="mt-3 flex items-center gap-2 text-[#D4A5B5]/55">
              <div className="h-px flex-1 bg-current" />
              <span className="text-[10px]">❖</span>
              <div className="h-px flex-1 bg-current" />
            </div>
          </button>

          {/* 11 Vertical Section Links */}
          <nav aria-label="Разделы музея «Гроза»" className="space-y-1">
            {BOARD_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C3CE] ${
                    isActive
                      ? 'bg-gradient-to-r from-[#8B3F59]/65 to-[#5C243A]/35 text-[#F6EAEF] border-l-2 border-[#E5C3CE] shadow-xs'
                      : 'text-[#CFAAB6] hover:bg-[#3A1927]/70 hover:text-[#F6EAEF]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive ? 'text-[#F6EAEF]' : 'text-[#D4A5B5]/75 group-hover:text-[#E5C3CE]'
                    }`}
                  />
                  <div className="min-w-0 leading-tight">
                    <span className="block text-[13px] font-medium">{item.label}</span>
                    {item.sublabel && (
                      <span className="block text-[11px] text-[#CFAAB6]/80">
                        {item.sublabel}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Volga Storm Thumbnail */}
        <div className="px-5 pb-5 pt-2">
          <button
            type="button"
            onClick={() => handleSelect('trailer')}
            title="Трейлер постановка Гроза"
            className="group relative block w-full cursor-pointer overflow-hidden rounded-lg border border-[#D4A5B5]/35 bg-[#190910] shadow-md transition-transform hover:-translate-y-0.5"
          >
            <img
              src="/src/assets/images/hero_volga_dawn_1797105774362.jpg"
              alt="Гроза над Волгой"
              className="h-24 w-full object-cover opacity-80 transition-transform duration-300 group-hover:scale-105"
              style={{ filter: 'hue-rotate(305deg) saturate(0.85) contrast(1.08)' }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1A0B12]/90 via-[#4B1E32]/35 to-transparent"
            />
            <svg
              viewBox="0 0 80 60"
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1 h-14 w-14 text-[#F6EAEF]/75 drop-shadow"
              fill="none"
            >
              <path
                d="M44 4L32 25H42L30 52"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </aside>
    </>
  );
}
