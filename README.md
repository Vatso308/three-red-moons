# Three Red Moons: character creator

A static website for building characters for Three Red Moons, an unofficial weird west supplement for Pathfinder 2e. It has no server, no accounts and no build step.

- `data/` holds the rules, and `data/actions.json` the official actions shown on the sheet. A rules change is an edit here, plus a new entry in `data/version.json` that lists the ids that changed, so older characters can point them out.
- `js/engine.js` works out every number and every warning. It has no browser code.
- `test/` checks the engine against characters worked out by hand. Run `npm test` with Node 22 or later.

Before publishing, run `npm run stamp`, so that browsers fetch the new files instead of their saved ones.

To try it locally, run `python3 -m http.server` in this folder and open http://localhost:8000.

Characters stay in the visitor's browser. A shared link holds the character after the `#`, so it is never sent to the server.

## Licenses

Three Red Moons isn't published or endorsed by Paizo Inc. Official Pathfinder rules are used under the [ORC License](licenses/ORC.md) and, for older books, the [Open Game License 1.0a](licenses/OGL.md). Each feat in `data/feats.json` names its book and license. The fonts are under the SIL Open Font License, except Special Elite, which is under the Apache License 2.0.
