# Language packs

The app can load a translated library with the same app shell. A language pack
has its own search index and its own translated guides. The language menu is in
**Display & data -> Language**.

No translated guide pack ships by default. Safety, medical, and technical facts
must be translated by a fluent person who checks the numbers and warnings. Do
not ship machine-translated safety instructions without human review.

## Add a language pack

1. Make a translated copy of the knowledge base in a folder named
   `knowledge-base-<code>/`, for example `knowledge-base-es/`. Keep the same
   category folder names. Each guide must keep the standard sections and the
   same measurements as the English guide.
2. Make sure each translated category has a `README.md` whose first line is the
   translated category name, for example `# 24 — Herramientas de referencia`.
   The app reads that heading for the category menu.
3. Build the pack index from the repository root:

   ```bash
   python3 scripts/build_language_pack.py --code es --name "Español" --source knowledge-base-es --note "Spanish guides, reviewed 2026-12-21"
   ```

   The script writes `web-app/lang/<code>/survival-index.json` and adds the
   language to `web-app/lang/index.json`. It uses the same standard-library
   builder as the English index.
4. Check the pack in the app: open **Display & data**, pick the language, and
   search for a phrase from a translated guide. Then switch back to English.
5. Bump `VERSION` in `web-app/sw.js`, run
   `python3 scripts/build_survival_index.py`, and redeploy. The service worker
   pre-caches the language registry and each pack index listed there.

## Pilot translation (draft only)

A draft Spanish first-5-minutes card is in `translations/es/`. It is not shipped and not listed in
`web-app/lang/index.json`. Two human reviewers must sign its checklist before any Spanish text is
added to the app. See `translations/es/README.md`.

## Notes and limits

- Language packs use the full index. Low-memory mode is off while a translated
  pack is active.
- Missing guides do not fall back to English inside a pack. A pack shows exactly
  the guides in its translated folder, so readers know which guides were
  reviewed in their language.
- The pack index must be listed in `web-app/lang/index.json` to work offline.
- Pack guides follow the same no-outside-help rule: never tell the reader to
  call emergency services or wait for rescue.
