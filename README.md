# Learning Tracks

The learner home page. It presents the available learning tracks, summarises
progress across all of them, and hands off into whichever track the learner
picks.

This is deliberately a **shell**. It owns no courses, writes no state, and has
no dependency on either track's code. Each track stays an independent project
that can be deployed, rebranded or pulled out without touching this page.

```
~/projects/
  learning-home/       this page
  sales-enablement/    Sales Enablement track
  course-portfolio/    AI track (BerwynAI Academy)
```

## What it shows

- **Combined level and XP** across every track, on its own ladder from
  Getting Started to Across the Board
- **A combined streak.** Each track counts its own streak, so studying AI on
  Monday and sales enablement on Tuesday reads as two separate one day streaks
  inside those sites. This page merges the distinct days, which is the honest
  cross track figure
- **Certifications**, one tile per live course, plus a muted tile counting the
  rest of the catalogue
- **A leaderboard**, with sample peer rows and a real "You" row, labelled as
  such on the panel
- **A trophy case grouped by track**, because the same badge id means
  different things in each: Course Complete is five lessons in the AI track and
  nine modules in sales enablement
- **A card per track** with its own progress bar and a call to action that
  changes between Start, Continue and Review

## How cross track progress works

Each track stores learner state in `localStorage` under its own prefix:

| Track | Prefix |
|---|---|
| Sales Enablement | `ese_progress_` |
| AI | `berwynai_progress_` |

This page reads those stores directly. Nothing is written here.

**The constraint that matters:** `localStorage` is per origin. When all three
sites are served from the same origin the numbers are real. That is the normal
GitHub Pages case, where `user.github.io/learning-home/` and
`user.github.io/sales-enablement/` share the origin `user.github.io`.

If a track is deployed to a different origin, its store is invisible here and
that track simply renders as not started. Every read is written to degrade
rather than throw, so one unreachable track never breaks the page.

## Pointing at deployed tracks

`js/tracks.js` opens with a `TRACKS` array. Each entry has an `href` that
defaults to a relative path, which works when the whole `~/projects` folder is
served locally:

```
cd ~/projects
python3 -m http.server 8000
```

Then visit `http://localhost:8000/learning-home/`. This is also the right way
to demonstrate all three sites together on a laptop.

When the tracks go live, replace each `href` with its deployed URL:

```js
href: "https://alyssamazziotta.github.io/sales-enablement/",
```

Nothing else changes.

## Adding a track

Add an entry to `TRACKS` in `js/tracks.js`:

```js
{
  id: "new-track",
  name: "Track Name",
  blurb: "One sentence on what it covers.",
  href: "../new-track/index.html",
  storagePrefix: "newtrack_progress_",
  accent: "indigo",              // or "teal"
  iconSvg: '<path d="..."></path>',
  courses: [
    { id: "course-id", name: "Course Name", modules: 6, live: true },
  ],
  placeholderCount: 4,
}
```

Then list which badges that track can award in `TRACK_BADGES`, using ids from
the `BADGES` catalogue. Only list badges the track can actually unlock: showing
a Hands On tile for a track with no hands on exercises means a tile that can
never be earned.

## Rebranding

Every colour, radius, shadow and font sits in the `:root` block at the top of
`css/styles.css`, which is the same design system the tracks use. The header
brand is plain markup in `index.html`.

## Favicon, social preview and 404

- `favicon.svg` sits at the site root and is linked from every page.
- Every page carries Open Graph and Twitter card tags, and
  `assets/images/og-card.jpg` (1200x630) is the preview image, so pasting a
  link into LinkedIn, Slack or an email renders a real card rather than a
  blank box.
- `404.html` is served automatically by GitHub Pages for unknown paths. Its
  styles are inlined rather than linked, because Pages serves this one file for
  misses at any depth: a relative link would resolve differently depending on
  which URL missed, and an absolute one breaks on a project site served from
  `/repo/`. It therefore needs no adjustment wherever the site is deployed.
- The `og:image` paths are relative. Most platforms resolve them, but a few
  require absolute URLs. After deploying, if the preview card does not appear,
  make them absolute in one pass:

  ```
  grep -rl 'og:image' . --include=*.html | xargs sed -i '' \
    's#content="\(\.\./\)*assets/images/og-card.jpg"#content="https://YOUR-DOMAIN/assets/images/og-card.jpg"#'
  ```

## Accessibility

- A skip link is the first focusable element on every page.
- Every interactive control is a real `<button>` or `<a>`, so the quizzes,
  hands on exercises, charter builder and coaching simulator are all keyboard
  operable, and `:focus-visible` gives them a visible ring.
- `js/reveal.js` fades content in on scroll, and does nothing at all for
  anyone whose system asks for reduced motion. Content is visible by default;
  the animation classes are only applied once support is confirmed, so
  JavaScript failing never leaves a blank page.
