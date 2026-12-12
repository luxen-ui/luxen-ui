// Sample records for the l-data-table examples.
const NAMES = [
  'Desk lamp',
  'Office chair',
  'Bookshelf',
  'Standing desk',
  'Monitor arm',
  'Filing cabinet',
  'Whiteboard',
  'Desk organizer',
  'Footrest',
  'Cable tray',
  'Coat stand',
  'Bulletin board',
];
const CATEGORIES = ['Lighting', 'Seating', 'Storage', 'Desks', 'Accessories'];

export const products = Array.from({ length: 48 }, (_, i) => ({
  sku: `SKU-${1001 + ((i * 37) % 900)}`,
  name: NAMES[i % NAMES.length],
  category: CATEGORIES[(i * 7) % CATEGORIES.length],
  stock: (i * 1237) % 9000,
  price: ((i * 53) % 400) + 19.9,
  status: i % 5 === 3 ? 'archived' : 'active',
}));

export const columns = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'category', header: 'Category' },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end' } },
  {
    accessorKey: 'price',
    header: 'Price',
    meta: { align: 'end' },
    cell: (ctx) => `$${ctx.getValue().toFixed(2)}`,
  },
];
