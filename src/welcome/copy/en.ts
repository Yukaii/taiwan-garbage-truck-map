import type { WelcomeCopy } from './types';

export const en: WelcomeCopy = {
  meta: {
    title: 'How to Catch Taiwan’s Musical Garbage Truck | Garbage Truck Map',
    description:
      'Hear Für Elise down the lane? Learn how Taiwan’s musical garbage trucks work and check stops & schedules for Taipei, New Taipei, Taichung, Kaohsiung & more.',
    siteName: 'Taiwan Garbage Truck Map',
  },
  skipToContent: 'Skip to main content',
  nav: {
    brand: 'Garbage Truck Map',
    openMap: 'Open map',
    langLabel: 'Choose language',
    toggleThemeLight: 'Switch to light mode',
    toggleThemeDark: 'Switch to dark mode',
  },
  hero: {
    badge: 'Taiwan’s daily musical mini-game',
    titleLine1: 'Hear the melody?',
    titleLine2: 'Time to catch the truck!',
    subtitle:
      'Bright yellow trucks play Für Elise or The Maiden’s Prayer while whole neighborhoods dash out with their bags. Stop guessing: check stops, routes and scheduled arrival times on the map.',
    ctaPrimary: 'Open the map',
    ctaSecondary: 'See what it shows',
    sceneAriaLabel:
      'Illustration of a Taiwanese evening street with a yellow musical garbage truck, a white-and-teal recycling truck behind it, neighbors carrying trash bags, and a nighttime scooter rider chasing the truck',
    game: {
      prompt: 'Warm up your aim: toss a bag into the back of the truck!',
      tossButton: 'Toss the bag!',
      scoreLabel: (n) => `${n} ${n === 1 ? 'bag' : 'bags'} scored`,
      ranks: {
        idle: 'Tap the button or the street scene to try a toss',
        first: 'Swish! Right into the truck before it rolls on.',
        good: 'Certified alley sharpshooter. The neighbors approve.',
        great: 'Night-market ring-toss precision!',
        master: 'Grandmaster truck chaser. Local status unlocked.',
      },
      hitFeedback: ['Swish!', 'Nice!', 'Score!', 'In!'],
      ariaAnnouncement: (count, feedback) => `${feedback} Total bags scored: ${count}.`,
    },
  },
  showcase: {
    eyebrow: 'What you’ll see',
    title: 'A countdown for every stop',
    subtitle: 'Each stop counts down to the truck, and each route shows its stops in order.',
    card: {
      title: 'Stop card',
      body: 'How many minutes until the truck, what it collects today, and directions, starring or sharing in one tap.',
    },
    route: {
      title: 'Whole route',
      body: 'Stops in driving order, with passed ones greyed out. The truck’s position is estimated from the official timetable, not live GPS.',
    },
    demoNote: 'Example screens. Stop names and addresses stay in Chinese; the app itself follows your language.',
  },
  story: {
    eyebrow: 'Where the idea came from',
    quote: '“Waiting for the truck is too passive. I’ll go find it myself!”',
    nightBadge: '10 PM · Kaohsiung',
    summary:
      'A Korean woman living in Taiwan had “throw my trash into the garbage truck” on her wish list, but her Kaohsiung building had a garbage room and she never met the truck. So at 10 PM she asked her husband to start the scooter and they went looking for one. This map is so anyone can find the next truck the moment they open it.',
    creditPrefix: 'Inspired by ',
    creditAuthorHandle: '@yun_san1208',
    creditMiddle: '’s Instagram comic ',
    creditComicTitle: '“A Korean’s Taiwan Wish List: Throwing Away Trash”',
    creditSuffix: '. Thank you for drawing everyday Taiwan so warmly.',
    creditAriaPost: 'View the original comic post by @yun_san1208 on Instagram',
    creditAriaAuthor: 'Visit @yun_san1208 on Instagram',
  },
  cities: {
    eyebrow: 'Coverage',
    title: '11 Taiwanese cities & counties covered',
    subtitle: 'Over 90,000 official stop times, synced weekly from open government data, plus district timetables (in Traditional Chinese).',
    scheduleCta: 'Timetable',
    mapCta: 'Explore all stops on the map',
  },
  tips: {
    eyebrow: 'First-timer’s guide',
    title: '5 things to know before your first drop-off',
    items: [
      {
        title: 'Split general garbage, recycling & food scraps',
        body: 'Keep them separate before you head out. Pour food scraps straight into the truck’s bin; don’t throw the plastic bag in.',
      },
      {
        title: 'Taipei & New Taipei need official bags',
        body: 'General garbage goes in official pay-as-you-throw bags from any convenience store or supermarket; recycling doesn’t need them. Keelung, Taoyuan, Hsinchu, Taichung, Tainan, Kaohsiung, Yilan, Changhua & Yunlin accept regular bags.',
      },
      {
        title: 'Yellow truck for garbage, white truck for recycling',
        body: 'Toss general garbage into the yellow truck (food-scrap bins hang at the back). The recycling truck usually follows right behind or comes on set days.',
      },
      {
        title: 'Watch for days off (often Wed & Sun)',
        body: 'Taipei and Kaohsiung skip Wednesdays and Sundays; in New Taipei and Taichung it depends on the stop. Check on the map whether your stop runs today.',
      },
      {
        title: 'Be at the corner 5 minutes early',
        body: 'Traffic and how much there is to collect can shift arrival by a few minutes.',
      },
    ],
  },
  bins: {
    eyebrow: 'Out and about?',
    title: 'Where are the trash cans in Taipei?',
    body: "Public bins are scarce in Taipei: most sit at bus stops, MRT exits and along sidewalks. The map can show the city's 600+ pedestrian bins, plus bins at over 100 MRT stations, parks and malls. They're for small litter only: household rubbish is banned (fines up to NT$6,000) and goes to the garbage truck instead.",
    mapCta: 'Show trash cans on the map',
    listCta: 'District list (Chinese)',
  },
  finalCta: {
    title: 'Ready to catch tonight’s truck?',
    body: 'No app store needed. Open the map in your browser and star your stops; add it to your home screen and schedules work offline too.',
    button: 'Open the Garbage Truck Map',
  },
  footer: {
    navLabel: 'Footer links',
    openMap: 'Interactive map',
    llms: 'AI guide (llms.txt)',
    mcp: 'MCP server',
    github: 'GitHub',
    privacy: 'Privacy policy',
    disclaimer:
      'Schedules come from city government and Ministry of Environment open data. Truck positions are estimated from the timetable, not live GPS. Actual arrival times may vary with traffic.',
  },
};
