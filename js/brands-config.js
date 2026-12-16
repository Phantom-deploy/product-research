/*
  The Brands section (brands.html, brand.html) is driven by this file and data/brands.json
  (published only encrypted, as data/brands.enc.json, by scripts/import-brands.mjs).

  criteria  the 7 scored criteria (0 to 10 each). weight = share of the total. The total is the weighted
            average of the criteria that have a score; a missing one is left out and the rest scale up.
  judges    the blind judge panel. Each judge's score is read from concept.judges[key].score.
  metrics   every number that gets a filter (slider), in this order. value(c) reads it from a concept.
  categories every text field that gets a filter (dropdown).
  templates blank sheets shown on every concept page, to fill in later (print or copy them).
  texts     the text fields shown on a concept page, in this order, under their section. path reads nested keys.
  To add a metric: add one entry to `metrics` (or a criterion with a weight). To show a new text field: one entry
  in `texts`. Nothing else needs editing. Keys the config does not know are still shown, under "Other research data".
*/
window.BRANDS_CONFIG = {
  title: 'Brand research',
  dataLabel: 'Brand niches, Dec 2026 overnight run',

  criteria: [
    { key: 'whitespace', label: 'Whitespace', weight: 25, note: 'Fragmented sellers with no one-stop shop, or one special thing nobody offers.' },
    { key: 'brand_potential', label: 'Brand potential', short: 'Brand', weight: 20, note: 'Room for an identity people care about and come back to.' },
    { key: 'repeat_range', label: 'Repeat purchase and range depth', short: 'Repeat & range', weight: 15, note: 'Consumables, upgrades and how many products could join later.' },
    { key: 'margin', label: 'Margin', weight: 15, note: 'Net per order after fees, ads and returns.' },
    { key: 'demand_trend', label: 'Demand trend', short: 'Demand', weight: 10, note: 'Search interest, community size and direction.' },
    { key: 'supplier_reliability', label: 'Supplier reliability', short: 'Suppliers', weight: 10, note: 'More than one source, stable quality, sensible shipping.' },
    { key: 'risk', label: 'Risk (10 = low risk)', short: 'Risk', weight: 5, note: 'Returns, fragile items, regulation, trademarks, safety. Higher is safer.' },
  ],

  judges: [
    { key: 'brand_strategist', label: 'Brand strategist' },
    { key: 'dropship_operator', label: 'Dropship operator' },
    { key: 'skeptical_investor', label: 'Skeptical investor' },
  ],

  // Concepts at or above this judge average pass. Below it they show as "closest" when the research kept
  // them, or "dropped". Concepts with no judge scores yet show as "not judged yet".
  passBar: 6,

  metrics: [
    { key: 'total', label: 'Research score', format: 'score', value: (c) => c._total },
    { key: 'judge_avg', label: 'Judge average', format: 'score', value: (c) => c._judgeAvg },
    { key: 'judge_spread', label: 'Judge disagreement (high minus low)', short: 'Judge spread', format: 'score', value: (c) => c._judgeSpread },
    { key: 'net_margin_pct', label: 'Net margin', format: 'pct', estimated: true, value: (c) => c.margin && c.margin.net_margin_pct },
    { key: 'net_per_order', label: 'Net per order', format: 'money', estimated: true, value: (c) => c.margin && c.margin.net_per_order },
    { key: 'range_count', label: 'Products that could join later', short: 'Range depth', format: 'int', estimated: true, value: (c) => c.range_depth && c.range_depth.count_estimate },
    { key: 'avg_retail', label: 'Average retail price', short: 'Retail', format: 'money', estimated: true, value: (c) => c.margin && c.margin.avg_retail },
    { key: 'avg_landed', label: 'Average landed cost', short: 'Landed', format: 'money', estimated: true, value: (c) => c.margin && c.margin.avg_landed },
    { key: 'competitor_count', label: 'Competitors found', short: 'Competitors', format: 'int', value: (c) => c.competitors.length || null },
    { key: 'starter_count', label: 'Starter products', short: 'Starters', format: 'int', value: (c) => c.starter_products.length || null },
    { key: 'source_count', label: 'Sources cited', short: 'Sources', format: 'int', value: (c) => c.sources.length || null },
    { key: 'coverage', label: 'Criteria with a score', short: 'Coverage', format: 'pct', value: (c) => Math.round(c._coverage * 100) },
    // every criterion gets a slider too (added in brands.js from `criteria`)
  ],

  categories: [
    { key: 'group', label: 'Group', value: (c) => c.group },
    { key: 'status', label: 'Verdict', value: (c) => c._statusLabel },
    { key: 'whitespace_type', label: 'Whitespace type', value: (c) => ({ fragmented: 'Fragmented sellers', 'special-thing': 'One special thing', none: 'No clear gap' }[c.whitespace_type] || c.whitespace_type) },
    { key: 'all_in_one', label: 'Does a one-stop shop already exist?', value: (c) => ({ yes: 'Yes', partly: 'Partly', no: 'No' }[c.all_in_one_exists] || c.all_in_one_exists) },
    { key: 'trend', label: 'Trend direction', value: (c) => (typeof c.trend_direction === 'string' ? c.trend_direction.charAt(0).toUpperCase() + c.trend_direction.slice(1) : c.trend_direction) },
  ],

  statusLabels: { pass: 'Passed', closest: 'Closest (below the bar)', unjudged: 'Not judged yet', dropped: 'Dropped', cut: 'Cut at shortlist' },
  // The research's `stage` decides the verdict until a concept has been judged. Any other stage keeps `status`.
  stageStatus: { 'cut before the skeptic': 'cut', 'skeptic done, judges pending': 'unjudged', 'judges pending': 'unjudged' },

  // Text on the concept page. section: positioning | demand | competitors | evidence. type: text (default) or list.
  texts: [
    { path: 'cut_reason', label: 'Why it was cut', section: 'verdict' },
    { path: 'brand.positioning', label: 'Positioning', section: 'positioning' },
    { path: 'brand.audience', label: 'Who it is for', section: 'positioning' },
    { path: 'brand.content_ugc', label: 'Content and creator videos', section: 'positioning' },
    { path: 'passion', label: 'Community passion', section: 'demand' },
    { path: 'repeat_purchase', label: 'Repeat purchases', section: 'demand' },
    { path: 'what_none_do', label: 'What none of them do', section: 'competitors' },
    { path: 'all_in_one_notes', label: 'One-stop shop test', section: 'competitors' },
    { path: 'blocked_sites', label: 'Sites that blocked the research', section: 'evidence', type: 'list' },
    { path: 'notes', label: 'Notes and what stayed unverified', section: 'evidence' },
  ],
  // Keys the page already shows in its own blocks (everything else is listed under "Other research data").
  shownKeys: ['id', 'slug', 'niche', 'group', 'concept', 'status', 'whitespace_type', 'all_in_one_exists', 'trend_direction', 'scores', 'score_reasons', 'judges', 'skeptic', 'competitors', 'demand', 'range_depth', 'starter_products', 'suppliers', 'margin', 'launch_plan', 'plan90', 'risks', 'brand', 'sources', 'what_none_do', 'all_in_one_notes', 'passion', 'repeat_purchase', 'blocked_sites', 'notes', 'research_scores', 'total', 'judge_avg', 'stage', 'cut_reason', 'original_concept', 'related_products', 'deep_dive'],

  // How net margin is worked out (the same for every concept, so they compare fairly).
  assumptions: [
    'Net per order = retail price minus landed cost, 3% payment fees, ad cost and a returns allowance.',
    'Ad cost per order: 35% of the retail price, at least $8 (same rule as the product list).',
    'Returns allowance: 8% of the retail price.',
    'Retail and landed cost are the average of the starter products. Most are estimated from listings, not quotes.',
    'Scores are 0 to 10. Risk is scored so that 10 means low risk.',
  ],

  templates: [
    {
      key: 'brand_kit', title: 'Brand kit',
      intro: 'Fill this in once the name is picked.',
      rows: ['Brand name', 'Domain and handles checked (site, TikTok, Instagram, YouTube)', 'Trademark search done (USPTO TESS or a lawyer)', 'One-line promise', 'Who it is for', 'Tone of voice (3 words)', 'Logo', 'Colours (2 to 3)', 'Typefaces', 'Photo style', 'Packaging and insert card', 'Words we never use'],
    },
    {
      key: 'supplier_checklist', title: 'Supplier checklist',
      intro: 'One column per supplier you are testing.',
      columns: ['Supplier A', 'Supplier B', 'Supplier C'],
      rows: ['Store link', 'Unit price at 1, 50 and 500', 'Shipping cost and days to the US', 'US warehouse?', 'Sample ordered (date)', 'Sample quality (1 to 5)', 'Branding or custom packaging possible?', 'Minimum order for branding', 'Reply speed', 'Return and defect policy', 'Certificates or test reports'],
    },
    {
      key: 'launch_checklist', title: 'Launch checklist',
      intro: 'Tick each item before spending on ads.',
      checks: ['Samples of every starter product checked by hand', 'Product photos and one demo video per product', 'Store live with shipping, returns and contact pages', 'Prices set with the margin maths above', 'Test order placed and tracked end to end', 'Five pieces of content filmed before launch', 'Community posts drafted (no spam, follow each group\'s rules)', 'Creator outreach list of 20', 'Ad account and pixel set up', 'Daily budget and stop-loss written down'],
    },
    {
      key: 'content_calendar', title: 'Content calendar', wide: true,
      intro: 'Plan four weeks at a time.',
      columns: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      rows: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    },
  ],
};
