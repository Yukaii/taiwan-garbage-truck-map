import { useEffect, useState } from 'react';
import type { City } from '../cities/cityRegistry';
import { COMMUNITY_ENABLED, fetchCommunity } from '../community/api';
import type { CommunityData, CommunityPlace, CommunityStopNote } from '../community/schema';

export interface CommunityView {
  notesFor: (pointId: string) => CommunityStopNote[];
  places: CommunityPlace[];
}

/** Approved community reports for the loaded cities, fetched once per city per session. */
export function useCommunity(cities: readonly City[]): CommunityView {
  const [byCity, setByCity] = useState<Partial<Record<City, CommunityData>>>({});
  const key = [...cities].sort().join(',');

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` is the sorted city list, stable across re-renders
  useEffect(() => {
    if (!COMMUNITY_ENABLED) return;
    let cancelled = false;
    for (const city of cities) {
      if (byCity[city]) continue;
      void fetchCommunity(city).then(data => {
        if (!cancelled) setByCity(previous => (previous[city] ? previous : { ...previous, [city]: data }));
      });
    }
    return () => {
      cancelled = true;
    };
  }, [key]);

  const notes = new Map<string, CommunityStopNote[]>();
  const places: CommunityPlace[] = [];
  for (const data of Object.values(byCity)) {
    if (!data) continue;
    for (const note of data.stops) notes.set(note.pointId, [...(notes.get(note.pointId) ?? []), note]);
    places.push(...data.places);
  }
  return { notesFor: pointId => notes.get(pointId) ?? [], places };
}
