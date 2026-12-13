import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Feather,
  HelpCircle,
  Layers,
  Users,
} from 'lucide-react';
import type { PlayCharacterDetail, PlayDetailItem } from '../data/playsLibraryTypes';
import type { AppSection } from './TopBar';

interface PlayDetailViewProps {
  play: PlayDetailItem;
  onBack: () => void;
  onNavigate: (section: AppSection) => void;
  onCreateBookFromPlay: (play: PlayDetailItem) => void;
}

function getCharacterInitials(name: string): string {
  const words = name.replace(/[()«»]/g, '').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return words[0]?.slice(0, 2).toUpperCase() || 'Г';
}

function CharacterPortrait({ character }: { character: PlayCharacterDetail }) {
  const [failed, setFailed] = useState(false);

  if (character.portraitUrl && !failed) {
    return (
      <div className="h-24 w-20 shrink-0 overflow-hidden rounded-md border border-[#B69A61]/55 bg-[#F1EBDD] p-0.5">
        <img
          src={character.portraitUrl}
          alt={`Портрет героя: ${character.name}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full rounded-xs object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-24 w-20 shrink-0 flex-col items-center justify-center rounded-md border border-[#B69A61]/55 bg-gradient-to-b from-[#F1EBDD] to-[#E9E0CE] p-2 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#B69A61]/70 bg-[#FBF8F1] font-serif text-lg font-semibold text-[#245B4A]">
        {getCharacterInitials(character.name)}
      </div>
      <span className="mt-1.5 font-mono text-[9px] uppercase tracking-widest text-[#777267]">
        Портрет
      </span>
    </div>
  );
}

export function PlayDetailView({
  play,
  onBack,
  onNavigate,
  onCreateBookFromPlay,
}: PlayDetailViewProps) {
  const [coverFailed, setCoverFailed] = useState(false);
  const [expandedActs, setExpandedActs] = useState<Record<number, boolean>>({ 0: true });

  const scrollToSection = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const toggleAct = (idx: number) => {
    setExpandedActs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const allExpanded = play.acts.every((_, idx) => Boolean(expandedActs[idx]));
  const toggleAllActs = () => {
    const next: Record<number, boolean> = {};
    play.acts.forEach((_, idx) => {
      next[idx] = !allExpanded;
    });
    setExpandedActs(next);
  };

  return (
    <div className="animate-album-reveal mx-auto max-w-[1260px] px-6 py-10 space-y-12">
      {/* Return Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#B69A61]/35 pb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#B69A61]/55 bg-[#FBF8F1] px-4 py-2 text-sm font-medium text-[#30332F] transition-colors hover:border-[#245B4A] hover:text-[#245B4A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Ко всем произведениям библиотеки</span>
        </button>

        <span className="font-mono text-xs text-[#777267]">
          Электронная библиотека А. Н. Островского · {play.year}
        </span>
      </div>

      {/* Hero Monograph Spread */}
      <section className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left 4 cols: Book Cover & Signature Quote */}
        <div className="space-y-5 lg:col-span-4">
          <div className="overflow-hidden rounded-lg border-2 border-[#B69A61]/60 bg-[#F1EBDD] p-2.5 shadow-sm">
            {!coverFailed ? (
              <img
                src={play.coverUrl}
                alt={play.coverAlt}
                referrerPolicy="no-referrer"
                onError={() => setCoverFailed(true)}
                className="aspect-[3/4] w-full rounded object-cover"
              />
            ) : (
              <div className="flex aspect-[3/4] w-full flex-col items-center justify-center bg-[#FBF8F1] p-6 text-center">
                <BookOpen className="mb-2 h-10 w-10 text-[#245B4A]" />
                <p className="font-serif text-2xl font-semibold text-[#30332F]">«{play.title}»</p>
              </div>
            )}
          </div>

          <blockquote className="space-y-2 border-y border-[#B69A61]/40 py-4 text-center">
            <p className="font-serif text-xl italic leading-snug text-[#30332F]">
              «{play.quote}»
            </p>
            <footer className="text-xs text-[#777267]">— {play.quoteAuthor}</footer>
          </blockquote>
        </div>

        {/* Right 8 cols: Accession Metadata + Required Action Buttons */}
        <div className="space-y-7 lg:col-span-8">
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#477C78]">
              {play.author}
            </p>
            <h1 className="font-serif text-4xl font-semibold leading-tight text-[#30332F] sm:text-5xl">
              «{play.title}»
            </h1>
            <p className="text-base leading-relaxed text-[#777267]">{play.shortAnnotation}</p>
          </div>

          {/* 6 Required Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 border-y border-[#B69A61]/35 py-4">
            <button
              type="button"
              onClick={() => scrollToSection('play-plot')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#245B4A] px-3.5 py-2 text-xs font-medium text-[#F7F3E9] hover:bg-[#1C483B]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Читать подробный сюжет</span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('play-characters')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#344D65] px-3.5 py-2 text-xs font-medium text-[#F7F3E9] hover:bg-[#283D51]"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Познакомиться с героями</span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('play-analysis')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#245B4A] bg-[#FBF8F1] px-3.5 py-2 text-xs font-medium text-[#245B4A] hover:bg-[#245B4A] hover:text-[#F7F3E9]"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Изучить проблематику</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#B69A61]/60 bg-[#FBF8F1] px-3.5 py-2 text-xs font-medium text-[#30332F] hover:border-[#245B4A]"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#344D65]" />
              <span>Перейти к тесту</span>
            </button>

            <button
              type="button"
              onClick={() => onCreateBookFromPlay(play)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#B8755B]/65 bg-[#B8755B]/12 px-3.5 py-2 text-xs font-medium text-[#8C4E37] hover:bg-[#B8755B] hover:text-[#F7F3E9]"
            >
              <Feather className="h-3.5 w-3.5" />
              <span>Создать собственную книгу по мотивам</span>
            </button>

            <a
              href={play.wikipediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#B69A61]/60 bg-[#F1EBDD] px-3.5 py-2 text-xs font-medium text-[#30332F] hover:border-[#245B4A] hover:text-[#245B4A]"
            >
              <span>Читать в Википедии</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#477C78]" />
            </a>
          </div>

          {/* Historical & Structural Metadata Grid */}
          <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            <div className="border-b border-[#B69A61]/25 pb-3">
              <dt className="text-xs font-medium uppercase tracking-wider text-[#777267]">
                Год создания
              </dt>
              <dd className="mt-1 font-mono text-sm font-medium text-[#30332F] tabular-nums">
                {play.yearWritten}
              </dd>
            </div>

            <div className="border-b border-[#B69A61]/25 pb-3">
              <dt className="text-xs font-medium uppercase tracking-wider text-[#777267]">
                Первая публикация
              </dt>
              <dd className="mt-1 text-sm text-[#30332F]">{play.yearPublished}</dd>
            </div>

            <div className="border-b border-[#B69A61]/25 pb-3">
              <dt className="text-xs font-medium uppercase tracking-wider text-[#777267]">
                Первая постановка на сцене
              </dt>
              <dd className="mt-1 text-sm text-[#30332F]">{play.yearStaged}</dd>
            </div>

            <div className="border-b border-[#B69A61]/25 pb-3">
              <dt className="text-xs font-medium uppercase tracking-wider text-[#777267]">
                Жанр и структура
              </dt>
              <dd className="mt-1 text-sm text-[#30332F]">
                {play.genre} ({play.actsLabel})
              </dd>
            </div>

            <div className="border-b border-[#B69A61]/25 pb-3 sm:col-span-2">
              <dt className="text-xs font-medium uppercase tracking-wider text-[#777267]">
                Место и время действия
              </dt>
              <dd className="mt-1 text-sm text-[#30332F]">{play.setting}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Creation History & Detailed Plot */}
      <section
        id="play-plot"
        className="scroll-mt-24 grid grid-cols-1 gap-10 border-t border-[#B69A61]/35 pt-10 lg:grid-cols-12"
      >
        <div className="space-y-4 lg:col-span-5">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#477C78]">
            Замысел и сценическая судьба
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#30332F]">
            История создания
          </h2>
          <p className="text-[15px] leading-[1.8] text-[#30332F]/90">{play.creationHistory}</p>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#477C78]">
            Краткое и подробное содержание
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#30332F]">Подробный сюжет</h2>
          <p className="editorial-dropcap text-[15.5px] leading-[1.85] text-[#30332F]">
            {play.detailedPlot}
          </p>
        </div>
      </section>

      {/* Literary Study & Scholarly Analysis */}
      <section
        id="play-analysis"
        className="scroll-mt-24 space-y-8 border-t border-[#B69A61]/35 pt-10"
      >
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#477C78]">
            Учебный разбор для школьников и студентов
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#30332F] sm:text-4xl">
            Идейно-художественный анализ произведения
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="album-card rounded-lg p-6 space-y-2.5">
            <h3 className="font-serif text-2xl font-semibold text-[#245B4A]">
              Тема произведения
            </h3>
            <p className="text-sm leading-[1.75] text-[#30332F]/90">{play.theme}</p>
          </div>

          <div className="album-card rounded-lg p-6 space-y-2.5">
            <h3 className="font-serif text-2xl font-semibold text-[#245B4A]">Главная идея</h3>
            <p className="text-sm leading-[1.75] text-[#30332F]/90">{play.mainIdea}</p>
          </div>

          <div className="album-card rounded-lg p-6 space-y-2.5">
            <h3 className="font-serif text-2xl font-semibold text-[#344D65]">
              Основная проблематика
            </h3>
            <p className="text-sm leading-[1.75] text-[#30332F]/90">{play.problematics}</p>
          </div>

          <div className="album-card rounded-lg p-6 space-y-2.5">
            <h3 className="font-serif text-2xl font-semibold text-[#344D65]">
              Художественный конфликт
            </h3>
            <p className="text-sm leading-[1.75] text-[#30332F]/90">{play.conflict}</p>
          </div>

          <div className="album-card rounded-lg p-6 space-y-2.5">
            <h3 className="font-serif text-2xl font-semibold text-[#30332F]">
              Характеристика системы образов
            </h3>
            <p className="text-sm leading-[1.75] text-[#30332F]/90">{play.charactersSummary}</p>
          </div>

          <div className="album-card rounded-lg p-6 space-y-2.5">
            <h3 className="font-serif text-2xl font-semibold text-[#30332F]">
              Особенности композиции
            </h3>
            <p className="text-sm leading-[1.75] text-[#30332F]/90">{play.composition}</p>
          </div>
        </div>

        <div className="rounded-lg border border-[#B69A61]/45 bg-[#F1EBDD]/75 p-7 space-y-2">
          <h3 className="font-serif text-2xl font-semibold text-[#245B4A]">
            Значение произведения в русской литературе
          </h3>
          <p className="text-[15px] leading-[1.8] text-[#30332F]">{play.significance}</p>
        </div>
      </section>

      {/* Characters Block: Герои произведения */}
      <section
        id="play-characters"
        className="scroll-mt-24 space-y-8 border-t border-[#B69A61]/35 pt-10"
      >
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#477C78]">
            Система персонажей
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#30332F] sm:text-4xl">
            Герои произведения
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {play.characters.map((character) => (
            <article key={character.name} className="album-card rounded-lg p-6 space-y-4">
              <div className="flex items-start gap-4 border-b border-[#B69A61]/30 pb-4">
                <CharacterPortrait character={character} />
                <div className="space-y-1 min-w-0">
                  <h3 className="font-serif text-2xl font-semibold text-[#30332F]">
                    {character.name}
                  </h3>
                  <p className="text-xs font-medium text-[#477C78]">{character.role}</p>
                </div>
              </div>

              <dl className="space-y-3 text-xs leading-relaxed">
                <div>
                  <dt className="font-semibold uppercase tracking-wider text-[#777267]">
                    Характеристика
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#30332F]/90">{character.characteristics}</dd>
                </div>

                <div>
                  <dt className="font-semibold uppercase tracking-wider text-[#777267]">
                    Отношения с другими персонажами
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#30332F]/90">{character.relations}</dd>
                </div>

                <div>
                  <dt className="font-semibold uppercase tracking-wider text-[#777267]">
                    Важные поступки
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#30332F]/90">{character.keyActions}</dd>
                </div>

                <div className="border-t border-[#B69A61]/25 pt-2.5">
                  <dt className="font-semibold uppercase tracking-wider text-[#245B4A]">
                    Значение образа
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#30332F]">
                    {character.meaning}
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      {/* Expandable Plot by Acts / Pictures */}
      <section
        id="play-acts"
        className="scroll-mt-24 space-y-6 border-t border-[#B69A61]/35 pt-10"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#477C78]">
              Композиция пьесы ({play.actsLabel})
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#30332F] sm:text-4xl">
              Сюжет по действиям
            </h2>
          </div>

          <button
            type="button"
            onClick={toggleAllActs}
            className="cursor-pointer rounded-md border border-[#B69A61]/55 bg-[#FBF8F1] px-4 py-2 text-xs font-medium text-[#30332F] hover:border-[#245B4A]"
          >
            {allExpanded ? 'Свернуть все действия' : 'Раскрыть все действия'}
          </button>
        </div>

        <div className="space-y-3">
          {play.acts.map((act, idx) => {
            const isOpen = Boolean(expandedActs[idx]);
            return (
              <div
                key={act.title}
                className="album-card overflow-hidden rounded-lg transition-colors"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleAct(idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 bg-[#F1EBDD]/60 px-6 py-4 text-left transition-colors hover:bg-[#F1EBDD]"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-medium text-[#477C78] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3 className="font-serif text-2xl font-semibold text-[#30332F]">
                      {act.title}
                    </h3>
                  </div>

                  {isOpen ? (
                    <ChevronUp className="h-5 w-5 text-[#245B4A] shrink-0" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-[#777267] shrink-0" />
                  )}
                </button>

                {isOpen && (
                  <div className="space-y-4 border-t border-[#B69A61]/30 bg-[#FBF8F1] px-6 py-5">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#777267]">
                        Развитие событий
                      </p>
                      <p className="text-sm leading-[1.8] text-[#30332F]">{act.summary}</p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-t border-[#B69A61]/25 pt-4 md:grid-cols-2">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#344D65]">
                          Ключевые эпизоды
                        </p>
                        <p className="text-xs leading-relaxed text-[#30332F]/90">
                          {act.keyEpisodes}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#245B4A]">
                          Изменения в отношениях героев
                        </p>
                        <p className="text-xs leading-relaxed text-[#30332F]/90">
                          {act.relationChanges}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
