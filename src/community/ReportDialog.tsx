import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { City } from '../cities/cityRegistry';
import { useI18n } from '../i18n';
import { LOCALE_HTML_LANG } from '../i18n/locales';
import { track } from '../utils/analytics';
import { submitReport, TURNSTILE_SITE_KEY } from './api';
import {
  ACCEPT_ITEMS,
  type AcceptItem,
  BAG_OPTIONS,
  type BagOption,
  LIMITS,
  MIXED_OPTIONS,
  type MixedOption,
  PLACE_TYPES,
  type PlaceType,
  taipeiMonth,
  validateReport,
} from './schema';
import { loadTurnstile, turnstileLanguage } from './turnstile';

export type ReportTarget =
  | { kind: 'stop'; city: City; pointId: string; stopLabel: string }
  | { kind: 'place'; city: City; lat: number; lng: number };

/** The last 24 months, newest first (a select: Safari and Firefox have no month picker). */
function recentMonths(now: Date): string[] {
  const [year, month] = taipeiMonth(now).split('-').map(Number) as [number, number];
  return Array.from({ length: 24 }, (_, i) => {
    const index = year * 12 + month - 1 - i;
    return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
  });
}

const INPUT =
  'w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-2 text-sm text-neutral-900 outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:ring-neutral-700';
const LABEL = 'mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300';

function Choices<T extends string>({ name, legend, options, labels, value, onChange, notSure }: {
  name: string;
  legend: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T | null;
  onChange: (value: T | null) => void;
  notSure?: string;
}) {
  const all: (T | null)[] = notSure ? [null, ...options] : [...options];
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className={LABEL}>{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {all.map(option => (
          <label
            key={option ?? 'unsure'}
            className="cursor-pointer rounded-full border border-neutral-300 px-3 py-1 text-xs text-neutral-700 transition-colors has-[:checked]:border-neutral-900 has-[:checked]:bg-neutral-900 has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-neutral-400 dark:border-neutral-700 dark:text-neutral-300 dark:has-[:checked]:border-neutral-100 dark:has-[:checked]:bg-neutral-100 dark:has-[:checked]:text-neutral-900"
          >
            <input type="radio" name={name} className="sr-only" checked={value === option} onChange={() => onChange(option)} />
            {option === null ? notSure : labels[option]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * The report form. Checked with the same validation the API applies, sent with a Turnstile token,
 * and reviewed by hand before anything appears on the map.
 */
export default function ReportDialog({ target, onClose, onSent }: { target: ReportTarget; onClose: () => void; onSent: (message: string) => void }) {
  const { t, locale } = useI18n();
  const c = t.community;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [months] = useState(() => recentMonths(new Date()));
  const [observed, setObserved] = useState(months[0]!);
  const [mixed, setMixed] = useState<MixedOption | null>(null);
  const [bags, setBags] = useState<BagOption | null>(null);
  const [placeType, setPlaceType] = useState<PlaceType>('business');
  const [accepts, setAccepts] = useState<AcceptItem[]>([]);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [hours, setHours] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
    track('report_open', { kind: target.kind, city: target.city });
  }, [target.kind, target.city]);

  useEffect(() => {
    let cancelled = false;
    loadTurnstile()
      .then(api => {
        if (cancelled || !turnstileRef.current) return;
        widgetId.current = api.render(turnstileRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          appearance: 'interaction-only',
          theme: 'auto',
          language: turnstileLanguage(locale),
          callback: (value: string) => setToken(value),
          'expired-callback': () => setToken(null),
          'error-callback': () => setToken(null),
        });
      })
      .catch(() => !cancelled && setError(c.verifyFailed));
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [locale, c.verifyFailed]);

  const monthFormat = new Intl.DateTimeFormat(LOCALE_HTML_LANG[locale], { year: 'numeric', month: 'long' });

  const submit = async () => {
    const report = {
      ...target,
      locale,
      observed,
      note,
      ...(target.kind === 'stop' ? { mixed: mixed ?? undefined, bags: bags ?? undefined } : { placeType, accepts, name, address, hours }),
    };
    const checked = validateReport(report, new Date());
    if (!checked.ok) {
      setError(checked.error === 'empty' ? (target.kind === 'stop' ? c.needStop : c.needPlace) : c.failed);
      return;
    }
    if (!token) return;
    setSending(true);
    setError(null);
    const result = await submitReport(checked.report, token);
    setSending(false);
    if (result === 'ok') {
      track('report_submit', { kind: target.kind, city: target.city });
      onSent(c.thanks);
      return;
    }
    // A token is good for one attempt
    setToken(null);
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
    setError(result === 'rate_limited' ? c.rateLimited : result === 'turnstile' ? c.verifyFailed : c.failed);
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="report-title"
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border-0 bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-black/50 md:inset-0 md:m-auto md:max-w-md md:rounded-2xl dark:bg-neutral-900 dark:text-neutral-100"
    >
      <form
        onSubmit={event => {
          event.preventDefault();
          void submit();
        }}
        className="flex flex-col gap-4 px-5 pt-4 pb-[calc(1.25rem+var(--safe-bottom,0px))]"
      >
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="report-title" className="m-0 text-base font-semibold">
              {target.kind === 'stop' ? c.formStopTitle : c.formPlaceTitle}
            </h2>
            {target.kind === 'stop' && <p className="m-0 mt-0.5 truncate text-xs text-neutral-500 dark:text-neutral-400">{target.stopLabel}</p>}
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={c.close}
            className="-mr-1 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {target.kind === 'stop' ? (
          <>
            <Choices name="mixed" legend={c.mixedQuestion} options={MIXED_OPTIONS} labels={c.mixed} value={mixed} onChange={setMixed} notSure={c.notSure} />
            <Choices name="bags" legend={c.bagsQuestion} options={BAG_OPTIONS} labels={c.bags} value={bags} onChange={setBags} notSure={c.notSure} />
          </>
        ) : (
          <>
            <p className="m-0 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-snug text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{c.fixedOnly}</p>
            <Choices name="placeType" legend={c.placeTypeLabel} options={PLACE_TYPES} labels={c.placeTypes} value={placeType} onChange={value => value && setPlaceType(value)} />
            <fieldset className="m-0 border-0 p-0">
              <legend className={LABEL}>{c.acceptsLabel}</legend>
              <div className="flex flex-wrap gap-1.5">
                {ACCEPT_ITEMS.map(item => (
                  <label
                    key={item}
                    className="cursor-pointer rounded-full border border-neutral-300 px-3 py-1 text-xs text-neutral-700 has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-600 has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-400 dark:border-neutral-700 dark:text-neutral-300"
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={accepts.includes(item)}
                      onChange={event => setAccepts(list => (event.target.checked ? [...list, item] : list.filter(other => other !== item)))}
                    />
                    {c.items[item]}
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              <span className={LABEL}>
                {c.nameLabel} <span className="font-normal text-neutral-500">({c.optional})</span>
              </span>
              <input className={INPUT} value={name} maxLength={LIMITS.name} onChange={event => setName(event.target.value)} autoComplete="off" />
            </label>
            <label>
              <span className={LABEL}>
                {c.addressLabel} <span className="font-normal text-neutral-500">({c.optional})</span>
              </span>
              <input className={INPUT} value={address} maxLength={LIMITS.address} onChange={event => setAddress(event.target.value)} autoComplete="off" />
            </label>
            <label>
              <span className={LABEL}>
                {c.hoursLabel} <span className="font-normal text-neutral-500">({c.optional})</span>
              </span>
              <input className={INPUT} value={hours} maxLength={LIMITS.hours} placeholder={c.hoursPlaceholder} onChange={event => setHours(event.target.value)} autoComplete="off" />
            </label>
          </>
        )}

        <label>
          <span className={LABEL}>
            {c.noteLabel} <span className="font-normal text-neutral-500">({c.optional})</span>
          </span>
          <textarea
            className={`${INPUT} resize-y`}
            rows={3}
            value={note}
            maxLength={LIMITS.note}
            placeholder={target.kind === 'stop' ? c.notePlaceholderStop : c.notePlaceholderPlace}
            onChange={event => setNote(event.target.value)}
          />
        </label>

        <label>
          <span className={LABEL}>{c.observedLabel}</span>
          <select className={INPUT} value={observed} onChange={event => setObserved(event.target.value)}>
            {months.map(month => (
              <option key={month} value={month}>
                {monthFormat.format(new Date(`${month}-15T00:00:00+08:00`))}
              </option>
            ))}
          </select>
        </label>

        <p className="m-0 text-[11px] leading-snug text-neutral-500 dark:text-neutral-400">{c.reviewNotice}</p>
        <div ref={turnstileRef} />
        {error && (
          <p role="alert" className="m-0 text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="h-10 flex-1 cursor-pointer rounded-lg border border-neutral-300 bg-transparent text-sm font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            {c.cancel}
          </button>
          <button
            type="submit"
            disabled={sending || !token}
            className="h-10 flex-[2] cursor-pointer rounded-lg border-0 bg-neutral-900 text-sm font-semibold text-white hover:bg-neutral-700 disabled:cursor-default disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-white"
          >
            {sending ? c.submitting : c.submit}
          </button>
        </div>
      </form>
    </dialog>
  );
}
