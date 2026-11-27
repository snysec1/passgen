# Password Generator

A static, offline-capable password generator. Plain HTML, CSS and JavaScript. No backend, no frameworks, no analytics and no network requests. A Content-Security-Policy (`connect-src 'none'`) blocks the page from making any requests.

## Features

- **Standard mode**: 8–64 characters, with toggles for uppercase, lowercase, numbers and symbols, plus an option to exclude ambiguous characters (`I l 1 | O 0 o`). Every selected character type appears at least once.
- **Familiar mode**: `[3-letter prefix][2-digit number 10–99][lowercase letters]!!`, 8–16 characters (default 12).
- All randomness comes from `window.crypto.getRandomValues()`, with rejection sampling to avoid modulo bias. `Math.random()` is never used.
- Recent-password history is kept **in memory only**. The app uses no localStorage, sessionStorage, cookies or IndexedDB, so refreshing the page erases the history.
- A strength meter shows estimated entropy, assuming an attacker already knows the format.
- Responsive layout, keyboard accessible, and light/dark themes that follow your system setting.

## Security note on Familiar mode

Familiar mode trades strength for memorability. Assuming an attacker knows the format:

| Length | Estimated entropy |
|-------:|------------------:|
| 8      | ~15 bits          |
| 12     | ~34 bits          |
| 16     | ~53 bits          |

For comparison, a 16-character Standard password using all four character types has about 105 bits. Use Standard mode, or a password manager, for anything important.

## Run locally

Open `index.html` in any modern browser. No build step or server is needed.

## Deploy to GitHub Pages

1. **Create a repository.** On GitHub, click **New repository**, give it a name (for example `password-generator`), and create it. Free accounts can only use GitHub Pages with public repositories.
2. **Add the app files.** Upload `index.html`, `styles.css`, `script.js` and `README.md` to the root of the `main` branch, either with **Add file → Upload files** or with git:
   ```bash
   git init
   git add index.html styles.css script.js README.md
   git commit -m "Add password generator"
   git branch -M main
   git remote add origin https://github.com/USERNAME/REPOSITORY-NAME.git
   git push -u origin main
   ```
3. **Enable GitHub Pages.** In the repository, go to **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, then choose the `main` branch and the `/ (root)` folder, and click **Save**.
4. **Open the site.** After a minute or two, the site is live at:
   `https://USERNAME.github.io/REPOSITORY-NAME/`

## Files

| File         | Purpose                                 |
|--------------|-----------------------------------------|
| `index.html` | Markup and Content-Security-Policy      |
| `styles.css` | Layout and theming                      |
| `script.js`  | Generation logic and UI (Web Crypto)    |
| `README.md`  | This document                           |
