/*
  The Room Business page (room.html). Data: data/room.json, built from research/room-store and published only
  encrypted as data/room.enc.json by `node scripts/import-brands.mjs --name room --raw`.
  tabs      the page's tabs, in order (key = section in js/room.js, also the #/key link)
  columns   the product table columns, in order. format: money | pct | text. Add one entry to show a new field.
            Price notes (cost_note, retail_note) show under the product name.
  sorts     sort options for the product list
  Net and margin are worked out on the page, never stored: net = retail - cost - fees - returns (rates from meta).
  Bundles store their item costs, buffer and rug choices; their nets are worked out the same way.
*/
window.ROOM_CONFIG = {
  title: 'Room Business',
  tabs: [
    { key: 'overview', label: 'Overview' },
    { key: 'competitors', label: 'Competitors' },
    { key: 'products', label: 'Products' },
    { key: 'bundles', label: 'Bundles' },
    { key: 'plan', label: 'Plan' },
  ],
  categories: ['Rugs', 'Lighting', 'Accessories'],
  // Used when data.meta does not give them.
  fees: 0.03,
  returns: 0.08,
  columns: [
    { key: 'cost', label: 'Landed cost', format: 'money', status: 'cost_status' },
    { key: 'retail', label: 'Retail', format: 'money', status: 'retail_status', statusOnlyIfSet: true },
    { key: '_net', label: 'Net per sale', format: 'money', estimated: true },
    { key: '_margin', label: 'Margin', format: 'pct', estimated: true },
    { key: '_proof', label: 'Sales proof', format: 'text' },
  ],
  sorts: [
    { key: 'margin', label: 'Margin, high to low', value: (p) => p._margin, dir: -1 },
    { key: 'net', label: 'Net per sale, high to low', value: (p) => p._net, dir: -1 },
    { key: 'cost', label: 'Cost, low to high', value: (p) => p.cost, dir: 1 },
    { key: 'retail', label: 'Retail, high to low', value: (p) => p.retail, dir: -1 },
    { key: 'name', label: 'Name', value: (p) => p.name.toLowerCase(), dir: 1 },
    { key: 'research', label: 'Research order', value: (p) => p._i, dir: 1 },
  ],
};
