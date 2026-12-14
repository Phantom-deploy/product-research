# Site log

The website builder's log: what was built, data problems the site worked around (the data itself is never edited here), and open issues.

## 2026-12-13 night (Pacific)

- 23:56 Built the "Card metrics" setting and the product page (`product.html?id=`), with inline-SVG charts. Rows now open the product page in a new tab; the old slide-over detail panel is gone.
- Data contract: `data/products.json` and `research/scored.json` are the research chat's files, read only. The import script validates them and writes only the encrypted copies.
- The import keeps any column the config does not know under `_extra`, and the product page shows it under "Other research data", so nothing in the data goes unshown.
- New config fields: hero product, hero video, how it was matched, matched, earlier photos, old AliExpress listings, payment fees (worked out), effort to sell (worked out, marked est.). Waiting on the research chat for the real key names of wow score, other niches, exact Facebook ad links and the "similar" flag; aliases are in the config and the blocks stay hidden until the data has them.

## Data issues handled by the site

- Values with a leading "~" (Facebook "~31,000 results") are kept as numbers and marked "est.".
- Values like "4.0+" are kept as numbers with a "+".
- A score outside 0 to 10 is shown as no data, left out of the score, and named on the product page.
- A loss (negative gross profit) cannot be a donut slice, so the cost chart switches to bars with the loss in red.

## Open issues

- Slider dragging on a real phone is still untested.
