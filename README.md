# Pass the Acorn

Free conversation cards for families, set in an illustrated woodland. 522 cards across thirteen places, each with its own folk-print picture. A kid picks a place and a card, the acorn shows who answers first, and the follow-ups open one at a time.

**Play it:** https://jcar.github.io/pass-the-acorn/

No accounts, no tracking, no ads. Optional kid profiles are stored only on your device.

## Run it locally

```bash
npm install
npm run dev
```

## How the art is made

The art is generated with Google's Gemini image models through a local pipeline in `scripts/art/`. It never runs in CI and the API key never ships. See `SPEC.md` for the full pipeline; in short:

| Step | Command |
|---|---|
| Draft a scene brief for each card (editable in `art/briefs.json`) | `npm run art:briefs` |
| Render a set using the style guide and character sheets | `npm run art:render -- cards` |
| Check for stray lettering, defects and off-model characters | `npm run art:qa -- cards` |
| Compress approved art into `public/art/` | `npm run art:publish` |

Put your key in a git-ignored `.env` file as `GEMINI_API_KEY=...` (see `.env.example`).

## License

Code: [MIT](LICENSE). Prompts and art: [CC BY-NC-SA 4.0](LICENSE-CONTENT.md), so they're free to share and remix with credit, but not to sell.
