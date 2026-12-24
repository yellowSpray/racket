<div align="center">
  <img src="./front/public/favicon.svg" alt="Racket/Fest logo" width="72" height="72">

  <h1>Racket/Fest</h1>

  <p>Round-robin boxes for racket sports clubs: players, draws, schedule, scores and rankings in one place.</p>

  <p><a href="https://racketfest.timbee.be">racketfest.timbee.be</a></p>
</div>

## What it does

Many clubs run their round-robin "boxes" with spreadsheets, WhatsApp groups and paper. Racket/Fest replaces all three. The organiser prepares a series in one wizard, players enter their scores from their phone, and rankings and promotions are worked out from the results.

The interface is in French. One club uses it today, for squash.

### Vocabulary

| Term | In the database | Meaning |
|---|---|---|
| Event | `events` | A competition that runs all year, such as "Mixed" |
| Series | `event_rounds` | One cycle of an event, with its own dates and players |
| Box | `groups` | A small group of players of similar level who all play each other |

Most rules apply to a series, not to an event. Mixing up the two has caused several bugs.

## Features

**For the organiser**

- Series wizard: calendar, registrations, boxes, match schedule
- Boxes proposed from the previous series, with promotions, relegations and drag and drop
- Scheduling that takes into account courts, arrival and departure times, and absences
- Score entry from the draw, the match list or the dashboard
- Scoring and promotion rules set per club, and adjustable per event
- Player list with statuses, payments, absences and Excel import
- PDF export of the draws

**For the player**

- Home page with the next match, their box, their results and their Elo rating
- Score submission
- Profile with usual hours and an absence calendar
- Discovery of events open to visitors from other clubs

**For the club's website**

- Embeddable draws: paste one snippet and the page always shows the current series. No login needed, and the frame adapts to the width and height it is given.

**Behind the scenes**

- Elo ratings recalculated by the database each time a score is added, corrected or removed
- Three roles (player, admin, superadmin), with each club's data isolated by row-level security

## Tech stack

| | |
|---|---|
| Front end | React 19, TypeScript, Vite 7, React Router 7 |
| Interface | Tailwind CSS 4, shadcn/ui, Hugeicons |
| Back end | Supabase: PostgreSQL, Auth, Realtime, Edge Functions |
| Tests | Vitest, Testing Library |
| Hosting | Vercel, with Resend for authentication emails |

## Getting started

You need Node.js 22 and a Supabase project.

```bash
git clone https://github.com/yellowSpray/racket.git
cd racket/front
npm ci
cp .env.example .env.local
```

Fill in `front/.env.local` with the values from your Supabase project settings:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Then start the app on http://localhost:5000:

```bash
npm run dev
```

Never put the `service_role` key in the front end or in this repository.

### Setting up the database

1. Enable the `pg_cron` extension in Supabase, under Database > Extensions. Script `10` fails without it.
2. Run the numbered files of `back/supabase/sql/` in the SQL editor, in order, starting with `01`.
3. Optional: add test data with the `seed_*.sql` files. The `audit_*.sql` files only read the database and are not part of the setup.
4. Deploy the `invite-member` Edge Function, which creates the account of an invited member.
5. Paste the templates of `back/emails/` into the Supabase authentication emails. The comment at the top of each file says where it goes.

### Commands

Run these from `front/`.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Checks types and builds for production |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs all the tests once |
| `npm run test:watch` | Runs the tests again on every change |

## Project structure

```
front/src/
├── pages/        Screens: admin, user, shared, auth, embed
├── components/   Interface, by area; ui/ holds the shadcn components
├── hooks/        Data access, directly through the Supabase client
├── lib/          Business rules: rankings, promotions, distribution, scheduling
├── contexts/     Session, current event, players, search
├── layout/       App shell and sidebar
├── routes/       Routes and role protection
└── types/

back/
├── emails/               Authentication email templates
└── supabase/
    ├── sql/              Numbered scripts, seeds and audit queries
    └── functions/        Edge Functions
```

Business rules in `lib/` are plain functions, tested without a browser or a database. Rules that must hold whatever screen is used, such as Elo and visitor payments, live in PostgreSQL triggers.

## Contributing

- Write the test first, in a `__tests__/` folder next to the code.
- Make one commit per topic.
- To change the database, add a new numbered file rather than editing an existing one.

GitHub Actions runs type checking, linting, tests and the build on every pull request and on every push to `main`.

## Status

The admin screens are adapted to phones and desktops. On the player side, so are the home page, the draws and the profile.

Still to do:

- [ ] Adapt the Discover page to phones
- [ ] Repair the visitor invitation page, which does not load in production
- [ ] Create a series in a single database transaction, with a `generate-box` Edge Function
- [ ] Send emails to players from the app
- [ ] Renew a series automatically
- [ ] Dark mode
