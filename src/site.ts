/* Site-wide constants and the route table. Every route listed here is
 * prerendered into docs/<path>index.html by scripts/prerender.mjs, with the
 * title, description and structured data below. Copy rules for this site:
 * no em dashes, no buzzwords, numbers over adjectives; facts only from the
 * Fact Ledger (Structed: only the numbers already public on LinkedIn). */

export const SITE = {
  name: 'Prema Vision',
  legalName: 'Prema Vision LLC',
  url: 'https://premavision.net',
  email: 'denys@premavision.net',
  emailVictoria: 'victoria@premavision.net',
  phoneDisplay: '(407) 867-9870',
  phoneHref: 'tel:+14078679870',
  city: 'Palm Coast, Florida',
  linkedinDenys: 'https://www.linkedin.com/in/denyskorolkov/',
  linkedinVictoria: 'https://www.linkedin.com/in/victoriavon/',
  linkedinCompany: 'https://www.linkedin.com/company/premavision/',
  facebook: 'https://www.facebook.com/premavision',
  korolkov: 'https://korolkov.pro/',
  routineRun: 'https://routinerun.com/',
  structed: 'https://structed.ai/'
};

/* Google Apps Script web app behind every form on the site (src/google_script.js).
 * The script drops anything without formGuard, or with the `website` honeypot
 * filled, as spam with a fake success, so every form must send exactly this. */
export const FORM = {
  endpoint:
    'https://script.google.com/macros/s/AKfycbx7lwPV-HbYr85IoeI27e7DL0HOaOeGsRjr6Mp6CabxlUxGcOFO3QoeaaQFx5X7knoo/exec',
  guard: 'kp-guard-2026-08'
};

/* The Cloudflare Worker in worker/, which is what /richard/ posts to. GitHub Pages cannot run
 * code, and that page needs its request stored in D1 and two emails sent. On localhost it points
 * at `wrangler dev` instead, so the whole path can be tried without mailing anyone. */
export const RICHARD_API =
  typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)
    ? 'http://127.0.0.1:8791'
    : 'https://api.premavision.net';

export type RouteKind = 'main' | 'local' | 'note' | 'redirect' | 'richard';

export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  kind: RouteKind;
  /* for redirects: where the old URL now lives */
  to?: string;
  /* shown in the sitemap with this priority */
  priority?: number;
  /* a share image of this route's own, instead of the site's */
  image?: string;
  imageAlt?: string;
}

export const MAIN_ROUTES: RouteMeta[] = [
  {
    path: '/',
    kind: 'main',
    priority: 1,
    title: 'Prema Vision · AI systems built and taken to production',
    description:
      'Prema Vision builds AI systems for companies: AI in iPhone and Apple Watch apps, AI interviews your experts run, AI in operations, and care after launch.'
  },
  {
    path: '/mobile/',
    kind: 'main',
    priority: 0.9,
    title: 'Mobile apps with AI under the hood · Prema Vision',
    description:
      "Apple's on-device model, Siri and App Intents, Apple Watch apps and MCP connectors, or a new iPhone and Watch app from zero. Fixed price from $2,400."
  },
  {
    path: '/ai-interviews/',
    kind: 'main',
    priority: 0.9,
    title: 'AI interviews and expert systems · Prema Vision',
    description:
      'AI interviewers that ask what your experts would ask and record answers as structured requirements. Your experts edit and publish them without a developer.'
  },
  {
    path: '/ai-operations/',
    kind: 'main',
    priority: 0.9,
    title: 'AI process automation and agent audits · Prema Vision',
    description:
      'Map a process, let AI take the steps that repeat, connect it to your CRM, inbox and helpdesk, and audit the agents you already run. Fixed price from $2,400.'
  },
  {
    path: '/engineering/',
    kind: 'main',
    priority: 0.8,
    title: 'Engineering leadership and infrastructure · Prema Vision',
    description:
      'Architecture and code audits, technical and AI due diligence, a technical partner for founders, taking a product back from an agency, and infrastructure.'
  },
  {
    path: '/retainers/',
    kind: 'main',
    priority: 0.9,
    title: 'Retainers: AI oversight and care after launch · Prema Vision',
    description:
      'From day one: we monitor your AI and systems, alert you, and send weekly and monthly reports. AI oversight from $900 a month, add-ons and care plans.'
  },
  {
    path: '/ai-at-work/',
    kind: 'main',
    priority: 0.8,
    title: 'Claude at work: a 4-week cohort and setup · Prema Vision',
    description:
      'Set up Claude for your own work in a 4-week cohort, or have us set it up for one task in your account. Founding prices: from $100 an hour, cohort $390.'
  },
  {
    path: '/services/',
    kind: 'main',
    priority: 0.9,
    title: 'Services: mobile AI, interviews, operations · Prema Vision',
    description:
      'Four ways in: mobile apps with AI under the hood, AI interviews, AI in your operations, and engineering leadership. Fixed price, taken to production.'
  },
  {
    path: '/work/',
    kind: 'main',
    priority: 0.8,
    title: 'Work and proof: Routine Run and Structed · Prema Vision',
    description:
      'What Prema Vision sells was built first in our own products: Routine Run on iPhone and Apple Watch, with 60+ App Intents, and the Structed AI interview.'
  },
  {
    path: '/about/',
    kind: 'main',
    priority: 0.6,
    title: 'About Prema Vision · Denys Korolkov and Victoria Von',
    description:
      'Prema Vision LLC, Palm Coast, Florida. One accountable lead engineer, AI agents for the routine work, business development and design by Victoria Von.'
  },
  {
    path: '/notes/',
    kind: 'main',
    priority: 0.7,
    title: 'Notes on mobile AI and AI interviews · Prema Vision',
    description:
      "Field notes from building Routine Run and the Structed AI interview: Apple's on-device model, MCP, evals, and what an AI interview needs to stop losing facts."
  },
  {
    path: '/how-we-work/',
    kind: 'main',
    priority: 0.6,
    title: 'How we work: proposal, contract, payment · Prema Vision',
    description:
      'From the first call to a signed handover: a written proposal in two business days, a fixed price, 50% to start, weekly builds, and you own everything once paid.'
  },
  {
    path: '/privacy/',
    kind: 'main',
    priority: 0.3,
    title: 'Privacy · Prema Vision',
    description: 'What premavision.net collects and what it does not: no accounts, no cookies, no tracking. What you send us, we keep only to reply.'
  },
  {
    path: '/contact/',
    kind: 'main',
    priority: 0.8,
    title: 'Start a project · Prema Vision',
    description:
      'Tell us which process lives in one head, or which AI feature your app is missing. Denys reads every message and replies within one business day.'
  },
  /* The link page in Richard's Instagram bio. Its own theme and its own share image, no site
   * header or footer: somebody arriving from a phone gets four buttons and nothing else. */
  {
    path: '/richard/',
    kind: 'richard',
    priority: 0.4,
    image: '/og/richard.jpg',
    imageAlt: 'Richard the Yorkie in a red bow tie. Tiny boss. Big heart.',
    title: 'Richard the Yorkie · Tiny boss. Big heart.',
    description:
      'Ask Richard for a blessing, work with him, or watch him. A real Yorkie in Palm Coast, Florida, with an AI-enhanced comedy persona.'
  }
];

export const LOCAL_ROUTES: RouteMeta[] = [
  {
    path: '/local/',
    kind: 'local',
    priority: 0.6,
    title: 'For local businesses around Palm Coast · Prema Vision',
    description:
      "App Clips at your door, phone-first websites and missed-call text-back for businesses in Flagler, Volusia and St. Johns counties. A local person to call."
  },
  {
    path: '/local/app-clips/',
    kind: 'local',
    priority: 0.6,
    title: 'App Clips for local businesses · Palm Coast, FL',
    description:
      'A QR code or NFC tag at your door opens the steps on a visitor\'s iPhone, nothing to install. Free setup with any service, and a free 90-day pilot.'
  },
  {
    path: '/local/apps/',
    kind: 'local',
    priority: 0.6,
    title: 'Wallet loyalty cards and iPhone apps · Palm Coast, FL',
    description:
      'A loyalty card in Apple Wallet from $1,500, or an iPhone app for booking and reordering from $7,500, for businesses in Flagler, Volusia and St. Johns.'
  },
  {
    path: '/local/check/',
    kind: 'local',
    priority: 0.5,
    title: 'Website check for local businesses · Palm Coast, FL',
    description:
      'A check of what is actually broken on your website, on a phone, the way your customers see it. $250, credited against any work.'
  },
  {
    path: '/local/websites/',
    kind: 'local',
    priority: 0.5,
    title: 'Small business websites · Palm Coast, FL',
    description:
      'Websites that load fast, read well on a phone and put your number one tap away. $3,000 to $4,500 fixed, and you own everything.'
  },
  {
    path: '/local/automation/',
    kind: 'local',
    priority: 0.5,
    title: 'Missed-call text-back for contractors · Palm Coast, FL',
    description:
      'Software that answers when you cannot, texts the caller back in seconds and puts the job in your calendar. Setup $997, month to month.'
  },
  {
    path: '/local/home-help/',
    kind: 'local',
    priority: 0.6,
    title: 'In-home tech help in Palm Coast, FL · Prema Vision',
    description:
      'Help at your home with phones, computers, Wi-Fi, printers and TVs in Palm Coast, Flagler Beach, Bunnell and Ormond Beach. $60 for the first hour.'
  }
];

/* Old URLs that may be indexed or linked. Each gets a tiny page with a
 * canonical link and an instant redirect. */
export const REDIRECTS: RouteMeta[] = [
  { path: '/cases/', kind: 'redirect', to: '/work/', title: 'Moved', description: '' },
  { path: '/check/', kind: 'redirect', to: '/local/check/', title: 'Moved', description: '' },
  { path: '/websites/', kind: 'redirect', to: '/local/websites/', title: 'Moved', description: '' },
  { path: '/automation/', kind: 'redirect', to: '/local/automation/', title: 'Moved', description: '' }
];

export const NAV = [
  { label: 'Services', path: '/services/' },
  { label: 'Mobile + AI', path: '/mobile/' },
  { label: 'AI interviews', path: '/ai-interviews/' },
  { label: 'Claude at work', path: '/ai-at-work/' },
  { label: 'Learn', path: 'https://learn.premavision.net/' },
  { label: 'Work', path: '/work/' },
  { label: 'Notes', path: '/notes/' },
  { label: 'About', path: '/about/' }
];

export const normalizePath = (p: string) => {
  let path = p.split(/[?#]/)[0] || '/';
  if (!path.startsWith('/')) path = '/' + path;
  if (!path.endsWith('/')) path += '/';
  return path.replace(/\/+/g, '/');
};
