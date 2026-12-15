import { useState } from 'react';
import { Check, Languages, ThumbsDown, ThumbsUp, Users } from 'lucide-react';
import { useI18n } from '../i18n';
import { track } from '../utils/analytics';
import { sendVote } from './api';
import { AGING_MONTHS, type CommunityStopNote, reportAge } from './schema';
import { canTranslate, translateText } from './translate';

type Published = { id: string; locale: string; observed: string; note?: string; confirmedAt: string; confirms: number };

// Votes cast this session, so reopening a card doesn't offer the buttons again (the server also dedupes per day)
const voted = new Map<string, 'confirm' | 'dispute'>();

/** A visitor's note as written, with on-device translation when the browser offers it. */
export function NoteText({ text, lang, className = '' }: { text: string; lang: string; className?: string }) {
  const { t, locale } = useI18n();
  const [translated, setTranslated] = useState<string | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [busy, setBusy] = useState(false);
  const offer = canTranslate(lang, locale);

  const toggle = async () => {
    if (showTranslation) return setShowTranslation(false);
    if (translated) return setShowTranslation(true);
    setBusy(true);
    const result = await translateText(text, lang, locale);
    setBusy(false);
    if (result) {
      setTranslated(result);
      setShowTranslation(true);
      track('translate_note', { from: lang, to: locale });
    }
  };

  return (
    <div className={className}>
      <p lang={showTranslation ? undefined : lang} className="m-0 text-xs leading-relaxed whitespace-pre-line text-neutral-700 dark:text-neutral-300">
        {showTranslation && translated ? translated : text}
      </p>
      {offer && (
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded border-0 bg-transparent p-0 text-[11px] font-medium text-sky-700 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-400 disabled:opacity-60 dark:text-sky-400"
        >
          <Languages className="h-3 w-3" aria-hidden="true" />
          {showTranslation ? t.community.showOriginal : t.community.translate}
        </button>
      )}
    </div>
  );
}

/** "Confirmed 3 months ago", a nudge when it's getting old, and still-true / changed votes. */
export function Freshness({ item, city, clockDate }: { item: Published; city: string; clockDate: Date }) {
  const { t } = useI18n();
  const [vote, setVote] = useState(voted.get(item.id) ?? null);
  const [confirms, setConfirms] = useState(item.confirms);
  const age = reportAge(item, clockDate);

  const cast = (next: 'confirm' | 'dispute') => {
    voted.set(item.id, next);
    setVote(next);
    if (next === 'confirm') setConfirms(count => count + 1);
    track('community_vote', { vote: next, city });
    void sendVote(item.id, next);
  };

  return (
    <div className="mt-2">
      {age >= AGING_MONTHS && !vote && <p className="m-0 mb-1 text-[11px] text-amber-700 dark:text-amber-400">{t.community.aging}</p>}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
        <span>
          {t.community.confirmedAgo(age)}
          {confirms > 0 && ` · 👍 ${confirms}`}
        </span>
        {vote ? (
          <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
            <Check className="h-3 w-3" aria-hidden="true" />
            {t.community.voted}
          </span>
        ) : (
          <span className="ml-auto inline-flex gap-1">
            <button type="button" onClick={() => cast('confirm')} className={VOTE_BUTTON}>
              <ThumbsUp className="h-3 w-3" aria-hidden="true" />
              {t.community.stillTrue}
            </button>
            <button type="button" onClick={() => cast('dispute')} className={VOTE_BUTTON}>
              <ThumbsDown className="h-3 w-3" aria-hidden="true" />
              {t.community.changed}
            </button>
          </span>
        )}
      </div>
    </div>
  );
}

const VOTE_BUTTON =
  'inline-flex cursor-pointer items-center gap-1 rounded-md border border-neutral-200 bg-transparent px-1.5 py-0.5 text-[11px] font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-neutral-400 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-50';

/** The stop card's community section: structured answers as chips, the note, freshness and votes. */
export function StopNotes({ notes, city, clockDate }: { notes: CommunityStopNote[]; city: string; clockDate: Date }) {
  const { t } = useI18n();
  if (notes.length === 0) return null;
  return (
    <section className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/60 px-2.5 py-2 dark:border-emerald-900/60 dark:bg-emerald-950/30">
      <h4 className="m-0 flex items-center gap-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
        <Users className="h-3 w-3" aria-hidden="true" />
        {t.community.notesTitle}
        <span className="font-normal text-emerald-700/80 dark:text-emerald-400/80">· {t.community.unofficial}</span>
      </h4>
      {notes.map((note, index) => (
        <div key={note.id} className={index > 0 ? 'mt-2 border-t border-emerald-200/70 pt-2 dark:border-emerald-900/60' : 'mt-1.5'}>
          {(note.mixed || note.bags) && (
            <ul className="m-0 mb-1 flex list-none flex-wrap gap-1 p-0">
              {note.mixed && <li className={CHIP}>{t.community.mixed[note.mixed]}</li>}
              {note.bags && <li className={CHIP}>{t.community.bags[note.bags]}</li>}
            </ul>
          )}
          {note.note && <NoteText text={note.note} lang={note.locale} />}
          <Freshness item={note} city={city} clockDate={clockDate} />
        </div>
      ))}
    </section>
  );
}

const CHIP = 'rounded-md bg-white px-1.5 py-0.5 text-[11px] font-medium text-neutral-800 ring-1 ring-emerald-200 dark:bg-neutral-900 dark:text-neutral-200 dark:ring-emerald-900';
