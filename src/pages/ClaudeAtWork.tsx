import { ArrowLink, ButtonLink, Faq, PackageCard, Section, type Package, type QA } from '../components';
import { PageHero } from './shared';

/* DRAFT (14.12.2026): not in NAV and not linked from other pages yet.
 * Prices: English ladder step 1 from runlab docs/07-pricing.md (founding prices, raised by proof, not by date).
 * Team-wide setup stays on /ai-operations/ ("Your team's AI, set up properly"). */

const LEARN_URL = 'https://learn.premavision.net/';

const SIGNS = [
  ['You pay for Claude and use it like search', 'One question, one answer, start again tomorrow. Nothing it learned about your work is still there next week.'],
  ['The same task, explained every time', 'Your templates, tone and checks live in your head, so every chat starts from a blank prompt.'],
  ['It cannot reach your tools', 'Email, calendar, documents and CRM stay on the other side of copy and paste.'],
  ['You tried an automation once', 'It worked on the demo and broke on the first real exception. Since then you do it by hand.']
];

export const CLAUDE_PACKAGES: Package[] = [
  {
    name: 'Cohort: your first pipeline',
    time: '4 weeks, up to 10 people',
    price: '$390, founding cohort; $790 after',
    highlight: true,
    body: 'You bring one real task from your work and take it from a first run to a routine that runs on its own. Step-by-step lessons, a group call every week, a chat for questions every day, and a personal review of your pipeline.',
    includes: ['Projects, skills and connectors set up in your own account', 'You keep everything when the cohort ends']
  },
  {
    name: 'Done for you',
    time: '1 to 2 weeks',
    price: 'from $900, founding; $1,500 after',
    body: 'A 20-minute diagnosis, then we set Claude up for one task of yours: a project with your instructions, skills, and connectors to your mail, documents or CRM. Three calls so you can change it yourself.',
    includes: ['Built in your account, not ours', 'Written notes on what was set up and why']
  },
  {
    name: 'Ongoing support',
    time: 'Monthly',
    price: '$300 a month, founding; $400 after',
    body: 'A private chat with an answer within one business day, a call once a month, and one new automation or change every month.',
    includes: ['Cancel any month', 'For one person; teams see AI in your operations']
  },
  {
    name: 'One hour on your task',
    time: '60 minutes',
    price: '$100, founding; $150 after',
    body: 'A call on one task: we look at what you do today and leave you with a working setup or a clear next step.',
    includes: ['Screen sharing, your account', 'Notes afterwards']
  }
];

const FAQ: QA[] = [
  {
    q: 'Do I need to code?',
    a: 'No. You need to describe your task and check the result. Claude Code is optional: we cover the terminal in the first step, or use the desktop app and skip it.'
  },
  {
    q: 'Which Claude plan do I need?',
    a: 'A paid plan. Pro is enough to start. We only take people from countries where Claude is available, because the course is useless without the tool.'
  },
  {
    q: 'Is this an Anthropic program?',
    a: 'No. Prema Vision LLC is independent and not affiliated with Anthropic. We use Claude every day in our own work and teach what we use.'
  },
  {
    q: 'What about my data?',
    a: 'Everything is set up in your own Claude account. We never ask for your passwords; connectors are approved by you, in your account.'
  },
  {
    q: 'We are a team of 20. Is this for us?',
    a: 'For a team, start with AI in your operations: a shared setup with skills, connectors and access rules for everyone, priced as a project.'
  }
];

export default function ClaudeAtWork() {
  return (
    <>
      <PageHero
        image="ops-pipeline"
        eyebrow="Claude at work"
        title={
          <>
            Claude that knows your work, <span className="text-gradient">and keeps doing it after the chat ends</span>
          </>
        }
        lead={
          <p>
            Learn to set it up in a 4-week cohort, or have us set it up for one task of yours. Either way it lives in
            your account, works with your tools, and you know how to change it.
          </p>
        }
      >
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <ButtonLink to={LEARN_URL}>See the cohort</ButtonLink>
          <ButtonLink to="/ai-at-work/#packages" variant="ghost">
            Packages and prices
          </ButtonLink>
        </div>
      </PageHero>

      <Section eyebrow="Signs it's time" title="Where Claude stops being a chat window">
        <div className="snap-row hide-scrollbar mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SIGNS.map(([t, b]) => (
            <div key={t} className="glass rounded-2xl p-6">
              <h3 className="text-[17px] font-semibold text-white">{t}</h3>
              <p className="mt-2 text-[15px] leading-6 text-slate-300">{b}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="packages"
        eyebrow="Packages"
        title="Learn it, have it built, or both"
        lead="Founding prices while we collect the first reviews and case studies. The next price is shown next to each, so nothing jumps without warning. If you buy now, you keep your price when you come back."
      >
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {CLAUDE_PACKAGES.map((p) => (
            <PackageCard key={p.name} p={p} />
          ))}
        </div>
        <div className="mt-8">
          <ArrowLink to="/ai-operations/#packages">For a whole team: your team's AI, set up properly</ArrowLink>
        </div>
      </Section>

      <Section eyebrow="Questions" title="What people ask before they start">
        <Faq items={FAQ} />
        <div className="mt-12 flex flex-wrap items-center gap-6">
          <ButtonLink to="/contact/">Tell us which task to start with</ButtonLink>
          <ArrowLink to={LEARN_URL}>The cohort, lessons and sign-up</ArrowLink>
        </div>
      </Section>
    </>
  );
}
