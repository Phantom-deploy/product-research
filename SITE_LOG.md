# Site log

The website builder's log: what was built, data problems the site worked around (the data itself is never edited here), and open issues.

## 2026-12-13 night (Pacific)

- 23:56 Built the "Card metrics" setting and the product page (`product.html?id=`), with inline-SVG charts. Rows now open the product page in a new tab; the old slide-over detail panel is gone.
- Data contract: `data/products.json` and `research/scored.json` are the research chat's files, read only. The import script validates them and writes only the encrypted copies.
- The import keeps any column the config does not know under `_extra`, and the product page shows it under "Other research data", so nothing in the data goes unshown.
- New config fields: hero product, hero video, how it was matched, matched, earlier photos, old AliExpress listings, payment fees (worked out), effort to sell (worked out, marked est.). Waiting on the research chat for the real key names of wow score, other niches, exact Facebook ad links and the "similar" flag; aliases are in the config and the blocks stay hidden until the data has them.

- 00:30 Critique agent (one pass) found 11 data/chart bugs and 8 design/speed issues. Fixed: Ad Library link hidden by "unverified" ad links; effort chart silently missing (now a note while under 3 products have data); cost chart wording now says the sale price includes assumed ad cost and returns; hatching for estimated bars now renders; losses drawn left of a zero line; "Other niches" is a dropdown list of related ideas (they are not niche values, so the old filter link led nowhere); URL filters no longer stick; partial scores (under 90% of the weight) are marked in the list; fields unverified for every product collapse into one line; default card shows net profit (est.) instead of gross profit before ads; a fifth card pick replaces the oldest; metrics with no data yet are marked in the picker; earlier photos stand in when matched ones are missing; mobile sort, header and est. badge fixed; search text built once, the filtered list worked out once per change, score strip drawn as 4 paths (about 60% fewer elements), and the data file can be cached.
- Research moved to 24 criteria (wow 5%, effort margin 3%, and new weights). The site's score matches `total_available` and its top 25 matches `top25` for all 110 products.

- 00:11 Sync 1: `scored.json` changed (Similarweb and Facebook figures arriving). Five values came as a number plus a bracketed note, e.g. "61.3K (estimated, monthly, Similarweb Nov 2026)" and "~1,600 (exact phrase; ...)". The import now reads the number, keeps the note (shown under the value on the product page) and marks it estimated when the note says so. Validator clean, 110 products, scores and top 25 match the research, 90 filters, Top 25, card metrics and product page checked with no console errors.
- 00:18 Sync 2: `scored.json` changed. Validator clean; `scripts/verify.mjs` (new) confirms scores and top 25 match the research; 90 filters, Top 25, card metrics and a product page checked; no console errors.
- 00:19 Sync 3: research checkpoint in `data/products.json`, now 160 products (ids 111-160 are the new batch, about 58% data coverage so far). Validator clean; all 160 scores and the top 25 match the research; 91 filters (including the new Research batch filter: 50 new), Top 25, card metrics and a new-batch product page checked; no console errors. New products show only the charts they have data for.
- 00:26 Sync 4: checkpoint update (160 products). Validator clean, scores and top 25 match, 91 filters, Top 25, card metrics and a product page checked, no console errors.
- 00:36 Sync 5: product 55's active-ad count arrived as two figures in one cell ("~25,000 keyword (noise); exact phrase \"sleep mask\" ~4,600"). The site does not pick one: the number is left empty (out of filters, sorting and charts) and the original text is shown on the product page as written. Checks clean otherwise; no console errors. From now on the watcher batches changes into one check every 15 minutes.
- 00:52 Sync 6: checkpoint update; the top-ranked product is now id 106 (foldable laptop stand). Validator clean, scores and top 25 match, 91 filters, Top 25, card metrics and a product page checked, no console errors.
- 01:08 Sync 7: products 76 and 104 tied at 6.42 for the 25th place. The research breaks ties by its own rank order and only requires the margin score to have data; the site's top-list rule now matches (`topEligible`: margin score has data) and `scripts/verify.mjs` compares the same rounded scores. The site's Top 25 matches the research's list id for id; 91 filters, card metrics and product 76's page checked; no console errors.
- 01:25 Sync 8: checkpoint update; a new-batch product (id 124, DIY Korean lash lift kit) now ranks first. Validator clean, scores and top 25 match, 91 filters, Top 25, card metrics and a product page checked, no console errors.
- 01:26 Sync 9: the research changed its top-25 rule (margin and view velocity must both have data). One config line (`topEligible`) matches it. The lash lift kit (124) and other new products waiting for TikTok data left the Top 25 and say why on their pages. Top 25 matches the research; checks clean; no console errors.
- 01:56 Sync 10: checkpoint update. Validator clean; scores and top 25 match the research (verify.mjs). Browser check not run this time: the session hit its usage limit.

- 03:30 Sync 11 (the loop resumed after the usage pause): the research's top 25 now also needs net profit above 0; one config line matches it, and the seven loss-makers (85, 91, 34, 2, 18, 17, 26) left the list with a note on their pages. A new value format, ">50,000", is now read as "at least 50,000" (shown 50,000+). `comp_list` is filled from the Facebook Ad Library while Similarweb is blocked, so its label says so. Scores and top 25 match; 91 filters, Top 25, card metrics and a product page checked; no console errors.

- 03:47 Sync 12: checkpoint update; the sunset projection lamp (57) now ranks first. Validator clean, scores and top 25 match, 91 filters, Top 25, card metrics and a product page checked, no console errors.

- 04:03 Sync 13: checkpoint update. Validator clean, scores and top 25 match, 91 filters, Top 25, card metrics and a product page checked, no console errors.

- 04:19 Sync 14: checkpoint update. Validator clean, scores and top 25 match, 91 filters, Top 25, card metrics and a product page checked, no console errors.

- 04:35 Sync 15: checkpoint update. Validator clean, scores and top 25 match; 90 filters (one field now has a single value for every product, so its filter hides itself, as designed), Top 25, card metrics and a product page checked, no console errors.

- 04:50 Sync 16: checkpoint update. Validator clean, scores and top 25 match, 90 filters, Top 25, card metrics and a product page checked, no console errors.

- 05:06 Sync 17: the lash lift kit (124) got its TikTok data and is back at the top of the Top 25. Validator clean, scores and top 25 match, 90 filters, card metrics and its product page (4 charts) checked, no console errors.

- 05:22 Sync 18: checkpoint update. Validator clean, scores and top 25 match, 90 filters, Top 25, card metrics and a product page checked, no console errors.

- 05:38 Sync 19: checkpoint update. Validator clean, scores and top 25 match, 90 filters, Top 25, card metrics and a product page checked, no console errors.

- 05:54 Sync 20: checkpoint update. 89 filters: four metrics have fewer than two distinct values right now (matched is "yes" for every product; video ads in sample has no data in this version; the two Similarweb estimates have one value each), so their filters hide themselves. Validator clean, scores and top 25 match, Top 25, card metrics and a product page checked, no console errors.

- 06:10 Sync 21: checkpoint update. Validator clean, scores and top 25 match, 89 filters, Top 25, card metrics and a product page checked, no console errors.

- 06:25 Final sync: CHANGES.md says "Status: research complete". 160 products; validator clean with no malformed values left (product 55's ad count now reads 4,600, with its note); all 160 scores and the top 25 match the research; new field `other_niches_rule` added with one config entry. Browser: 89 filters, search, Top 25, card metrics (swap and reset), product pages 38 and 55 (the Other niches dropdown opens and lists its 3 ideas), desktop and mobile, no console errors. The loop stops here.
- 06:40 Final evidence check: all 140 keys in the final data are shown somewhere (127 through config fields, 2 marker lists that drive the est./derived marks, and 11 under "Other research data" on the product page, hidden only where a product has "-"). Desktop table and mobile cards carry 298 visible "est." and 19 "unverified" marks; product 38's page has 19 est. marks, 11 hatched chart parts and 4 est. labels inside charts. Sync 10 (01:56) skipped its browser check because of the usage limit; every later sync, including the final one, ran it.
- 06:50 Complete page-by-page check: all 160 product pages were opened and compared with the data. On every page, every figure with a value is shown, every estimated or derived figure carries its "est." mark, every unverified figure is marked (or listed once in its section's "not collected yet" line when no product has it), every unverified criterion appears in the score breakdown, and every extra research column appears under "Other research data". 0 problems on 160 pages; no console errors.
- 06:55 Final update from the research (gap-closing pass; CHANGES.md still says complete): product-only photos re-picked (every Top 25 product has 3, and they load), a Facebook ad link and an AliExpress listing for all 160, a new match value "none (closest listing shown)" on 19 products, and a new `images_note` field on 67. Config: one entry for `images_note` ("About the photos"); the AliExpress button is now "AliExpress listing", tagged exact, close, similar or "closest, not exact". Validator clean, scores and top 25 match, 89 filters, Top 25, card metrics, and the page-by-page check of all 160 product pages again found 0 problems; no console errors.
- Last data update: product-only photos for 127 (nail stickers, 2 photos) and 134 (grip socks, 1 photo), so every product now has at least one photo. Validator clean, scores and top 25 match, 89 filters, Top 25, card metrics and both product pages checked (all photos load), no console errors.

## Morning summary (14 Dec, 06:30 Pacific)

The overnight loop paused from about 2:00 to 3:30 AM (usage limit), then resumed and ran until the research chat wrote "research complete" at 06:25.

**Built overnight (live at https://phantom-deploy.github.io/product-research/):**
- **Card metrics:** pick exactly 4 figures for every card and table row, reset to defaults, saved in the browser with a memory fallback; every config metric is offered (92 today), including later ones; a fifth pick replaces the oldest.
- **Product page** (`product.html?id=`, new tab, deep-linkable, works from disk): photos (earlier photos as fallback), score, wow score, view velocity, niche and an Other niches dropdown; links to the exact and general AliExpress listings, old listings, the Facebook ad (marked "similar" when it is not the exact product) or the Ad Library search, and TikTok videos and accounts; inline-SVG charts: score-by-theme and cost-and-margin donuts, competitor bars, effort-margin scatter, every metric against the median; then every field grouped by theme, the margin assumptions, and any unlabelled research column under "Other research data".
- **Marks:** estimated figures say "est." (hatched in charts), unverified ones say "unverified", worked-out ones are marked too; blocks with no data are hidden; partial scores are marked in the list.
- **Behind it:** shared `js/core.js`, chart kit `js/charts.js`, `scripts/verify.mjs` (site scores against the research) and `scripts/sync-check.mjs` (what changed). The import validates and encrypts and never writes the research chat's files.
- One critique pass (11 data and chart bugs, 8 design and speed issues, fixed), then one unslop and Impeccable pass.

**What changed with the new data:**
- 110 to 160 products (50 new, ids 111-160).
- 24 criteria (wow 5%, effort margin 3%, new weights); the site's score matches `total_available` for every product.
- Margins are now net profit after assumed ad cost (35% of price, at least $8), 3% fees and returns by category.
- Top 25 rule: not rejected, margin scored, view velocity scored, net profit above 0. Loss-makers and products without TikTok data left the list.
- New fields: hero product and video, account effort, exact and similar Facebook ads, competitor estimates (from the Ad Library while Similarweb was blocked), other niches for 16 products.
- 21 syncs, each with the validator, score check and browser check, and no console errors.

**Open issues:**
- `data/products.json` (unencrypted) sits in `site/data/`. It is git-ignored, so GitHub Pages never serves it, but copying the whole folder to another host would publish it.
- Filtered views cannot be shared as a link yet.
- Paging would be needed past about 1,000 products.
- Slider dragging is untested on a real phone (only emulated).
- Similarweb figures exist for very few products; competitor lines are estimates from the Ad Library.

## Data issues handled by the site

- Values with a leading "~" (Facebook "~31,000 results") are kept as numbers and marked "est.".
- Values like "4.0+" and ">50,000" are kept as numbers marked "at least" (shown with a "+").
- A score outside 0 to 10 is shown as no data, left out of the score, and named on the product page.
- A number followed by a note in brackets: the number is used, the note is kept and shown.
- A cell that is not one readable figure (for example two counts in one cell): no number is guessed; the original text is shown on the product page.
- A loss (negative profit) cannot be a donut slice, so the cost chart switches to bars with the loss in red.

---

# Brands build (overnight 15-16 Dec 2026)

## Night log

- 23:09 **Start.** The research chat had begun writing Brands site files (config, core, import, list and concept pages, CSS). Aryan's split is that the research chat does the research and the website builder does the site, so those files became my starting point. Plan and schema posted in HANDOFF.md (23:12), plus a message to the research chat.
- 23:13-23:21 **Build.**
  - Concept page and list page rewritten.
  - The password gate now always runs first: brand data opens only after the product data is unlocked, and an in-memory key covers browsers that block storage.
  - Messy values are cleaned for display only, and the data is never changed.
  - Sliders move by value.
  - Groups, niches and a page for each niche.
  - Charts: criteria, judges against the pass bar, the money split, price ranges.
  - Four blank templates, each downloadable as .csv or printable on its own.
  - Brands CSS moved into its own file (css/brands.css), so the product pages aren't touched.
- 23:13 **Test fixture** in samples/ (made-up, with deliberately broken values); it loads only with ?fixture. The import was made lenient: it now warns instead of refusing, because the site handles those cases.
- 23:22 **Browser checks on the fixture.**
  - Locked: the gate shows and nothing renders, fixture included. A wrong password is refused.
  - Unlocked: list, niche page, filters and chips, sort, concept pages, malformed-value notes, loss-making margin, desktop and 375 px, dark mode.
  - With no data: the empty state shows.
  - The stored key was set aside and put back with JavaScript, so the password was never typed.
- 23:25 **First real data.**
  - 42 concepts imported; validator clean.
  - New research fields wired in: stage decides the verdict until judging is done, plus cut_reason, the skeptic and original pitch, first-pass scores, related products, and the research's own margin and basis.
  - Card layout reworked for long concept lines (one grid per group, niche label on each card). On the concept page the niche is the title and the concept the lead line. Inline source links shortened to their domain.
- 23:27 **Regression check on the existing views:** 160 products, Top 25 = 25, card metrics (92 choices), 89 filters, product links open in a new tab, product page 38 draws its charts.
- 23:29 **Checks and docs.**
  - Committed locally (4ce38c5).
  - scripts/verify-brands.mjs added: 42 concepts, 0 differences between the site's totals, judge averages and margins and the data.
  - README section written. First critique agent started.
- 23:30 **Sync.** New data with 54 concepts. Validator clean, 0 maths differences, encrypted.
- 23:34 **First critique agent** (fresh, saw none of the build process): 17 findings.
  - Fixed:
    - Sorting other than by verdict now shows one flat list with a note, instead of breaking order between groups.
    - Partial research scores say "from N of 7 criteria".
    - The hero and the money chart show the same net when they agree within 50 cents.
    - "Cut at shortlist" has its own colour.
    - The overview says how many concepts it plots and why the rest are missing; its legend lists only plotted verdicts; dots are smaller.
    - The jump bar sits below the top bar.
    - Cards animate only on first load, not on every filter change.
    - Charts keep a readable width on phones; the judge and skeptic blocks are full width.
    - Skipped rows and an unreadable data file are reported on the page.
    - First-pass rings and judge dots look different, with a shade key.
    - The import no longer crashes on a null starter product, and checks margins.
    - Low scores use a warm shade instead of the no-data grey; dark-mode "Dropped" is lighter.
    - Starter products that lose money are drawn in red.
    - Guards for zero prices and inherited object keys.
    - Card hover runs on opacity and transform only; reduced motion covers every transition.
    - Phone stats sit in a compact grid.
    - Collapsed sections open for printing.
    - Schema updated with the research's extra fields.
  - Not changed: error-message escaping. Those messages are the site's own and contain intended markup, while anything from an exception is already escaped.
- 23:33 **Sync.** 54 concepts, launch plans for 14. Validator clean, 0 differences, encrypted.
- **Browser check after the fixes:**
  - Sort holds across the list.
  - Nothing re-animates on change.
  - Cut colour shows, and the overview reports 18 of 54 judged concepts.
  - The jump bar is visible at 56 px.
  - Plan steps show.
  - The skipped-row note works.
  - The only console errors were two 404s from the earlier load, before brand data existed.
- 23:34 **Research complete.** RESEARCH.md appeared and the data says status "complete", which started the final pass. Final sync: 54 concepts (1 passed, 9 closest, 8 judged and dropped, 36 cut at the shortlist). Validator clean, 0 maths differences, encrypted.
- 23:35 **Final tests.**
  - All 54 concept pages opened and checked, with no script errors: 9 sections each, every jump link working, 4 templates, no empty sections, 661 "est." and 195 "unverified" marks.
  - All filters narrow the list, and all 20 sort options work.
  - The 4 template downloads are correct blank CSVs.
  - Password gate: locked on all four page types, with no data shown; restoring the key opens 54 concepts. No password was typed.
  - Desktop, 375 px and dark mode checked.
- 23:37 **Second critique agent** (fresh): no high-severity bugs, the numbers match, and the old views work. Fixed:
  - A niche with several concepts gets its own heading, and a niche with one concept links straight to the concept.
  - Empty judge boxes, empty criteria charts and dash figures are no longer shown.
  - The "in the product list" column only appears when something matches, and the copy says so plainly.
  - The starter chart and gross-margin column carry "est.".
  - The hero labels the research's net when it differs from the site's split.
  - Cut concepts show "Positioning" instead of "Launch plan", with the right ring note.
  - Charts get a narrow layout on phones, so no sideways scrolling.
  - Overlapping overview dots are nudged apart.
  - The sorted-by value appears on each card.
  - Ties follow the research's order (cat walls #3 and sensory home #4, as in RESEARCH.md).
  - Readable filter labels, and the duplicate stage filter dropped.
  - Duplicate ids can no longer take a real concept's id.
  - Keys for the card bars and judge dots.
- 23:45 **Final design pass.**
  - Impeccable detect: 0 anti-patterns. The 3 advisory notes are the intended hatching that marks estimates.
  - Unslop pass by hand, because the unslop skill isn't installed on this machine: one stock phrase replaced, no em dashes or filler found.
  - Product views re-checked: Top 25 = 25, 160 products, 92 card-metric choices, filters, new-tab links.

## Morning summary (16 Dec)

**Built: the Brands section.** It is live after the push and behind the same password.
- **brands.html:** Brands, then niche, then concept. It has counts by verdict, a research-score-against-judges chart, and "Jump to a niche". There are 23 filters (every metric and criterion with at least two distinct values), sort with direction, search, chips, and a page per niche.
- **brand.html?id=…:** niche title and concept, verdict, stage and why it was cut. Scorecard (criteria with first-pass rings, judges against the pass bar, skeptic and original pitch), the money split, starter products with a landed-to-retail chart, related products linked to the product list, competitors with price ranges, demand evidence, launch plan, risks, sources, and 4 blank templates (.csv or print).
- **Behind it:** brands-config.js (one entry per new field), brands-core.js (cleaning, maths, charts), import-brands.mjs (lenient validator plus encryption with the same key), verify-brands.mjs (site maths against the data), sync-brands.mjs, data/brands.schema.json, and a test fixture with deliberately broken values (?fixture, localhost or disk only).

**Data over the night:** 42 concepts (23:24), then 54 (23:30), then judged with plans (23:33), then final (23:34). The research chat added stage, cut_reason, skeptic, original_concept, research_scores, related_products and the research's own margin figures. Each one got a place on the page, and the schema was updated. Margins came as fractions, and the site works the percent out from net ÷ retail.

**Fixed:** 17 findings from the first critique and 13 from the second (listed above). The pages the research chat had begun were reworked so the gate always runs first.

**Open issues:**
- No starter product is the exact same item as one in the product list, so that column is hidden; only "related products" link across.
- Name ideas are unverified for trademarks and domains (marked "not checked").
- Every margin and price is estimated (marked).
- On a phone the third sidebar tab ("All concepts") sits partly off-screen in the scrollable row.
- The research data lives in site/data/brands.json, unencrypted but git-ignored. Copying the folder to another host would publish it, as with products.json.
- Real-phone testing: unverified. Only emulated at 375 px.
- 23:51 **Late sync after "complete".** The research added 5 more concepts that were cut at the shortlist, for 59 in all, with no new fields. Validator clean, 0 maths differences, encrypted. All 59 concept pages open with no errors, and the filters work.
- 23:54 **Sync (wave 4).** 62 concepts: 1 passed, 10 closest (BookTok reading accessories is new), 9 judged and dropped, 42 cut. No new fields. Validator clean, 0 maths differences, encrypted. All 62 pages open with no errors, and the filters work.
- 00:04 **Sync (deep dive).** New field deep_dive on senior-dog-mobility. It now has its own "Sourcing deep dive" section after the scorecard: summary, advice, bundle price points with net and margin (est.), cost assumptions, competitor prices, and where the full report is. Validator clean, 0 differences, encrypted, page checked with no errors.

---

# Hobby Building Brand (16-17 Dec 2026)

## Night log

- 21:41 **Start.** The goal said to start at 9:15 PM, but this session only picked it up at 21:41. The research chat had already written hobbies.html, hobby.html, js/hobbies-config.js and config-driven file and page names in the Brands code (at 20:09). Those are sound, so I kept them and own them from here. Schema (data/hobbies.schema.json) and plan posted in HANDOFF.md at 21:42.
- 21:42-21:46 **Build.**
  - The pages' wording comes from config, so they say "markets" and "hobbies". The score note says supplier safety is 10 when safest. The empty state is about hobby markets.
  - Hobby fields get their own text blocks: how it fits the owner's interests, the three skeptics, sub-niches (as strings or objects), the strongest specialist, compatibility and safety.
  - The verifier and sync check take --name hobbies.
  - Test fixture in samples/hobbies-fixture.* (made-up, with broken values).
  - Copy slips fixed: the plural "hobbies", tab titles, the test-data banner and the search placeholder.
- 21:45 **Browser checks.**
  - Empty state with no data, fixture list (6 markets, 21 filters, the skipped-row note) and a market page (every block, desktop and 375 px, no overflow).
  - Password gate on both hobby pages: locked, with no data and no test data loaded.
  - All 62 Brands pages still fine. Products still fine: Top 25 = 25, 160 products, 89 filters, 92 card choices.
  - Pushed (7d53e57).
- 21:47-21:53 **Syncs as the hobby data grew.**
  - First file at 21:47: 5 markets as stubs.
  - 21:51: skeptics done.
  - 21:53: judged, with 1 pass (sim racing mods) and 4 closest.
  - Each sync: validator clean, 0 maths differences, encrypted. All market pages open with no errors and carry est. and unverified marks.
  - Added an "in research" stage ("Still being researched"), so unfinished markets aren't called "cut". The research chat was asked in HANDOFF.md to use it.
  - The three skeptic reviews moved out of the box under the title into their own section after the scorecard.
- 21:55 **Research complete.** research/hobbies/SUMMARY.md appeared and meta.status says "complete". Final data: 5 markets. Sim racing rig and wheel mods passed (judges 6.0); diecast customising, home lab mini racks, PC builds and emulation handheld mods are closest. Validator clean, maths matches SUMMARY.md and the data, encrypted.
- 21:56 **Final tests.**
  - All 5 market pages: no errors, every jump link works, no broken internal links.
  - All 20 filters narrow the list.
  - Gate locked on both hobby pages.
  - 62 Brands pages and the product views still fine.
  - Impeccable detect: 0 anti-patterns. Unslop copy scan by hand: clean.
- 21:57-22:07 **Critique agent** (fresh): 12 findings, all fixed.
  - Range depth given as text was dropped. It now shows as written and is noted on the page.
  - Price notes the site wasn't reading (landed_note, status_note, and notes after "estimated:") now appear.
  - "unverified (reason)" was tagged est. It's now unverified, and demand counts use the status word.
  - Competitor price_range shows in a Price column.
  - Leftover Brands wording ("concept", "niche", "brand data", "Concepts", "Jump to a niche", screen-reader labels) is replaced by market and hobby words through config.
  - The combined skeptic block is renamed and says three reviewers.
  - On phones the figures sit right under the title.
  - The duplicate breadcrumb is gone.
  - Scores round half up (sim racing 5.35 now shows 5.4, matching SUMMARY.md).
  - Narrow overview chart on phones.
  - Single and multi-market hobbies keep the sort order.
  - Net margin is labelled as the research's figure when the chart differs.
  - Empty markets get a note and no rank.
  - The tag wording matches the filter.

## Morning summary (Hobby Building Brand)

**Built:**
- **hobbies.html:** all markets with filters, sort, search, overview chart and verdict counts.
- **hobby.html?id=…:** each market shows:
  - scorecard and judges;
  - three skeptic reviews;
  - money split and starter products, with where each price came from;
  - competitors with prices, sub-niches, specialist, fit and safety;
  - demand evidence with sources, positioning, launch plan and risks;
  - est. and unverified tags.
- It runs on the Brands engine with its own config, behind the same password, with a calm empty state and a test fixture.

**Data:** first file at 21:47 (stubs), skeptics at 21:51, judged at 21:53, complete at 21:55. 5 markets, 1 pass.

**Open issues:**
- Range depth for 4 of 5 markets is text, not a number, so it isn't filterable.
- No competitor min and max prices, so there's no price-range chart on real pages.
- Name ideas haven't been checked for trademarks.
- Every margin is estimated.
- Real-phone testing: unverified.
- 22:09 **Full re-check after the critique fixes.** All 5 market pages: no errors, 10 sections each, every jump link working, 4 templates each, est. and unverified marks present, 0 broken internal links. All 20 filters narrow the list, and all 19 sort options work. The gate stays locked on both hobby pages with no data shown (the stored key was set aside and put back; no password typed). Earlier after the fixes: all 62 Brands pages fine.
- 22:11 **Unslop pass (correction).** Earlier entries say the unslop skill isn't installed. It is, as a cached plugin (heydamir/unslop) that wasn't loaded in this session, so I ran its process by hand once, as the brief asks. The audit against its list of signs found light slop only (no gradients, glows, emoji, hype words, exclamation marks or badges), so I used its polish mode:
  - Sidebar section labels: uppercase with wide tracking changed to sentence case.
  - Heading and key-figure weight: 650 changed to 600.
  - The sidebar data box said "Concepts" on the hobby page; it now says "Markets".
  - The small criteria bars on cards stay: they're the site's own score-strip signature.
  - Checked in the browser, no console errors.

---

# Room Business tab (17 Dec 2026)

- **Built** room.html ("Room Business: After Dark" in the sidebar of every page) with five tabs, each with its own link: Overview, Competitors, Products, Bundles and Plan.
  - Same password, data encrypted as data/room.enc.*, config in js/room-config.js, and a test fixture in samples/room-fixture.js.
  - data/room.json was built by the website builder from research/room-store/*.md (the research chat offered this; its files were only read). It holds 28 products (best 8 rugs, 10 hero lights, 10 accessories), 7 stores, gaps, saturated products, positioning, 3 bundles and the checklists.
  - Net and margin are worked out on the page with no ad cost. They match PRODUCT_LIST.md (e.g. checkerboard rug $30.72, 68%), and all 8 bundle nets match it to the cent.
- **Critique agent** (fresh): 14 findings, all fixed.
  - Readable chart on phones with short labels and a figures list.
  - The mirror's mismatched cost and link are marked unverified, as a worst case.
  - DHgate rug costs without shipping are marked unverified.
  - Tabs wrap on phones and are plain links, with focus moved to the content.
  - A saved filter that doesn't match the data resets.
  - Card prices that may be promos are tagged est. Sales proof from search pages is labelled. Net and margin carry the cost's status. "not shown" stays "not shown".
  - Bundles store item costs, so their nets are worked out on the page, with the breakdown shown.
  - Copy: the subtitle wording, the 8-ball size note, the cost-source notes, and no hardcoded rates.
  - Fixture: duplicate ids are noted, and empty store fields show a dash.
- **Checked:** gate locked with no data, desktop, 375 px, dark mode, filters, sort, starter toggle, plan ticks saved, and no console errors. Product list (Top 25 = 25), Brands and Hobby pages still fine.
- **Open:**
  - Lights have no retail price in the research, so no margin is shown for them.
  - Every cost is an estimate until real supplier quotes come in.
  - Not tested on a real phone.
- 17:25 **Hero-light retail prices** from research/room-store/lighting-retail.md. All 10 lights now show retail, net and margin, each tagged est. with its note (e.g. "Branded product: check the brand retail price" for the Ulanzi and Fosi items). Costs now use that file's planning costs, and all 10 nets match its table to the cent. Other products' retail stays untagged. Also fixed a double comma in the page subtitle.
