# Aoinexa Technologies — Website

Static website for **Aoinexa Technologies Private Limited**, Rohtak, Haryana.

## Structure
The whole site is one page, `index.html`, in four chapters: **Home**, **Solutions**, **About us** and **Contact**. The header links (and the Solutions drop-down, which lists all seven solution areas) jump straight to a chapter or a solution; otherwise just scroll down. `solutions.html`, `about.html` and `contact.html` only forward old links to the matching chapter.

Shared styles are in `assets/css/site.css`, behaviour (menu, scroll effects, contact form) in `assets/js/site.js`, and the line-drawing scenes in `assets/js/scenes.js`. `assets/logos/` holds technology-partner logos, `assets/partners/` holds growth-partner logos, and `assets/img/` holds the product and section photos.

## Content
The seven solution areas, their taglines, product lists and product descriptions follow the product catalogue published by Netsure IT Solution Pvt Ltd (nsitglobal.com). No figures are invented: the only numbers shown are Aoinexa's year of incorporation (2019), the seven solution areas, the 54 products and services in the catalogue, and one point of contact.

## Scroll effects
Each chapter opens with a full-screen engineering drawing that is redrawn live on a `<canvas>` for every scroll position, so it plays like a video you scrub with the scroll bar, with no frame steps:
- **Home** — a network switch turns and comes apart into its layers.
- **Solutions** — a 24U rack fills up one solution area at a time, with a caption for each.
- **About us** — a floor plan rises into an office, and the network is cabled in.

The rest of the page follows the scroll too: an orange band of solution names, solution images floating past a giant SOLUTIONS word, slanted text that straightens out, a giant WHY AOINEXA that shrinks into place, a closing line that rises word by word, word-by-word statements, line-by-line headings, logo rows and count-up numbers. Everything plays forward as you scroll down and rewinds as you scroll up. It uses [GSAP](https://gsap.com) 3.13 (ScrollTrigger, ScrollSmoother, SplitText); the library files are in `assets/js/vendor/` under GSAP's free standard license.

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
The photos in `assets/img/` are from [Wikimedia Commons](https://commons.wikimedia.org), cropped to fit. Each is credited by author and licence (CC BY, CC BY-SA, CC0 or public domain) under "Photo credits" in the site footer; keep those credits if the photos stay. Partner logos are trademarks of their respective owners.

## Contact form

On cPanel (or any host that runs PHP) the form posts to `send-enquiry.php`, which emails each enquiry to satish@nsitglobal.com with the visitor as Reply-To. The recipient is set at the top of that file. It has a hidden spam-trap field, ignores submissions made in under 3 seconds, and allows 5 enquiries per hour from one IP. Where PHP isn't available (e.g. Vercel) the form falls back to opening the visitor's email app with the enquiry filled in.

For reliable delivery, the sending domain (aoinexa.info) needs an SPF record that allows the hosting server, e.g. `v=spf1 +a +mx +ip4:103.25.130.150 ~all`.
