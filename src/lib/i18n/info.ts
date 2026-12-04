/**
 * The pages about the site itself: who it is for, how the numbers are made, what it keeps.
 * Plain data so both languages stay side by side. The scoring page builds its tables from
 * the scoring code, so only the words live here.
 */
import type { Lang } from './copy';

export type InfoPage = 'about' | 'methodology' | 'privacy';
export const INFO_PAGES: InfoPage[] = ['about', 'methodology', 'privacy'];

export interface InfoLink {
  label: string;
  href: string;
}

export interface InfoSection {
  heading: string;
  body: string[];
  links?: InfoLink[];
  /** a table the page fills in from the scoring code */
  table?: 'tvWeights' | 'monitorWeights';
}

export interface InfoDoc {
  /** short name for links */
  nav: string;
  title: string;
  description: string;
  lede: string;
  sections: InfoSection[];
}

export const INFO_UPDATED = '2026-12-03';
/**
 * Last change to the calculator pages' words and rules (TV size by distance, monitor calculator,
 * guides list). Their content only changes when the code does, so the sitemap reports this date
 * rather than the build time; bump it when those pages change.
 */
export const PAGES_UPDATED = '2026-12-04';

/** Who runs the site, as the about and privacy pages name it. */
export const OPERATOR = 'LNF COMMERCE INC';
/** A public address for questions; null until there is one to publish. */
export const CONTACT_EMAIL: string | null = 'support@lnfcommerce.com';

const reach = {
  en: CONTACT_EMAIL ? ` You can reach us at ${CONTACT_EMAIL}.` : '',
  zh: CONTACT_EMAIL ? `联系邮箱：${CONTACT_EMAIL}。` : '',
};

const en: Record<InfoPage, InfoDoc> = {
  about: {
    nav: 'About',
    title: 'About My Screen Size Calculator',
    description: 'What this site does, where its prices come from and how it pays for itself.',
    lede: 'A free tool that works out how big a TV or monitor should be for where you sit, then shows which models are worth buying at that size.',
    sections: [
      {
        heading: 'What it does',
        body: [
          'Three steps. First the size: you say how far you sit, and the site turns that into a screen size using the viewing angles cinemas are built to. Then the model: every TV or monitor we track at that size, ranked for how you will use it. Then the things to check before you pay: whether the feet fit your TV stand, what the wall mount needs, whether a monitor arm can hold it, and what each store is asking today.',
          'There is nothing to sign up for and no account to make.',
        ],
      },
      {
        heading: 'Where the prices come from',
        body: [
          'We check Amazon, Best Buy, the makers’ own stores, Walmart and P.C. Richard & Son three times a day. Every store’s price is listed, and the big price on a page is the lowest of them. A price that has not been confirmed for three days is no longer shown as today’s price. When no store price has been found for a model yet, the page shows its launch price and says so.',
          'Prices are in US dollars, for the models sold in the United States. The same TV often has a different model name and price in other countries.',
        ],
      },
      {
        heading: 'How the site pays for itself',
        body: [
          'Some store links are affiliate links. If you buy through one, the store may pay us a commission, at no extra cost to you. Guides and reference pages may also show display ads served by Google AdSense.',
          'Neither changes a ranking. Ads are labeled, no brand or store can pay to be picked, and a model with no store link is scored the same way as one with three.',
        ],
      },
      {
        heading: 'What it is not',
        body: [
          'It is not a test lab. Scores are worked out from published specifications and from measurements other labs have published, as described on the scoring page. Where a measurement is missing we say so rather than guess in silence.',
        ],
      },
      {
        heading: 'Who runs it',
        body: [`My Screen Size Calculator is run by ${OPERATOR}.${reach.en}`],
      },
    ],
  },
  methodology: {
    nav: 'How we score',
    title: 'How we score and pick',
    description: 'How the TV size is worked out, what goes into each score, and the rules behind the three picks.',
    lede: 'Every number on this site comes from a rule you can read here. Nothing is ranked by hand.',
    sections: [
      {
        heading: 'TV size',
        body: [
          'A screen that fills about 30° of your view is the size film and broadcast engineers (SMPTE) recommend for mixed watching. We call it the right size. About 36° is closer to a cinema seat; we call it cinema feel. From your distance we work out both diagonals and round each to a size you can actually buy.',
        ],
      },
      {
        heading: 'TV scores',
        body: [
          'Each TV gets five part scores from 0 to 10. Contrast comes from the panel type and, for Mini-LED, the number of dimming zones. Brightness comes from the measured HDR peak: 600 nits is a 5, 1,200 nits a 7.5, and 2,400 nits or more a 10. Motion and gaming comes from the refresh rate and the number of HDMI 2.1 ports. HDR formats counts Dolby Vision and HDR10+. Processing follows the product tier.',
          'The overall score weights those parts by what you watch:',
        ],
        table: 'tvWeights',
      },
      {
        heading: 'When a measurement is missing',
        body: [
          'Some TVs have no published brightness measurement yet. Their brightness is then estimated from the low end of what their panel type and tier usually reach, and the score is marked with ≈. A TV with a measurement is always picked ahead of one without.',
          'For monitors under Photo and video, a monitor whose maker does not publish the color gamut is scored on a guess from the panel type and is not picked.',
        ],
      },
      {
        heading: 'How TVs are picked',
        body: [
          'TVs are shown in three tiers, by what makes the picture. Best picture is OLED, whose pixels light themselves, and RGB Mini-LED, whose backlight mixes red, green and blue. The second tier is Mini-LED, which is what Neo QLED and similar names mean. The third tier is regular 4K with an ordinary LED backlight.',
          'Each tier shows up to two mainstream models: not the most expensive one, but the cheapest that scores within one point of the best of its kind, among the models a store sells today. The top tier shows one OLED and one RGB TV; the other two show two brands. The full list under the picks ranks every TV by score, flagships included.',
        ],
      },
      {
        heading: 'Monitor scores and picks',
        body: [
          'Sharpness depends on how far you sit: a 20/20 eye stops telling pixels apart at one arc-minute, which sets the pixel density you need at your distance. The other parts are motion (refresh rate), contrast (panel type), HDR (peak brightness), color (DCI-P3 coverage), connections (USB-C power and a built-in KVM) and screen space (resolution).',
          'For Work and coding, OLED monitors lose 0.7 points: a taskbar that never moves can burn in over years, and text shows slight color fringing.',
          'Monitors get three picks, all from the monitors a store sells today. Top pick is the highest score for your use within your budget. Best value is the cheapest monitor within one point of it. Spend less is the cheapest that still scores 6 or higher, shown when it costs at least 10% less than the value pick. Nothing under 6 is picked.',
        ],
        table: 'monitorWeights',
      },
      {
        heading: 'What the scores leave out',
        body: [
          'Published numbers do not capture everything. The scores do not measure how bright a TV stays across the whole screen, how well its coating handles reflections, viewing angles, or how accurate the colors are out of the box. Two TVs with the same score can still look different in your room, so read the notes on each model page before you buy.',
        ],
      },
    ],
  },
  privacy: {
    nav: 'Privacy',
    title: 'Privacy',
    description: 'What this site keeps in your browser, how analytics and advertising cookies work, and how to opt out.',
    lede: 'There are no accounts and no forms here. This is everything the site keeps or sends.',
    sections: [
      {
        heading: 'What stays in your browser',
        body: [
          'Your answers (viewing distance, units, TV stand width, what you watch, budget, brand, and the last size and model you looked at) are saved in your browser’s local storage so the next page remembers them. They are not sent to us as a profile. Clearing this site’s data in your browser removes them.',
        ],
      },
      {
        heading: 'Analytics',
        body: [
          'We use Google Analytics to count visits. It records which pages are viewed, roughly where a visit comes from (country and city, worked out from the IP address), and the kind of device and browser. It sets cookies to tell one visit from another.',
          'Page addresses can contain your answers, such as the distance or budget you chose, because that is how a link reproduces what you see. Google processes this data under its own privacy policy. You can stop it with Google’s opt-out browser add-on or by blocking cookies for this site.',
        ],
      },
      {
        heading: 'Advertising',
        body: [
          'Some pages show display ads served by Google AdSense. Third-party vendors, including Google, use cookies, web beacons and IP addresses to serve ads based on your prior visits to this website or other websites on the internet.',
          'Google’s use of advertising cookies enables it and its partners to serve personalized or non-personalized ads, measure ad performance and prevent invalid traffic. Where the law requires consent (such as in the EEA, the UK and Switzerland), you are asked for your choice before personalized advertising cookies are used.',
          'You can opt out of personalized advertising in Google Ads Settings, opt out of third-party vendor cookies for personalized advertising at aboutads.info, or read how Google uses information from sites that use its services:',
        ],
        links: [
          { label: 'Google Ads Settings', href: 'https://adssettings.google.com' },
          { label: 'How Google uses data from partner sites', href: 'https://policies.google.com/technologies/partner-sites' },
          { label: 'aboutads.info choices', href: 'https://www.aboutads.info/choices/' },
        ],
      },
      {
        heading: 'Hosting',
        body: [
          'The site is served by Vercel. Like any web host, it logs requests (IP address, time and the page asked for) to keep the service running and secure.',
        ],
      },
      {
        heading: 'Store links',
        body: [
          'Links to Amazon, Best Buy and other stores take you to their sites, which have their own privacy policies and cookies. Some are affiliate links, so the store can tell the visit came from here. We do not receive your name, address or payment details.',
        ],
      },
      {
        heading: 'What we do not collect',
        body: [
          'No names, no email addresses, no accounts. We do not collect or store personal profiles ourselves; cookie and device data used for analytics and advertising are processed by Google and its ad partners as described above.',
        ],
      },
      {
        heading: 'Who is responsible',
        body: [`This site is run by ${OPERATOR}, which is responsible for what is described on this page.${reach.en}`],
      },
    ],
  },
};

const zh: Record<InfoPage, InfoDoc> = {
  about: {
    nav: '关于',
    title: '关于 My Screen Size Calculator',
    description: '这个网站是做什么的、电视和显示器的价格从哪里来、推荐是怎么排的，以及它靠什么维持运转。',
    lede: '一个免费的工具：按你坐的位置算出电视或显示器该买多大，再告诉你这个尺寸里哪些型号值得买。',
    sections: [
      {
        heading: '它做什么',
        body: [
          '三步。先定尺寸：你说坐多远，网站按电影院设计座位用的视角算出屏幕大小。再选型号：这个尺寸里我们跟踪的每台电视或显示器，按你的用途排序。最后是付款前要核对的事：脚架放不放得上电视柜、挂墙需要什么、显示器支架撑不撑得住，以及各家商店今天的价格。',
          '不用注册，也没有账号。',
        ],
      },
      {
        heading: '价格从哪里来',
        body: [
          '我们每天检查 3 次 Amazon、Best Buy、厂商官网、Walmart 和 P.C. Richard。每家的价格都会列出来，页面上的大字价格是其中最低的。超过 3 天没有确认过的价格，不再当作今天的价格显示。某个型号还没找到商店价格时，页面显示的是首发价，并且会写明。',
          '价格是美元，对应在美国销售的型号。同一台电视在其他国家的型号名称和价格往往不同。',
        ],
      },
      {
        heading: '网站靠什么维持',
        body: [
          '部分商店链接是联盟链接。你通过它购买，商店可能付给我们佣金，你不用多付钱。指南和参考页面也可能展示由 Google AdSense 提供的展示广告。',
          '这两者都不影响排名。广告有明确标识，品牌和商店都不能花钱买推荐位，没有商店链接的型号和有三家链接的型号用同一套方法打分。',
        ],
      },
      {
        heading: '它不是什么',
        body: [
          '它不是评测实验室。分数来自公开规格和其他实验室公布的测量数据，具体见评分方法页。缺少测量数据的地方我们会写明，而不是默默猜一个数。',
        ],
      },
      {
        heading: '谁在运营',
        body: [`My Screen Size Calculator 由 ${OPERATOR} 运营。${reach.zh}`],
      },
    ],
  },
  methodology: {
    nav: '评分方法',
    title: '我们怎么评分、怎么挑',
    description: '电视尺寸怎么算、每项分数由什么决定、三台推荐背后的规则。',
    lede: '网站上的每个数字都来自这里写明的规则，没有一项是手工排的。',
    sections: [
      {
        heading: '电视尺寸',
        body: [
          '屏幕占你视野约 30°，是影视工程师协会（SMPTE）对日常观看的建议，我们叫它“合适”。约 36° 更接近影院座位，我们叫它“影院感”。我们按你的距离算出这两个对角线尺寸，再各自取到买得到的规格。',
        ],
      },
      {
        heading: '电视评分',
        body: [
          '每台电视有五个分项，各 0 到 10 分。对比度看面板类型，Mini-LED 还看背光分区数。亮度看实测的 HDR 峰值：600 尼特 5 分，1200 尼特 7.5 分，2400 尼特及以上 10 分。流畅度与游戏看刷新率和 HDMI 2.1 接口数。HDR 格式看是否支持杜比视界和 HDR10+。画面处理看产品定位。',
          '总分按你的用途给各分项加权：',
        ],
        table: 'tvWeights',
      },
      {
        heading: '缺少测量数据时',
        body: [
          '有些电视还没有公开的亮度实测。这时亮度按同类面板、同档机型通常能达到的下限来估，分数前标 ≈。推荐时，有实测的型号优先。',
          '显示器在“修图剪片”用途下，厂商没有公布色域的，色彩一项是按面板类型估的，不进推荐。',
        ],
      },
      {
        heading: '电视怎么推荐',
        body: [
          '电视按成像方式分三档。画质最好的一档是 OLED（像素自己发光）和 RGB Mini-LED（背光直接混出红绿蓝）。第二档是 Mini-LED，Neo QLED 这类名字说的就是它。第三档是普通 LED 背光的普通 4K。',
          '每档最多推荐两台主流款：不是最贵的那台，而是在商店今天有售的型号里，分数与同类最好的相差 1 分以内、价格最低的那台。第一档 OLED 和 RGB 各一台，另外两档各选两个品牌。推荐下面的完整列表按分数排列，旗舰机型也在里面。',
        ],
      },
      {
        heading: '显示器评分和推荐',
        body: [
          '清晰度取决于你坐多远：正常视力在 1 角分以内分辨不出相邻像素，由此算出你的距离需要的像素密度。其他分项是流畅度（刷新率）、对比度（面板类型）、HDR（峰值亮度）、色彩（DCI-P3 色域）、接口（USB-C 供电和内置 KVM）、桌面空间（分辨率）。',
          '在“办公和写代码”用途下，OLED 显示器扣 0.7 分：常年不动的任务栏可能烧屏，文字边缘有轻微彩边。',
          '显示器给三台推荐，都从商店今天有售的型号里选。“首选”是预算内按你的用途得分最高的一台。“最划算”是分数与它相差 1 分以内、价格最低的一台。“省钱之选”是仍然达到 6 分、价格最低的一台，并且要比“最划算”那台便宜至少 10% 才会出现。不到 6 分的不推荐。',
        ],
        table: 'monitorWeights',
      },
      {
        heading: '分数没有覆盖的地方',
        body: [
          '公开数据说明不了一切。分数没有衡量整屏持续亮度、屏幕涂层的抗反光能力、可视角度，也没有衡量出厂色准。分数相同的两台电视在你家里看起来仍可能不一样，买之前请看型号页上的说明。',
        ],
      },
    ],
  },
  privacy: {
    nav: '隐私',
    title: '隐私说明',
    description: '这个网站在你的浏览器里存了什么、访问统计与广告 Cookie 如何运作，以及如何选择退出。',
    lede: '这里没有账号，也没有表单。下面是网站保存或发送的全部内容。',
    sections: [
      {
        heading: '留在你浏览器里的内容',
        body: [
          '你的选择（观看距离、单位、电视柜宽度、用途、预算、品牌，以及最近看过的尺寸和型号）保存在浏览器的本地存储里，这样下一个页面能记住。它们不会作为个人档案发给我们。在浏览器里清除本站数据即可删除。',
        ],
      },
      {
        heading: '访问统计',
        body: [
          '我们用 Google Analytics 统计访问量。它记录被浏览的页面、访问大致来自哪里（根据 IP 地址推算的国家和城市），以及设备和浏览器类型，并用 Cookie 区分不同的访问。',
          '页面地址里可能带有你的选择，比如距离或预算，因为链接要靠它还原你看到的内容。这些数据由 Google 按其隐私政策处理。你可以安装 Google 提供的停用插件，或者屏蔽本站的 Cookie 来阻止统计。',
        ],
      },
      {
        heading: '广告',
        body: [
          '本站部分页面展示由 Google AdSense 提供的展示广告。包括 Google 在内的第三方供应商会使用 Cookie、网络信标（Web Beacons）和 IP 地址，根据你此前访问本站或其他网站的记录来投放广告。',
          'Google 使用广告 Cookie 使其自身及其合作伙伴能够展示个性化或非个性化广告、衡量广告效果并防范无效流量。在法律要求事先取得同意的地区（如欧洲经济区、英国和瑞士），网站会在使用个性化广告 Cookie 前先征询你的选择。',
          '你可以在 Google 广告设置中关闭个性化广告，在 aboutads.info 管理第三方供应商的个性化广告 Cookie，或了解 Google 如何使用来自合作网站的信息：',
        ],
        links: [
          { label: 'Google 广告设置', href: 'https://adssettings.google.com' },
          { label: 'Google 如何使用合作网站的信息', href: 'https://policies.google.com/technologies/partner-sites?hl=zh-CN' },
          { label: 'aboutads.info 选择退出', href: 'https://www.aboutads.info/choices/' },
        ],
      },
      {
        heading: '托管',
        body: ['网站由 Vercel 托管。和所有网站托管服务一样，它会记录请求（IP 地址、时间和请求的页面），用于保障服务运行和安全。'],
      },
      {
        heading: '商店链接',
        body: [
          '指向 Amazon、Best Buy 等商店的链接会带你去它们的网站，那里有它们自己的隐私政策和 Cookie。部分链接是联盟链接，商店因此知道这次访问来自本站。我们收不到你的姓名、地址或付款信息。',
        ],
      },
      {
        heading: '我们不收集的内容',
        body: [
          '不收集姓名，不收集邮箱，没有账号。我们自己不建立或保存任何个人档案；用于访问统计和广告投放的 Cookie 与设备信息均按上文所述由 Google 及其广告合作伙伴处理。',
        ],
      },
      {
        heading: '谁负责',
        body: [`本站由 ${OPERATOR} 运营，并对本页所述内容负责。${reach.zh}`],
      },
    ],
  },
};

export function infoDoc(page: InfoPage, lang: Lang): InfoDoc {
  return (lang === 'zh' ? zh : en)[page];
}
