# Uttara University — Class Routine (CSE Batch 60-F)

An offline-capable class routine and exam planner with a restrained dark palette and a coordinated light theme.
Built with **vanilla HTML, CSS and JavaScript** (ES modules) — no framework, no build step.

Just change the data in `data.js` according to your class routine and enjoy this simple routine app.

## Features

- **Responsive layout** — schedule views adapt to phones, tablets and desktops.
- **Offline-first PWA** — installable and available without an internet connection.
- **Live countdowns** for the next class and exam.
- **Date picker** for browsing scheduled classes.
- **Dark and light themes** with a remembered preference.
- **Accessible controls** with skip navigation, labels and keyboard support.

## Pages

| File          | Description                                          |
| ------------- | ---------------------------------------------------- |
| `index.html`  | Today's classes + next-class countdown + date picker |
| `weekly.html` | Full weekly routine table                            |
| `exams.html`  | Today's exam, next-exam countdown, full exam routine |
| `about.html`  | About the developer                                  |
| `common.html` | Reusable page shell / template for new pages         |
| `home.html`   | Landing page that redirects to `index.html`          |

> The **Announcements**, **Off-days / Holidays** and **Deadlines** modules were removed.

## Project structure

```
.
├── index.html            # Today
├── weekly.html           # Weekly routine
├── exams.html            # Exams
├── about.html            # About
├── common.html           # Page shell template
├── home.html             # Redirect → index.html
├── style.css             # Shared responsive theme and component styles
├── script.js             # All app logic (ES module)
├── data.js               # Routine + exam data (edit this!)
├── manifest.json         # PWA manifest
├── service-worker.js     # Offline caching
├── icons/                # App mark
├── partials/nav.html     # Shared nav snippet
└── tools/gen-icons.ps1   # Regenerate the PNG icons
```

## Running locally

Service workers require a real origin, so use a static server (not `file://`):

```bash
# Node
npx serve .

# or Python
python -m http.server 8080
```

Then open <http://localhost:8080/>.

## Editing the data

All content lives in `data.js`:

- `timeSlots` — the period times.
- `routine60F.days` — classes per weekday.
- `exams` — the examination schedule.

## Updating the offline cache

After changing any cached file, bump the version in `service-worker.js`:

```js
const CACHE_VERSION = "v6"; // ← increment this
```

## License

Personal/educational project. © Rasel Hasan.
