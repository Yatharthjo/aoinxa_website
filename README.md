# Aoinexa Technologies — Website

Static website for **Aoinexa Technologies Private Limited**, Rohtak, Haryana.

## Structure
The whole site is one page, `index.html`, in four chapters: **Home**, **Solutions**, **About us** and **Contact**. The header links (and the Solutions drop-down, which lists all seven solution areas) jump straight to a chapter or a solution; otherwise just scroll down. `solutions.html`, `about.html` and `contact.html` only forward old links to the matching chapter.

Shared styles are in `assets/css/site.css`, behaviour (menu, scroll effects, contact form) in `assets/js/site.js`, and the line-drawing scenes in `assets/js/scenes.js`. `assets/logos/` holds technology-partner logos, `assets/partners/` holds growth-partner logos, and `assets/photos/` holds photos.

## Scroll effects
Each chapter opens with a full-screen engineering drawing that is redrawn live on a `<canvas>` for every scroll position, so it plays like a video you scrub with the scroll bar, with no frame steps:
- **Home** — a network switch turns and comes apart into its layers.
- **Solutions** — a 24U rack fills up one solution area at a time, with a caption for each.
- **About us** — a floor plan rises into an office, and the network is cabled in.

The rest of the page follows the scroll too (word-by-word statements, line-by-line headings, opening photos, logo rows and count-up numbers). Everything plays forward as you scroll down and rewinds as you scroll up. It uses [GSAP](https://gsap.com) 3.13 (ScrollTrigger, ScrollSmoother, SplitText); the library files are in `assets/js/vendor/` under GSAP's free standard license.

## Run locally
Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Deploy
Plain HTML/CSS, so no build step is needed. It works on GitHub Pages (Settings → Pages → deploy from the `main` branch, root folder), Netlify, Vercel or any web host.

## To do
- Add the phone number (Contact section and footers).
- Replace `aoinexa@gmail.com` with a domain email once the domain is set up.
- Connect the contact form to a form service. It currently opens the visitor's email app.
- Add brochures if wanted.

## Image credits
Photos are from [Unsplash](https://unsplash.com) and used under the Unsplash License. Partner logos are trademarks of their respective owners.
