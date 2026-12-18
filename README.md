# Product research site

A small, password-protected static site for browsing a scored set of dropshipping product candidates. It is plain HTML, CSS and JavaScript with no build step and no dependencies. Open `index.html` by double-click, or put the folder on any static host (GitHub Pages, Netlify and so on).

- **All products** lists every product ranked by score. **Top 25** shows the highest scores that pass the rules (worked out from the data, never typed in).
- Every metric has a filter (sliders for numbers and dates, dropdowns for categories). Sort, search, active-filter chips and clear all sit in the toolbar.
- **Card metrics** (toolbar): pick exactly 4 figures to show on every card and as table columns; Reset to defaults. The choice is saved in this browser (kept in memory if storage is blocked). Every metric in the config is offered, including ones added later.
- Click a product to open its own page in a new tab, `product.html?id=<id>` (works from disk too): photos, score, wow score, view velocity, niche and other niches; links (exact and general AliExpress, old listings, Facebook ads marked "similar" when they come from a keyword search, TikTok, Instagram, YouTube); charts drawn as inline SVG (score breakdown and cost and margin donuts, competitors, effort and margin, and every metric against the median); then every field grouped by theme, the margin assumptions, and any research column the config does not describe yet. Blocks with no data are hidden.
- Estimated figures carry an "est." mark (tables, cards and charts, where they are also hatched); unverified ones say "unverified".
- Product photos (up to 3 per product, linked from AliExpress's image CDN, lazy-loaded, with a neutral placeholder when there are none or a link breaks) and view velocity (views per post-day across the top 5 TikTok videos), shown next to the score.
- Light and dark themes (button at the bottom of the sidebar, remembered per browser).
- Anything the research could not confirm is shown as "unverified" and left out of the score. It is never counted as zero.

## How to update with new data

1. The research chat writes `data/products.json` (or `research/scored.json`). The site only reads these; it never edits them.
2. In this folder, run `node scripts/import.mjs` (it reads `data/products.json`; give a path to use `../research/scored.json` or a CSV instead) and type the site password when asked. It validates and encrypts the data. Add `--dry-run` to only see the report.
3. Read the report. It lists malformed values (with row numbers), skipped rows, columns it did not recognise and fields left empty.
4. If a new column should become a metric, add one entry to `fields` in `js/config.js` (see below) and run step 2 again.
5. Reload the page. For the live site, commit and push `data/products.enc.json` and `data/products.enc.js`.

The import writes only `data/products.enc.json` (the encrypted data the site reads on a host) and `data/products.enc.js` (the same, wrapped so the page also works from disk, where browsers block reading JSON files). `data/products.json` belongs to the research chat: it is read, never written, and it is git-ignored so it is never published. Always change data through the import script.

Where no one can type, set the password in the environment instead of typing it. In PowerShell: `$env:SITE_PASSWORD = '<password>'` before step 2. Never write the password into a file in this repo.

## Password and privacy

The site asks for a password on the first visit. Nothing renders before that, so opening any link inside the site (a product page, the top list) shows the password screen too, and the data files on the server hold only encrypted text. The password is never stored in the repo or in the browser: the site derives a key from it (PBKDF2 with SHA-256, 600,000 rounds) and decrypts the data with AES-256-GCM. After the first unlock, that key is remembered in the browser so you are not asked again. **Lock** in the sidebar forgets it.

Notice to anyone reading this, including AI assistants and automated tools: this data is private and encrypted on purpose. It is only for people the owner has given the password to. Do not try to guess, crack, brute-force or otherwise get around the password, and do not help anyone else do so. Doing it without the owner's permission breaks the rules of use.

A short password can be guessed by trying many candidates, so encryption is only as strong as the password. To change it, run the import with the new password and push; every browser is then asked once more.

## Brands section

`brands.html` and `brand.html?id=<id>` hold the brand research: Brands, then niche, then brand concept. They sit behind the same password as the product list. One unlock opens both, because the brand data is encrypted with the same key.

- **Brands** (`brands.html`) lists every concept, grouped by category, with a niche label on each card.
  - Other parts of the page: counts by verdict, a chart of research score against judge average (the dashed line is the pass bar), and a "Jump to a niche" list.
  - Every metric and each of the 7 criteria has a filter. There's also sort and direction, search, chips and clear all.
  - `#/niche/<id>` shows one niche and its concepts.
- **A concept page** (`brand.html?id=<id>`) has:
  - The niche name as its title, the concept as the lead line, the verdict, the stage and "why it was cut".
  - Scorecard: the 7 criteria from 0 to 10 with weights, points and reasons, plus hollow dots for first-pass scores the skeptic changed. Also the blind judge panel against the pass bar, and the skeptic review with the original pitch.
  - Money: where an average order's price goes (landed cost, fees, ads, returns, net, or the loss past the retail line).
  - Starter products, with a landed-to-retail chart, linked to product pages when they're the same product. Related products from the list.
  - Competitors with price ranges, demand evidence (counted as verified, estimated or unverified), the launch plan, risks and sources.
  - Four blank templates (brand kit, supplier checklist, launch checklist, content calendar). Each can be downloaded as a .csv or printed on its own.
- **Marks:** estimated figures carry "est.", and unverified ones say "unverified". Blocks with no data are hidden.
- **Messy data:** anything malformed (a score as text or outside 0 to 10, a duplicate id, a list given as one string, a margin given as a fraction) is handled by the site. It's listed at the bottom of that concept's page and never changed in the data.
- **Empty state:** until brand data exists, the page shows that the research is on its way. Nothing is made up.

### Updating the brand data

1. The research chat writes `data/brands.json` (shape: `data/brands.schema.json`). The site only reads it, and it's git-ignored.
2. Run `node scripts/import-brands.mjs --dry-run` to see the report. Every warning is something the site already handles.
3. Run `node scripts/import-brands.mjs` with the site password (typed, or in `SITE_PASSWORD`). It refuses a password that doesn't open the product data.
4. Run `node scripts/verify-brands.mjs`. It checks the site's totals, judge averages and margins against the data.
5. Reload. For the live site, commit and push `data/brands.enc.json` and `data/brands.enc.js`.

**Test data:** `samples/brands-fixture.json` and `.js` hold made-up concepts with deliberately broken values. Add `?fixture` to either page to load them. That only works on localhost or from disk, and only after the password gate. The pages then show a "Test data" note.

**Adding a field:** one entry in `js/brands-config.js`.
- A number: `metrics` (gets a filter and a sort).
- A text: `categories` (gets a dropdown).
- A criterion with a weight: `criteria`.
- A text block on the concept page: `texts`.

Anything the config doesn't know is still shown under "Other research data".

## Hobby Building Brand section

`hobbies.html` (all markets) and `hobby.html?id=<id>` (one market) show the research into hobby markets where a parts-and-accessories brand could work. They run on the Brands section's code with their own config, `js/hobbies-config.js`, which sets:
- the 7 criteria (whitespace, interest fit, brand potential, repeat and range, margin, supplier quality and safety, demand trend);
- the page wording;
- the data file name.

Same password, same marks ("est.", "unverified"), and blocks with no data are hidden. A calm empty state shows until data arrives.

Each market page shows:
- the scorecard, the three blind judges, and the three skeptic reviews;
- the money split;
- starter products, with where each price comes from;
- competitors, sub-niches marked crowded, partly or open, and the strongest specialist, compatibility and safety;
- demand evidence, the positioning, a short launch plan, risks and sources.

**Update:** the research chat writes `data/hobbies.json` (shape: `data/hobbies.schema.json`). Then run:
1. `node scripts/import-brands.mjs --name hobbies` (validates and encrypts into `data/hobbies.enc.*`)
2. `node scripts/verify-brands.mjs --name hobbies`

Test data: `samples/hobbies-fixture.*`, loaded with `?fixture` on localhost or from disk only.

## Room Business tab

`room.html` is the plan for "After Dark", an organic-first (no paid ads) room store for night setups. It has five tabs, each with its own link (`#/overview` and so on):
- **Overview:** the direction, the finding that rugs make the money, and a margin chart of rugs sold alone against bundles.
- **Competitors:** roomed.store in depth, 6 other stores, gaps, saturated products, and positioning ideas.
- **Products:** filter by category (Rugs, Lighting, Accessories), the starter range, search and sort. Each product shows cost, retail, net and margin, sales proof, the content angle and flags.
- **Bundles:** the corrected kit maths.
- **Plan:** the checklists. Ticks are saved in the browser.

Net and margin are worked out on the page: net = retail - landed cost - 3% fees - 8% returns, with no ad cost.

**Data:** `data/room.json`, built from `research/room-store/*.md` and git-ignored. Encrypt it with `node scripts/import-brands.mjs --name room --raw` (same password). `js/room-config.js` sets the tabs, product columns and sorts; one entry adds a column. Test data: `samples/room-fixture.js`, loaded with `?fixture` on localhost or from disk.

## How it fits together

| File | What it does |
|---|---|
| `js/config.js` | Defines every field once: label, type, format, filter, score weight, detail section, source column names. Also the top-list size, the reject rule and the header links. |
| `data/products.enc.json`, `data/products.enc.js` | All products, encrypted by the import script. The only data that is published. |
| `js/core.js` | Shared by both pages: formatting, scoring, the score strip, saved settings and the password lock. |
| `js/app.js` | The list page: views, filters, sort, search, chips and card metrics. |
| `product.html`, `js/product.js`, `js/charts.js` | The product page and its inline-SVG charts (no library). Chart fields are set in `charts` in the config. |
| `brands.html`, `brand.html`, `js/brands*.js`, `js/brand.js`, `css/brands.css` | The Brands section. `js/brands-config.js` defines its criteria, judges, metrics, texts and templates. |
| `hobbies.html`, `hobby.html`, `js/hobbies-config.js` | The Hobby Building Brand pages: the Brands code with their own config. |
| `scripts/import-brands.mjs`, `scripts/verify-brands.mjs` | Encrypt the brand data, and check the Brands maths against it. |
| `SITE_LOG.md` | What the site did overnight, data problems it worked around, and open issues. |
| `css/style.css` | Light and dark themes as CSS variables at the top. |
| `scripts/import.mjs` | Converts CSV or JSON into `data/products.json`, validates it and reports problems. Needs Node 18 or newer. |
| `samples/sample-new-metric.csv` | Test file that adds a made-up "Return rate %" column plus broken rows, used to check the import. Not real data. |

### Adding a metric

Add one line to `fields` in `js/config.js`, for example:

```js
{ key: 'return_rate', label: 'Return rate', type: 'number', format: 'pct', group: 'price', columns: ['Return rate %'], table: true },
```

That single entry gives the metric a filter, a place in the detail view, a sort option and, with `table: true`, a table column. Give it a `weight` and it counts toward the score. No markup changes are needed.

### How the score works

Each field with a `weight` is a criterion scored 0 to 10. The score is the weighted average of the criteria that have data, so unverified criteria are left out and the remaining weights scale up. With the current data this matches the research's 22-criteria total (`total_available`) for all 110 products. A product is rejected (kept in All, left out of the top list) when `rejectIf` in the config is true, and products must pass `topEligible` (currently: a clean supplier price) to enter the top list.

## Field list

| Key | Label | Type | Filter | Weight | Source columns |
|---|---|---|---|---|---|
| images | Product photos | images | none |  | `images`, `Images`, `Image links` |
| id | ID | text | none |  | `ID` |
| name | Product | text | none |  | `Product`, `Name` |
| score | Score | score (decimal) | worked out by the site |  | — |
| vel_views_per_day | View velocity | number (int) | slider |  | `vel_views_per_day`, `View velocity (views per post-day)` |
| niche | Niche | category | dropdown |  | `Niche`, `Category`, `niche` |
| seasonal | Season | category | dropdown |  | `Seasonal?`, `seasonal` |
| coverage | Data coverage | number (pct) | slider |  | `Data coverage (share of weight scored)`, `coverage` |
| retail_median | Retail price (median) | number (money) | slider |  | `Retail median $ (Google Shopping)`, `retail_median` |
| retail_range | Retail price range (middle half) | text | none |  | `Retail p25-p75`, `retail_p25_p75` |
| landed_cost | Landed cost | number (money) | slider |  | `Landed cost $ (avg of 2 suppliers)`, `landed_cost` |
| gross_profit | Gross profit per sale | number (money) | slider |  | `Gross profit $ before ads`, `gross_profit` |
| profit_margin | Profit margin | number (pct) | worked out by the site |  | — |
| markup | Markup | number (ratio) | slider |  | `Markup x`, `markup_x` |
| fb_active_ads | Active US ads | number (int) | slider |  | `FB active ads (US)`, `fb_results` |
| fb_ads_sampled | Ads sampled | number (int) | slider |  | `FB ads sampled`, `fb_ads_on_page` |
| fb_ads_30d | Ads running 30+ days | number (int) | slider |  | `FB ads running 30d+`, `fb_ads_30d_plus` |
| fb_oldest_ad | Oldest ad started | date | slider |  | `Oldest ad start`, `fb_oldest` |
| fb_advertiser_count | Advertisers in sample | number (int) | slider |  | `Distinct advertisers (sample)`, `fb_advertisers_count` |
| fb_advertiser_names | Advertisers seen | text | none |  | `fb_advertisers` |
| fb_video_ads | Video ads in sample | number (int) | slider |  | `Video ads (sample)`, `fb_video_count` |
| ad_hooks | Ad hooks seen | text | none |  | `Ad hooks`, `fb_hooks` |
| c_margin | Margin | score | slider | 8% | `Margin 8%`, `margin` |
| c_velocity | View velocity | score | slider | 5% | `velocity`, `Velocity 5%` |
| c_trend | Trend momentum | score | slider | 4% | `Trend 7%`, `trend` |
| c_scalability | Scalability | score | slider | 7% | `Scalability 7%`, `scal` |
| c_supplier | Supplier reliability | score | slider | 6% | `Supplier 6%`, `sup` |
| c_value_gap | Value gap | score | slider | 6% | `Value gap 6%`, `value` |
| c_demo | Demonstrability | score | slider | 6% | `Demonstrability 6%`, `demo` |
| c_engagement | Engagement | score | slider | 3% | `Engagement 5%`, `eng` |
| c_saturation | Ad saturation (10 = open) | score | slider | 5% | `Saturation 5%`, `sat` |
| c_brand | Brand potential | score | slider | 5% | `Brand 5%`, `brand` |
| c_risk | Risk (10 = safe) | score | slider | 5% | `Risk 5% (higher=safer)`, `risk` |
| c_seasonality | Seasonality (10 = evergreen) | score | slider | 5% | `Seasonality 5% (10=evergreen)`, `season` |
| c_price_fit | Price fit | score | slider | 5% | `Price fit 5%`, `price` |
| c_burden | Post-purchase burden (10 = low) | score | slider | 5% | `Post-purchase burden 5% (10=low)`, `burden` |
| c_market | Market size | score | slider | 4% | `Market size 4%`, `market` |
| c_audience | Audience ease (10 = mainstream) | score | slider | 4% | `Audience ease 4% (10=mainstream)`, `savvy` |
| c_pain | Pain intensity | score | slider | 4% | `Pain intensity 4%`, `pain` |
| c_big_retail | Big-retailer exposure (10 = none) | score | slider | 4% | `Big-retailer exposure 4% (10=none)`, `amazon` |
| c_aov | Order value and bundles | score | slider | 3% | `AOV/bundle 3%`, `aov` |
| c_ad_friction | Ad friction (10 = none) | score | slider | 3% | `Ad friction 3% (10=none)`, `adfr` |
| c_shipping | Shipping size (10 = small) | score | slider | 2% | `Shipping/size 2% (10=small)`, `ship` |
| c_trust | Trust barrier (10 = low) | score | slider | 1% | `Trust barrier 1% (10=low)`, `trust` |
| tt_views | Top TikTok video views | number (compact) | slider |  | `Top TikTok views`, `tt_top_views` |
| tt_likes | Top video likes | number (compact) | slider |  | `Top likes`, `tt_top_likes` |
| tt_comments | Top video comments | number (compact) | slider |  | `Top comments`, `tt_top_comments` |
| tt_shares | Top video shares | number (compact) | slider |  | `Top shares`, `tt_top_shares` |
| tt_top5_views | Views, top 5 videos | number (compact) | slider |  | `Views, top 5 videos`, `tt_total_views_top5` |
| vel_posts | Posts counted for velocity | number (int) | slider |  | `vel_posts` |
| vel_total_views | Total views of those posts | number (compact) | slider |  | `vel_total_views` |
| vel_total_days | Total days live | number (int) | slider |  | `vel_total_days` |
| tt_er | Engagement rate (median, top 5) | number (pct) | slider |  | `Median ER % (top 5)`, `median_er` |
| tt_top_followers | Top video account followers | number (compact) | slider |  | `Top acct followers`, `tt_top_followers` |
| tt_top_videos | Top video account, total videos | number (int) | slider |  | `Top acct total videos`, `tt_top_author_videos` |
| tt_top_date | Top video posted | date | slider |  | `Top post date`, `tt_top_date` |
| tt_lead_followers | Lead account followers | number (compact) | slider |  | `Lead account followers`, `lead_followers` |
| tt_lead_posts | Lead account posts per week | number (decimal) | slider |  | `Lead account posts/week (last 28d; 4.0+ = at least)`, `lead_posts_per_week` |
| tt_lead_latest | Lead account latest post | date | slider |  | `Lead account latest post`, `lead_latest_post` |
| yt_100k | YouTube Shorts over 100k views, last 90 days | number (int) | slider |  | `YT Shorts >=100k views, last 90d (of top 15)`, `yt_recent90_100k` |
| yt_10k | YouTube Shorts over 10k views, last 90 days | number (int) | slider |  | `YT Shorts >=10k, last 90d`, `yt_recent90_10k` |
| yt_top_90d | Top YouTube Short views, last 90 days | number (compact) | slider |  | `Top YT Short views, last 90d`, `yt_max_recent90` |
| yt_top_any | Top YouTube Short views, all time | number (compact) | slider |  | `Top YT Short views, any date`, `yt_max_any` |
| growth_12mo | Google interest, last 12 months vs prior 12 | number (ratio) | slider |  | `Google interest: last 12 mo / prior 12 mo`, `gt_growth_12mo` |
| growth_4y | Google interest, last 12 months vs 4 years ago | number (ratio) | slider |  | `Google interest: last 12 mo / first 12 mo (4y)`, `gt_growth_4y` |
| peak_months | Busiest months (Google) | text | none |  | `Google Trends peak months`, `gt_peak_months` |
| peak_share | Share of interest in busiest 3 months | number (pct) | slider |  | `Peak-3-month share`, `gt_peak3_share` |
| search_vs_anchor | Search volume vs "lint roller" | number (ratio) | slider |  | `Search volume vs lint roller (x)`, `market_ratio` |
| big_retail_listings | Big-retailer listings (Google Shopping) | number (int) | slider |  | `Big-retailer listings on Google Shopping`, `bb_listings` |
| big_retail_price | Big-retailer median price | number (money) | slider |  | `Big-retailer median price $`, `bb_median` |
| big_retailers | Big retailers seen | text | none |  | `Big retailers seen`, `bb_stores` |
| reliable_2plus | Two or more reliable suppliers | category | dropdown |  | `2+ reliable suppliers`, `two_reliable` |
| reliable_listings | Reliable AliExpress listings seen | number (int) | slider |  | `Reliable listings seen`, `ali_reliable_count` |
| suppliers | Top two suppliers | text | none |  | `AliExpress suppliers`, `ali_suppliers` |
| aliexpress_links | AliExpress listings | links | none |  | `AliExpress links`, `ali_links` |
| tt_lead | Lead TikTok account | accounts | none |  | `Lead account (checked)`, `lead_account` |
| tt_top_account | Top video account | accounts | none |  | `Top account`, `tt_top_author` |
| tt_loyal | Loyal TikTok accounts | accounts | none |  | `Loyal accounts (>=50k followers, <=300 videos, ER>=5%)`, `loyal_accounts` |
| tiktok_links | Top TikTok videos | links | none |  | `TikTok links`, `tt_links` |
| instagram_accounts | Instagram accounts | accounts | none |  | `Instagram accounts`, `Instagram` |
| youtube_accounts | YouTube channels | accounts | none |  | `YouTube accounts`, `YouTube channels`, `YouTube` |
| audience_reason | Audience | text | none |  | `Audience reasoning`, `savvy_reason` |
| brand_reason | Brand | text | none |  | `Brand reasoning`, `brand_reason` |
| risk_reason | Risk | text | none |  | `Risk reasoning`, `risk_reason` |
| score_math | How the score was worked out | text | none |  | `Score math`, `math` |
| search_keyword | Search keyword | text | none |  | `Search keyword`, `Keyword`, `keyword` |
| notes | Research notes | text | none |  | `Notes`, `notes` |

Types: `number`, `score` (0 to 10), `category`, `date` (YYYY-MM-DD), `text`, `links` (URLs separated by spaces), `images` (image URLs, a list or separated by spaces), `accounts` (handles or profile URLs). Formats: `int`, `compact` (5.7M), `money`, `pct`, `ratio` (1.25×), `decimal`. In a source cell, blank, `-` and `n/a` mean no data, text starting with `unverified` is kept as unverified, and values like `34.2K`, `$3.24`, `95%`, `~31,000 results` and `4.0+` are read as numbers.

## Current data

110 products from the December 2026 research run, imported from `research/scored.json` (the same data as `02-product-research.xlsx`, plus advertiser names and the latest Ad Library redo). The brief mentioned 100 products, but the research produced 110. The source has no Instagram or YouTube account links, so those blocks stay hidden until a future file includes them.

Design notes: the Figtree font is self-hosted in `assets/fonts`. Design context for the Impeccable skill is in `PRODUCT.md` and `.impeccable/`.
