# Owner Actions

Never send secrets in chat or commit them. Put real values only in the server `.env`.

| # | Action | Why | Cost | Before launch? | Verify |
| --- | --- | --- | --- | --- | --- |
| 1 | Confirm brand name, logo files, official phone, WhatsApp number, email, office address, hours | Shown on the website; must be factual | Free | Yes | Values appear in footer/contact |
| 2 | Supply authorised property photos and real listing data | Avoid copyright/legal risk; demo data is fictional | Free | Yes | Listings show your photos |
| 3 | Review privacy policy and terms with a lawyer | Legal compliance (pages not yet built) | Varies | Yes | Signed-off text |
| 4 | Register domain, point DNS to the Hostinger VPS | Public URL + HTTPS | Paid | Yes | `https://yourdomain` loads |
| 5 | Provide SMTP account (e.g. business mailbox) and set `SMTP_*` in server `.env` | Email alerts (sending not yet implemented) | Free–paid | Optional | Test email received |
| 6 | Generate strong `JWT_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET` (`openssl rand -base64 48`); change seeded staff passwords | Dev defaults are insecure | Free | **Yes** | Old passwords rejected |
| 7 | Set up off-server database backups | Data loss protection | Free–paid | Yes | Test restore |
| 8 | Google Search Console / Analytics (optional) | Monitoring | Free | No | Property verified |
