/**
 * All user-facing copy for the public site, English and Simplified Chinese.
 * Plain words, sentence case, one job per string.
 */
import type { UseCase } from '@/lib/reco/scoring';
import type { PriceVerdict } from '@/lib/pricing/stats';
import type { SizeFit } from '@/lib/calculators';

export type Lang = 'en' | 'zh';

const en = {
  siteName: 'My Screen Size Calculator',
  nav: { home: 'Home', size: 'TV size', tv: 'Best TVs', monitor: 'Monitors', deals: 'Price drops', guides: 'Guides' },
  langSwitch: '中文',
  langSwitchLabel: 'Switch to Chinese',

  home: {
    title: 'How far is your couch from the TV?',
    lede: 'Drag the tape to your seat. We will work out the size, then show you which TVs are worth buying at that size today.',
    answerPrefix: 'Get a',
    answerInch: (n: number) => `${n}-inch TV`,
    why: (dist: string, deg: number) => `From ${dist}, it fills about ${deg}° of your view — the comfortable range for TV and movies.`,
    goBigger: (n: number) => `Want it to feel like a cinema? Go ${n}".`,
    showSize: (n: number) => `${n}"`,
    sizeChoice: 'Size',
    useLabel: 'What will you watch most?',
    budgetLabel: 'Budget',
    budgetAny: 'Any',
    budgetUpTo: (s: string) => `Up to ${s}`,
    picksTitle: (n: number) => `${n}-inch TVs worth buying`,
    picksEmpty: 'No TV at this size fits that budget. Raise the budget or pick a smaller size.',
    picksNoData: 'We are still adding TVs at this size. Try the size next to it.',
    seeAll: (n: number) => `See all ${n}-inch TVs`,
    dealsTitle: 'Price drops today',
    dealsLede: 'TVs selling below their usual price over the last 90 days.',
    dealsEmpty: 'No TV is noticeably cheaper than usual today. We check every morning.',
    sizesTitle: 'Every size, drawn to scale',
    sizesLede: 'Bottoms lined up on the same TV stand. Tap a size to see the TVs we recommend.',
    guidesTitle: 'Before you buy',
  },

  tape: {
    label: 'Distance from your eyes to the screen',
    unitImperial: 'ft / in',
    unitMetric: 'meters',
    less: 'Closer',
    more: 'Farther',
  },

  scene: {
    caption: (dist: string) => `How it looks from your seat, ${dist} away`,
    taped: (n: number) => `${n}" taped on the wall`,
    compare: (n: number) => `${n}" for comparison`,
  },

  use: {
    everyday: 'A bit of everything',
    movies: 'Movies at night',
    bright: 'Daytime, bright room',
    gaming: 'Games',
    sports: 'Sports',
  } satisfies Record<UseCase, string>,

  pick: {
    best: 'Best picture',
    value: 'Best value',
    budget: 'Spend less',
    bestWhy: 'Highest score for how you watch.',
    valueWhy: 'Within a point of the best, for less money.',
    budgetWhy: 'Good enough for most rooms, for a lot less.',
    details: 'Details',
    meta: (panel: string, year: number) => `${panel} panel, ${year} model`,
    scoreFor: (use: string, score: string) => `Scores ${score} out of 10 for ${use.toLowerCase()}`,
  },

  price: {
    at: (r: string) => `at ${r}`,
    listOnly: 'List price — not checked yet',
    lowest: 'Lowest in 90 days',
    good: (pct: number) => `${pct}% below usual`,
    normal: 'Usual price',
    high: (pct: number) => `${pct}% above usual`,
    newTracking: 'Tracking just started',
    low90: (s: string) => `90-day low ${s}`,
    wasList: (s: string) => `List ${s}`,
    outOfStock: 'Out of stock',
    checked: (t: string) => `Checked ${t}`,
    viewAt: (r: string) => `View at ${r}`,
    history: 'Price history',
    historyEmpty: 'We started tracking this price recently. The chart fills in as we check it three times a day.',
    allRetailers: 'Prices by store',
  },

  verdictShort: {
    lowest: 'Lowest in 90 days',
    good: 'Below usual',
    normal: 'Usual price',
    high: 'Above usual',
    new: 'New',
  } satisfies Record<PriceVerdict, string>,

  scores: {
    title: 'How it scores',
    overall: 'Score',
    contrast: 'Contrast',
    brightness: 'Brightness',
    motion: 'Motion & gaming',
    hdr: 'HDR formats',
    processing: 'Processing',
    outOf: 'out of 10',
    method: 'Scores come from published specs and lab measurements: panel type, dimming zones, peak brightness, refresh rate and HDMI 2.1 ports. They are weighted by what you watch.',
  },

  pros: 'Good',
  cons: 'Watch out',

  fit: {
    small: 'Small from your seat',
    'slightly-small': 'A bit small',
    ideal: 'Right size',
    immersive: 'Cinema feel',
    'too-big': 'Too big for the room',
  } satisfies Record<SizeFit, string>,

  sizePage: {
    title: (n: number) => `The best ${n}-inch TVs`,
    lede: (n: number, range: string) => `A ${n}" TV feels right when you sit ${range} away. Here is what we would buy, ranked for how you watch, with today's prices.`,
    month: (m: string) => `Updated ${m}`,
    fromSeat: (dist: string, fit: string) => `From your seat (${dist}): ${fit}.`,
    allTitle: (n: number, c: number) => `All ${c} ${n}-inch TVs we track`,
    colTv: 'TV',
    colScore: 'Score',
    colPrice: 'Today',
    colTrend: '90 days',
    otherSizes: 'Other sizes',
    sizesLabel: 'Screen size',
    notSure: 'Not sure which size? Use the TV size calculator',
    crumb: (n: number) => `Best ${n}" TVs`,
    empty: 'We have not added TVs at this size yet.',
  },

  model: {
    sizes: 'Other sizes of this TV',
    fits: (range: string) => `Fits a seat ${range} from the screen.`,
    specs: 'Specs',
    panel: 'Panel',
    refresh: 'Refresh rate',
    hdmi: 'HDMI 2.1 ports',
    brightness: 'Peak brightness (HDR)',
    zones: 'Dimming zones',
    hdrFormats: 'HDR formats',
    os: 'Smart TV system',
    year: 'Model year',
    modelNumber: 'Model number',
    msrp: 'Launch price',
    unknown: 'Not published',
    compare: 'Compare with similar TVs',
  },

  crowd: {
    title: 'Which would you buy?',
    lede: 'Pick one. You will see what other shoppers looking at this size chose.',
    yourPick: 'Your pick',
    votes: (n: number) => (n === 1 ? '1 vote' : `${n.toLocaleString()} votes`),
    first: 'You are one of the first to vote at this size.',
    change: 'Tap another TV to change your vote.',
  },

  deals: {
    title: 'TV price drops',
    lede: 'Every TV below its usual price, compared with what it sold for over the last 90 days. Checked each morning at Best Buy, Amazon and Walmart.',
  },

  monitor: {
    title: 'How far are your eyes from the monitor?',
    lede: 'Text looks sharp when pixels are too small to see from where you sit. Set your distance and we will show which size and resolution get there.',
    needs: (ppi: number) => `You need about ${ppi} pixels per inch to stop seeing pixels.`,
    sharp: 'Sharp',
    fine: 'Fine',
    soft: 'Soft',
    sharpHelp: 'Pixels invisible from your seat',
    fineHelp: 'Within 15% — most people will not notice',
    softHelp: 'You may see jagged text',
    standard: 'Standard 16:9',
    ultrawide: 'Ultrawide 21:9',
    superwide: 'Super ultrawide 32:9',
    all: 'All',
    gaming: 'Gaming',
    work: 'Work',
    ppi: 'PPI',
    showSoft: 'Show soft options',
    hideSoft: 'Hide soft options',
  },

  guides: {
    title: 'Guides',
    lede: 'Short answers to the questions people ask before buying a screen.',
    minutes: (n: number) => `${n} min read`,
    back: 'All guides',
    tvGroup: 'TVs',
    monitorGroup: 'Monitors',
  },

  footer: {
    method: 'How we pick',
    methodText:
      'TV sizes follow the SMPTE and THX viewing-angle guidance; monitor sharpness follows 20/20 vision at your distance. TVs and monitors are ranked from published specs and lab measurements, never from paid placement.',
    prices: (t: string) => `Prices last checked ${t}.`,
    pricesNever: 'Prices are checked three times a day.',
    disclosure:
      'Some store links are affiliate links. If you buy through them we may earn a commission, at no extra cost to you. It never changes our ranking.',
  },

  faqTitle: 'Common questions',

  distance: {
    hubTitle: 'TV size by viewing distance',
    hubLede: 'How far you sit decides how big a TV should be. Find your distance, see the size, and jump to the TVs worth buying at that size.',
    crumb: 'TV size by distance',
    colDistance: 'Distance',
    colRecommended: 'Right size',
    colImmersive: 'Cinema feel',
    everySize: (dist: string) => `Every size from ${dist}`,
    colSize: 'Size',
    colLooks: 'How it looks',
    colAngle: 'View angle',
    useCalculator: 'Measure your exact distance',
    others: 'Other distances',
    picksTitle: (n: number) => `${n}-inch TVs worth buying`,
  },

  mon: {
    picksTitle: 'Monitors worth buying for your desk',
    best: 'Top pick',
    bestWhy: 'Highest score for what you do.',
    useLabel: 'What will you use it for?',
    use: {
      everyday: 'A bit of everything',
      esports: 'Fast games',
      immersive: 'Story games and movies',
      work: 'Work and coding',
      creative: 'Photo and video',
    },
    screenLabel: 'Screen',
    screen: { any: 'Any', '24': 'About 24"', '27': 'About 27"', '32': 'About 32"', wide: 'Ultrawide' },
    budgetSteps: [200, 400, 700, 1000],
    meta: (size: number, res: string, panel: string, hz: number | null) => `${size}" ${res} ${panel}${hz ? `, ${hz}Hz` : ''}`,
    scoreFor: (use: string, score: string) => `Scores ${score} out of 10 for ${use.toLowerCase()} from your seat`,
    allTitle: (n: number) => `All ${n} monitors we track`,
    allLede: 'Ranked for the use you picked, from the distance you set above.',
    colMonitor: 'Monitor',
    colSharp: 'From your seat',
    combosTitle: 'Sizes and resolutions that look sharp from here',
    combosLede: 'Every common size and resolution on one pixel-density scale. The yellow line is what you need.',
    noneMatch: 'No monitor matches these filters. Widen the screen size or raise the budget.',
    crumb: 'Monitors',
    sharpFrom: (cm: number, inch: number) => `Pixels disappear from ${cm} cm (${inch} in) away. Sit at least that far for crisp text.`,
    specs: {
      size: 'Size',
      resolution: 'Resolution',
      ppi: 'Pixel density',
      panel: 'Panel',
      refresh: 'Refresh rate',
      brightness: 'Peak brightness',
      hdr: 'HDR certification',
      usbc: 'USB-C power',
      dp: 'DisplayPort',
      hdmi21: 'HDMI 2.1',
      kvm: 'KVM switch',
      color: 'DCI-P3 coverage',
      curved: 'Curved',
    },
    scores: {
      sharpness: 'Sharpness at 70 cm',
      motion: 'Motion',
      contrast: 'Contrast',
      hdr: 'HDR',
      color: 'Color',
      connectivity: 'Connections',
      workspace: 'Screen space',
    },
    scoresNote: 'Sharpness changes with distance; this page assumes a typical 70 cm (28 in). The monitor finder ranks for your own distance.',
    yes: 'Yes',
    no: 'No',
    none: 'None',
  },

  stand: {
    label: 'Where will it go?',
    wall: 'On the wall, or not sure',
    onStand: 'On a TV stand',
    width: 'TV stand width',
    yours: (w: string) => `your ${w} TV stand`,
    typical: (w: string) => `a typical ${w} TV stand`,
    typicalHint: 'This is a typical TV stand width. Change it to yours; on the wall or on it, the stand decides whether the two look right together.',
    balanced: (n: number, tvW: string, stand: string) => `A ${n}" TV is about ${tvW} wide, so it looks balanced with ${stand}.`,
    flush: (n: number, tvW: string, stand: string, minW: string) =>
      `A ${n}" TV is about ${tvW} wide, almost as wide as ${stand}. It works, but a stand ${minW} or wider looks more settled.`,
    overWall: (n: number, tvW: string, over: string, stand: string, minW: string) =>
      `A ${n}" TV is about ${tvW} wide, ${over} wider than ${stand}, so it looks top-heavy above it. A stand at least ${minW} wide balances it.`,
    over: (n: number, tvW: string, over: string) =>
      `A ${n}" TV is about ${tvW} wide, ${over} wider than your stand. That works if its feet fit on the stand, but it can look top-heavy.`,
    small: (n: number, tvW: string, stand: string, best: number) =>
      `A ${n}" TV is about ${tvW} wide, so it may look small with ${stand}. A ${best}" fills it better.`,
    largest: (n: number) => `${n}" is the largest size that looks balanced with this stand.`,
    noneFits: 'Even a 32" TV is wider than this stand. Consider mounting it on the wall.',
    less: 'Narrower',
    more: 'Wider',
    preview: 'See it on my stand',
    previewing: 'Shown above',
    badge: { fits: 'Fits your stand', tight: 'Just fits your stand', no: 'Too wide for your stand', unknown: '' },
    fitFeet: (name: string, need: string, stand: string) => `${name}: its feet are ${need} apart, so it fits your ${stand} stand.`,
    fitPedestal: (name: string, need: string, stand: string) => `${name}: its center stand is ${need} wide, so it fits your ${stand} stand.`,
    fitNarrow: (name: string, need: string) => `${name}: move its feet to the inner position (${need} apart) and it fits.`,
    fitTight: (name: string, need: string, stand: string) => `${name}: its stand needs ${need}, which only just fits your ${stand} stand.`,
    fitNo: (name: string, need: string, stand: string) =>
      `${name}: its feet are ${need} apart, wider than your ${stand} stand. Mount it on the wall or use a wider stand.`,
    fitUnknown: (name: string) => `We don't have the ${name}'s stand measurements yet, so the feet above are a guess.`,
    soldSeparately: 'It ships with a wall bracket; the stand is sold separately.',
  },

  acc: {
    title: 'Monitor arms and stands',
    lede: 'An arm frees up desk space and lets you set height and angle exactly. It has to carry your monitor’s weight and match its VESA mounting holes.',
    checkLabel: 'Check the arms against',
    weightNote: (name: string, lb: string, vesa: string) => `${name} weighs ${lb} without its stand and mounts with VESA ${vesa}.`,
    weightUnknown: (name: string) => `We don't have ${name}'s weight yet, so we can't check the arms.`,
    adapterNote: (name: string) => `${name} needs its VESA-mount version or an adapter to go on an arm.`,
    noVesaNote: (name: string) => `${name} can't be mounted on an arm (no VESA holes).`,
    tiers: { good: 'Good', premium: 'Premium', ultimate: 'Ultimate' },
    tierWhy: {
      good: 'Cheap and fine for one light monitor. Springs wear out sooner.',
      premium: 'Smooth, steady, long warranties. Right for most desks.',
      ultimate: 'Best build and range of motion, or strong enough for heavy ultrawides.',
    },
    holds: (min: number | null, max: number) => (min != null ? `Holds ${min}–${max} lb` : `Holds up to ${max} lb`),
    upTo: (n: number) => `screens up to ${n}"`,
    spring: { gas: 'gas spring', mechanical: 'mechanical spring', none: '' } as Record<string, string>,
    warranty: (y: number) => `${y}-year warranty`,
    dual: 'Holds two monitors',
    fit: {
      fits: 'Holds it',
      'too-heavy': 'Too heavy for it',
      'too-light': 'Too light for it',
      'too-big': 'Screen too big',
      'no-vesa': 'Holes don’t match',
      adapter: 'Needs VESA adapter',
      unknown: '',
    },
    standsTitle: 'Desk stands and risers',
    standsLede: 'No clamp or drilling. A riser lifts the screen to eye level and leaves room for a keyboard underneath.',
    height: (h: number) => `${h} in tall`,
    load: (lb: number) => `holds ${lb} lb`,
    armsForThis: 'Arms that can hold it',
    armsNone: 'None of the arms we list can hold it.',
    imageCredit: (c: string) => `Image: ${c}`,
  },

  flow: {
    steps: ['Size', 'Model', 'Before you buy'] as [string, string, string],
    stepLabel: 'Buying steps',
    next: (n: number) => `Next: the best ${n}-inch TVs`,
    knowSize: 'Already know the size?',
    change: 'Change',
    seat: (dist: string, fit: string) => `From ${dist}: ${fit.toLowerCase()}`,
    onWall: 'on the wall',
    noneAtSize: (want: number, near: number) => `We don’t list any ${want}" TVs yet, so the next step shows the closest size we have, ${near}".`,
    onWallOver: (w: string) => `on the wall above a ${w} TV stand`,
    onStand: (w: string) => `on a ${w} stand`,
    startHere: 'Not sure about the size? Start with step 1',
    choose: 'Choose this TV',
    brand: 'Brand',
    allBrands: 'All',
    noMatch: 'No TV at this size matches. Try another brand or a higher budget.',
  },
  notes: {
    title: 'Before you buy',
    sizeOk: (n: number, dist: string, deg: number) => `${n}" is the right size from ${dist} (about ${deg}° of your view).`,
    sizeBig: (n: number, dist: string, deg: number) => `${n}" from ${dist} fills about ${deg}° of your view: big and cinema-like.`,
    sizeTooBig: (n: number, dist: string) => `${n}" is too big for ${dist}; you’d turn your head to follow the action.`,
    sizeSmall: (n: number, dist: string) => `${n}" looks small from ${dist}. Consider the next size up.`,
    noSeat: 'Set your viewing distance in step 1 to check the size for your room.',
    wall: 'Going on the wall: you need a VESA wall mount, usually sold separately.',
    wallIncluded: 'Going on the wall: it comes with a wall bracket.',
    standTitle: 'On your stand',
    wallTitle: 'On the wall',
    standAsk: 'Enter your TV stand’s width below to check its feet and how the two look together.',
    useTitle: (use: string) => `For ${use.toLowerCase()}`,
    priceTitle: 'Price',
    verdictLowest: 'This is its lowest price in 90 days: a good time to buy.',
    verdictGood: (pct: number) => `It’s ${pct}% below its usual price: a good time to buy.`,
    verdictNormal: 'This is its usual price. Prices often drop around Black Friday and Super Bowl season.',
    verdictHigh: (pct: number) => `It’s ${pct}% above its usual price. If you can wait, it’s likely to come down.`,
    verdictNew: 'We only started tracking this price, so we can’t tell yet whether it’s a good deal.',
    verdictMsrp: 'We haven’t checked stores for this one yet; this is its launch price.',
    detailsTitle: 'Specs and scores',
  },

  mflow: {
    steps: ['Distance', 'Model', 'Before you buy'] as [string, string, string],
    next: 'Next: monitors for your desk',
    screenLede: 'Which screen size are you after? The marks show what looks sharp from here.',
    sharpHere: 'sharp from here',
    context: (dist: string, ppi: number) => `From ${dist} you need about ${ppi} PPI`,
    startHere: 'Set your desk distance first',
    choose: 'Choose this monitor',
    chooseShort: 'Choose',
    bestTitle: 'Monitors worth buying for your desk',
    bestLede: 'Ranked for your distance and what you do, with today’s prices.',
    noMatch: 'No monitor matches. Try another brand, screen size or a higher budget.',
    sharpOk: (ppi: number, need: number, dist: string) => `${ppi} PPI is sharp from ${dist} (you need about ${need}).`,
    sharpFine: (ppi: number, need: number, dist: string) => `${ppi} PPI is close to the ${need} you need from ${dist}; most people won’t notice.`,
    sharpSoft: (ppi: number, need: number, dist: string) => `${ppi} PPI looks soft from ${dist}: you need about ${need}. Sit farther back or pick a higher resolution.`,
    noSeat: 'Set your desk distance in step 1 to check sharpness from your seat.',
    sharpTitle: 'Sharpness from your seat',
    armsTitle: 'On an arm',
    armsSome: (n: number) => `${n} of the arms we list can hold it.`,
    armsBelow: 'See them below.',
  },

  notFound: {
    title: 'This page is not here',
    body: 'The link may be old. Measure your room from the home page instead.',
    home: 'Go to the home page',
  },
};

export type Copy = typeof en;

const zh: Copy = {
  siteName: 'My Screen Size Calculator',
  nav: { home: '首页', size: '电视尺寸', tv: '电视推荐', monitor: '显示器', deals: '降价', guides: '指南' },
  langSwitch: 'English',
  langSwitchLabel: '切换到英文',

  home: {
    title: '你的沙发离电视有多远？',
    lede: '把卷尺拉到你坐的位置。我们算出该买多大，再告诉你这个尺寸今天哪几台最值得买。',
    answerPrefix: '买',
    answerInch: (n) => `${n} 英寸`,
    why: (dist, deg) => `在 ${dist} 外，它大约占你视野的 ${deg}°，看节目、看电影都舒服。`,
    goBigger: (n) => `想要影院感？可以上 ${n} 寸。`,
    showSize: (n) => `${n} 寸`,
    sizeChoice: '尺寸',
    useLabel: '平时主要看什么？',
    budgetLabel: '预算',
    budgetAny: '不限',
    budgetUpTo: (s) => `${s} 以内`,
    picksTitle: (n) => `值得买的 ${n} 寸电视`,
    picksEmpty: '这个预算买不到这个尺寸。提高预算，或者换小一号。',
    picksNoData: '这个尺寸的电视还在整理中，先看看相邻尺寸。',
    seeAll: (n) => `查看全部 ${n} 寸电视`,
    dealsTitle: '今天降价的',
    dealsLede: '比过去 90 天常见价格便宜的电视。',
    dealsEmpty: '今天没有明显比平时便宜的电视。我们每天早上都会重新查。',
    sizesTitle: '各尺寸按真实比例',
    sizesLede: '都放在同一个电视柜上比较。点一个尺寸，看我们推荐哪几台。',
    guidesTitle: '买之前看看',
  },

  tape: {
    label: '眼睛到屏幕的距离',
    unitImperial: '英尺',
    unitMetric: '米',
    less: '近一点',
    more: '远一点',
  },

  scene: {
    caption: (dist) => `从你的座位（${dist}）看过去的样子`,
    taped: (n) => `墙上胶带贴出的 ${n} 寸`,
    compare: (n) => `${n} 寸对比框`,
  },

  use: {
    everyday: '什么都看',
    movies: '晚上看电影',
    bright: '白天、客厅很亮',
    gaming: '打游戏',
    sports: '看体育',
  },

  pick: {
    best: '画质最好',
    value: '最划算',
    budget: '省钱之选',
    bestWhy: '按你的用途得分最高。',
    valueWhy: '分数和最好的那台只差 1 分以内，价格更低。',
    budgetWhy: '大多数客厅够用，价格低很多。',
    details: '详情',
    meta: (panel, year) => `${panel} 面板，${year} 款`,
    scoreFor: (use, score) => `用途「${use}」得分 ${score}（满分 10）`,
  },

  price: {
    at: (r) => `${r}`,
    listOnly: '官方定价，尚未查到实时价格',
    lowest: '90 天最低价',
    good: (pct) => `比平时便宜 ${pct}%`,
    normal: '正常价格',
    high: (pct) => `比平时贵 ${pct}%`,
    newTracking: '刚开始记录价格',
    low90: (s) => `90 天最低 ${s}`,
    wasList: (s) => `原价 ${s}`,
    outOfStock: '缺货',
    checked: (t) => `查价时间 ${t}`,
    viewAt: (r) => `去 ${r} 看看`,
    history: '价格走势',
    historyEmpty: '这款刚开始记录价格，每天查 3 次，走势会慢慢画出来。',
    allRetailers: '各商店价格',
  },

  verdictShort: {
    lowest: '90 天最低',
    good: '低于平时',
    normal: '正常价',
    high: '高于平时',
    new: '新记录',
  },

  scores: {
    title: '评分',
    overall: '得分',
    contrast: '对比度',
    brightness: '亮度',
    motion: '流畅度与游戏',
    hdr: 'HDR 格式',
    processing: '画面处理',
    outOf: '满分 10',
    method: '评分依据公开规格和实验室测量：面板类型、背光分区、峰值亮度、刷新率和 HDMI 2.1 接口数，再按你的用途加权。',
  },

  pros: '优点',
  cons: '注意',

  fit: {
    small: '从你的位置看偏小',
    'slightly-small': '稍微小一点',
    ideal: '大小正合适',
    immersive: '有影院感',
    'too-big': '对这个房间太大了',
  },

  sizePage: {
    title: (n) => `${n} 寸电视怎么选`,
    lede: (n, range) => `坐在 ${range} 外看 ${n} 寸最合适。下面是我们会买的几台，按你的用途排序，附今天的价格。`,
    month: (m) => `更新于 ${m}`,
    fromSeat: (dist, fit) => `从你的位置（${dist}）看：${fit}。`,
    allTitle: (n, c) => `我们跟踪的 ${c} 台 ${n} 寸电视`,
    colTv: '电视',
    colScore: '得分',
    colPrice: '今日价格',
    colTrend: '90 天',
    otherSizes: '其他尺寸',
    sizesLabel: '屏幕尺寸',
    notSure: '不确定买多大？用电视尺寸计算器',
    crumb: (n) => `${n} 寸电视推荐`,
    empty: '这个尺寸还没有收录电视。',
  },

  model: {
    sizes: '这款的其他尺寸',
    fits: (range) => `适合离屏幕 ${range} 的座位。`,
    specs: '规格',
    panel: '面板',
    refresh: '刷新率',
    hdmi: 'HDMI 2.1 接口',
    brightness: '峰值亮度（HDR）',
    zones: '背光分区',
    hdrFormats: 'HDR 格式',
    os: '系统',
    year: '型号年份',
    modelNumber: '型号',
    msrp: '首发价',
    unknown: '未公布',
    compare: '和同类电视比较',
  },

  crowd: {
    title: '你会买哪台？',
    lede: '选一台，看看其他在看这个尺寸的人选了什么。',
    yourPick: '你的选择',
    votes: (n) => `${n.toLocaleString()} 票`,
    first: '你是这个尺寸最早投票的人之一。',
    change: '点另一台可以改选。',
  },

  deals: {
    title: '电视降价',
    lede: '所有低于平时价格的电视，和过去 90 天的售价比较。每天早上查 Best Buy、Amazon 和 Walmart。',
  },

  monitor: {
    title: '你的眼睛离显示器多远？',
    lede: '像素小到在你的位置看不出来，文字才清楚。设好距离，我们告诉你哪些尺寸和分辨率能做到。',
    needs: (ppi) => `你需要大约 ${ppi} PPI（每英寸像素）才看不出像素点。`,
    sharp: '清晰',
    fine: '够用',
    soft: '偏糊',
    sharpHelp: '在你的位置看不出像素',
    fineHelp: '差距在 15% 以内，多数人察觉不到',
    softHelp: '文字边缘可能有锯齿',
    standard: '标准 16:9',
    ultrawide: '带鱼屏 21:9',
    superwide: '超宽带鱼屏 32:9',
    all: '全部',
    gaming: '游戏',
    work: '办公',
    ppi: 'PPI',
    showSoft: '显示偏糊的选项',
    hideSoft: '隐藏偏糊的选项',
  },

  guides: {
    title: '选购指南',
    lede: '买屏幕之前大家最常问的问题，简短回答。',
    minutes: (n) => `${n} 分钟读完`,
    back: '全部指南',
    tvGroup: '电视',
    monitorGroup: '显示器',
  },

  footer: {
    method: '我们怎么挑',
    methodText: '电视尺寸依据 SMPTE 和 THX 的视角标准；显示器清晰度按正常视力在你的距离下能分辨的像素计算。排名来自公开规格和实验室测量，不接受付费排位。',
    prices: (t) => `价格最近一次检查：${t}。`,
    pricesNever: '价格每天检查 3 次。',
    disclosure: '部分商店链接是联盟链接，你通过它购买，我们可能获得佣金，你不用多付钱，也不影响排名。',
  },

  faqTitle: '常见问题',

  distance: {
    hubTitle: '按观看距离选电视尺寸',
    hubLede: '坐多远决定电视该多大。找到你的距离，看推荐尺寸，再去看这个尺寸值得买的电视。',
    crumb: '按距离选尺寸',
    colDistance: '距离',
    colRecommended: '合适尺寸',
    colImmersive: '影院感',
    everySize: (dist) => `从 ${dist} 看各个尺寸`,
    colSize: '尺寸',
    colLooks: '看起来',
    colAngle: '视角',
    useCalculator: '量一下你的准确距离',
    others: '其他距离',
    picksTitle: (n) => `值得买的 ${n} 寸电视`,
  },

  mon: {
    picksTitle: '适合你桌面的显示器',
    best: '首选',
    bestWhy: '按你的用途得分最高。',
    useLabel: '主要用来做什么？',
    use: {
      everyday: '什么都做',
      esports: '快节奏游戏',
      immersive: '单机大作和电影',
      work: '办公和写代码',
      creative: '修图剪片',
    },
    screenLabel: '屏幕',
    screen: { any: '不限', '24': '24 寸左右', '27': '27 寸左右', '32': '32 寸左右', wide: '带鱼屏' },
    budgetSteps: [200, 400, 700, 1000],
    meta: (size, res, panel, hz) => `${size} 寸 ${res} ${panel}${hz ? `，${hz}Hz` : ''}`,
    scoreFor: (use, score) => `从你的位置、用途「${use}」得分 ${score}（满分 10）`,
    allTitle: (n) => `我们跟踪的 ${n} 台显示器`,
    allLede: '按你选的用途、上面设的距离排序。',
    colMonitor: '显示器',
    colSharp: '从你的位置看',
    combosTitle: '从这里看清楚的尺寸和分辨率',
    combosLede: '常见尺寸和分辨率放在同一条像素密度刻度上，黄线是你需要的清晰度。',
    noneMatch: '没有符合这些条件的显示器。放宽屏幕尺寸或提高预算。',
    crumb: '显示器',
    sharpFrom: (cm, inch) => `${cm} 厘米（${inch} 英寸）外看不出像素，坐得比这更远文字才清楚。`,
    specs: {
      size: '尺寸',
      resolution: '分辨率',
      ppi: '像素密度',
      panel: '面板',
      refresh: '刷新率',
      brightness: '峰值亮度',
      hdr: 'HDR 认证',
      usbc: 'USB-C 供电',
      dp: 'DisplayPort',
      hdmi21: 'HDMI 2.1',
      kvm: 'KVM 切换',
      color: 'DCI-P3 色域',
      curved: '曲面',
    },
    scores: {
      sharpness: '70 厘米处清晰度',
      motion: '流畅度',
      contrast: '对比度',
      hdr: 'HDR',
      color: '色彩',
      connectivity: '接口',
      workspace: '屏幕空间',
    },
    scoresNote: '清晰度随距离变化，这一页按常见的 70 厘米计算；显示器推荐页会按你自己的距离排序。',
    yes: '有',
    no: '没有',
    none: '无',
  },

  stand: {
    label: '电视放在哪里？',
    wall: '挂墙上，或不确定',
    onStand: '放在电视柜上',
    width: '电视柜宽度',
    yours: (w) => `你 ${w}宽的电视柜`,
    typical: (w) => `常见的 ${w}宽电视柜`,
    typicalHint: '这是常见的电视柜宽度，可以改成你家的。不管挂墙还是放柜子上，电视和柜子的比例都要协调。',
    balanced: (n, tvW, stand) => `${n} 寸电视宽约 ${tvW}，和${stand}比例协调。`,
    flush: (n, tvW, stand, minW) => `${n} 寸电视宽约 ${tvW}，和${stand}差不多宽。可以用，但柜子有 ${minW} 以上会更稳当好看。`,
    overWall: (n, tvW, over, stand, minW) => `${n} 寸电视宽约 ${tvW}，比${stand}宽 ${over}，挂在上面会显得头重脚轻。柜子至少 ${minW} 才协调。`,
    over: (n, tvW, over) => `${n} 寸电视宽约 ${tvW}，比柜子宽 ${over}。只要支脚放得下也可以，但看起来会头重脚轻。`,
    small: (n, tvW, stand, best) => `${n} 寸电视宽约 ${tvW}，配${stand}可能显得小，${best} 寸会更协调。`,
    largest: (n) => `和这个柜子比例协调的最大尺寸是 ${n} 寸。`,
    noneFits: '这个柜子连 32 寸都放不下，建议挂墙。',
    less: '窄一点',
    more: '宽一点',
    preview: '看看放在我的柜子上',
    previewing: '已在上方画面显示',
    badge: { fits: '放得下你的柜子', tight: '刚好放得下', no: '柜子放不下', unknown: '' },
    fitFeet: (name, need, stand) => `${name}：两个支脚相距 ${need}，放得下你 ${stand} 宽的柜子。`,
    fitPedestal: (name, need, stand) => `${name}：中间底座宽 ${need}，放得下你 ${stand} 宽的柜子。`,
    fitNarrow: (name, need) => `${name}：把支脚装到内侧位置（相距 ${need}）就放得下。`,
    fitTight: (name, need, stand) => `${name}：底座需要 ${need}，放在 ${stand} 宽的柜子上刚好够。`,
    fitNo: (name, need, stand) => `${name}：两个支脚相距 ${need}，比你 ${stand} 宽的柜子还宽。建议挂墙或换更宽的柜子。`,
    fitUnknown: (name) => `还没查到 ${name} 的底座尺寸，上面画的支脚只是示意。`,
    soldSeparately: '出厂只带壁挂架，底座需另买。',
  },

  acc: {
    title: '显示器支架和增高架',
    lede: '支架能腾出桌面，高度和角度想怎么调就怎么调。前提是它扛得住你显示器的重量，VESA 孔位也要对得上。',
    checkLabel: '用这台显示器检查',
    weightNote: (name, lb, vesa) => `${name} 不含底座重 ${lb}，VESA 孔位 ${vesa}。`,
    weightUnknown: (name) => `还没查到 ${name} 的重量，暂时没法判断支架能不能装。`,
    adapterNote: (name) => `${name} 要买带 VESA 接口的版本或另配转接板才能上支架。`,
    noVesaNote: (name) => `${name} 没有 VESA 孔位，装不了支架。`,
    tiers: { good: '入门', premium: '进阶', ultimate: '顶级' },
    tierWhy: {
      good: '便宜，装一台轻显示器够用，弹簧用久了容易松。',
      premium: '顺滑稳定，保修长，大多数桌面选这档。',
      ultimate: '做工和活动范围最好，或者能扛重型带鱼屏。',
    },
    holds: (min, max) => (min != null ? `承重 ${min}–${max} 磅` : `承重最多 ${max} 磅`),
    upTo: (n) => `最大 ${n} 寸`,
    spring: { gas: '气弹簧', mechanical: '机械弹簧', none: '' },
    warranty: (y) => `保修 ${y} 年`,
    dual: '可装两台',
    fit: {
      fits: '装得了',
      'too-heavy': '显示器太重',
      'too-light': '显示器太轻',
      'too-big': '屏幕超出上限',
      'no-vesa': '孔位不匹配',
      adapter: '需要 VESA 转接板',
      unknown: '',
    },
    standsTitle: '增高架',
    standsLede: '不用夹桌也不用打孔，把屏幕垫到视线高度，下面还能放键盘。',
    height: (h) => `高 ${h} 英寸`,
    load: (lb) => `承重 ${lb} 磅`,
    armsForThis: '能装它的支架',
    armsNone: '我们列出的支架都装不了它。',
    imageCredit: (c) => `图片：${c}`,
  },

  flow: {
    steps: ['尺寸', '型号', '注意与价格'],
    stepLabel: '购买步骤',
    next: (n) => `下一步：看 ${n} 寸电视推荐`,
    knowSize: '已经知道尺寸？',
    change: '修改',
    seat: (dist, fit) => `从 ${dist} 看：${fit}`,
    onWall: '挂墙',
    noneAtSize: (want, near) => `目前还没有收录 ${want} 寸的电视，下一步会显示最接近的 ${near} 寸。`,
    onWallOver: (w) => `挂墙，下面是 ${w} 宽的电视柜`,
    onStand: (w) => `放在 ${w} 宽的柜子上`,
    startHere: '还没定尺寸？从第 1 步开始',
    choose: '选这台',
    brand: '品牌',
    allBrands: '全部',
    noMatch: '这个尺寸没有符合条件的电视。换个品牌或提高预算试试。',
  },
  notes: {
    title: '买之前要知道',
    sizeOk: (n, dist, deg) => `从 ${dist} 看，${n} 寸大小正合适（约占视野 ${deg}°）。`,
    sizeBig: (n, dist, deg) => `从 ${dist} 看，${n} 寸约占视野 ${deg}°，很有影院感。`,
    sizeTooBig: (n, dist) => `${n} 寸对 ${dist} 的距离太大了，看快速画面要转头。`,
    sizeSmall: (n, dist) => `从 ${dist} 看，${n} 寸偏小，可以考虑大一号。`,
    noSeat: '在第 1 步设好观看距离，就能检查这个尺寸适不适合你的房间。',
    wall: '挂墙的话需要 VESA 壁挂架，通常要另买。',
    wallIncluded: '挂墙的话，它自带壁挂架。',
    standTitle: '放在你的柜子上',
    wallTitle: '挂墙',
    standAsk: '在下面填上电视柜宽度，就能检查支脚放不放得下、比例协不协调。',
    useTitle: (use) => `用途：${use}`,
    priceTitle: '价格',
    verdictLowest: '现在是它 90 天以来的最低价，适合入手。',
    verdictGood: (pct) => `现在比平时便宜 ${pct}%，适合入手。`,
    verdictNormal: '现在是正常价格。黑五和超级碗前后通常会降价。',
    verdictHigh: (pct) => `现在比平时贵 ${pct}%，不急的话可以再等等。`,
    verdictNew: '刚开始记录这款的价格，暂时判断不了是不是好价。',
    verdictMsrp: '还没查到各商店的价格，这是它的首发价。',
    detailsTitle: '规格和评分',
  },

  mflow: {
    steps: ['距离', '型号', '注意与价格'],
    next: '下一步：看推荐的显示器',
    screenLede: '想要多大的屏幕？标记的是从这里看清楚的尺寸。',
    sharpHere: '从这里看清楚',
    context: (dist, ppi) => `从 ${dist} 看，需要约 ${ppi} PPI`,
    startHere: '先设好眼睛到屏幕的距离',
    choose: '选这台',
    chooseShort: '选这台',
    bestTitle: '适合你桌面的显示器',
    bestLede: '按你的距离和用途排序，附今天的价格。',
    noMatch: '没有符合条件的显示器。换个品牌、屏幕尺寸或提高预算试试。',
    sharpOk: (ppi, need, dist) => `${ppi} PPI，从 ${dist} 看很清楚（需要约 ${need}）。`,
    sharpFine: (ppi, need, dist) => `${ppi} PPI，接近从 ${dist} 看需要的 ${need}，多数人察觉不到。`,
    sharpSoft: (ppi, need, dist) => `${ppi} PPI，从 ${dist} 看偏糊：需要约 ${need}。坐远一点或选更高分辨率。`,
    noSeat: '在第 1 步设好距离，就能检查从你的位置看清不清楚。',
    sharpTitle: '从你的位置看清不清楚',
    armsTitle: '装支架',
    armsSome: (n) => `我们列出的支架里有 ${n} 款能装它。`,
    armsBelow: '见下方列表。',
  },

  notFound: {
    title: '这个页面不存在',
    body: '链接可能过期了。回首页量一下你的房间吧。',
    home: '回到首页',
  },
};

export const COPY: Record<Lang, Copy> = { en, zh };

export function copyFor(lang: Lang): Copy {
  return COPY[lang];
}

/* ------------------------------ formatting ------------------------------ */

export function formatDistance(meters: number, unit: 'imperial' | 'metric', lang: Lang): string {
  if (unit === 'metric') return lang === 'zh' ? `${meters.toFixed(1)} 米` : `${meters.toFixed(1)} m`;
  const totalIn = Math.round(meters * 39.3701);
  const ft = Math.floor(totalIn / 12);
  const inch = totalIn % 12;
  if (lang === 'zh') return inch ? `${ft} 英尺 ${inch} 英寸` : `${ft} 英尺`;
  return inch ? `${ft} ft ${inch} in` : `${ft} ft`;
}

export function formatDistanceRange(min: number, max: number, lang: Lang): string {
  const ft = (m: number) => Math.round(m * 3.28084 * 2) / 2; // nearest half foot
  const m = (v: number) => v.toFixed(1);
  return lang === 'zh'
    ? `${m(min)}–${m(max)} 米（${ft(min)}–${ft(max)} 英尺）`
    : `${ft(min)}–${ft(max)} ft (${m(min)}–${m(max)} m)`;
}

export function formatCheckedAt(d: Date | null, lang: Lang): string | null {
  if (!d) return null;
  return new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d) + (lang === 'zh' ? '（美东）' : ' ET');
}

export function monthLabel(lang: Lang, d = new Date()): string {
  return new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: 'long',
  }).format(d);
}

/** Inches as "57.3 in" or centimetres as "146 cm" (Chinese: 英寸 / 厘米). */
export function formatLength(inches: number, unit: 'imperial' | 'metric', lang: Lang): string {
  if (unit === 'metric') {
    const cm = Math.round(inches * 2.54);
    return lang === 'zh' ? `${cm} 厘米` : `${cm} cm`;
  }
  const v = Math.round(inches * 10) / 10;
  return lang === 'zh' ? `${v} 英寸` : `${v} in`;
}
