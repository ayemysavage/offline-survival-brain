# Pilot translation — Spanish (draft, not shipped)

This folder holds a draft Spanish translation for the first pilot language pack. It is **not
shipped in the app** and is **not reviewed**. The language menu in `web-app/lang/index.json`
still lists English only.

## What is here

- `first-5-minutes-card.md` — draft translation of the pocket card "First 5 Minutes", with the
  English source beside it for review.
- `first-5-minutes-card.html` — printable draft card. It carries a visible draft warning.
- `review-checklist.md` — the sign-off list that two human reviewers must complete.

## Why it is only a draft

Safety, medical, and technical text must be translated and checked by a fluent human. Machine
translation or a single bilingual speaker is not enough for medical instructions. Until two
reviewers sign the checklist:

1. Do not add Spanish to `web-app/lang/index.json`.
2. Do not put the draft card in the share pack or field handbook.
3. Keep the English source next to every translated line for checking.

## Promote the pilot after review

1. Complete `review-checklist.md` with two named reviewers and a date.
2. Create `knowledge-base-es/24-reference-tools/README.md` with the translated category heading
   on the first line.
3. Add the reviewed guide as
   `knowledge-base-es/24-reference-tools/04-pocket-cards-first-5-minutes.md`. Keep the standard
   sections, frontmatter, and exact numbers from the English guide. Translate only the first card
   for the pilot, or copy the full reviewed guide.
4. Run the language pack builder and test the menu offline:

   ```bash
   python3 scripts/build_language_pack.py --code es --name "Español (revisado 2026-12-22)" \
       --source knowledge-base-es --note "Pilot card reviewed by two humans"
   ```

5. Bump the app version, rebuild all copies, check the language menu in a browser with Airplane
   Mode, and deploy.

The rest of the 177-guide library stays in English until each guide passes the same review.
