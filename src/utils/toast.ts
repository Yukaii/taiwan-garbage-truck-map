/**
 * A short message in the map's toast, from components outside the map (menu, cards mounted in
 * main.tsx). The map (lazy-loaded) listens; before it has loaded the message is simply dropped.
 */
export const TOAST_EVENT = 'app:toast';

export interface ToastDetail {
  message: string;
  type: 'success' | 'error';
}

export function showToast(message: string, type: ToastDetail['type'] = 'success'): void {
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail: { message, type } }));
}
