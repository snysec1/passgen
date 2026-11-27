# Password Generator

A static password generator that makes passwords in one fixed personal format. Plain HTML, CSS and JavaScript. No backend, no frameworks, no analytics and no network requests. A Content-Security-Policy (`connect-src 'none'`) blocks the page from making any requests.

Live: https://snysec1.github.io/passgen/

## Format

```
[prefix][2-digit number][lowercase letters]!!
```

| Part      | Rule                                                                                       |
|-----------|--------------------------------------------------------------------------------------------|
| Prefix    | One of `Hdd Pss Krr Qxx Qpp Ftt Jaa Lmm Gpp Smm Bhh Vnn Mkk Trr Dpp`                        |
| Number    | `10`–`99`                                                                                  |
| Filler    | Lowercase `a`–`z`, enough to reach the chosen length                                       |
| Ending    | `!!`, the only special characters used                                                     |
| Length    | 8, 10, 12, 14 or 16 characters (default 12)                                                |

Examples: `Hdd28o!!` (8), `Qpp47rnx!!` (10), `Hdd10brpdl!!` (12), `Hdd14rgomxcf!!` (14), `Hdd12skenmnbsq!!` (16).

## How it works

- All randomness comes from `window.crypto.getRandomValues()`, with rejection sampling to avoid modulo bias. `Math.random()` is never used.
- Recent-password history is kept **in memory only**. The app uses no localStorage, sessionStorage, cookies or IndexedDB, so refreshing the page erases the history.
- A strength meter shows estimated entropy, assuming an attacker knows the format.

## Security note

This repository is public, so the format is public. Assuming an attacker knows it:

| Length | Estimated entropy |
|-------:|------------------:|
| 8      | ~15 bits          |
| 10     | ~24 bits          |
| 12     | ~34 bits          |
| 14     | ~43 bits          |
| 16     | ~53 bits          |

For comparison, a random 16-character password using all character types has about 105 bits. Use a password manager for important accounts.

## Run locally

Open `index.html` in any modern browser. No build step or server is needed.

## Deploy to GitHub Pages

1. Create a GitHub repository.
2. Add `index.html`, `styles.css`, `script.js` and `README.md` to the root of the `main` branch.
3. Go to **Settings → Pages**, set **Source** to **Deploy from a branch**, choose `main` and `/ (root)`, then click **Save**.
4. After a minute or two, open `https://USERNAME.github.io/REPOSITORY-NAME/`.
