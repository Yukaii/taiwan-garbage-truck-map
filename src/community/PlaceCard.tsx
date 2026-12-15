import { Info, Navigation, Recycle } from 'lucide-react';
import { useI18n } from '../i18n';
import { track, untrackedLink } from '../utils/analytics';
import { Freshness, NoteText } from './CommunityNotes';
import type { CommunityPlace } from './schema';

/** The card for a place visitors reported: what it takes, hours, their note, and how fresh it is. */
export function PlaceCard({ place, city, clockDate }: { place: CommunityPlace; city: string; clockDate: Date }) {
  const { t } = useI18n();
  const title = place.name ?? place.address ?? t.community.placeTypes[place.placeType];
  return (
    <div className="w-[264px] max-w-[calc(100vw-48px)] overflow-hidden rounded-xl text-neutral-900 dark:text-neutral-100">
      <div className="border-b border-emerald-200 bg-emerald-50 px-4 pt-3.5 pb-3 dark:border-emerald-900/60 dark:bg-emerald-950/40">
        <div className="flex items-center gap-1.5 pr-7 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <Recycle className="h-3.5 w-3.5" aria-hidden="true" />
          {t.community.placeTypes[place.placeType]}
        </div>
        {/* Visitor-written: shown in the language it was written in */}
        <h3 lang={place.locale} className="m-0 mt-1.5 text-[15px] leading-snug font-semibold text-neutral-900 dark:text-neutral-50">
          {title}
        </h3>
        {place.name && place.address && (
          <p lang={place.locale} className="m-0 mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {place.address}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-3.5 px-4 pt-3.5 pb-3">
        {place.accepts.length > 0 && (
          <section>
            <h4 className={HEADING}>{t.community.acceptsTitle}</h4>
            <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
              {place.accepts.map(item => (
                <li key={item} className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                  {t.community.items[item]}
                </li>
              ))}
            </ul>
          </section>
        )}
        {place.hours && (
          <section>
            <h4 className={HEADING}>{t.community.hoursTitle}</h4>
            <p lang={place.locale} className="m-0 text-xs text-neutral-800 dark:text-neutral-200">
              {place.hours}
            </p>
          </section>
        )}
        {place.note && (
          <section>
            <h4 className={HEADING}>{t.community.noteTitle}</h4>
            <NoteText text={place.note} lang={place.locale} />
          </section>
        )}
        <div>
          <p className="m-0 flex gap-2 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-snug text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.community.unofficial}</span>
          </p>
          <Freshness item={place} city={city} clockDate={clockDate} />
        </div>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}&travelmode=walking`}
          target="_blank"
          rel="noopener noreferrer"
          {...untrackedLink(() => track('get_directions', { city, target: 'community_place' }))}
          className="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-neutral-900 px-3 text-xs font-semibold text-white no-underline transition-colors outline-none hover:bg-neutral-700 focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-white dark:focus-visible:ring-neutral-500 dark:focus-visible:ring-offset-neutral-900"
        >
          <Navigation className="h-3.5 w-3.5" />
          <span>{t.stop.navigate}</span>
        </a>
      </div>
    </div>
  );
}

const HEADING = 'm-0 mb-1.5 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase dark:text-neutral-400';
