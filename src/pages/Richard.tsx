import { useEffect, useRef, useState } from 'react';
import { RICHARD_API, SITE } from '../site';

/* premavision.net/richard/: the link page in Richard's Instagram bio.
 *
 * Standalone on purpose. No site header, no site footer, no navigation: somebody arriving from a
 * phone gets a photo, four buttons and a form, and the whole thing is one prerendered HTML file
 * with the stylesheet inlined, so there is nothing to wait for. Not Linktree, because the link in
 * the bio of a brand account should sit on the brand's own domain and its own analytics.
 *
 * Light and warm, unlike the dark main site and the plain /local/ pages: this is a dog, not a
 * consulting firm. Still Prema Vision's palette, with the red of the bow tie as the one accent.
 *
 * The form and the click counts go to the Worker in worker/ (see its README). Nothing here asks
 * for payment details, by design.
 */

/* ------------------------------------------------------------------ */
/* Placeholders. Each one is a single value here and nothing else in    */
/* the file depends on its shape, so filling them in is a one-line      */
/* change. Everything below renders a visible gap until they are set.   */
/* ------------------------------------------------------------------ */

/* The frame of Richard in the red bow tie, once Victoria sends it. Put it in
 * public/img/ as richard.webp (and richard-960.webp for the phone), then set this to
 * '/img/richard'. Until then the hero draws a placeholder instead of a broken image. */
const PHOTO: string | null = null;

/* Victoria Von's Facebook profile, where Richard's cozy corner lives. */
const FACEBOOK: string | null = null;

const INSTAGRAM = 'https://www.instagram.com/korolrich1/';

/* Audience numbers for the brand section. Left as dashes until there are real ones:
 * a made-up follower count is the one thing a brand page cannot recover from. */
const AUDIENCE: { followers: string | null; reach: string | null; engagement: string | null } = {
  followers: null,
  reach: null,
  engagement: null
};

const RATES = [
  { price: '$350', name: 'One post', body: 'Richard with your product, shot and written for his audience. One round of changes.' },
  { price: '$900', name: 'Three posts', body: 'Three posts over a month, planned together, so the story builds instead of landing once.' }
];

const BOW = '#D7263D';

/* ------------------------------------------------------------------ */
/* Counting clicks. Cloudflare Web Analytics counts the page view for   */
/* the whole site but has no custom events, so each button is counted   */
/* in the Worker. sendBeacon does not hold up the link it is attached   */
/* to, and a blocked beacon never breaks navigation.                    */
/* ------------------------------------------------------------------ */

type Target = 'page' | 'blessing' | 'work' | 'facebook' | 'instagram' | 'request-sent';

interface Utm {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referrer?: string;
}

function readUtm(): Utm {
  if (typeof window === 'undefined') return {};
  const q = new URLSearchParams(window.location.search);
  const pick = (k: string) => q.get(k)?.slice(0, 60) || undefined;
  return {
    utmSource: pick('utm_source'),
    utmMedium: pick('utm_medium'),
    utmCampaign: pick('utm_campaign'),
    referrer: document.referrer ? document.referrer.slice(0, 300) : undefined
  };
}

function send(name: 'view' | 'click', target: Target, utm: Utm) {
  if (typeof navigator === 'undefined') return;
  const body = JSON.stringify({ name, target, page: '/richard/', ...utm });
  try {
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    if (!navigator.sendBeacon(`${RICHARD_API}/e`, blob)) throw new Error('beacon refused');
  } catch {
    fetch(`${RICHARD_API}/e`, { method: 'POST', body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, keepalive: true }).catch(() => {});
  }
}

/* ------------------------------------------------------------------ */
/* Pieces                                                               */
/* ------------------------------------------------------------------ */

function Paw({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" fill="currentColor">
      <ellipse cx="24" cy="31" rx="12" ry="10" />
      <ellipse cx="11" cy="18" rx="5" ry="6.5" />
      <ellipse cx="19.5" cy="12" rx="5" ry="7" />
      <ellipse cx="28.5" cy="12" rx="5" ry="7" />
      <ellipse cx="37" cy="18" rx="5" ry="6.5" />
    </svg>
  );
}

function Hero() {
  return (
    <figure className="mx-auto w-40 sm:w-48">
      <div className="relative overflow-hidden rounded-full border-4 border-white bg-[#FFF1D6] shadow-[0_18px_40px_-18px_rgba(10,22,64,0.45)]">
        {PHOTO ? (
          <img
            src={`${PHOTO}.webp`}
            srcSet={`${PHOTO}-960.webp 960w, ${PHOTO}.webp 1920w`}
            sizes="192px"
            alt="Richard the Yorkie in a red bow tie"
            width={192}
            height={192}
            className="aspect-square w-full object-cover"
            fetchPriority="high"
          />
        ) : (
          <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 text-[#0A1640]/35">
            <Paw className="h-14 w-14" />
            <span className="px-4 text-center text-[11px] font-semibold uppercase tracking-[0.14em]">Photo coming</span>
          </div>
        )}
      </div>
      {/* the bow tie, drawn until the photo with the real one arrives */}
      <svg viewBox="0 0 64 28" className="mx-auto -mt-4 h-7 w-16 drop-shadow" aria-hidden="true">
        <path d="M30 14 4 3v22L30 14Z" fill={BOW} />
        <path d="M34 14 60 3v22L34 14Z" fill={BOW} />
        <rect x="27" y="8" width="10" height="12" rx="3" fill="#A81B2E" />
      </svg>
    </figure>
  );
}

function Button({
  children,
  note,
  href,
  target,
  utm,
  external,
  disabled
}: {
  children: React.ReactNode;
  note: string;
  href: string;
  target: Target;
  utm: React.MutableRefObject<Utm>;
  external?: boolean;
  disabled?: boolean;
}) {
  const shared =
    'group flex w-full items-center gap-4 rounded-2xl border-2 border-[#0A1640]/10 bg-white px-5 py-4 text-left shadow-[0_6px_18px_-10px_rgba(10,22,64,0.5)] transition hover:border-[#0A1640]/25 hover:shadow-[0_10px_24px_-10px_rgba(10,22,64,0.55)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC81E]';

  const inner = (
    <>
      <span aria-hidden="true" className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-[#FFF1D6] text-[#0A1640]">
        <Paw className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-bold leading-tight text-[#0A1640]">{children}</span>
        <span className="mt-0.5 block text-[14px] leading-snug text-slate-600">{note}</span>
      </span>
      <span aria-hidden="true" className="flex-shrink-0 text-[#0A1640]/40 transition group-hover:translate-x-0.5 group-hover:text-[#0A1640]">
        →
      </span>
    </>
  );

  if (disabled) {
    return (
      <div className={`${shared} cursor-not-allowed opacity-60`} aria-disabled="true">
        {inner}
      </div>
    );
  }

  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      onClick={() => send('click', target, utm.current)}
      className={shared}
    >
      {inner}
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* The blessing form. No price, no payment: it asks what Richard should */
/* say and when it is needed, and Victoria writes back about the rest.  */
/* ------------------------------------------------------------------ */

function BlessingForm({ utm }: { utm: React.MutableRefObject<Utm> }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error' | 'too_many'>('idle');
  const [values, setValues] = useState({
    name: '',
    email: '',
    recipient: '',
    occasion: '',
    wish: '',
    neededBy: '',
    mayPublish: 'yes',
    website: ''
  });
  /* How long the form was on screen. Under three seconds is a bot, and the Worker drops it. */
  const shown = useRef(0);
  useEffect(() => {
    shown.current = Date.now();
  }, []);

  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    try {
      const res = await fetch(`${RICHARD_API}/blessing`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          ...values,
          mayPublish: values.mayPublish === 'yes',
          elapsed: shown.current ? Date.now() - shown.current : 0,
          ...utm.current
        })
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (data?.success) {
        setState('sent');
        send('click', 'request-sent', utm.current);
      } else setState(data?.error === 'too_many' ? 'too_many' : 'error');
    } catch {
      setState('error');
    }
  }

  if (state === 'sent') {
    return (
      <div role="status" className="rounded-2xl border-2 border-[#0A1640]/10 bg-white p-6 text-center">
        <Paw className="mx-auto h-10 w-10 text-[#FFC81E]" />
        <h3 className="mt-3 text-xl font-bold text-[#0A1640]">Richard has it.</h3>
        <p className="mt-2 text-[16px] leading-7 text-slate-700">
          Check your email for the copy we just sent. Victoria reads every request and writes back, usually within two
          business days, to sort out the date and the details. Nothing was charged.
        </p>
      </div>
    );
  }

  const field =
    'mt-1.5 block w-full rounded-xl border-2 border-[#0A1640]/15 bg-white px-4 py-3 text-[16px] text-[#0A1640] placeholder:text-slate-400 focus:border-[#00A8F0] focus:outline-none focus:ring-4 focus:ring-[#00A8F0]/20';
  const label = 'block text-[14px] font-semibold text-[#0A1640]';

  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border-2 border-[#0A1640]/10 bg-white p-5 sm:p-7">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="rb-name" className={label}>
            Your name
          </label>
          <input id="rb-name" required autoComplete="name" value={values.name} onChange={set('name')} className={field} />
        </div>
        <div>
          <label htmlFor="rb-email" className={label}>
            Your email
          </label>
          <input id="rb-email" type="email" required autoComplete="email" value={values.email} onChange={set('email')} className={field} />
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="rb-recipient" className={label}>
            Who is the blessing for?
          </label>
          <input id="rb-recipient" required value={values.recipient} onChange={set('recipient')} placeholder="A name, and who they are to you" className={field} />
        </div>
        <div>
          <label htmlFor="rb-occasion" className={label}>
            What is the occasion?
          </label>
          <input id="rb-occasion" required value={values.occasion} onChange={set('occasion')} placeholder="Birthday, a new job, a hard week" className={field} />
        </div>
      </div>
      <div>
        <label htmlFor="rb-wish" className={label}>
          What should Richard say?
        </label>
        <p id="rb-wish-help" className="mt-1 text-[13px] leading-5 text-slate-600">
          In your own words. One detail only you two would know is worth more than a paragraph of nice ones.
        </p>
        <textarea id="rb-wish" required rows={5} aria-describedby="rb-wish-help" value={values.wish} onChange={set('wish')} className={field} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="rb-date" className={label}>
            Needed by <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input id="rb-date" type="date" value={values.neededBy} onChange={set('neededBy')} className={field} />
        </div>
        <div>
          <label htmlFor="rb-publish" className={label}>
            May we publish a short clip?
          </label>
          <select id="rb-publish" value={values.mayPublish} onChange={set('mayPublish')} className={field}>
            <option value="yes">Yes, a short clip is fine</option>
            <option value="no">No, keep it private</option>
          </select>
        </div>
      </div>
      {/* honeypot: hidden from people and screen readers, bots fill it */}
      <div aria-hidden="true" className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="rb-website">Website</label>
        <input id="rb-website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} />
      </div>
      {state === 'error' && (
        <p role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-[15px] text-red-800">
          That didn't go through. Please write to{' '}
          <a href={`mailto:${SITE.emailVictoria}`} className="font-semibold underline">
            {SITE.emailVictoria}
          </a>{' '}
          instead, and sorry for the trouble.
        </p>
      )}
      {state === 'too_many' && (
        <p role="alert" className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-[15px] text-amber-900">
          That is a lot of requests from one place in one hour. Try again later, or write to {SITE.emailVictoria}.
        </p>
      )}
      <button
        type="submit"
        disabled={state === 'sending'}
        className="w-full rounded-full bg-[#FFC81E] px-6 py-3.5 text-[17px] font-bold text-[#0A1640] transition hover:bg-[#ffd54f] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0A1640]/30 disabled:opacity-60"
      >
        {state === 'sending' ? 'Sending…' : 'Ask Richard'}
      </button>
      <p className="text-center text-[13px] leading-5 text-slate-600">
        No card, no payment, nothing to pay here. Victoria replies with the details.
      </p>
    </form>
  );
}

/* ------------------------------------------------------------------ */

function Stat({ value, label }: { value: string | null; label: string }) {
  return (
    <div className="rounded-xl bg-[#FFF8EA] px-4 py-3">
      <div className="text-2xl font-bold leading-none text-[#0A1640]">{value ?? '—'}</div>
      <div className="mt-1.5 text-[13px] leading-snug text-slate-600">{label}</div>
    </div>
  );
}

export default function Richard() {
  const utm = useRef<Utm>({});
  useEffect(() => {
    utm.current = readUtm();
    send('view', 'page', utm.current);
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFBF2] px-5 py-10 sm:py-14">
      <div className="mx-auto w-full max-w-xl">
        <header className="text-center">
          <Hero />
          <h1 className="mt-5 text-[2rem] font-bold leading-[1.1] text-[#0A1640] sm:text-[2.4rem]">Richard the Yorkie</h1>
          <p className="mt-2 text-[19px] font-semibold" style={{ color: BOW }}>
            Tiny boss. Big heart.
          </p>
          <p className="mt-4 text-[16px] leading-7 text-slate-700">
            Seven pounds of opinions, based in Palm Coast, Florida. He blesses birthdays, inspects products, and naps
            through most meetings.
          </p>
        </header>

        <nav aria-label="Richard's links" className="mt-8 space-y-3">
          <Button href="#blessing" target="blessing" utm={utm} note="A video toast from Richard, for someone who needs one">
            Request a blessing from Richard
          </Button>
          <Button
            href={`mailto:${SITE.emailVictoria}?subject=${encodeURIComponent('Working with Richard')}`}
            target="work"
            utm={utm}
            note={`Brands and partnerships. Writes to ${SITE.emailVictoria}`}
          >
            Work with Richard
          </Button>
          <Button
            href={FACEBOOK ?? '#'}
            target="facebook"
            utm={utm}
            external
            disabled={!FACEBOOK}
            note={FACEBOOK ? 'The long stories, on Facebook' : 'Link coming: Victoria Von on Facebook'}
          >
            Richard's cozy corner
          </Button>
          <Button href={INSTAGRAM} target="instagram" utm={utm} external note="@korolrich1 on Instagram, where he mostly lives">
            Watch Richard
          </Button>
        </nav>

        <section id="blessing" className="mt-12 scroll-mt-6">
          <h2 className="text-[1.6rem] font-bold leading-tight text-[#0A1640]">Ask Richard for a blessing</h2>
          <p className="mt-2 text-[16px] leading-7 text-slate-700">
            Tell him who it is for and what matters about them. He records a short video toast in his own voice, which is
            to say in a voice Victoria writes and he approves with his eyes.
          </p>
          <div className="mt-5">
            <BlessingForm utm={utm} />
          </div>
        </section>

        <section className="mt-12 rounded-2xl border-2 border-[#0A1640]/10 bg-white p-5 sm:p-7">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">For brands</p>
          <h2 className="mt-2 text-[1.6rem] font-bold leading-tight text-[#0A1640]">Richard works with people he likes</h2>
          <p className="mt-2 text-[16px] leading-7 text-slate-700">
            Pets, food, small local businesses and anything a small dog can honestly stand next to. He does not pretend to
            like something he has never sniffed.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <Stat value={AUDIENCE.followers} label="Followers on Instagram" />
            <Stat value={AUDIENCE.reach} label="Reach in the last 30 days" />
            <Stat value={AUDIENCE.engagement} label="Engagement rate" />
          </div>
          {!AUDIENCE.followers && (
            <p className="mt-2 text-[13px] leading-5 text-slate-500">Current numbers on request, straight from the account.</p>
          )}

          <ul className="mt-6 space-y-3">
            {RATES.map((r) => (
              <li key={r.name} className="flex gap-4 rounded-xl bg-[#FFF8EA] p-4">
                <span className="text-xl font-bold leading-tight text-[#0A1640]">{r.price}</span>
                <span className="min-w-0">
                  <span className="block font-bold text-[#0A1640]">{r.name}</span>
                  <span className="mt-0.5 block text-[15px] leading-6 text-slate-700">{r.body}</span>
                </span>
              </li>
            ))}
          </ul>

          <a
            href={`mailto:${SITE.emailVictoria}?subject=${encodeURIComponent('Working with Richard')}`}
            onClick={() => send('click', 'work', utm.current)}
            className="mt-6 inline-block rounded-full border-2 border-[#0A1640] px-6 py-3 text-[16px] font-bold text-[#0A1640] transition hover:bg-[#0A1640] hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC81E]"
          >
            Write to {SITE.emailVictoria}
          </a>
        </section>

        <footer className="mt-10 border-t-2 border-[#0A1640]/10 pt-6 text-center">
          <p className="text-[15px] font-semibold text-[#0A1640]">Real dog. AI-enhanced comedy persona.</p>
          <p className="mt-3 text-[14px] leading-6 text-slate-600">
            Richard is represented by{' '}
            <a href={SITE.url} className="font-semibold text-[#0A1640] underline underline-offset-2">
              Prema Vision
            </a>{' '}
            in {SITE.city}.{' '}
            <a href="/privacy/" className="underline underline-offset-2 hover:text-[#0A1640]">
              Privacy
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
