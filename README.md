# LAU Christian Homeschool (`lauchs.org`)

Static website for **LAU Christian Homeschool**, hosted with GitHub Pages.

## Structure

- `index.html` &mdash; Homepage with hero, FIRST LEGO League spotlight, quick links, current reading/news, and events
- `courses.html` &mdash; Classical curriculum tables (Lower Class, Upper Class, Electives)
- `showcase.html` &mdash; Student photo gallery with accessible lightbox dialog and Scratch projects
- `resources.html` &mdash; Curated STEM, enrichment, and Maryland homeschooling links
- `college-admissions.html` &mdash; AdmitLens college admissions predictor tool (189 U.S. universities)
- `about.html` &mdash; Mission, head teacher bio, 1 Timothy 4:12 verse, and guiding pillars
- `contact.html` &mdash; Native accessible contact form (with Microsoft Form fallback link)
- `assets/css/styles.css` &mdash; Modern vanilla CSS design system with automatic light/dark mode
- `assets/js/main.js` &mdash; Lightweight ES module for responsive popover navigation, lightbox controls, form validation, and footer year
- `assets/img/` &mdash; Optimized WebP images with PNG/JPEG fallbacks

## Enabling Email Delivery on `contact.html`

1. Visit [web3forms.com](https://web3forms.com/), enter the email address where you want inquiries delivered, and copy your free access key.
2. In `contact.html`, replace `YOUR_WEB3FORMS_ACCESS_KEY` with that key (or change `action` to a Formspree endpoint).

## Updating Content Each Semester

- **Courses & Syllabus:** Edit the tables in `courses.html` and update or remove the schedule notice callout.
- **Events & News:** Edit the `Reading & News` and `Events & Dates` sections in `index.html`.
- **Gallery Photos:** Add optimized WebP + JPEG photos to `assets/img/gallery/` and add a matching `<figure class="gallery-card">` entry in `showcase.html` (incrementing `data-lightbox-index`).

## Local Preview

No build step is required. Serve the repository root with any static HTTP server:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
