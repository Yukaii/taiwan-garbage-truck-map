/**
 * Starts "report a recycling place" from outside the map (the menu). The map, loaded lazily, listens
 * and asks the visitor to centre the place under a cross before the form opens.
 */
export const REPORT_PLACE_EVENT = 'app:report-place';

export function startPlaceReport(): void {
  window.dispatchEvent(new Event(REPORT_PLACE_EVENT));
}
