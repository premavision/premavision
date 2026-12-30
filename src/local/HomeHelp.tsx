import React, { useState } from 'react';
import { Link } from '../router';
import { FORM, SITE } from '../site';

/* /local/home-help/: help with phones, computers, Wi-Fi and TVs at a person's
 * home. The page the Google Maps profile links to, so it is written for
 * somebody at home, often over 65, and not for a business. It has its own
 * header, footer and form: the other local pages sell App Clips and websites
 * and ask for a website address, which nobody here has. Calling comes first.
 *
 * Say only what is true today: no past customers, licence or insurance is
 * claimed, and what is not done is said out loud. */

const NAVY = '#0A1640';
const FIRST_HOUR = '$60';
const QUARTER = '$20';
const SMS = SITE.phoneHref.replace('tel:', 'sms:');

const SERVICES = [
  ['Phones and tablets', 'Set up a new one, move your photos and contacts, make the text bigger, get email and video calls working.'],
  ['Computers', 'Set up a new Mac or PC, connect your email, clear out what slows it down, bring your files over from the old one.'],
  ['Wi-Fi and printers', 'Find out why the Wi-Fi drops, connect the printer, get every device in the house online.'],
  ['TV and streaming', 'Connect a smart TV or streaming stick, sign in to the services you pay for, get down to one remote where the TV allows it.'],
  ['Smart home', 'Set up smart lights, plugs, speakers, thermostats and cameras, and show you how to use them.'],
  ['Scam and pop-up checkup', 'Go through a phone or computer after a strange call, a pop-up or an app you did not install, and turn on the protection it already has.'],
  ['Small offices', 'The same help for a small office: computers, printers, Wi-Fi and email.']
];

const FAQ = [
  ['Can I book this for my mother or father?', 'Yes. Call or text me, tell me what is going on, and I will agree on a time with them or with you. You are welcome to be there or on the phone.'],
  ['Do I need to tell you my passwords?', 'No. When a password is needed, you type it yourself. I will not ask you to say it, write it down for me or send it.'],
  ['What if it cannot be fixed?', 'I will tell you as soon as I can see that, explain why, and say who to call instead. If I can tell on the phone that a visit will not help, I will say so before you book.'],
  ['What languages do you speak?', 'English and Russian. Говорю по-русски.']
];

const input =
  'mt-2 w-full rounded-xl border-2 border-slate-500 bg-white px-4 py-3 text-lg text-slate-900 focus:border-[#0B6FA4] focus:outline-none focus:ring-4 focus:ring-sky-200';

function CallButtons() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <a
        href={SITE.phoneHref}
        className="rounded-xl bg-[#FFC81E] px-6 py-4 text-center text-xl font-bold text-[#0A1640] hover:bg-[#ffd54f] focus:outline-none focus:ring-4 focus:ring-sky-600"
      >
        Call {SITE.phoneDisplay}
      </a>
      <a
        href={SMS}
        className="rounded-xl border-2 bg-white px-6 py-4 text-center text-xl font-semibold text-slate-900 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-sky-600"
        style={{ borderColor: NAVY }}
      >
        Send a text
      </a>
    </div>
  );
}

function Section({ title, tone = 'white', children }: { title: string; tone?: 'white' | 'grey'; children: React.ReactNode }) {
  return (
    <section className={`${tone === 'grey' ? 'bg-[#F5F7FB]' : 'bg-white'} px-5 py-12 sm:py-16`}>
      <div className="mx-auto max-w-4xl">
        <h2 className="mb-6 font-bold text-slate-900">{title}</h2>
        <div className="local-copy space-y-4 text-xl leading-relaxed text-slate-800">{children}</div>
      </div>
    </section>
  );
}

function AskForm() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [trap, setTrap] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    try {
      const res = await fetch(FORM.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          name,
          email, // the script behind the form refuses a message without one
          projectType: 'local: home help',
          projectBrief: `Phone: ${phone || 'not given'}\n\n${note}`,
          website: trap, // honeypot: empty for people
          formGuard: FORM.guard
        })
      });
      const data = await res.json();
      setState(data && data.success ? 'sent' : 'error');
    } catch {
      setState('error');
    }
  }

  if (state === 'sent') {
    return (
      <p role="status" className="rounded-xl border-2 border-green-700 bg-green-50 p-6 text-xl text-green-900">
        <strong>Got it.</strong> I will reply within one business day. If it cannot wait, call {SITE.phoneDisplay}.
      </p>
    );
  }

  const label = 'block text-lg font-semibold text-slate-900';
  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-2xl bg-white p-6 ring-1 ring-slate-300 sm:p-8">
      <div>
        <label htmlFor="hh-name" className={label}>
          Your name
        </label>
        <input id="hh-name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="hh-email" className={label}>
            Email
          </label>
          <input id="hh-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="hh-phone" className={label}>
            Phone <span className="font-normal text-slate-700">(optional)</span>
          </label>
          <input id="hh-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={input} />
        </div>
      </div>
      <div>
        <label htmlFor="hh-note" className={label}>
          What is going on?
        </label>
        <p id="hh-note-help" className="mt-1 text-lg text-slate-700">
          Your own words are fine. Please leave out passwords and card numbers.
        </p>
        <textarea id="hh-note" required rows={4} aria-describedby="hh-note-help" value={note} onChange={(e) => setNote(e.target.value)} className={input} />
      </div>
      <div aria-hidden="true" className="absolute left-[-9999px] h-px w-px overflow-hidden">
        <label htmlFor="hh-website">Website</label>
        <input id="hh-website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
      </div>
      <button
        type="submit"
        disabled={state === 'sending'}
        className="w-full rounded-xl px-6 py-4 text-xl font-bold text-white focus:outline-none focus:ring-4 focus:ring-sky-600 disabled:opacity-60 sm:w-auto"
        style={{ background: NAVY }}
      >
        {state === 'sending' ? 'Sending…' : 'Send'}
      </button>
      {state === 'error' ? (
        <p role="alert" className="text-lg font-semibold text-red-800">
          That did not go through. Please call {SITE.phoneDisplay} or email {SITE.email}.
        </p>
      ) : null}
    </form>
  );
}

export function LocalHomeHelp() {
  return (
    <div className="local min-h-screen font-sans">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 md:py-4">
          <div className="flex items-center gap-3">
            <img src="/logo-64.webp" alt="" width={40} height={40} className="h-10 w-10" />
            <p>
              <span className="block text-lg font-bold leading-tight text-slate-900">Prema Vision</span>
              <span className="block text-base text-slate-700">Palm Coast, Florida</span>
            </p>
          </div>
          <a
            href={SITE.phoneHref}
            aria-label={`Call ${SITE.phoneDisplay}`}
            className="rounded-xl px-5 py-3 text-lg font-semibold text-white focus:outline-none focus:ring-4 focus:ring-sky-600"
            style={{ background: NAVY }}
          >
            Call<span className="hidden sm:inline"> {SITE.phoneDisplay}</span>
          </a>
        </div>
      </header>

      <main id="main">
        <section className="bg-gradient-to-b from-[#E6F4FC] to-[#F5F7FB] px-5 py-12 sm:py-16">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <h1 className="font-bold text-slate-900">Help with your phone, computer, Wi-Fi and TV, at your home</h1>
              <div className="mb-8 mt-6 space-y-4 text-xl leading-relaxed text-slate-800">
                <p>
                  I'm Denys. I live in Palm Coast and I come to you. I set it up or sort it out, show you how it works
                  at your pace, and leave the steps written down.
                </p>
                <p>
                  <strong>
                    {FIRST_HOUR} for the first hour, then {QUARTER} for every 15 minutes.
                  </strong>{' '}
                  Palm Coast, Flagler Beach, Bunnell and Ormond Beach.
                </p>
              </div>
              <CallButtons />
            </div>
            <figure className="mx-auto w-full max-w-xs overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
              <img
                src="/img/denys-korolkov.webp"
                alt="Denys Korolkov"
                width={768}
                height={960}
                className="aspect-square w-full object-cover object-top"
              />
              <figcaption className="p-5 text-lg text-slate-800">
                <strong className="text-slate-900">Denys Korolkov</strong>, software engineer, 18+ years. I'm the person
                who answers and the person who comes.
              </figcaption>
            </figure>
          </div>
        </section>

        <Section title="What I help with">
          <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {SERVICES.map(([name, body]) => (
              <div key={name}>
                <dt className="font-bold text-slate-900">{name}</dt>
                <dd className="mt-1 text-lg">{body}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="How a visit goes" tone="grey">
          <ol className="list-decimal space-y-3 pl-7">
            <li>You call or text and tell me what is wrong. I say whether a visit makes sense, and we pick a time.</li>
            <li>I come to your home. You see everything I do, and you type your own passwords.</li>
            <li>Before I leave, you try it yourself, and the steps stay with you on paper.</li>
          </ol>
        </Section>

        <Section title="What it costs">
          <p>
            <strong>
              {FIRST_HOUR} for the first hour at your home, then {QUARTER} for every 15 minutes.
            </strong>{' '}
            I tell you before the first hour runs out if it will take longer, and you decide whether to go on.
          </p>
          <p>
            If you need to buy something, such as a cable or a router, you buy it yourself. I can tell you which one. I
            do not sell equipment or subscriptions.
          </p>
        </Section>

        <Section title="What I do not do" tone="grey">
          <p>
            I do not open or repair broken devices, recover data from dead drives, run cable inside walls, mount TVs, or
            install cameras and alarms. If you need one of those, I will say so on the phone.
          </p>
        </Section>

        <Section title="A warning on your screen right now?">
          <p>
            If it tells you to call a phone number, <strong>do not call it</strong>. Do not let anyone connect to your
            computer, and do not pay with gift cards. Turn the computer off.
          </p>
          <p>
            If you already paid, or gave someone your card or bank details, call your bank first, on the number printed on
            your card. The computer can wait until after that.
          </p>
        </Section>

        <Section title="Before you book" tone="grey">
          <dl className="space-y-7">
            {FAQ.map(([q, a]) => (
              <div key={q}>
                <dt className="font-bold text-slate-900">{q}</dt>
                <dd className="mt-1">{a}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <section id="start" className="bg-[#E6F4FC] px-5 py-12 sm:py-16">
          <div className="mx-auto max-w-3xl">
            <h2 className="font-bold text-slate-900">Tell me what is going on</h2>
            <p className="mb-6 mt-4 text-xl text-slate-800">Calling is quickest. If you would rather write, use the form below.</p>
            <CallButtons />
            <div className="mt-8">
              <AskForm />
            </div>
          </div>
        </section>
      </main>

      <footer style={{ background: NAVY }} className="px-5 py-10 text-lg text-slate-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:justify-between">
          <p>
            Prema Vision LLC, Palm Coast, Florida
            <br />
            <a href={SITE.phoneHref} className="font-semibold text-white underline underline-offset-4">
              {SITE.phoneDisplay}
            </a>
            <br />
            <a href={`mailto:${SITE.email}`} className="font-semibold text-white underline underline-offset-4">
              {SITE.email}
            </a>
          </p>
          <p className="flex flex-col gap-2">
            <Link to="/local/" className="underline underline-offset-4 hover:text-white">
              For local businesses
            </Link>
            <Link to="/privacy/" className="underline underline-offset-4 hover:text-white">
              Privacy
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
