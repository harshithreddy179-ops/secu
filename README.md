# Shearline

A free course in cybersecurity that runs entirely in the browser: 110 short lessons, 25 labs and a mock bug bounty, from first steps through advanced attacks to the expert specialisms (blue team, malware, fuzzing, AI security, the landmark CVEs) and the repairs that stop them.

There is no backend, no account and no tracking. Progress stays in the reader's browser and can be exported as text.

## Run it

The site is plain HTML, CSS and JavaScript modules. There is no build step.

```bash
node tests/serve.mjs 4173
```

Then open `http://127.0.0.1:4173`. This server sends the same security headers as `vercel.json`, so you see problems with the content security policy before they go live.

## Test it

The tests need Node and Playwright with Chromium.

```bash
node tests/run.mjs
```

They solve every lab with its official solution, check that wrong answers are refused, open every lesson and link, and look for console errors, blocked content and sideways scrolling.

## Where things are

| Path | What it is |
|---|---|
| `content/*.md` | The lessons, one file for each module |
| `js/labs/*.js` | The labs. Each exports its steps, hints, solutions and answers |
| `js/chaicart.js`, `js/bounty.js` | The mock bounty and its grading |
| `js/markdown.js` | The small Markdown renderer. It escapes all HTML |
| `js/app.js` | The shell: the sidebar, routing, theme and search |
| `js/lock.js`, `js/key.js` | The lock you pick on the first page, and the progress key |
| `js/home.js`, `js/pages.js`, `js/parts.js` | The home page, the other pages, and the pieces they share |
| `frames/xss.html` | The sealed frame for the XSS lab |
| `vercel.json` | Security headers |
| `CLAUDE.md` | The plan and the rules for this project |

## Write a lesson

Each lesson starts with a line such as `@@ web-xss | Cross-site scripting | 13`: an id, a title and the minutes. After that comes Markdown, with a few additions:

- `:::worked`, `:::spot`, `:::fix`, `:::try`, `:::law` and `:::warn` open a box. `:::` closes it.
- `[[term]]` or `[[term|label]]` shows a definition from `js/glossary.js`.
- `{{lab:sqli}}` puts a link to a lab in the text.
- A code block with the language `quiz` holds the questions. `[x]` marks the one right answer.

## The rules

Every lab is a simulation. No lab sends traffic to a real system, and there are no working exploits for real products. Every attack lab ends with the repair.

## Licence

MIT. See `LICENSE`. The fonts have their own licences in `fonts/LICENSES.txt`.
