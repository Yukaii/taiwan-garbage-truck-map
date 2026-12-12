export interface WelcomeCopy {
  meta: {
    title: string;
    description: string;
    /** og:site_name */
    siteName: string;
  };
  skipToContent: string;
  nav: {
    brand: string;
    openMap: string;
    langLabel: string;
    toggleThemeLight: string;
    toggleThemeDark: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    sceneAriaLabel: string;
    game: {
      prompt: string;
      tossButton: string;
      scoreLabel: (count: number) => string;
      ranks: {
        idle: string;
        first: string;
        good: string;
        great: string;
        master: string;
      };
      /** Shown in the small "+1 …" bubble: keep each under ~8 characters (CJK) / 7 (Latin). */
      hitFeedback: readonly string[];
      ariaAnnouncement: (count: number, feedback: string) => string;
    };
  };
  /** "What you'll see": the stop card and route view, drawn with the app's own wording. */
  showcase: {
    eyebrow: string;
    title: string;
    subtitle: string;
    card: { title: string; body: string };
    route: { title: string; body: string };
    /** Small caption under the demos: they're examples, and times come from the timetable. */
    demoNote: string;
  };
  story: {
    eyebrow: string;
    quote: string;
    nightBadge: string;
    summary: string;
    creditPrefix: string;
    creditAuthorHandle: string;
    creditMiddle: string;
    creditComicTitle: string;
    creditSuffix: string;
    creditAriaPost: string;
    creditAriaAuthor: string;
  };
  cities: {
    eyebrow: string;
    title: string;
    subtitle: string;
    scheduleCta: string;
    mapCta: string;
  };
  tips: {
    eyebrow: string;
    title: string;
    items: ReadonlyArray<{ title: string; body: string }>;
  };
  /** Street trash bins (Taipei): opens the map with the bin layer on, and the Chinese /bins/ list. */
  bins: {
    eyebrow: string;
    title: string;
    body: string;
    mapCta: string;
    listCta: string;
  };
  finalCta: {
    title: string;
    body: string;
    button: string;
  };
  footer: {
    navLabel: string;
    openMap: string;
    llms: string;
    mcp: string;
    github: string;
    privacy: string;
    disclaimer: string;
  };
}
