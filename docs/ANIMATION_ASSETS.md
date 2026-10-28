# 404 Page Animations — how they work and how to replace them

## 🔒 These files are PRIVATE: they are not in GitHub

The animations are your original artwork, so `frontend/public/animations/` is **git-ignored** and the commit/push scanner **refuses** to commit anything from it (even with `git add -f`).
They were never committed to any branch, so nothing is in your GitHub history.

What that means in practice:

| Situation | Result |
| --- | --- |
| Your PC | Files stay in `frontend/public/animations/`; the site shows the animations normally |
| Someone clones your GitHub repo | They get all the code but **not** the animation files. The pages automatically show a plain fallback (a large "404" / a text message), never a broken image |
| The live website | Visitors see the animations (the browser must download them to play them). Other websites **cannot embed or hot-link** them (`Cross-Origin-Resource-Policy: same-origin`), and search engines are told not to index them (`noindex, noimageindex`) |
| A visitor who is determined | Can still save the video from their own browser. That is true of any video shown on any website; no technique can prevent it. If this is a concern, add a small watermark/logo to the footage itself |

**Your responsibilities**
1. **Back up the folder yourself** (USB drive, cloud storage you control, your original editing project). Git will not keep a copy.
2. **Upload the files to the server once** (git does not carry them):
   ```bash
   # from your PC, in the project folder (replace user and server)
   scp -r frontend/public/animations user@YOUR_SERVER:/var/www/apnaproperty/frontend/public/
   ```
   After that, normal `deploy.sh` runs keep them (a `git pull` never deletes ignored files). `deploy.sh` prints a warning if they are missing.
3. When you replace the footage, repeat step 2 for the changed files.
4. Keep the original `.gif`/`.webm` sources somewhere private; they are no longer in the repository.

| Page | File(s) in `frontend/public/animations/` | Used for |
| --- | --- | --- |
| General 404 (`app/not-found.tsx`) | `page-404.webm` (252 KB), `page-404.mp4` (262 KB), `page-404-poster.webp` (9 KB) | any unknown address |
| Property not found (`app/(public)/properties/[slug]/not-found.tsx`) | `property-404-desktop.webm` / `.mp4` + poster, `property-404-mobile.webm` / `.mp4` + poster | missing, sold, rented, unpublished or archived property |

The original `page-404.gif` (1.37 MB) was replaced by the WebM (82% smaller, same look) and deleted from the project; it remains in git history if you ever need it.
The two `property-404-*.webm` files are exactly the ones you supplied (already efficient VP9, ~1 Mbps), not re-compressed, so there is no quality loss.

## What makes it fast and responsive

- The small **poster image** is in the server HTML, so the page paints instantly (about 9–70 KB); the video starts afterwards and fades in over it.
- The **right file for the screen**: portrait screens (phones, tall tablets) get the 9:16 video, wide screens get the 16:9 one; rotating the device switches automatically.
- **WebM first, MP4 fallback** (older Safari/iOS). Both support range requests, which Safari needs.
- **Saves data and respects the user**: no video is downloaded for visitors who ask for reduced motion, have Data Saver on, or are on 2G. They see the poster and a Play button.
- **Pause/Play button** on both pages (accessibility rule for auto-playing motion longer than 5 seconds), keyboard operable.
- Files are cached for a week (`next.config.ts`).
- The general 404 shows the artwork on a pure-white full-screen canvas at its natural ratio (the animation is an 800×600 vector scene, so stretching it would make it blurry). The property page uses true full-bleed `object-cover`.
- Size limits are enforced by automated tests (`frontend/e2e/not-found.spec.ts`).

## Replacing the footage

You need ffmpeg (not part of the project; for example `npm i ffmpeg-static` in a scratch folder or install from ffmpeg.org). Keep the file names, or change them in the two page files.

```bash
# animated GIF  ->  WebM (VP9) + MP4 (H.264)   [flat artwork: crf 30 / 20 keeps edges clean]
ffmpeg -i new.gif -an -c:v libvpx-vp9 -crf 30 -b:v 0 -pix_fmt yuv420p -row-mt 1 page-404.webm
ffmpeg -i new.gif -an -c:v libx264 -crf 20 -preset slow -profile:v high -pix_fmt yuv420p -movflags +faststart page-404.mp4

# photo-like video  ->  WebM (crf 33-36) + smaller MP4 fallback
ffmpeg -i new.mp4 -an -c:v libvpx-vp9 -crf 34 -b:v 0 -pix_fmt yuv420p property-404-desktop.webm
ffmpeg -i new.mp4 -an -c:v libx264 -crf 29 -preset slower -profile:v main -pix_fmt yuv420p -movflags +faststart property-404-desktop.mp4

# poster (first good frame) -> WebP
ffmpeg -ss 0.4 -i new.mp4 -frames:v 1 poster.png      # then convert poster.png to .webp (quality ~78)
```

Rules of thumb: keep each video under ~1.3 MB, no audio track, 10 seconds or less, loops cleanly; make a 9:16 (for example 720×1280) version for phones and a 16:9 (for example 1280×720) for desktops. If you change sizes, update the budgets in `e2e/not-found.spec.ts`.
After replacing files, restart the frontend (or hard-refresh); browsers cache them for a week.
