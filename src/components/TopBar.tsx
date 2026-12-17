import { useState } from 'react';
import { Menu, X } from 'lucide-react';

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

const NAV_ITEMS: Array<{ id: AppSection; label: string; title: string }> = [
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

export function TopBar({ activeSection, onNavigate }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDarkLive = activeSection === 'katerina';

  const handleSelect = (section: AppSection) => {
    onNavigate(section);
    setMobileOpen(false);
  };

  return (
    <header
      className={`no-print sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200 ${
        isDarkLive
          ? 'border-white/10 bg-[#0B0C10]/95 text-white'
          : 'border-[#C29F53]/35 bg-[#FFF8E9]/95 text-[#252A26]'
      }`}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-4 py-3 lg:gap-3 lg:px-5">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className={`cursor-pointer font-serif text-lg xl:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 ${
            isDarkLive
              ? 'text-white hover:text-[#F4D46B] focus-visible:outline-[#F4D46B]'
              : 'text-[#252A26] hover:text-[#1F4E63] focus-visible:outline-[#1F4E63]'
          }`}
        >
          Волжский рассвет
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Основная навигация"
          className="hidden lg:flex items-center gap-2 xl:gap-3 text-[11.5px] xl:text-[13px] font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.title}
                onClick={() => handleSelect(item.id)}
                className={`cursor-pointer py-1 border-b-2 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  isDarkLive
                    ? isActive
                      ? 'border-[#E91E63] text-white focus-visible:outline-[#F4D46B]'
                      : 'border-transparent text-white/65 hover:text-white focus-visible:outline-[#F4D46B]'
                    : isActive
                      ? 'border-[#1F4E63] text-[#1F4E63] focus-visible:outline-[#1F4E63]'
                      : 'border-transparent text-[#5B6059] hover:text-[#252A26] focus-visible:outline-[#1F4E63]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary action + mobile toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('quiz')}
            className={`hidden sm:inline-flex cursor-pointer items-center justify-center rounded-lg px-3.5 py-2 text-xs xl:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isDarkLive
                ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20 focus-visible:outline-[#F4D46B]'
                : activeSection === 'quiz'
                  ? 'bg-[#1F4E63] text-[#FFF8E9] focus-visible:outline-[#1F4E63]'
                  : 'bg-[#294E3B] text-[#FFF8E9] hover:bg-[#1F4E63] focus-visible:outline-[#1F4E63]'
            }`}
          >
            Игры и тест
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className={`inline-flex lg:hidden cursor-pointer items-center justify-center rounded-lg border p-2 transition-colors ${
              isDarkLive
                ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                : 'border-[#C29F53]/45 bg-[#FFFDF7] text-[#252A26] hover:bg-[#F9F0DB]'
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          className={`border-t px-6 py-4 lg:hidden ${
            isDarkLive
              ? 'border-white/10 bg-[#0B0C10]'
              : 'border-[#C29F53]/30 bg-[#FFF8E9]'
          }`}
        >
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`cursor-pointer rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    isDarkLive
                      ? isActive
                        ? 'bg-[#E91E63]/20 text-white'
                        : 'text-white/80 hover:bg-white/10'
                      : isActive
                        ? 'bg-[#A9D8E8]/35 text-[#1F4E63]'
                        : 'text-[#252A26] hover:bg-[#F9F0DB]'
                  }`}
                >
                  {item.title}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelect('quiz')}
              className={`mt-2 cursor-pointer rounded-lg px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                isDarkLive
                  ? 'bg-white/15 text-white hover:bg-white/25'
                  : 'bg-[#294E3B] text-[#FFF8E9] hover:bg-[#1F4E63]'
              }`}
            >
              Игры и тест
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
