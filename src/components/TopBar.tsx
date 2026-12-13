import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppSection =
  | 'home'
  | 'trailer'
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
  { id: 'katerina', label: 'Катерина', title: 'Ожившая Катерина — драма «Гроза»' },
  { id: 'items', label: 'Объекты', title: 'Распознавание объектов' },
  { id: 'diary', label: 'Дневник', title: 'Личный дневник' },
  { id: 'speech', label: 'Разбор речи', title: 'Игры и разбор речи героя' },
  { id: 'trailer', label: 'Трейлер', title: 'Трейлер проекта: Голос Катерины' },
];

export function TopBar({ activeSection, onNavigate }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (section: AppSection) => {
    onNavigate(section);
    setMobileOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#C29F53]/35 bg-[#FFF8E9]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-5 py-3.5 lg:gap-6 lg:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="cursor-pointer font-serif text-2xl font-semibold tracking-tight text-[#252A26] whitespace-nowrap shrink-0 transition-colors hover:text-[#1F4E63] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F4E63]"
        >
          Волжский рассвет
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Основная навигация"
          className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[13px] xl:text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.title}
                onClick={() => handleSelect(item.id)}
                className={`cursor-pointer py-1 border-b-2 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F4E63] ${
                  isActive
                    ? 'border-[#1F4E63] text-[#1F4E63]'
                    : 'border-transparent text-[#5B6059] hover:text-[#252A26]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary action + mobile toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('quiz')}
            className={`hidden sm:inline-flex cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4E63] ${
              activeSection === 'quiz'
                ? 'bg-[#1F4E63] text-[#FFF8E9]'
                : 'bg-[#294E3B] text-[#FFF8E9] hover:bg-[#1F4E63]'
            }`}
          >
            Игры и тест
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex lg:hidden cursor-pointer items-center justify-center rounded-lg border border-[#C29F53]/45 bg-[#FFFDF7] p-2 text-[#252A26] hover:bg-[#F9F0DB]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#C29F53]/30 bg-[#FFF8E9] px-6 py-4 lg:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`cursor-pointer rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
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
              className="mt-2 cursor-pointer rounded-lg bg-[#294E3B] px-4 py-2.5 text-left text-sm font-medium text-[#FFF8E9] hover:bg-[#1F4E63]"
            >
              Игры и тест
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
