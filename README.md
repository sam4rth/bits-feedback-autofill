# BITS Feedback Autofill

Fills and submits every **Overall Sem Feedback** form on the BITS ERP (Student Feedback page) with neutral answers, then clicks **Generate Code**.

> **Please give honest feedback first.** Course feedback is how courses improve for you and for the batches after you, and a neutral form tells instructors nothing. This is an educational browser-automation project, not a substitute for your opinion. Submit real feedback by hand for every course you have something to say about; the script skips submitted courses, so it only fills the rest.

**Use it:** open the website for this repo (GitHub Pages) and follow the steps there. You drag a bookmark to your bookmarks bar once, log in to the ERP, and click the bookmark.

What it does:
- Neutral for every 1–5 rating, 40–60% for attendance
- One of 20 neutral comment pairs for questions 5.1 / 5.2
- Handles lecture, tutorial and lab forms, including several instructors
- Skips courses you have already submitted; stops on the first error
- Dry run: run `window.FB_DRY_RUN = true` in the console first to fill without submitting

Runs only in your own browser on your own ERP session. Nothing is sent anywhere else.

## Files
- `fill-feedback.js` – the script
- `share-page.template.html` – the website template
- `build.js` – run `node build.js` after editing the script to regenerate `index.html`
