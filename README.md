# Earth Dwellers website

Static site for Earth Dwellers of the Red River Valley.

- `packet/` is the Family Packet Builder: a guided questionnaire that fills family preparedness forms in the browser. Answers stay on the visitor's device.
- `packet/forms/` holds the unmodified official PDFs the tool fills in.

The site collects nothing. Translation of the tool's wording runs through a separate server function.

## Fonts

The heading fonts (TAY Dumpling and TAY Milkbar, by Work by Taylor) are licensed, and the licence does not allow the font files to be redistributed. They must never be added to this repository. They are kept in private storage and served only to this website.

## Languages, phone menu and Listen (`kit/`)

Every page loads `kit/kit.css`, `kit/strings.js` and `kit/kit.js` in its `<head>`.

**The switch:** the language pieces are built but **off** for now, while the site is English only. To turn them on, set `var LANGUAGES = true;` near the top of `kit/kit.js`. The phone menu and Listen work either way. To see the language pieces on the live site without turning them on for everyone, add `?preview=languages` to any address (remembered in that browser); `?preview=reset` forgets the chosen language so the picker and bar show again, and `?preview=off` ends the preview. The branch `claude/project-thread-1i2csf` has them switched on, together with the Family Packet Builder change that shares the `ed-lang` choice; the live Packet Builder keeps its own language menu, unchanged.

Together the files add:

- **Language picker** on a first visit to the home page, with the phone's language suggested first. The choice is kept in the browser (`localStorage` key `ed-lang`), never sent anywhere.
- **Language button** in the header on every page, opening the full list.
- **"Choose your language" bar** at the top when someone opens a link to an inner page without having chosen yet.
- **Phone menu**: on narrow screens the header links become four buttons fixed at the bottom of the screen.
- **Listen**: a "Read aloud" switch at the top (off at first, remembered in the browser as `ed-read`) shows a speaker button on each section heading, which reads that section aloud with the phone's own voice.
- Right-to-left layout for Arabic, Dari, Pashto and Urdu, and web fonts for scripts the heading fonts don't cover.

The language list matches the Family Packet Builder.

### Adding a translated page

Put the translated copy in a folder named after the language code in lower case, mirroring the English path, and set `<html lang="…">` to that code (`dir="rtl"` for Arabic, Dari, Pashto and Urdu):

- `/so/index.html`, `/so/get-help/index.html` for Somali
- `/fa-af/…` for Dari

Asset paths in the copy need one more `../`. Nothing in `kit/` changes: the menu checks that a page exists before going to it, and otherwise stays on the English page with a short note. The short interface labels live in `kit/strings.js`; add a block per language there.

## Coming soon curtain (`kit/gate.js`)

While the site is being finished, every page shows only a "Coming soon" screen. `kit/gate.js` loads first in each page's `<head>`. It is a curtain, not real security: the files are public in this repository.

- Opening any page once with `#unlock=` and the private key shows the real site on that device, and the browser remembers it. Only a SHA-256 hash of the key is kept in the code.
- `#lock` puts that device back behind the curtain.
- To open the site to everyone, set `var LOCKED = false;` at the top of `kit/gate.js`.
