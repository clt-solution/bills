# CLT Billing

A from-scratch billing platform for CLT-Solutions: customer, agent, and admin
dashboards, prepaid wallets, postpaid invoices, and manual (offline) payment
recording — built to run entirely on Vercel + a hosted MySQL database.

## Stack

- **Next.js 15** (App Router) — frontend + backend API routes, deployed on Vercel
- **Prisma** — database schema & queries, tracked in Git (`prisma/schema.prisma`)
- **MySQL** — hosted on PlanetScale, Railway, or any MySQL provider
- **NextAuth v5** — email/password login with role-based access (customer / agent / admin)
- **Tailwind CSS** — styling

## 1. Get a MySQL database

Pick one:
- **PlanetScale** (recommended — serverless, pairs well with Vercel): create a database, copy the connection string
- **Railway**: New Project → Add MySQL → copy the connection string from the Connect tab

## 2. Set up locally

\`\`\`bash
npm install
cp .env.example .env
# edit .env: paste your DATABASE_URL, set AUTH_SECRET (openssl rand -base64 32)

npx prisma generate
npx prisma db push      # creates all tables from schema.prisma
npx prisma db seed      # creates an admin account + sample plans

npm run dev
\`\`\`

Log in at \`http://localhost:3000/login\` with:
- **Email:** \`admin@cyberlinkict.com\`
- **Password:** \`changeme123\`

**Change this password immediately** — either via a script or by adding a
"change password" screen before going live.

## 3. How it works

- **Admin** (\`/admin\`) — create plans (prepaid/postpaid), create agent/customer accounts
- **Agent** (\`/agent\`) — enroll customers into a plan, record manual payments against
  invoices, record wallet top-ups (cash, GCash, bank transfer, etc.)
- **Customer** (\`/customer\`) — view their plan, wallet balance, and billing history

Payments are **manual/offline only** for now — an agent records what a customer paid
in person or over a call. There's no payment gateway wired in. If you later want
online payments (PayMongo, Xendit, etc.), that plugs in alongside the existing
manual-recording flow without needing to rebuild anything.

## 4. SMS and email reminders

Reminders are sent automatically by the daily cron job (see below). Set these
up before deploying:

**SMS — Semaphore (semaphore.co)**
1. Create an account, buy SMS credits
2. Copy your API key into `SEMAPHORE_API_KEY`
3. Optional: register a sender name and set `SEMAPHORE_SENDER_NAME` (otherwise
   messages send from Semaphore's shared default sender)

**Email — Resend (resend.com)**
1. Create an account, verify a sending domain (e.g. `cyberlinkict.com`) —
   or use their shared test domain while developing
2. Copy your API key into `RESEND_API_KEY`
3. Set `EMAIL_FROM` to an address on your verified domain

**What triggers a reminder:**
| Trigger | Channel | Notes |
|---|---|---|
| Postpaid invoice due within 3 days | SMS + email | Repeats once/day until paid or overdue |
| Postpaid invoice overdue | SMS + email | A ₱50 late fee is added once, mentioned in the message |
| Prepaid wallet balance ≤ threshold (₱50 default, editable per wallet) | SMS + email | Repeats at most once every 3 days |

Every send is logged in the `notification_logs` table — this is what prevents
the same customer getting spammed with the same alert on every cron run. The
late fee amount and due-soon window are constants at the top of
`src/app/api/cron/billing/route.ts` — adjust them there.

A customer only gets an SMS if they have a `phone` on file, and only gets an
email if they have an `email` (always true, since email is required at
signup). Failed sends (e.g. bad phone number) are logged but don't block
the rest of the run.

## 5. Recurring billing (cron)

\`vercel.json\` schedules \`/api/cron/billing\` to run daily. It:
- marks unpaid invoices past their due date as \`OVERDUE\`
- generates the next invoice for postpaid subscriptions whose \`nextDueDate\` has arrived

This endpoint is protected by a \`CRON_SECRET\` environment variable — set one in
Vercel's dashboard (Project → Settings → Environment Variables), a random 16+
character string. Vercel automatically sends it as the \`Authorization\` header
when the cron fires.

**Note:** the Hobby (free) Vercel plan only allows cron jobs to run once per
day, which this is designed around. If you need more frequent runs later,
that requires the Pro plan.

## 6. Deploy to Vercel

1. Push this repo to GitHub
2. Go to vercel.com → Add New Project → import the repo
3. Add environment variables in Vercel's dashboard: \`DATABASE_URL\`, \`AUTH_SECRET\`,
   \`NEXTAUTH_URL\` (your production URL), \`CRON_SECRET\`
4. Deploy — every push to \`main\` auto-deploys from here on

## 7. Data model

See \`prisma/schema.prisma\` for the full schema. Summary:

- \`users\` — customers, agents, admins (role field)
- \`plans\` — prepaid or postpaid plan definitions
- \`subscriptions\` — links a customer to a plan
- \`invoices\` — postpaid billing periods, each with a due date and status
- \`payments\` — manual payments recorded against an invoice (who recorded it, method, amount)
- \`wallets\` / \`topups\` — prepaid balance and top-up history

## Suggested next steps

- Add a "change password" flow and remove the seeded default admin password
- Add customer self-registration (currently agents/admin create accounts)
- Add email/SMS notifications for due/overdue invoices
- When ready, integrate a payment gateway (PayMongo/Xendit) for online payments
  alongside the existing manual recording
- Add audit logging for payment records (who changed what, when) — important
  for a billing system multiple agents can write to
