# Anonymous learning analytics setup

This feature is isolated on the `feature/anonymous-learning-analytics` branch. It does not change the course content or the learner-facing layout.

## Provision the database
1. In the Vercel dashboard, open the team's existing Neon integration and create a new Neon database resource for the `research-methodology-portal` project. Select the free plan and a supported region close to the deployment/users (Singapore is a reasonable choice for India if offered).
2. Connect the new Neon resource to this Vercel project and make sure it exposes `DATABASE_URL` to Production, Preview and Development.
3. In the Neon SQL Editor, run the complete contents of `analytics-schema.sql` once.

## Configure administrator secrets
Set these as encrypted/sensitive Vercel project environment variables for Production, Preview and Development:
- `ADMIN_USERNAME`: the one shared administrator username.
- `ADMIN_PASSWORD_HASH`: output of the local hash command below; do not store the raw password.
- `SESSION_SECRET`: a cryptographically random secret of at least 32 bytes, hex-encoded.
- `ANON_ID_SECRET`: a separate cryptographically random secret of at least 32 bytes, hex-encoded.

Generate the password hash on a trusted local machine (Node.js required):
```sh
ADMIN_PASSWORD='use-a-long-unique-password' node scripts/hash-admin-password.js
```
Use a password of at least 14 characters. Copy the printed `scrypt$...` value into `ADMIN_PASSWORD_HASH`, then remove the password from your shell history/environment as appropriate. Never commit credentials or send them in chat.

Generate secrets with:
```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```
Run it twice to create independent values.

## Routes
- Learner portal: `/portal.html` (existing course experience)
- Admin dashboard: `/admin`
- Event API: `/api/events`

## Data minimisation
The event table stores HMAC-derived random browser/session identifiers, event names, course page/module/lesson labels and timestamps. It does not store learner names, email addresses, phone numbers, service numbers, raw IP addresses or user-agent strings. Browser identifiers are pseudonymous, not a guarantee of perfect anonymity: shared devices and cleared browser storage affect visitor counts. Vercel's own infrastructure/security logs are governed by Vercel's platform retention and privacy controls and are separate from this analytics table.

## Enablement checks
Before production promotion:
1. Confirm the database schema exists.
2. Confirm all five environment variables are present in the intended environments.
3. Deploy the branch to a Preview URL.
4. Test an anonymous visit, module and lesson navigation, quiz attempt and administrator login.
5. Verify unauthenticated `/api/admin/summary` requests return 401 and `/admin` shows only the login form.
6. Verify event rows contain no direct identifiers.
7. Only after review and explicit production approval, merge/promote the tested release.
