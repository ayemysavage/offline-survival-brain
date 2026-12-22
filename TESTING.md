# Testing and offline acceptance record

This page records what was actually checked for the 2026-12-22 update,
including the browser checks done in a cloud VM. It also lists the checks that
must be done on real phones and with real new users before we can call them
done.

Last updated: 2026-12-22. App version: `offline-survival-v17`.
Library: 177 guides, 25 categories, 1175 search chunks.

## 1. Automated checks (run and passed)

Run these from the repository root after any guide or app change:

```bash
python3 scripts/check_library.py
python3 -m unittest discover -s scripts -p "test_*.py" -v
python3 scripts/verify_build.py
```

| Check | Command | Observed result on 2026-12-22 |
| --- | --- | --- |
| Guide checker | `python3 scripts/check_library.py` | Exit 0. `PASS`. `ERRORS: 0`, `WARNINGS: 0`. It checked 177 guides, category READMEs, section order, outside-help and AI wording, links, line length, and core numbers. |
| Checker self-tests | `python3 -m unittest discover -s scripts -p "test_*.py" -v` | Exit 0. `Ran 10 tests`, `OK`. These cover the core-number checks, including known-bad lines that must fail and qualified safe lines that must pass. |
| Build-drift check | `python3 scripts/verify_build.py` | Exit 0. `PASS: generated files match a fresh rebuild; app version offline-survival-v17 agrees everywhere.` It rebuilds all five outputs in a temp copy and compares JSON, HTML, and ZIP bytes; ZIP files use fixed timestamps. |
| Version agreement | `scripts/verify_build.py` | `offline-survival-v17` agrees in `web-app/sw.js`, `web-app/app.js`, and `web-app/index.html`. |
| Build outputs | Builder commands in README | Index: 177 manuals, 25 categories, 1175 chunks. Single file: 177 guides. Print master: 177 guides. Field handbook: 14 of 177 guides, builder reports about 12,229 words. Share pack: 44 files, with handbook listed in `START-HERE.txt`. |

### Handbook print measurement

The field handbook was opened in headless Chromium and printed to PDF at A4
size. Observed: 14 guide articles, 14 contents entries, a print button, and a
**35-page A4 PDF** (about 480 KB). This is a software print preview, not a
physical printer test.

## 2. Mobile-size and offline browser check

These checks ran in the cloud preview browser (headless Chromium through the
Freebuff preview tools) against the local preview server, not on a physical
phone.

| Step | Mode | Observed result |
| --- | --- | --- |
| Load `/web-app/` at 360 × 640 viewport | Online | Page title `Offline Survival Brain`; version text `offline-survival-v17`; search intro says `Search 177 field guides`. Service worker active and controlling the page. |
| Seed an old `offline-survival-v16-shell` cache, remove the registration, then reload | Online | New worker installed all 25 category files and the shell; after activation finished, the old cache was gone and only `offline-survival-v17-shell` remained. |
| Open **Offline check** | Online | Status: `Ready offline. The app, full index, and all category files are saved.` Rows showed cache `offline-survival-v17-shell`, app shell cached, full index cached, low-memory files `25 of 25`, app version `offline-survival-v17`, and `177 guides`. |
| Block network in the browser context (`context.setOffline(true)`), reload | Emulated offline | Page reloaded with the app shell and version `offline-survival-v17`; service worker controlled the page. A direct fetch to `https://example.com/` failed, while cached app files still loaded. |
| Search and open guides | Emulated offline | All three tasks below returned results and opened full guides. |
| Search new gap guides | Emulated offline | Queries returned the new titles: `Seizures, Stroke, and Low Blood Sugar — Time-Critical First Aid`, `Swallowed Poisons and Medicine Overdose — First Aid`, `Drowning, Ice Water, and Safe Water Rescue`, and `Local Identification Sheets — Build and Check a Regional Guide`. |
| Turn on **Low-memory mode**, pick `Medical and Trauma`, search `seizure` | Emulated offline | 9 matches shown in the category. Opened `Seizures, Stroke, and Low Blood Sugar — Time-Critical First Aid`; it had `Danger signs` and `If no help is coming` headings. |
| Turn low-memory mode off | Emulated offline | Search returned to the full library, but the category dropdown stayed on `Medical and Trauma` until it was set back to `All manuals (177)`. |

Offline emulation note: Chromium in this VM kept `navigator.onLine` as `true`
and the Offline check network row said `Online` while external fetches were
blocked. The reload, search, and guide opening still worked from the service
worker cache. Because of this browser quirk, the real Airplane Mode checklist
below is still required.

## 3. Scripted usability tasks (operator-run, not new users)

These tasks were run as a single operator in the same headless mobile-size
browser, offline, with the category filter set to `All manuals (177)`. They
check the path a new user would take; they are not a substitute for testing
with real people.

| Task | Query typed | Result | What happened |
| --- | --- | --- | --- |
| Find first aid for severe bleeding | `what to do for heavy bleeding` | 38 matches | Top result `Bleeding and Trauma — First Actions`; opened offline and showed danger signs. Good path. |
| Find what to do for a burn | `how to treat a burn` | 141 matches (top 50 shown) | Top result `Burns, Smoke, Heat, and Cold`; opened offline and showed danger signs. Good path. |
| Find how to make dirty water safe | `how to make dirty water safe` | 250 matches (top 50 shown) | Top result was `Community and Village Water Systems`, not the direct treatment guide. A second query, `drinking water disinfection boil`, put `Drinking Water Disinfection` first, and it opened offline. Finding: plain `dirty water` words do not point straight to the disinfection guide; add a search phrase later or point users to `make water safe`. |

Observed search behavior to keep in mind:

- Search is term-based and returns many related guides. Showing `top 50` for
  common words is expected.
- After low-memory mode, the category dropdown keeps its old choice. A user
  must set it back to `All manuals` to search everything again. This is worth
  making clearer in the UI later.
- Counts are for the current build and can change when guides are edited.

## 4. Real-phone Airplane Mode checklist (pending)

Not done in the VM. A physical phone must be used. Test at least one low-end
Android phone and, if possible, one iPhone.

1. Open the live app URL in the phone browser while online. Wait for the
   **Offline check** to say `Ready offline`.
2. Optional: use the browser menu to install or add the app to the home screen.
   Open the installed copy once online and run **Offline check** again.
3. Turn on Airplane Mode. Turn off Wi-Fi and mobile data. Close the browser or
   app completely, then reopen it.
4. Record whether the app opens, the version text shows `offline-survival-v17`,
   and **Offline check** shows the cache, app shell, full index, and 25 of 25
   category files.
5. With Airplane Mode still on, search `severe bleeding`, `burn`, and
   `drinking water disinfection`. Open each guide. Check that text and headings
   load and that no network error appears.
6. Turn on **Low-memory mode**, pick a category, search inside it, open a guide,
   then turn it off and set the category back to `All manuals`.
7. Test one save action: mark a guide practiced or bookmark it, close the app,
   reopen it offline, and confirm the mark is still there. Export a backup from
   **Display & data** and check that a file is created.
8. Turn Airplane Mode off and reopen online. Confirm the app still works and
   data marks remain.

Record here when done:

| Date | Device / OS | Browser or installed app | Result | Notes |
| --- | --- | --- | --- | --- |
| Pending |  |  |  |  |

## 5. New-user usability test plan (pending)

Not done. No outside participant has tested the app yet. Use 3 to 5 people who
have not seen the app before, on a phone, after a short one-minute intro. Do not
coach during the tasks.

Give each person these three tasks, one at a time:

1. "Find what to do for a bad burn."
2. "Find first aid for heavy bleeding."
3. "Find how to make dirty water safe to drink."

For each task record: time to open a useful guide, taps or searches, whether the
person found the right guide, what confused them, and any words they typed that
failed. Ask them to think aloud. Stop if they give up after about two minutes
and note where they stopped. Do not collect personal health details.

Also ask one short question at the end: "What would make this easier to use on
your phone?" Record only role or experience level, not names.

Record here when done:

| Date | Participant (code only) | Task results 1 / 2 / 3 | Confusions or failed queries | Notes |
| --- | --- | --- | --- | --- |
| Pending |  |  |  |  |

## 6. Not tested in this VM

- Real low-end Android phone and iPhone in Airplane Mode, including installed
  PWA behavior and storage persistence.
- Real physical printing of `field-handbook.html` or `print-master.html`. Only
  a headless A4 PDF page count was measured for the handbook.
- Browsers other than the preview Chromium build: Firefox, Safari, and iOS
  WebKit.
- A new-user study with outside participants.
- Human review of the draft Spanish pilot in `translations/es/`. It remains
  unshipped until two fluent reviewers sign the checklist.
- Very long offline use, storage quota limits, and real low-memory device speed.
