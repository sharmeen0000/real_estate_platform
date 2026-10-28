# Owner Actions

Never send secrets in chat or commit them. Put real values only in the server `.env`.

| # | Action | Why | Cost | Before launch? | Verify |
| --- | --- | --- | --- | --- | --- |
| 1 | Confirm brand name, logo files, official phone, WhatsApp number, email, office address, hours | Shown on the website; must be factual | Free | Yes | Values appear in footer/contact |
| 2 | Supply authorised property photos and real listing data | Avoid copyright/legal risk; demo data is fictional | Free | Yes | Listings show your photos |
| 3 | Review privacy policy and terms with a lawyer | Legal compliance (pages not yet built) | Varies | Yes | Signed-off text |
| 4 | Register domain, point DNS to the Hostinger VPS | Public URL + HTTPS | Paid | Yes | `https://yourdomain` loads |
| 5 | Provide SMTP account (e.g. business mailbox) and set `SMTP_*` in server `.env` | Email alerts (new lead, viewing updates); without it, mails are only logged | Free–paid | Optional | Test email received |
| 6 | Generate strong `JWT_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET` (`openssl rand -base64 48`); change seeded staff passwords | Dev defaults are insecure | Free | **Yes** | Old passwords rejected |
| 7 | Set up off-server database backups | Data loss protection | Free–paid | Yes | Test restore |
| 8 | Google Search Console / Analytics (optional) | Monitoring | Free | No | Property verified |

## Deployment-specific actions (added with the deployment kit)

| # | Action | Why | Cost | Before launch? | Verify |
| --- | --- | --- | --- | --- | --- |
| 9 | Provide VPS access: create a non-root sudo user and add your SSH public key (never share the root password in chat) | Deployment and operations | Included in VPS plan | Yes | `ssh user@ip` works with the key |
| 10 | Point DNS `A` records (`@` and `www`) to the VPS IP at your domain registrar | Domain → server | Free | Yes | `nslookup yourdomain.pk` shows the VPS IP |
| 11 | Choose and set up off-server backup storage (second server or object storage) and add `OFFSITE_CMD` to the server `.env` | Backups on the same server are lost with the server | Free–paid | Yes | A new backup file appears off-server; a restore test passes |
| 12 | Set up external uptime monitoring on `/api/v1/health/ready` | Alerts if the site goes down | Free tier available | Recommended | Test alert received |
| 13 | Decide on error monitoring (e.g. Sentry) | Not integrated; needs an account | Free–paid | Optional | n/a |
| 14 | On the server, run the create-admin command yourself and choose your own password | The app has no default admin in production | Free | **Yes** | You can sign in; the demo password `DevPassword123!` is rejected |
| 15 | Supply Privacy Policy and Terms text reviewed by a lawyer | Pages not built yet | Varies | Yes | Pages live and linked in footer |

## Content and repository actions (added with content features and GitHub protection)

| # | Action | Why | Cost | Before launch? | Verify |
| --- | --- | --- | --- | --- | --- |
| 16 | Sign in → **Site settings** and replace the seeded demo contact details (phone, email, address) with your real ones; add WhatsApp number, hours, social links | The seed contains fictional contact details that would otherwise appear in the footer and in search-engine business data | Free | **Yes** | Footer, contact page and page source show only your real details |
| 17 | Write the About text; supply lawyer-reviewed Privacy policy and Terms text and paste them into Site settings | The pages and footer links only appear once text exists; do not publish unreviewed legal text | Varies | **Yes** | `/about`, `/privacy`, `/terms` show your text; footer links appear |
| 18 | In GitHub: Settings → Code security → enable **Secret scanning** and **Push protection**; protect the `master` branch | Catches secrets pushed from machines without the local hooks | Free (public repos; private depends on plan) | Yes | Settings show both enabled |
| 19 | On every machine that clones the repo run `npm install` (or `npm run setup:hooks`) | Activates the local secret-scanning hooks (see `docs/REPO_SECURITY.md`) | Free | Yes | `git config core.hooksPath` prints `.githooks` |

## Private artwork (added with the 404 animations)

| # | Action | Why | Cost | Before launch? | Verify |
| --- | --- | --- | --- | --- | --- |
| 20 | Back up `frontend/public/animations/` (and your original GIF/WebM sources) somewhere you control | They are deliberately **not** in git/GitHub, so GitHub is not a backup | Free | Yes | You can restore them on a new PC |
| 21 | Upload that folder to the server once with `scp` (see `ANIMATION_ASSETS.md`) | Git does not carry them, so a fresh server has no animations | Free | Yes | The live 404 pages play the animation |
