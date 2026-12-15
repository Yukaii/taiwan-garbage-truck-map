/**
 * On-device translation of community notes with the browser's Translator API (Chrome 138+). The
 * text never leaves the device; browsers without the API just show the note as written.
 * https://developer.chrome.com/docs/ai/translator-api
 */

interface TranslatorInstance {
  translate(text: string): Promise<string>;
}
interface TranslatorStatic {
  availability(options: { sourceLanguage: string; targetLanguage: string }): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>;
  create(options: { sourceLanguage: string; targetLanguage: string }): Promise<TranslatorInstance>;
}

const translatorApi = (): TranslatorStatic | null => (globalThis as { Translator?: TranslatorStatic }).Translator ?? null;

/** BCP 47 tags the Translator API understands for the app's locales. */
export function translatorLanguage(locale: string): string {
  return locale === 'zh-TW' ? 'zh-Hant' : locale;
}

export function canTranslate(from: string, to: string): boolean {
  return translatorApi() !== null && translatorLanguage(from) !== translatorLanguage(to);
}

const translators = new Map<string, Promise<TranslatorInstance>>();

/** The translation, or null when this browser can't translate between the two languages. */
export async function translateText(text: string, from: string, to: string): Promise<string | null> {
  const api = translatorApi();
  if (!api) return null;
  const options = { sourceLanguage: translatorLanguage(from), targetLanguage: translatorLanguage(to) };
  const key = `${options.sourceLanguage}>${options.targetLanguage}`;
  try {
    let translator = translators.get(key);
    if (!translator) {
      if ((await api.availability(options)) === 'unavailable') return null;
      // May download a language model on first use (needs this click as user activation)
      translator = api.create(options);
      translators.set(key, translator);
    }
    return await (await translator).translate(text);
  } catch {
    translators.delete(key);
    return null;
  }
}
