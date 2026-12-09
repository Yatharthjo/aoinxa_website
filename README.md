# Aoinexa Technologies — Website

Static website for **Aoinexa Technologies Private Limited**, Rohtak, Haryana.

## Pages
| File | Page |
|---|---|
| `index.html` | Home |
| `solutions.html` | Solutions & products |
| `about.html` | About us |
| `contact.html` | Contact & quote request |

Shared styles are in `assets/css/site.css` and shared behaviour (mobile menu, scroll reveal, contact form) in `assets/js/site.js`. `assets/logos/` holds technology-partner logos, `assets/partners/` holds growth-partner logos, and `assets/photos/` holds photos.

## Scroll effects
Every animation is tied to the scroll position (it plays forward as you scroll down and rewinds as you scroll up): the pinned homepage hero, which plays a 120-frame image sequence (`assets/seq/`) of a network switch turning and coming apart, frame by frame like scrubbing a video, the pinned horizontal solution frames, word-by-word statements, line-by-line headings, opening photos, scroll-driven logo rows and count-up numbers. They use [GSAP](https://gsap.com) 3.13 (ScrollTrigger, ScrollSmoother, SplitText). The library files are in `assets/js/vendor/` under GSAP's free standard license.

## Run locally
Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Deploy
Plain HTML/CSS, so no build step is needed. It works on GitHub Pages (Settings → Pages → deploy from the `main` branch, root folder), Netlify, Vercel or any web host.

## To do
- Add the phone number (Contact page and footers).
- Replace `aoinexa@gmail.com` with a domain email once the domain is set up.
- Connect the contact form to a form service. It currently opens the visitor's email app.
- Add brochures if wanted.

## Image credits
Photos are from [Unsplash](https://unsplash.com) and used under the Unsplash License. Partner logos are trademarks of their respective owners.
