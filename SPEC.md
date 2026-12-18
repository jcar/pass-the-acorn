# Pass the Acorn — v1 spec

A free conversation-prompt app for families. It takes a 522-card library and puts it in an illustrated woodland world. Static site on GitHub Pages at `passtheacorn.com`. No accounts, no tracking, no ads.

## What makes it better than a paper deck

- Every card has its own illustration, so it feels like a collectible storybook, not a stack of text.
- Cards know their age band and depth, so a 6-year-old never draws a card written for a teenager.
- Follow-ups for whoever is asking show as soon as the card turns over, so the grown-up reads them once and then looks up, and a kid who asks gets picture starters they can point at.
- Turn-taking is a game mechanic (the acorn), not a rule someone has to remember.
- Optional local profiles avoid repeats and remember who's at the table.

## Product rules (from the library's house rules)

| House rule | What the app does |
|---|---|
| Use the follow-ups | Follow-ups for the asker show with the card, with a nudge to make up your own. A kid asking also gets five picture starters (Why? / What happened next? / How did it feel? / Who was there? / Tell me more!) |
| Take turns | The acorn passes after most cards; sometimes the grown-up goes first. A card's `swap` turns the question round for the second person, or keeps it to one answer |
| The kid picks and can pass | The kid picks the place and the card. **None of these** and **Pass on this one** are always visible and guilt-free, with no count shown |
| Listen, don't fix | The first time each place opens, a short note shows that place's tip ("Name what you hear and resist solving it") |
| Tell your own stories | Family lore cards flip the roles: the kid asks and the grown-up answers |
| Stay calm if something heavy comes up | Depth-3 cards carry a gentle reminder for the grown-up. When the grown-up answers a depth-2 or 3 card: "Answer for real, at a size they can carry." |

Left out on purpose, as in the library: grades, chores, behavior. No streaks, scores, or "you've answered 40 cards!" pressure.

## The world

The home screen is an illustrated map of the woodland. Each of the thirteen categories is a place on it.

| Category | Place | Mood |
|---|---|---|
| Warm-ups | **Mushroom Fair**: a toadstool carnival with lantern strings and a tiny Ferris wheel | silly, bright |
| Your day, sideways | **Stepping-Stone Brook**: each stone is a moment from today | breezy, morning light |
| Wonder | **Fossil Falls**: a waterfall over a cliff full of fossils, with a crystal cave behind it | misty, wide-eyed |
| Remember when | **Lantern Oak**: an ancient oak hung with glowing memory jars | golden, nostalgic |
| Family lore | **Badger's Burrow**: a cozy den with a story chair, old photos, and maps | warm firelight, earthy |
| Roots and relatives | **Gathering Willow**: a long table under a huge willow where everyone's relatives meet | crowded, loving |
| Feelings | **Weather Meadow**: a meadow whose sky changes with feelings (sun, rain, rainbow, storm) | shifting skies |
| Thanks and kindness | **Honeybee Orchard**: fruit trees, beehives, and baskets left on doorsteps | sunny, generous |
| Friends and people | **Treehouse Village**: homes joined by rope bridges | lively, dappled green |
| Screens, games and AI | **Firefly Arcade**: a hollow-log arcade lit by fireflies, with a magic-lantern show and a clockwork beetle | glowing, playful |
| Big questions | **Owl's Observatory**: a hilltop telescope under the stars | deep blue, starry |
| Future you | **Seedling Ridge**: saplings and winding paths toward a far horizon | dawn, hopeful |
| You and me | **Hearth Hollow**: a fireside nook with two chairs | intimate, amber |

### The cast

A mixed-species found family, so any family shape can see itself in them without the art picking a skin tone, culture, or household structure.

- **Hazel**: a young red squirrel, the acorn-holder and the app's face
- **Bramble**: a badger, steady grown-up and storyteller (Badger's Burrow)
- **Fern**: a fox, the older sibling with teen energy
- **Pip**: a tiny field mouse, the littlest
- **Olwen**: an owl, the grandparent figure who keeps the observatory

Cast sheets are approved and live in `art/refs/cast/`. Every render that shows a character attaches its sheet.

## Core loop: the acorn ritual

1. **Map.** The kid taps a place, or "Surprise me" picks one.
2. **Pick.** Three face-down cards fan out (illustrated backs in that place's style). The kid taps one.
3. **Flip.** The card flips to show its vignette, the prompt, and its depth (one to three acorns).
4. **Acorn.** The acorn shows who answers first. It's usually the kid; about one card in four, the grown-up goes first. Family lore cards flip this: the kid reads the question to the grown-up.
5. **Follow-ups.** The asker's follow-ups show under the card straight away, ending with a nudge that names whoever answered: "Then ask your own question about what Maya said." A kid asking gets picture starters too.
6. **Pass the acorn.** One tap hands the turn over. The other person answers the same card, or the card's turned-round `swap` question. Some cards have only one answer.
7. **Next.** **Next card** deals three new cards in the same place. **Pass on this one** is there until the last answer, and **None of these** before a card is picked.
8. **Lay it on the table.** Any card can open full-screen with nothing to press, the screen kept awake, and **Turn it around** to face the person across the table.
9. **Put the acorn away.** After four finished cards, Hazel offers to stop ("That's a good sitting"), with **One more** beside it; she asks again every two cards after that. Stopping ends on one shared closing question. The count is never shown.

### The table

- Two people, one kid and one grown-up, is the classic game, and plays exactly as described above. A test replays every card in the library at a two-person table against the original two-person rules.
- Up to six can sit at the table, in any mix, as long as there's at least one kid and one grown-up. Everyone is a row on the "Who's at the table?" sheet, changed in place: a kid has an animal, a name and an age; a grown-up an animal and a name. Names are optional. An unnamed grown-up is "the grown-up", then "grown-up 2". A lone unnamed kid is "the kid"; with several kids, an unnamed one goes by their animal ("the fox").
- **Picking.** Kids with an age take turns picking, in seat order; the turn moves on with each finished card. Cards come from the picker's age band. If a younger kid is at the table, depth-3 cards are left out.
- **Answering.** Everyone who can answer a card does, one at a time. The picker goes first (a grown-up about one card in four; always a grown-up at Badger's Burrow). *Pass the acorn* sends it to the next person round the table who hasn't answered; with three or more, tapping someone's seat passes it to them instead. Anyone who'd rather not answer just passes it on. *Next card* ends a card early.
- **One-way cards.** A card's own words are for the side it was written for, and its turned-round words (`swap`) for the other side. `none` cards are answered only by the side they're written for. Whoever passed the acorn asks, unless the words need someone else: the card's own words are asked by the other side, and turned-round words by the card's own side. That keeps a sibling from asking a sibling "What do I do that makes you mad?".

### Age and depth

- **Age band** (5–8, 9–12, 13+) filters the deck. Each kid has their own, picked on the "Who's at the table?" sheet; picking the first kid's age is all a new family has to do. Cards from one band younger are mixed in at a lower rate, since most prompts also work one band up.
- **Depth** is always shown on the card as one to three acorns. All depths are available and the kid chooses. Each set of three face-down cards leans toward depth 1 early in a sitting and toward deeper cards as it goes on, but never hides any.

### Kids (on-device only)

- Every kid at the table is saved with an age band, the animal they pick as their avatar, and a name if they give one. No birthdays, no last names, no photos. All three can be changed later on the same sheet.
- Remembers which cards each kid has seen or passed and avoids repeats until the deck runs out. With several kids at the table, a card picked counts as seen for all of them.
- Stored in `localStorage` on the device only. "Forget everything" is one tap in settings.
- Taking a named kid off the table keeps them saved, so they can come back with their cards remembered; a kid without a name is forgotten when they leave. Saved data from older versions is carried over on first load.

## Data

`content/prompts.json` is the source of truth. Each card:

```json
{ "id": "warmups-05", "age": "5-8", "depth": 1, "asker": "grownup",
  "prompt": "What would you name a pet dragon?",
  "followUps": ["Where would it sleep?", "What would it eat?"] }
```

IDs are permanent: art files and saved history key off them. New cards get new IDs and are never renumbered. `asker` is `kid` for Family lore and `grownup` for everything else.

Prompts are written in the asker's voice: "you" is whoever answers and "I" is whoever asks.

`swap` says what happens when the acorn passes:

- left out, or `"same"`: both answer the card as written. Most cards work both ways round
- `"none"`: one answer only. Used for stories only the grown-up has (the day I came into your life), and for cards that would turn into the grown-up criticising the kid if turned round (what do I do that makes you mad?)
- any other text: the question turned round for the second person, such as "What do you want to be when you grow up?" for a Family lore card about the grown-up's childhood

Every Family lore card sets `swap` explicitly, and "You're the boss" cards are always `"none"`. The card's follow-ups go with its own words; a turned-round question gets the starters instead.

Two more optional fields mark cards that aren't a plain question:

- `kind`: one of `choice` (this or that), `guess` (guess first), `story` (tell the story), `draw`, `act`, `starter` (finish this), `checkin`, `ask` (the acorn holder makes up the questions) or `boss` (the kid runs the game). The card shows the kind's label, and a one-line "how to play" appears under the acorn. Labels and lines live in `KINDS` in `src/data.ts`.
- `cue`: a line for this card that replaces the kind's "how to play".

Every card has at least two follow-ups, and at least one that can't be answered yes or no. Edit the library through `scripts/content/lib.mjs`, which keeps the one-card-per-line layout. `npm run content:check` enforces these rules (plus prompt length, ids, bands, kinds and `swap`), and the deploy runs it before building.

## Art direction

**Style:** folk relief print (linocut and woodblock): bold carved shapes, gouge marks and hatching, slight ink misregistration, a few inks per place on cream paper. Chosen from six Gemini explorations; the style bible is `art/style.json` plus the reference images in `art/refs/`.

**Assets for v1:**

| Asset | Count | Notes |
|---|---|---|
| Style explorations | 4 to 6 | Pick one, which becomes the style bible |
| Cast sheet | 5 characters | Turnaround and expression references used for consistency in all later art |
| Woodland map | 1 | Home screen, with thirteen places laid out |
| Place scenes | 13 | Hero art for each place, plus a card-back pattern per place |
| Card vignettes | 522 | One per prompt, showing what it asks about |
| Title lockup and app icon | 2 to 3 | |

**Pipeline** (`art/` and `scripts/art/`, run locally, never in CI):

1. **Briefs.** A Gemini text model drafts a one-line vignette brief for each card (subject, which cast member, place), saved to `art/briefs.json` for review and hand edits.
2. **Generate.** A Gemini image model renders each brief using the style bible prompt plus approved cast and style reference images, so 522 images look like one artist made them. Raw output goes to git-ignored `art/_raw/`.
3. **Review.** A local contact-sheet page shows every image to approve or send back with a note, and re-runs only what was sent back.
4. **Publish.** Approved images are cropped and compressed to WebP/AVIF at two sizes into `public/art/`, which is what ships.

The only thing sent to Gemini is prompt text, briefs, and reference images. The API key is read from `GEMINI_API_KEY` (shell env or git-ignored `.env`) and is never committed or shipped to the browser.

## Tech

- Vite + React + TypeScript, with Motion for the card fan, flip, and acorn animations
- Pure static build. GitHub Actions builds and deploys to Pages on push to `main`
- Mobile-first: one phone at a table is the main use. Works on tablets and desktop
- Respects reduced-motion settings, and the cards stay readable at large text sizes
- The rules of a card in play (who answers, who asks, swaps, follow-ups, when to offer a rest) live in `src/play.ts`, and who's at the table in `src/store.ts`, as plain functions and a reducer, tested with Vitest (`npm test`) alongside the deal and the card checker. The deploy runs the tests before building
- No analytics, cookies, or third-party scripts at runtime

## Not in v1 (planned later)

Read-aloud voices, setting modes (dinner, car, bedtime), offline install (PWA), printable deck, translations.

## License

- Code: MIT
- Prompts and art: CC BY-NC-SA 4.0. Anyone can use, share, and remix with credit, but not sell.
