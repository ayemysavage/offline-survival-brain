# Testing and offline acceptance record

This page records what was actually checked for the 2026-12-22 and 2026-12-24
updates, including the browser checks done in a cloud VM. It also lists the
checks that must be done on real phones and with real new users before we can
call them done.

Last updated: 2026-12-24. App version: `offline-survival-v20`.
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

Re-run for `offline-survival-v20` on 2026-12-24: guide checker exit 0
(`PASS`, `ERRORS: 0`, `WARNINGS: 0`); checker self-tests `Ran 10 tests`, `OK`;
`scripts/verify_build.py` exit 0 (`PASS: generated files match a fresh rebuild;
app version offline-survival-v20 agrees everywhere.`). `verify_build.py` also
checked that all 18 pinned guide IDs in `QUERY_GUIDE_RULES` exist in the index
and that all 63 query-to-guide cases in `scripts/search_regressions.json` pass.

### Design refresh checks (2026-12-24, v20)

These checks ran in the cloud preview browser (headless Chromium) at 1280 × 1000
and 390 × 844, with one extra check at 320 × 720.

| Check | Observed result |
| --- | --- |
| First load at 1280 × 1000 | Page height was 1,486 px (the v19 idle page was 24,720 px tall). The results area held one **Browse all 177 guides** card, the status line was hidden, 6 quick-question cards showed, and **More questions**, **Emergency helper**, **Filters**, and the practice checklist were closed. |
| Type `dirty water` | 67 matches with **Drinking Water Disinfection** first. Results showed in two columns at 1280 px. Clear search returned to the single browse card and hid the status line. |
| Filters | **Filters** opened the category, confidence, and section picker. Picking `Medical and Trauma` showed 6 manuals, the **Filter on** bar, and a `1` badge on the Filters button. Search `seizure` gave 9 matches. **Show all manuals** cleared the bar and badge and returned the idle browse card. |
| Emergency helper | The folded row opened the question tree. Choosing `Heavy bleeding` showed a tip and `Open: Bleeding and Trauma — First Actions`. That button opened the guide. **Start over** returned to the first question. |
| First 5 minutes | Five numbered cards showed. The first card opened `Bleeding and Trauma — First Actions`; the close button returned to the page. |
| Quick questions | 6 cards showed. **More questions** revealed 23 more cards in 4 groups and changed to **Fewer questions**. All 29 buttons placed the expected guide first. |
| Practice checklist | **Open practice checklist** revealed 20 tasks in 4 stage cards. Ticking one showed `1 of 20 practiced`; **Reset ticks** returned to `0 of 20`. **Find guide** for `severe bleeding CPR` searched the library and led with `Bleeding and Trauma — First Actions`. |
| Menu and dialogs | **Menu** opened a panel with **Browse all manuals**, **Offline check**, and **Display & data**. **Browse all manuals** closed the menu and opened a dialog with 177 A–Z cards. **Offline check** reached ready with the v20 cache. **Display & data** showed `offline-survival-v20`; choosing **Light** changed the page to the warm paper theme and the browser theme color to `#f5f1e8`; Dark restored it. |
| Low-memory mode | Turning it on showed 25 category cards. Loading `Medical and Trauma` showed 6 manuals and a `1` filter badge. Search `seizure` gave 9 matches. Turning it off returned to **All manuals (177)**, hid the badge and bar, and showed the idle browse card. |
| Mobile width | At 390 × 844 there was no sideways scroll. Search `bleach drops in water` gave 60 matches with **Drinking Water Disinfection** first. At 320 × 720 there was still no sideways scroll; the header showed `Survival Brain` on one line, the filters drawer fit, and the browse dialog fit from 12 px to 308 px inside the 320 px viewport. |
| Print emulation | In print media with the guide print class on, the app shell was hidden, the guide dialog was shown as a block, the action row was hidden, and the guide text was visible. This is CSS emulation, not a physical print test. |
| Idle browse card | Clicking the **Browse all 177 guides** card opened the library dialog with 177 items. |
| Keyboard focus | After closing the library dialog with Escape, the offline dialog with its close button, and Display & data with its close button, focus went back to the Menu button. While the menu was open its label was `Close library menu`; after close it was `Open library menu`. |
| Light theme contrast | Light theme tokens were `--dim: #5f6b62` and `--eyebrow: #56645a`. Their contrast was 5.58:1 and 6.24:1 on white, and 4.94:1 and 5.52:1 on `--surface-2`. Both pass 4.5:1. |
| Small-screen placeholder | The search placeholder was `Search manuals…` and fit inside the 320 px search box. |

After the design audit pass, the light theme dim and eyebrow colors were
darkened and focus return from Menu dialogs was fixed and rechecked.

### Handbook print measurement

The field handbook was opened in headless Chromium and printed to PDF at A4
size. Observed: 14 guide articles, 14 contents entries, a print button, and a
**35-page A4 PDF** (about 480 KB). This is a software print preview, not a
physical printer test.

### Search and filter checks (2026-12-24, v19 search logic)

These checks ran in the cloud preview browser (headless Chromium) against the
local preview server. Match counts are for this build.

**Plain-language and urgent queries.** Each row shows the first result card in
v19 (same search logic as v20). Before this update, the queries marked *fixed* led with the wrong guide.

| Query | First result in v19 | Matches |
| --- | --- | --- |
| `how to make dirty water safe` (fixed) | Drinking Water Disinfection | 67 |
| `dirty water` (fixed) | Drinking Water Disinfection | 67 |
| `how much bleach to put in water` (fixed) | Drinking Water Disinfection | 71 |
| `boil water` (fixed) | Drinking Water Disinfection | 69 |
| `how do I clean dirty water` (fixed) | Drinking Water Disinfection | 108 |
| `how do I store water` (fixed) | Water Storage and Emergency Supply | 144 |
| `safe water storage` (fixed) | Water Storage and Emergency Supply | 129 |
| `clean water storage` (fixed) | Water Storage and Emergency Supply | 137 |
| `how to make a water tank` (fixed) | Water Storage and Emergency Supply | 143 |
| `How do I find and treat water in a desert, snow, or flood?` | Hard-Condition Water — Desert, High Mountain, Frozen Ground, and Flood Water | 105 |
| `flood water` | Hard-Condition Water — Desert, High Mountain, Frozen Ground, and Flood Water | 111 |
| `took too many pills` (fixed) | Swallowed Poisons and Medicine Overdose — First Aid | 47 |
| `How do I help someone who took too much drug or alcohol?` (fixed) | Swallowed Poisons and Medicine Overdose — First Aid | 80 |
| `allergic reaction` (fixed) | Wounds, Bites, and Austere Care | 43 |
| `What should I do for a severe allergic reaction?` (fixed) | Wounds, Bites, and Austere Care | 34 |
| `heat stroke` (fixed) | Burns, Smoke, Heat, and Cold | 94 |
| `sunstroke` (fixed) | Burns, Smoke, Heat, and Cold | 95 |
| `heat exhaustion` | Burns, Smoke, Heat, and Cold | 88 |
| `heat stroke in dog` (fixed) | Working Dogs and Livestock Guardians | 129 |
| `dog dehydration` (fixed) | Working Dogs and Livestock Guardians | 106 |
| `heat stroke in chickens` (fixed) | Poultry Care, Housing, and Parasites | 139 |
| `dehydration in animals` (fixed) | Livestock Health, Signs of Illness, and Vet Kit | 141 |
| `dehydration` (fixed) | Medicine Labels, Rehydration, and Pain Care Without a Pharmacy | 104 |
| `heart attack` (fixed) | Chronic Illness and Medicines Without a Pharmacy | 50 |
| `cardiac arrest` (fixed) | Airway, Choking, and CPR | 34 |
| `heart stopped` (fixed) | Airway, Choking, and CPR | 53 |
| `no pulse` (fixed) | Airway, Choking, and CPR | 35 |
| `sepsis` (fixed) | Home Infection Control and Isolation | 97 |
| `blood poisoning` (fixed) | Home Infection Control and Isolation | 64 |
| `septic tank` (fixed) | Home Plumbing, Tanks, and Gravity Systems | 27 |
| `cut glass` (fixed) | Glassmaking and Window Glass | 26 |
| `cut hand on glass` (fixed) | Bleeding and Trauma — First Actions | 31 |
| `dog bite` (fixed) | Wounds, Bites, and Austere Care | 15 |
| `knife wound` (fixed) | Bleeding and Trauma — First Actions | 42 |
| `fever in baby` (fixed) | Child Health, Common Illness, and Warning Signs | 133 |
| `What should I do during an earthquake?` (fixed) | Earthquakes, Tsunamis, and Landslides | 77 |
| `flood safety` (fixed) | Floods and Flash Floods | 87 |
| `What should I do for a landslide, wildfire, volcano, or winter storm?` | Regional Hazard Sheets — Eight Printable Plans | 118 |
| `choking baby` (fixed) | Airway, Choking, and CPR | 35 |

All 29 quick-question buttons and all 20 **Start here** "Find guide" links were
run in the browser in v19, and all 29 were run again in v20. Each placed the expected guide first. Before this
update, three quick questions led with the wrong guide: severe allergic
reaction (Medicine Labels first), overdose (Addiction, Alcohol, and Substance
Use first), and earthquake (Regional Hazard Sheets first).

**Filter bar and low-memory reset.**

| Step | Observed result |
| --- | --- |
| Open **Filters**, pick category `Medical and Trauma` | Status: `6 manuals in Medical and Trauma`. **Filter on** bar showed `Filter on: category: Medical and Trauma` with a `Show all manuals` button. The Filters button showed a `1` badge. |
| Press `Show all manuals` | Picker returned to `All manuals (177)`. Bar and badge hidden; with an empty search, the idle **Browse all 177 guides** card showed. (This row was rechecked in v20.) |
| Pick confidence `High`, search `seizure` | Status: `36 matches for “seizure” (high confidence)`. Bar showed `Filter on: confidence: high`. |
| Press `Show all manuals` | Confidence returned to all. Status: `38 matches for “seizure”`. Bar hidden. |
| Turn on **Low-memory mode** | Picker showed 25 category cards. Bar hidden. |
| Open `Medical and Trauma`, search `seizure` | Status: `9 matches for “seizure” (in Medical and Trauma)`. Bar showed `Filter on: category: Medical and Trauma` with no clear button (the category stays loaded in this mode). |
| Turn off **Low-memory mode** | With an empty search, the idle browse card showed; category picker showed `All manuals (177)` and the badge and bar were hidden. (Rechecked in v20.) |
| In low-memory mode with `Medical and Trauma` loaded, import a backup with low-memory mode off | After the full index finished loading: status `38 matches for “seizure”`, category picker `All manuals (177)`, low-memory checkbox off, bar hidden. |

With a category filter on, an observer on the **Filter on** bar recorded 0
changes while two queries were typed. The bar has no `role` attribute; the
status line above the results is still the live region.

**Offline check after the v20 update.**

- **Offline check** showed: `Ready offline. The app, full index, and all category files are saved.` Rows showed cache `offline-survival-v20-shell`, app shell cached, full index cached, low-memory files `25 of 25`, app version `offline-survival-v20`, and `177 guides`.
- A seeded old `offline-survival-v19-shell` cache was removed after the v20 worker activated; only `offline-survival-v20-shell` remained (35 cached entries).
- With network blocked (`context.setOffline(true)`) and a reload, the app loaded at `offline-survival-v20`, controlled by the service worker, and a direct fetch to `https://example.com/` failed. Search `dirty water` returned 67 matches with **Drinking Water Disinfection** first. Opening that guide showed 3,656 characters of text and the sections `Danger signs`, `If no help is coming`, `Do this now`, `Do not`, `Lesser-known`, and `Limits`.
- The result list still has no `aria-live`; the status line above it still announces match counts.

## 2. Mobile-size and offline browser check

These checks ran on 2026-12-22 for v17 in the cloud preview browser (headless
Chromium through the Freebuff preview tools) against the local preview server,
not on a physical phone. The v20 checks are in Section 1.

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
| Find how to make dirty water safe | `how to make dirty water safe` | 250 matches (top 50 shown) | Top result was `Community and Village Water Systems`, not the direct treatment guide. A second query, `drinking water disinfection boil`, put `Drinking Water Disinfection` first, and it opened offline. Finding (fixed in v19): plain `dirty water` words now lead with `Drinking Water Disinfection`; see the v19 checks in Section 1. |

Observed search behavior to keep in mind:

- Search is term-based and returns many related guides. Showing `top 50` for
  common words is expected.
- After low-memory mode, the category dropdown kept its old choice in v17.
  Fixed in v19: turning low-memory mode off resets the picker to `All manuals`,
  and the `Filter on` bar shows active filters with a one-tap clear.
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
4. Record whether the app opens, the version text shows `offline-survival-v20`,
   and **Offline check** shows the cache, app shell, full index, and 25 of 25
   category files.
5. With Airplane Mode still on, search `severe bleeding`, `burn`, and
   `dirty water`. Open each guide. Check that text and headings load and that no
   network error appears. `dirty water` should lead with
   `Drinking Water Disinfection`.
6. Turn on **Low-memory mode**, pick a category, search inside it, open a guide,
   then turn it off and check that the category picker returns to
   `All manuals`.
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
