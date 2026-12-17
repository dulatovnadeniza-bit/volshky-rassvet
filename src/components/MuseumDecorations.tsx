import { useState } from 'react';
import type { AppSection } from './TopBar';

interface MuseumKeepsake {
  id: 'manuscript' | 'flowers' | 'pages' | 'curtain';
  title: string;
  subtitle: string;
  accentBg: string;
  accentBorder: string;
  accentInk: string;
  curatorNote: string;
  quote: string;
  targetSection: AppSection;
  ctaLabel: string;
}

const KEEPSAKES: MuseumKeepsake[] = [
  {
    id: 'manuscript',
    title: 'Рукописи и перо',
    subtitle: 'Подлинный язык XIX века',
    accentBg: 'bg-[#8B3F59]/30',
    accentBorder: 'border-[#D4A5B5]/55',
    accentInk: 'text-[#E5C3CE]',
    curatorNote:
      'Островский записывал живую речь волжских купцов, мещан и актёров, превращая бытовые интонации в высокую драматургию.',
    quote: '«Душа моя болит и рвётся на волю…»',
    targetSection: 'speech',
    ctaLabel: 'К разбору речи',
  },
  {
    id: 'flowers',
    title: 'Цветы летнего Калинова',
    subtitle: 'Поэтика природы над Волгой',
    accentBg: 'bg-[#733551]/35',
    accentBorder: 'border-[#CFA0B1]/55',
    accentInk: 'text-[#E5BAC8]',
    curatorNote:
      'В образах трав, солнечных лучей и волжских берегов Островский открывает светлую душу Катерины и мечту о внутренней свободе.',
    quote: '«Вид необыкновенный! Красота! Душа радуется.»',
    targetSection: 'items',
    ctaLabel: 'Открыть музей объектов',
  },
  {
    id: 'pages',
    title: 'Страницы книг',
    subtitle: 'Двадцать пьес и личный дневник',
    accentBg: 'bg-[#6E3B55]/40',
    accentBorder: 'border-[#D4A5B5]/55',
    accentInk: 'text-[#E2B5C4]',
    curatorNote:
      'От первой комедии 1849 года до «Бесприданницы» и «Грозы» — каждую пьесу можно изучить по действиям или продолжить в своей книге.',
    quote: '«На свете нет ничего прекраснее живого слова.»',
    targetSection: 'diary',
    ctaLabel: 'Создать свою книгу',
  },
  {
    id: 'curtain',
    title: 'Театральные занавесы',
    subtitle: 'Живая сцена Малого театра',
    accentBg: 'bg-[#9E4B67]/32',
    accentBorder: 'border-[#E1889B]/55',
    accentInk: 'text-[#F0B8C7]',
    curatorNote:
      'А. Н. Островский создал русский национальный репертуар — в нашем музее герои пьесы сходят со сцены и вступают с вами в разговор.',
    quote: '«Жестокие нравы, сударь, в нашем городе, жестокие!»',
    targetSection: 'katerina',
    ctaLabel: 'К «Интерактивной Грозе»',
  },
];

export function AstrolabeMotifSvg({ className = 'h-28 w-28 text-[#D4A5B5]/45' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="54" stroke="currentColor" strokeWidth="0.9" />
      <circle cx="60" cy="60" r="44" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 3" />
      <circle cx="60" cy="60" r="30" stroke="currentColor" strokeWidth="0.8" />
      <circle cx="60" cy="60" r="10" stroke="currentColor" strokeWidth="0.9" />
      <path d="M60 2V118M2 60H118" stroke="currentColor" strokeWidth="0.65" opacity="0.65" />
      <path d="M20 20L100 100M100 20L20 100" stroke="currentColor" strokeWidth="0.55" opacity="0.45" />
      <path
        d="M60 12L62.5 18H57.5L60 12ZM60 108L62.5 102H57.5L60 108ZM12 60L18 62.5V57.5L12 60ZM108 60L102 62.5V57.5L108 60Z"
        fill="currentColor"
        opacity="0.7"
      />
      <circle cx="60" cy="60" r="2.2" fill="currentColor" />
    </svg>
  );
}

function KeepsakeSvg({ id }: { id: MuseumKeepsake['id'] }) {
  if (id === 'manuscript') {
    return (
      <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
        <path
          d="M9 30C15 24 23 16 32 8C30 17 25 23 16 28L9 30Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M9 30L6 34M16 20L21 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M12 10H24M10 15H19" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
      </svg>
    );
  }
  if (id === 'flowers') {
    return (
      <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
        <circle cx="20" cy="14" r="3" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M20 7V10M20 18V21M13 14H16M24 14H27M15 9L17 11M23 17L25 19M25 9L23 11M17 17L15 19"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M20 21V33" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M20 28C24 25 27 25 28 22C24 22 21 24 20 28Z" stroke="currentColor" strokeWidth="1.4" />
        <path d="M20 30C16 27 13 27 12 24C16 24 19 26 20 30Z" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (id === 'pages') {
    return (
      <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
        <path
          d="M7 11C12 9 17 10 20 13C23 10 28 9 33 11V29C28 27 23 28 20 31C17 28 12 27 7 29V11Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M20 13V31" stroke="currentColor" strokeWidth="1.5" />
        <path d="M11 16H16M11 21H16M24 16H29M24 21H29" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
      <path d="M6 8H34" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M8 8C8 17 12 22 15 24C12 27 10 30 9 33H17C17 27 18 18 20 8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M32 8C32 17 28 22 25 24C28 27 30 30 31 33H23C23 27 22 18 20 8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MuseumFlourishDivider({
  accentColor = '#D4A5B5',
}: {
  accentColor?: string;
}) {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <div
        className="h-px w-16 opacity-65"
        style={{ backgroundColor: accentColor }}
      />
      <svg
        viewBox="0 0 24 14"
        className="h-3.5 w-6 shrink-0"
        fill="none"
        style={{ color: accentColor }}
      >
        <path
          d="M2 7C6 2 10 2 12 7C14 12 18 12 22 7C18 2 14 2 12 7C10 12 6 12 2 7Z"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <circle cx="12" cy="7" r="1.5" fill="currentColor" />
      </svg>
      <div
        className="h-px max-w-[200px] flex-1 opacity-35"
        style={{ backgroundColor: accentColor }}
      />
    </div>
  );
}

export function InteractiveMuseumKeepsakes({
  onNavigate,
}: {
  onNavigate: (section: AppSection) => void;
}) {
  const [selectedId, setSelectedId] = useState<MuseumKeepsake['id']>('manuscript');
  const active = KEEPSAKES.find((k) => k.id === selectedId) ?? KEEPSAKES[0];

  return (
    <section
      aria-label="Интерактивные экспонаты литературного музея"
      className="mx-auto max-w-[1360px] px-6"
    >
      <div className="rounded-2xl border border-[#D4A5B5]/30 bg-gradient-to-br from-[#2C131E] via-[#240F18] to-[#1D0B13] p-6 shadow-md sm:p-7">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* 4 Tactile Keepsake Buttons */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            {KEEPSAKES.map((item) => {
              const isSelected = item.id === active.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  aria-pressed={isSelected}
                  className={`group flex cursor-pointer flex-col items-start gap-2.5 rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                    isSelected
                      ? `${item.accentBg} ${item.accentBorder} shadow-sm`
                      : 'border-[#D4A5B5]/25 bg-[#26101A]/90 hover:border-[#D4A5B5]/55 hover:bg-[#321522]'
                  }`}
                >
                  <div className={`transition-transform duration-200 group-hover:scale-105 ${item.accentInk}`}>
                    <KeepsakeSvg id={item.id} />
                  </div>
                  <div>
                    <p className="font-serif text-lg font-semibold leading-snug text-[#F6EAEF]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#CFAAB6]">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Curatorial Detail Drawer */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D4A5B5]/30 bg-[#1F0C15] p-5 lg:col-span-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#CFAAB6]">
                <span className={`font-medium ${active.accentInk}`}>
                  Витрина экспоната · {active.title}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#F6EAEF]">
                {active.curatorNote}
              </p>
              <p className="font-serif text-base italic text-[#E5C3CE]">
                {active.quote}
              </p>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => onNavigate(active.targetSection)}
                className="cursor-pointer rounded-lg border border-[#D4A5B5]/45 bg-[#371725] px-4 py-2 text-xs font-semibold text-[#F6EAEF] transition-colors hover:border-[#E5C3CE] hover:bg-[#8B3F59] whitespace-nowrap"
              >
                {active.ctaLabel} →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
