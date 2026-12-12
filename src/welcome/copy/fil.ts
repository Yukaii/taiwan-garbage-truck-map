import type { WelcomeCopy } from './types';

export const fil: WelcomeCopy = {
  meta: {
    title: 'Paano Magtapon ng Basura sa Taiwan | Mapa ng Trak ng Basura',
    description:
      'Naririnig ang tugtog na Für Elise sa kanto? Alamin ang patakaran sa pagtatapon ng basura sa Taiwan at tingnan ang iskedyul ng trak ng basura sa Taipei, New Taipei, Taichung, Kaohsiung at iba pa.',
    siteName: 'Mapa ng Trak ng Basura sa Taiwan',
  },
  skipToContent: 'Lumaktaw sa pangunahing nilalaman',
  nav: {
    brand: 'Mapa ng Trak ng Basura',
    openMap: 'Buksan ang mapa',
    langLabel: 'Pumili ng wika',
    toggleThemeLight: 'Lumipat sa light mode',
    toggleThemeDark: 'Lumipat sa dark mode',
  },
  hero: {
    badge: 'Araw-araw na tugtog ng trak ng basura sa Taiwan',
    titleLine1: 'Rinig na ang tugtog?',
    titleLine2: 'Tara, habulin ang trak ng basura!',
    subtitle:
      'Tumutugtog ng Für Elise o The Maiden’s Prayer ang dilaw na trak habang lumalabas ang mga kapitbahay dala ang kanilang basura. Huwag nang manghula—tingnan ang mga hintuan, ruta, at oras ng dating sa mapa.',
    ctaPrimary: 'Buksan ang mapa',
    ctaSecondary: 'Tingnan ang hitsura ng app',
    sceneAriaLabel:
      'Ilustrasyon ng isang gabi sa eskinita sa Taiwan na may dilaw na trak ng basura na tumutugtog, puting trak ng resiklo sa likod, mga kapitbahay na may dalang supot ng basura, at nakamotor na humahabol sa trak',
    game: {
      prompt: 'Mag-ensayo muna: ihagis ang supot ng basura sa likod ng trak!',
      tossButton: 'Ihagis ang supot!',
      scoreLabel: (n) => `${n} supot ang pumasok`,
      ranks: {
        idle: 'I-tap ang button o ang larawan para subukan maghagis',
        first: 'Pasok! Sakto bago umandar ang trak.',
        good: 'Asintado sa eskinita! Palakpakan ang mga kapitbahay.',
        great: 'Parang pang-perya ang galing sa paghagis!',
        master: 'Alamat sa paghabol ng trak ng basura! Parang lokal na sa Taiwan.',
      },
      hitFeedback: ['Pasok!', 'Galing!', 'Swak!', 'Habol!'],
      ariaAnnouncement: (count, feedback) => `${feedback} Kabuuang pumasok: ${count} supot.`,
    },
  },
  showcase: {
    eyebrow: 'Ang makikita mo sa mapa',
    title: 'May countdown sa bawat hintuan',
    subtitle: 'Ipinapakita ng bawat hintuan kung ilang minuto na lang bago dumating ang trak, at nakalista nang sunod-sunod ang buong ruta.',
    card: {
      title: 'Card ng hintuan',
      body: 'Ilang minuto na lang bago dumating, anong uri ng basura ang kinokolekta ngayon, plus direksyon, paborito, at pagbabahagi sa isang tap.',
    },
    route: {
      title: 'Buong ruta',
      body: 'Nakaayos ayon sa takbo ng trak, at kulay-abo ang mga nalampasang hintuan. Tantya mula sa opisyal na iskedyul ang posisyon (may live GPS din sa New Taipei at Taichung).',
    },
    demoNote: 'Halimbawang screen: nakasulat sa English/Chinese ang pangalan ng kalye, habang ang app ay sumusunod sa wika mo.',
  },
  story: {
    eyebrow: 'Saan nagmula ang ideya',
    quote: '“Masyadong mabagal maghintay ng trak. Ako na mismo ang maghahanap!”',
    nightBadge: '10 PM · Kaohsiung',
    summary:
      'Isang babaeng Korean na nakatira sa Taiwan ang may pangarap na makapaghagis ng basura sa trak ng basura, pero may trash room ang gusali nila sa Kaohsiung kaya hindi niya ito maabutan. Alas-diyes ng gabi, nagpasama siya sa asawa niya gamit ang scooter para hanapin ang trak. Ginawa ang mapang ito para mahanap agad ng kahit sino ang susunod na trak.',
    creditPrefix: 'Hango sa Instagram comic ni ',
    creditAuthorHandle: '@yun_san1208',
    creditMiddle: ' na pinamagatang ',
    creditComicTitle: '“Taiwan Wish List ng Isang Korean: Magtapon ng Basura”',
    creditSuffix: '. Salamat sa napakagandang pagguhit ng pang-araw-araw na buhay sa Taiwan.',
    creditAriaPost: 'Tingnan ang orihinal na comic post ni @yun_san1208 sa Instagram',
    creditAriaAuthor: 'Bisitahin ang Instagram profile ni @yun_san1208',
  },
  cities: {
    eyebrow: 'Sakop na lugar',
    title: 'Sakop ang 11 lungsod at lalawigan sa Taiwan',
    subtitle: 'Mahigit 90,000 opisyal na oras ng hintuan, lingguhang ina-update mula sa open data ng gobyerno, kasama ang mga talahanayan ng iskedyul bawat distrito (sa Chinese).',
    scheduleCta: 'Iskedyul',
    mapCta: 'Tingnan lahat ng hintuan sa mapa',
  },
  tips: {
    eyebrow: 'Gabay sa pagtatapon ng basura',
    title: '5 bagay na dapat tandaan bago magtapon ng basura',
    items: [
      {
        title: 'Paghiwalayin ang karaniwang basura, resiklo, at tirang pagkain',
        body: 'Ibukod ang mga ito bago lumabas ng bahay. Ibuhos nang direkta ang tirang pagkain sa timba sa likod ng trak; huwag isama ang plastic bag.',
      },
      {
        title: 'Kailangan ng opisyal na bag sa Taipei at New Taipei',
        body: 'Sa Taipei at New Taipei, dapat nakalagay sa opisyal na bag ng basura ang karaniwang basura (mabibili sa convenience store o supermarket); hindi kailangan para sa resiklo. Regular na bag lang ang kailangan sa Keelung, Taoyuan, Hsinchu, Taichung, Tainan, Kaohsiung, Yilan, Changhua at Yunlin.',
      },
      {
        title: 'Dilaw na trak para sa basura, puti para sa resiklo',
        body: 'Ihagis ang karaniwang basura sa dilaw na trak (nakasabit sa likod ang timba ng tirang pagkain). Karaniwang nakasunod agad ang trak ng resiklo o dumarating sa mga takdang araw.',
      },
      {
        title: 'Tandaan ang araw ng pahinga (madalas Miyerkules at Linggo)',
        body: 'Walang koleksyon tuwing Miyerkules at Linggo sa Taipei at Kaohsiung; sa New Taipei at Taichung naman ay nakadepende sa hintuan. Suriin muna sa mapa kung may koleksyon ngayon.',
      },
      {
        title: 'Pumunta sa kanto 5 minuto nang mas maaga',
        body: 'Maaaring mapaaga o maantala ng ilang minuto ang trak depende sa trapiko at dami ng basura.',
      },
    ],
  },
  bins: {
    eyebrow: 'Nasa labas at naghahanap ng basurahan?',
    title: 'Saan makakakita ng basurahan sa Taipei?',
    body: 'Kakaunti lang ang pampublikong basurahan sa Taipei—karamihan ay nasa bus stop, labasan ng MRT, at gilid ng bangketa. Maipapakita ng mapa ang mahigit 600 basurahan sa kalsada at mahigit 100 lokasyon gaya ng istasyon ng MRT at parke. Para lang ito sa maliliit na kalat; bawal ang basura mula sa bahay (multa hanggang NT$6,000) at dapat itapon sa trak ng basura.',
    mapCta: 'Ipakita ang mga basurahan sa mapa',
    listCta: 'Listahan bawat distrito (Chinese)',
  },
  finalCta: {
    title: 'Handa ka na bang abangan ang trak mamayang gabi?',
    body: 'Hindi na kailangan mag-download sa app store. Buksan sa browser, i-save ang paboritong hintuan, at idagdag sa home screen para magamit kahit offline.',
    button: 'Buksan ang Mapa ng Trak ng Basura',
  },
  footer: {
    navLabel: 'Mga link sa ibaba',
    openMap: 'Interactive na mapa',
    llms: 'Gabay para sa AI (llms.txt)',
    mcp: 'MCP server',
    github: 'GitHub',
    privacy: 'Patakaran sa privacy',
    disclaimer:
      'Ang mga iskedyul ay mula sa open data ng mga lokal na pamahalaan at Ministry of Environment ng Taiwan. Maaaring magbago ang aktwal na oras ng dating dahil sa trapiko.',
  },
};
