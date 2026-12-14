/*
  Every field the site knows about is defined once, here.
  Filters, table columns, mobile cards, the detail view, the score and the
  import script (scripts/import.mjs) are all generated from this file.

  To add a metric: add one entry to `fields`. Nothing else needs editing.

  Field options
    key       id used in data/products.json (lowercase_with_underscores)
    label     plain-English name shown in the interface
    short     shorter name for table headers and chips (optional)
    type      number | score | category | date | text | links | accounts | images
    format    for numbers: int | compact | money | pct | ratio | decimal
              (pct with scale: 100 means the stored value is a fraction)
    filter    range (slider) | select (dropdown) | none
              default: range for number/score/date, select for category, none otherwise
    weight    score weight. Any field with a weight counts toward the score.
              Missing values are left out and the other weights are scaled up.
    group     which filter group and detail section it belongs to (see `groups`)
    columns   source column names that map to this field: spreadsheet headers and
              research/scored.json keys (any one of them; these win over labels)
    card      true = one of the default card metrics (cardDefaults above wins if set)
    dependsOn key of another field; when that field has no data, this one is treated as missing
    derive    function (product) => value, for fields worked out from other fields
    platform  for accounts: tiktok | instagram | youtube
    estimated true = always an approximate or worked-out figure, marked "est." everywhere
    primary   false = an extra image field (the first images field without it is the main photo)
    suffix    words after the number in the detail view, e.g. 'views / post-day'
    headline  true = shown large next to the score at the top of the detail view
*/
window.CONFIG = {
  title: 'Product research',
  dataLabel: 'Winning products, Dec 2026 research run',
  idField: 'id',
  nameField: 'name',
  metaFields: ['niche', 'seasonal'], // shown under the product name in the list and detail
  topN: 25,
  // The 4 card metrics shown until someone picks their own (Card metrics in the toolbar).
  cardDefaults: ['vel_views_per_day', 'net_profit', 'fb_active_ads', 'tt_views'],

  // A product is rejected (kept in "All", left out of the top list) when this returns true.
  // Rule from the research "Scoring method" sheet: risk 3 or lower, ad friction 0, or burden 0.
  rejectIf: (p) => (p.c_risk != null && p.c_risk <= 3) || p.c_ad_friction === 0 || p.c_burden === 0,

  // A product must pass this to enter the top list (it stays in "All").
  // Same rule as research/score.py: margin and view velocity scored (velocity is the TikTok evidence), and a net profit above 0.
  topEligible: (p) => typeof p.c_margin === 'number' && typeof p.c_velocity === 'number' && typeof p.net_profit === 'number' && p.net_profit > 0,
  topIneligibleNote: 'It is left out of the top list: it loses money per sale after assumed ad cost and returns, or its margin or TikTok view velocity has no data yet.',
  rejectedNote: 'Auto-rejected by the scoring rules (risk 3 or lower, ad friction 0 or burden 0), so it is left out of the top list.',

  // Columns the import script does not warn about. Like every unknown column, they are kept and shown
  // on the product page under "Other research data", so nothing in the data goes unshown.
  ignoreColumns: [
    'Rank', 'Total (refined weights)', 'Total (original weights)',
    'TOTAL (21 criteria, re-weighted over available data)', 'Total v1 (first 8 criteria)',
    'In top 25', 'Rejected', 'Missing data', 'Seasonality basis', 'score', 'rank',
    // research/scored.json names for the same things
    'total_refined', 'total_original', 'total_v1', 'total_available', 'top25', 'rejected', 'missing', 'season_basis', 'tt_videos', 'tt_top_link',
    // These are still kept (under "Other research data" on the product page); they just do not warn.
  ],

  // Link buttons at the top of the product page, in this order. url() may return one link, a list, or nothing
  // (then the button is hidden). tag() adds a visible note such as "similar" next to the label.
  links: [
    // The tag says how well the listing matches the hero product (research ali_match: exact, close, similar, or none = closest listing shown).
    { label: 'AliExpress listing', url: (p) => p.ali_exact_link || p.aliexpress_links, tag: (p) => ['exact', 'similar', 'close'].includes(p.ali_match) ? p.ali_match : /^none/i.test(p.ali_match || '') ? 'closest, not exact' : '' },
    { label: 'AliExpress, general search', url: (p) => p.ali_search_link || (p.search_keyword ? 'https://www.aliexpress.us/w/wholesale-' + encodeURIComponent(String(p.search_keyword).trim().replace(/\s+/g, '-')) + '.html' : null) },
    { label: 'Old AliExpress listing', url: (p) => p.ali_old_links },
    { label: 'Facebook ad', url: (p) => p.fb_ad_links, tag: (p) => ['similar', 'close'].includes(p.fb_ad_label) ? p.fb_ad_label : '' },
    {
      label: 'Facebook Ad Library',
      // A keyword search shows ads for similar products, not only this exact one, so it is marked "similar".
      url: (p) => p.search_keyword && !(Array.isArray(p.fb_ad_links) && p.fb_ad_links.length)
        ? 'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=US&media_type=all&search_type=keyword_unordered&q=' + encodeURIComponent(p.search_keyword)
        : null,
      tag: () => 'similar',
    },
    { label: 'Hero TikTok video', url: (p) => p.hero_video },
    { label: 'Top TikTok video', url: (p) => (p.tiktok_links || [])[0] },
    { label: 'Instagram', url: (p) => p.instagram_accounts },
    { label: 'YouTube', url: (p) => p.youtube_accounts },
  ],

  // Figures the margin maths rests on, shown on the product page (from the research report and score maths).
  assumptions: [
    'Net profit = sale price minus landed cost, payment fees, assumed ad cost and a returns allowance.',
    'Payment fees: 3% of the price.',
    'Ad cost per sale: assumed at 35% of the price, at least $8.',
    'Returns: assumed by category (sized clothing 25%, electronics 10%, beauty 10%, everything else 8%) of the price.',
    'Gross profit (shown separately) is before ad spend and returns, with 2.9% + $0.30 fees.',
    'Landed cost: average of the two matched AliExpress suppliers, item plus shipping.',
    'Retail price: median of about 40 Google Shopping prices; the range is the middle half (25th to 75th percentile).',
    'Scalability score: uses a $40 median Meta cost per sale (Triple Whale) as the reference.',
  ],

  // Product page charts. Every key here must be a field below; change them here, not in the code.
  charts: {
    // Score breakdown donut: each theme is the sum of its criteria's share of the score.
    scoreGroups: [
      { label: 'Profit', keys: ['c_margin', 'c_price_fit', 'c_aov', 'c_scalability', 'c_brand'] },
      { label: 'Demand', keys: ['c_velocity', 'c_trend', 'c_engagement', 'c_market', 'c_seasonality', 'c_effort'] },
      { label: 'Competition', keys: ['c_saturation', 'c_big_retail', 'c_value_gap'] },
      { label: 'Marketing', keys: ['c_wow', 'c_demo', 'c_ad_friction', 'c_audience', 'c_pain', 'c_trust'] },
      { label: 'Supply and risk', keys: ['c_supplier', 'c_burden', 'c_shipping', 'c_risk'] },
    ],
    // Cost and margin donut: the parts add up to the price.
    cost: { price: 'sale_price', parts: ['landed_cost', 'fee_3pct', 'cpa_assumed', 'returns_cost', 'net_profit'] },
    // Competitor chart: prices side by side, then counts against the median product.
    competitorPrices: ['retail_median', 'big_retail_price', 'landed_cost'],
    competitorCounts: ['big_retail_listings', 'fb_active_ads', 'fb_advertiser_count', 'comp_visits_est'],
    // Effort and margin: every product as a dot, this one highlighted.
    // x: the research's effort margin score (views per post on the hero account, 10 = big reach for little posting)
    effortMargin: { x: 'c_effort', y: 'net_profit' },
  },

  // Order of filter groups and detail sections.
  // `requires`: if that field has no data, the section shows `missingNote` instead of its numbers.
  groups: [
    { key: 'overview', label: 'Overview' },
    { key: 'price', label: 'Price and margin' },
    { key: 'ads', label: 'Facebook ads', requires: 'fb_active_ads',
      missingNote: 'Ad counts were not collected for this product, so they are unverified. Use the Ad Library link to check.' },
    { key: 'criteria', label: 'Score breakdown' },
    { key: 'hero', label: 'Hero product' },
    { key: 'audience', label: 'Audience' },
    { key: 'ai_video', label: 'AI video' },
    { key: 'social', label: 'TikTok and YouTube' },
    { key: 'demand', label: 'Demand' },
    { key: 'competition', label: 'Competition' },
    { key: 'supplier', label: 'Suppliers' },
    { key: 'accounts', label: 'Reference accounts' },
    { key: 'reasoning', label: 'Reasoning' },
    { key: 'notes', label: 'Notes' },
  ],

  fields: [
    // Photos: up to 3 image links per product (hotlinked, not stored here)
    { key: 'images', label: 'Product photos', type: 'images', columns: ['images', 'Images', 'Image links'] },
    { key: 'images_note', label: 'About the photos', type: 'text', group: 'hero', columns: ['images_note'] },
    { key: 'images_old', label: 'Earlier photos', type: 'images', primary: false, group: 'hero', columns: ['images_old'] },

    // Identity
    { key: 'id', label: 'ID', type: 'text', columns: ['ID'], required: true },
    { key: 'name', label: 'Product', type: 'text', columns: ['Product', 'Name'], required: true },

    // Overview
    { key: 'score', label: 'Score', type: 'score', format: 'decimal', group: 'overview', computed: true },
    { key: 'vel_views_per_day', label: 'View velocity', short: 'Views / post-day', type: 'number', format: 'int', suffix: 'views / post-day', headline: true, group: 'overview', columns: ['vel_views_per_day', 'View velocity (views per post-day)'], table: true, card: true },
    { key: 'niche', label: 'Niche', type: 'category', group: 'overview', columns: ['Niche', 'Category', 'niche'] },
    { key: 'seasonal', label: 'Season', type: 'category', group: 'overview', columns: ['Seasonal?', 'seasonal'] },
    { key: 'other_niches', label: 'Other niches', type: 'category', group: 'overview', columns: ['other_niches', 'niches_other', 'also_niches', 'Other niches'] },
    { key: 'other_niches_rule', label: 'When other niches are suggested', type: 'text', group: 'demand', columns: ['other_niches_rule'] },
    { key: 'batch', label: 'Research batch', type: 'category', group: 'overview', columns: ['batch'] },
    { key: 'coverage', label: 'Data coverage', type: 'number', format: 'pct', group: 'overview', columns: ['Data coverage (share of weight scored)', 'coverage'] },

    // Price and margin
    { key: 'retail_median', label: 'Retail price (median)', short: 'Retail price', type: 'number', format: 'money', group: 'price', columns: ['Retail median $ (Google Shopping)', 'retail_median'] },
    { key: 'retail_range', label: 'Retail price range (middle half)', type: 'text', group: 'price', columns: ['Retail p25-p75', 'retail_p25_p75'] },
    { key: 'landed_cost', label: 'Landed cost', type: 'number', format: 'money', group: 'price', columns: ['Landed cost $ (avg of 2 suppliers)', 'landed_cost'] },
    { key: 'gross_profit', label: 'Gross profit per sale (before ads and returns)', short: 'Gross profit', type: 'number', format: 'money', group: 'price', columns: ['Gross profit $ before ads', 'gross_profit'] },
    { key: 'profit_margin', label: 'Profit margin', short: 'Margin', type: 'number', format: 'pct', group: 'price', table: true,
      derive: (p) => (typeof p.gross_profit === 'number' && typeof p.retail_median === 'number' && p.retail_median > 0)
        ? Math.round((p.gross_profit / p.retail_median) * 1000) / 10 : null },
    { key: 'sale_price', label: 'Sale price used for margin', type: 'number', format: 'money', group: 'price', columns: ['sale_price'] },
    { key: 'fee_3pct', label: 'Payment fees (3%)', type: 'number', format: 'money', group: 'price', columns: ['fee_3pct'] },
    { key: 'cpa_assumed', label: 'Ad cost per sale (assumed)', type: 'number', format: 'money', group: 'price', estimated: true, columns: ['cpa_assumed'] },
    { key: 'return_rate_assumed', label: 'Return rate (assumed)', type: 'number', format: 'pct', group: 'price', estimated: true, columns: ['return_rate_assumed'] },
    { key: 'returns_cost', label: 'Returns allowance per sale', type: 'number', format: 'money', group: 'price', estimated: true,
      derive: (p) => typeof p.sale_price === 'number' && typeof p.return_rate_assumed === 'number' ? Math.round(p.sale_price * p.return_rate_assumed) / 100 : null },
    { key: 'net_profit', label: 'Net profit per sale', short: 'Net profit', type: 'number', format: 'money', group: 'price', estimated: true, columns: ['net_profit'], card: true },
    { key: 'net_margin_pct', label: 'Net margin', type: 'number', format: 'pct', group: 'price', estimated: true, columns: ['net_margin_pct'] },
    { key: 'margin_assumptions', label: 'How the margin was worked out', type: 'text', group: 'price', columns: ['margin_assumptions'] },
    { key: 'markup', label: 'Markup', type: 'number', format: 'ratio', group: 'price', columns: ['Markup x', 'markup_x'] },

    // Facebook ads
    { key: 'fb_active_ads', label: 'Active US ads', short: 'US ads', type: 'number', format: 'int', group: 'ads', columns: ['FB active ads (US)', 'fb_results'], table: true, card: true },
    { key: 'fb_ads_sampled', label: 'Ads sampled', type: 'number', format: 'int', group: 'ads', columns: ['FB ads sampled', 'fb_ads_on_page'], dependsOn: 'fb_active_ads' },
    { key: 'fb_ads_30d', label: 'Ads running 30+ days', type: 'number', format: 'int', group: 'ads', columns: ['FB ads running 30d+', 'fb_ads_30d_plus'], dependsOn: 'fb_active_ads' },
    { key: 'fb_oldest_ad', label: 'Oldest ad started', type: 'date', group: 'ads', columns: ['Oldest ad start', 'fb_oldest'], dependsOn: 'fb_active_ads' },
    { key: 'fb_advertiser_count', label: 'Advertisers in sample', type: 'number', format: 'int', group: 'ads', columns: ['Distinct advertisers (sample)', 'fb_advertisers_count'], dependsOn: 'fb_active_ads' },
    { key: 'fb_advertiser_names', label: 'Advertisers seen', type: 'text', group: 'ads', columns: ['fb_advertisers'], dependsOn: 'fb_active_ads' },
    { key: 'fb_video_ads', label: 'Video ads in sample', type: 'number', format: 'int', group: 'ads', columns: ['Video ads (sample)', 'fb_video_count'], dependsOn: 'fb_active_ads' },
    { key: 'fb_ad_links', label: 'Facebook ad', type: 'links', group: 'ads', columns: ['fb_ad_link', 'fb_ad_links', 'fb_links', 'ad_links'] },
    { key: 'fb_ad_label', label: 'That ad shows', type: 'category', group: 'ads', columns: ['fb_ad_label', 'fb_ads_similar'] },
    { key: 'fb_ad_advertiser', label: 'Advertiser', type: 'text', group: 'ads', columns: ['fb_ad_advertiser'] },
    { key: 'fb_ad_started', label: 'Ad started', type: 'date', group: 'ads', columns: ['fb_ad_started'] },
    { key: 'fb_ad_hook', label: 'Ad hook', type: 'text', group: 'ads', columns: ['fb_ad_hook'] },
    { key: 'fb_query', label: 'Ad Library search used', type: 'text', group: 'ads', columns: ['fb_query'] },
    { key: 'ad_hooks', label: 'Ad hooks seen', type: 'text', group: 'ads', columns: ['Ad hooks', 'fb_hooks'], split: '||', dependsOn: 'fb_active_ads' },

    // Score breakdown: the 24 weighted criteria (weights add up to 100, matching W_REF in research/score.py)
    { key: 'c_margin', label: 'Margin', type: 'score', weight: 8, group: 'criteria', columns: ['Margin 8%', 'margin'] },
    { key: 'c_wow', label: 'Wow score', type: 'score', weight: 5, group: 'criteria', columns: ['wow', 'wow_score', 'Wow score'] },
    { key: 'c_effort', label: 'Effort margin', type: 'score', weight: 3, group: 'criteria', columns: ['effort', 'Effort margin 3%'] },
    { key: 'c_velocity', label: 'View velocity score', type: 'score', weight: 4, group: 'criteria', columns: ['velocity', 'Velocity 5%'] },
    { key: 'c_trend', label: 'Trend momentum', type: 'score', weight: 4, group: 'criteria', columns: ['Trend 7%', 'trend'] },
    { key: 'c_scalability', label: 'Scalability', type: 'score', weight: 7, group: 'criteria', columns: ['Scalability 7%', 'scal'] },
    { key: 'c_supplier', label: 'Supplier reliability', type: 'score', weight: 6, group: 'criteria', columns: ['Supplier 6%', 'sup'] },
    { key: 'c_value_gap', label: 'Value gap', type: 'score', weight: 4, group: 'criteria', columns: ['Value gap 6%', 'value'] },
    { key: 'c_demo', label: 'Demonstrability', type: 'score', weight: 4, group: 'criteria', columns: ['Demonstrability 6%', 'demo'] },
    { key: 'c_engagement', label: 'Engagement', type: 'score', weight: 3, group: 'criteria', columns: ['Engagement 5%', 'eng'] },
    { key: 'c_saturation', label: 'Ad saturation (10 = open)', type: 'score', weight: 5, group: 'criteria', columns: ['Saturation 5%', 'sat'] },
    { key: 'c_brand', label: 'Brand potential', type: 'score', weight: 5, group: 'criteria', columns: ['Brand 5%', 'brand'] },
    { key: 'c_risk', label: 'Risk (10 = safe)', type: 'score', weight: 5, group: 'criteria', columns: ['Risk 5% (higher=safer)', 'risk'] },
    { key: 'c_seasonality', label: 'Seasonality (10 = evergreen)', type: 'score', weight: 5, group: 'criteria', columns: ['Seasonality 5% (10=evergreen)', 'season'] },
    { key: 'c_price_fit', label: 'Price fit', type: 'score', weight: 5, group: 'criteria', columns: ['Price fit 5%', 'price'] },
    { key: 'c_burden', label: 'Post-purchase burden (10 = low)', type: 'score', weight: 5, group: 'criteria', columns: ['Post-purchase burden 5% (10=low)', 'burden'] },
    { key: 'c_market', label: 'Market size', type: 'score', weight: 4, group: 'criteria', columns: ['Market size 4%', 'market'] },
    { key: 'c_audience', label: 'Audience ease (10 = mainstream)', type: 'score', weight: 4, group: 'criteria', columns: ['Audience ease 4% (10=mainstream)', 'savvy'] },
    { key: 'c_pain', label: 'Pain intensity', type: 'score', weight: 3, group: 'criteria', columns: ['Pain intensity 4%', 'pain'] },
    { key: 'c_big_retail', label: 'Big-retailer exposure (10 = none)', type: 'score', weight: 4, group: 'criteria', columns: ['Big-retailer exposure 4% (10=none)', 'amazon'] },
    { key: 'c_aov', label: 'Order value and bundles', type: 'score', weight: 2, group: 'criteria', columns: ['AOV/bundle 3%', 'aov'] },
    { key: 'c_ad_friction', label: 'Ad friction (10 = none)', type: 'score', weight: 3, group: 'criteria', columns: ['Ad friction 3% (10=none)', 'adfr'] },
    { key: 'c_shipping', label: 'Shipping size (10 = small)', type: 'score', weight: 1, group: 'criteria', columns: ['Shipping/size 2% (10=small)', 'ship'] },
    { key: 'c_trust', label: 'Trust barrier (10 = low)', type: 'score', weight: 1, group: 'criteria', columns: ['Trust barrier 1% (10=low)', 'trust'] },

    // TikTok and YouTube
    { key: 'tt_views', label: 'Top TikTok video views', short: 'TikTok views', type: 'number', format: 'compact', group: 'social', columns: ['Top TikTok views', 'tt_top_views'], table: true, card: true },
    { key: 'tt_likes', label: 'Top video likes', type: 'number', format: 'compact', group: 'social', columns: ['Top likes', 'tt_top_likes'] },
    { key: 'tt_comments', label: 'Top video comments', type: 'number', format: 'compact', group: 'social', columns: ['Top comments', 'tt_top_comments'] },
    { key: 'tt_shares', label: 'Top video shares', type: 'number', format: 'compact', group: 'social', columns: ['Top shares', 'tt_top_shares'] },
    { key: 'tt_top5_views', label: 'Views, top 5 videos', type: 'number', format: 'compact', group: 'social', columns: ['Views, top 5 videos', 'tt_total_views_top5'] },
    { key: 'vel_posts', label: 'Posts counted for velocity', type: 'number', format: 'int', group: 'social', columns: ['vel_posts'] },
    { key: 'vel_total_views', label: 'Total views of those posts', type: 'number', format: 'compact', group: 'social', columns: ['vel_total_views'] },
    { key: 'vel_total_days', label: 'Total days live', type: 'number', format: 'int', group: 'social', columns: ['vel_total_days'] },
    { key: 'tt_excluded', label: 'Off-topic videos left out', type: 'number', format: 'int', group: 'social', columns: ['tt_excluded'] },
    { key: 'tt_er', label: 'Engagement rate (median, top 5)', type: 'number', format: 'pct', group: 'social', columns: ['Median ER % (top 5)', 'median_er'] },
    { key: 'tt_top_followers', label: 'Top video account followers', type: 'number', format: 'compact', group: 'social', columns: ['Top acct followers', 'tt_top_followers'] },
    { key: 'tt_top_videos', label: 'Top video account, total videos', type: 'number', format: 'int', group: 'social', columns: ['Top acct total videos', 'tt_top_author_videos'] },
    { key: 'tt_top_date', label: 'Top video posted', type: 'date', group: 'social', columns: ['Top post date', 'tt_top_date'] },
    { key: 'tt_lead_followers', label: 'Lead account followers', type: 'number', format: 'compact', group: 'social', columns: ['Lead account followers', 'lead_followers'] },
    { key: 'tt_lead_posts', label: 'Lead account posts per week', type: 'number', format: 'decimal', group: 'social', columns: ['Lead account posts/week (last 28d; 4.0+ = at least)', 'lead_posts_per_week'] },
    { key: 'tt_lead_latest', label: 'Lead account latest post', type: 'date', group: 'social', columns: ['Lead account latest post', 'lead_latest_post'] },
    { key: 'yt_100k', label: 'YouTube Shorts over 100k views, last 90 days', type: 'number', format: 'int', group: 'social', columns: ['YT Shorts >=100k views, last 90d (of top 15)', 'yt_recent90_100k'] },
    { key: 'yt_10k', label: 'YouTube Shorts over 10k views, last 90 days', type: 'number', format: 'int', group: 'social', columns: ['YT Shorts >=10k, last 90d', 'yt_recent90_10k'] },
    { key: 'yt_top_90d', label: 'Top YouTube Short views, last 90 days', type: 'number', format: 'compact', group: 'social', columns: ['Top YT Short views, last 90d', 'yt_max_recent90'] },
    { key: 'yt_top_any', label: 'Top YouTube Short views, all time', type: 'number', format: 'compact', group: 'social', columns: ['Top YT Short views, any date', 'yt_max_any'] },

    // Demand and competition
    { key: 'growth_12mo', label: 'Google interest, last 12 months vs prior 12', short: 'Search growth', type: 'number', format: 'ratio', group: 'demand', columns: ['Google interest: last 12 mo / prior 12 mo', 'gt_growth_12mo'], table: true },
    { key: 'growth_4y', label: 'Google interest, last 12 months vs 4 years ago', type: 'number', format: 'ratio', group: 'demand', columns: ['Google interest: last 12 mo / first 12 mo (4y)', 'gt_growth_4y'] },
    { key: 'peak_months', label: 'Busiest months (Google)', type: 'text', group: 'demand', columns: ['Google Trends peak months', 'gt_peak_months'] },
    { key: 'peak_share', label: 'Share of interest in busiest 3 months', type: 'number', format: 'pct', scale: 100, group: 'demand', columns: ['Peak-3-month share', 'gt_peak3_share'], higher: 'worse' },
    { key: 'search_vs_anchor', label: 'Search volume vs "lint roller"', type: 'number', format: 'ratio', group: 'demand', columns: ['Search volume vs lint roller (x)', 'market_ratio'] },
    { key: 'big_retail_listings', label: 'Big-retailer listings (Google Shopping)', type: 'number', format: 'int', group: 'competition', columns: ['Big-retailer listings on Google Shopping', 'bb_listings'], higher: 'worse' },
    { key: 'big_retail_price', label: 'Big-retailer median price', type: 'number', format: 'money', group: 'competition', columns: ['Big-retailer median price $', 'bb_median'] },
    { key: 'saturated', label: 'Saturated market', type: 'category', group: 'demand', columns: ['saturated'] },
    { key: 'comp_domain', label: 'Competitor store', type: 'text', group: 'competition', columns: ['comp_domain'] },
    { key: 'comp_visits_est', label: 'Competitor visits per month (Similarweb)', type: 'number', format: 'compact', group: 'competition', estimated: true, columns: ['comp_visits_est'] },
    { key: 'comp_bounce_est', label: 'Competitor bounce rate (Similarweb)', type: 'number', format: 'pct', group: 'competition', estimated: true, columns: ['comp_bounce_est'] },
    { key: 'comp_list', label: 'Competitors (from Similarweb or the Facebook Ad Library)', type: 'text', group: 'competition', columns: ['comp_list'] },
    { key: 'big_retailers', label: 'Big retailers seen', type: 'text', group: 'competition', columns: ['Big retailers seen', 'bb_stores'] },

    // Hero product: the exact product in the best video, matched to suppliers
    { key: 'matched', label: 'Matched to the hero video', type: 'category', group: 'hero', columns: ['matched'] },
    { key: 'hero_product', label: 'Hero product', type: 'text', group: 'hero', columns: ['hero_product'], searchable: true },
    { key: 'hero_video', label: 'Hero video', type: 'links', group: 'hero', columns: ['hero_video'] },
    { key: 'hero_note', label: 'How it was matched', type: 'text', group: 'hero', columns: ['hero_note'] },
    { key: 'acct_handle', label: 'Hero account', type: 'accounts', platform: 'tiktok', group: 'hero', columns: ['acct_handle'] },
    { key: 'effort_margin', label: 'Hero account views per post', type: 'number', format: 'compact', group: 'hero', columns: ['effort_margin'] },
    { key: 'effort_views_per_day', label: 'Hero account views per day of age', type: 'number', format: 'compact', group: 'hero', columns: ['effort_views_per_day'] },
    { key: 'acct_followers', label: 'Hero account followers', type: 'number', format: 'compact', group: 'hero', columns: ['acct_followers'] },
    { key: 'acct_posts', label: 'Hero account posts', type: 'number', format: 'int', group: 'hero', columns: ['acct_posts'] },
    { key: 'acct_grid_posts', label: 'Posts visible on the profile', type: 'number', format: 'int', group: 'hero', columns: ['acct_grid_posts'] },
    { key: 'acct_grid_views', label: 'Views of those posts', type: 'number', format: 'compact', group: 'hero', columns: ['acct_grid_views'] },
    { key: 'acct_total_likes', label: 'Hero account total likes', type: 'number', format: 'compact', group: 'hero', columns: ['acct_total_likes'] },
    { key: 'acct_created', label: 'Hero account created', type: 'date', group: 'hero', columns: ['acct_created'] },
    { key: 'acct_age_days', label: 'Hero account age (days)', type: 'number', format: 'int', group: 'hero', columns: ['acct_age_days'] },
    { key: 'ali_exact_link', label: 'AliExpress exact listing', type: 'links', group: 'supplier', columns: ['ali_exact_link'] },
    { key: 'ali_match', label: 'AliExpress match', type: 'category', group: 'supplier', columns: ['ali_match'] },
    { key: 'ali_search_link', label: 'AliExpress search', type: 'links', group: 'supplier', columns: ['ali_search_link'] },
    { key: 'ali_old_links', label: 'Old AliExpress listings', type: 'links', group: 'supplier', columns: ['ali_old_links'] },

    // Suppliers
    { key: 'reliable_2plus', label: 'Two or more reliable suppliers', type: 'category', group: 'supplier', columns: ['2+ reliable suppliers', 'two_reliable'] },
    { key: 'reliable_listings', label: 'Reliable AliExpress listings seen', type: 'number', format: 'int', group: 'supplier', columns: ['Reliable listings seen', 'ali_reliable_count'] },
    { key: 'suppliers', label: 'Top two suppliers', type: 'text', group: 'supplier', columns: ['AliExpress suppliers', 'ali_suppliers'], split: '||' },
    { key: 'aliexpress_links', label: 'AliExpress listings', type: 'links', group: 'supplier', columns: ['AliExpress links', 'ali_links'] },

    // Reference accounts
    { key: 'tt_lead', label: 'Lead TikTok account', type: 'accounts', platform: 'tiktok', group: 'accounts', columns: ['Lead account (checked)', 'lead_account'] },
    { key: 'tt_top_account', label: 'Top video account', type: 'accounts', platform: 'tiktok', group: 'accounts', columns: ['Top account', 'tt_top_author'] },
    { key: 'tt_loyal', label: 'Loyal TikTok accounts', type: 'accounts', platform: 'tiktok', group: 'accounts', columns: ['Loyal accounts (>=50k followers, <=300 videos, ER>=5%)', 'loyal_accounts'] },
    { key: 'tiktok_links', label: 'Top TikTok videos', type: 'links', group: 'accounts', columns: ['TikTok links', 'tt_links'] },
    { key: 'instagram_accounts', label: 'Instagram accounts', type: 'accounts', platform: 'instagram', group: 'accounts', columns: ['Instagram accounts', 'Instagram'] },
    { key: 'youtube_accounts', label: 'YouTube channels', type: 'accounts', platform: 'youtube', group: 'accounts', columns: ['YouTube accounts', 'YouTube channels', 'YouTube'] },

    // Reasoning and notes
    { key: 'audience_reason', label: 'Audience', type: 'text', group: 'reasoning', columns: ['Audience reasoning', 'savvy_reason'] },
    { key: 'brand_reason', label: 'Brand', type: 'text', group: 'reasoning', columns: ['Brand reasoning', 'brand_reason'] },
    { key: 'wow_reason', label: 'Wow score', type: 'text', group: 'reasoning', columns: ['wow_reason'] },
    { key: 'risk_reason', label: 'Risk', type: 'text', group: 'reasoning', columns: ['Risk reasoning', 'risk_reason'] },
    { key: 'score_math', label: 'How the score was worked out', type: 'text', group: 'reasoning', columns: ['Score math', 'math'], split: ' | ', collapsed: true },
    { key: 'search_keyword', label: 'Search keyword', type: 'text', group: 'notes', columns: ['Search keyword', 'Keyword', 'keyword'], searchable: true },
    { key: 'notes', label: 'Research notes', type: 'text', group: 'notes', columns: ['Notes', 'notes'] },
  ],
};
