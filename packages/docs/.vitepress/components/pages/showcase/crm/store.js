// The CRM showcase state: module-level, so a deal moved on the board is still
// moved on the organization page. A reload starts over from data.js.
import { reactive } from 'vue';
import * as data from './data.js';

export const crm = reactive({
  deals: structuredClone(data.deals),
  activities: structuredClone(data.activities),
  quotes: structuredClone(data.quotes),
});

export const orgById = (id) => data.organizations.find((org) => org.id === id);
export const stageById = (id) => data.stages.find((stage) => stage.id === id);

export const dealsOf = (orgId) => crm.deals.filter((deal) => deal.org === orgId);
export const contactsOf = (orgId) => data.contacts.filter((contact) => contact.org === orgId);
export const activitiesOf = (orgId) => crm.activities.filter((a) => a.org === orgId);
export const quotesOf = (orgId) => crm.quotes.filter((quote) => quote.org === orgId);

// Lost deals keep their `lost` stage, off the board.
export const isOpen = (deal) => deal.stage !== 'won' && deal.stage !== 'lost';

export const openValue = (deals) => deals.filter(isOpen).reduce((sum, deal) => sum + deal.value, 0);

let counter = 0;

export function moveDeal(dealId, stageId) {
  const deal = crm.deals.find((d) => d.id === dealId);
  if (!deal || deal.stage === stageId) return;
  deal.stage = stageId;
  const what = stageId === 'lost' ? 'marked as lost' : `moved to ${stageById(stageId).name}`;
  log(deal.org, 'move', `${deal.title} ${what}`);
}

export function addDeal({ title, org, value, stage, close }) {
  counter += 1;
  crm.deals.unshift({
    id: `new-${counter}`,
    title,
    org,
    stage,
    value,
    close,
    owner: data.me,
    next: { icon: 'lucide:circle-alert', text: 'No next step', tone: 'warning' },
  });
  log(org, 'note', `Deal ${title} created`);
}

export function log(org, kind, title, body) {
  counter += 1;
  crm.activities.unshift({
    id: `log-${counter}`,
    org,
    kind,
    title,
    who: data.owners[data.me].name,
    body,
    when: 'Just now',
  });
}

const euroFormat = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});
const centsFormat = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR' });

export const euro = (value) => euroFormat.format(value);
export const euroCents = (value) => centsFormat.format(value);

// '2027-02-14' → '14 Feb'
export const day = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

export const initials = (name) =>
  name
    .replace(/^Dr /, '')
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

// The app is one docs page: `?screen=` picks the screen, `&id=` the
// organization. A link to it stays on the page (no reload, no scroll).
export const screenHref = (screen = 'pipeline', id) =>
  `/showcase/crm${screen === 'pipeline' ? '' : `?screen=${screen}`}${id ? `&id=${id}` : ''}`;
export const orgHref = (id) => screenHref('organization', id);
