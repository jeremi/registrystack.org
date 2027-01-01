// Annual USD per active service. Builder includes Designer at the same level.
export const studioRates = {
  LIC: { 'Service Designer': { Starter: 1000, Pro: 2000 }, 'Service Builder': { Starter: 3000, Pro: 12000 } },
  LMC: { 'Service Designer': { Starter: 1200, Pro: 2400 }, 'Service Builder': { Starter: 3600, Pro: 14400 } },
  UMC: { 'Service Designer': { Starter: 1600, Pro: 3200 }, 'Service Builder': { Starter: 4800, Pro: 19200 } },
  HIC: { 'Service Designer': { Starter: 2000, Pro: 4000 }, 'Service Builder': { Starter: 6000, Pro: 24000 } },
} as const;
export const buildWeekFee = 15000;
export const plans = ['Starter', 'Pro'] as const;
type Product = keyof typeof studioRates.LIC;
type Plan = typeof plans[number];
type Group = keyof typeof studioRates;
export const groups = Object.keys(studioRates) as Group[];

// World Bank Country and Lending Groups, FY 2027. Refresh the groups and year together in July.
// Keep the lookup local. Only the institution's country matters, regardless of who pays.
export const classification = 'https://datahelpdesk.worldbank.org/knowledgebase/articles/906519-world-bank-country-and-lending-groups-';
export const fiscalYear = 2027;
const codes: Record<Group, string> = {
  LIC: 'AF BF BI CF TD CD ER ET GM GW KP LR MG MW ML MZ NE RW SL SO SS SD SY UG YE',
  LMC: 'AO BD BJ BT BO KH CM KM CG CI DJ EG SZ GH GN HT HN IN KE KI KG LA LB LS MR MA MM NA NP NI NG PK PG ST SN SB TJ TZ TL TG TN UZ VU VE PS ZM ZW',
  UMC: 'AL DZ AR AM AZ BY BZ BA BW BR CV CN CO CU DM DO EC SV GQ FJ GA GE GD GT ID IR IQ JM JO KZ XK LY MY MV MH MU MX FM MD MN ME MK PY PE PH WS RS ZA LK LC VC SR TH TO TR TM TV UA VN',
  HIC: 'AS AD AG AW AU AT BS BH BB BE BM VG BN BG CA KY CHI CL CR HR CW CY CZ DK EE FO FI FR PF DE GI GR GL GU GY HK HU IS IE IM IL IT JP KR KW LV LI LT LU MO MT MC NR NL NC NZ MP NO OM PW PA PL PT PR QA RO RU SM SA SC SG SX SK SI ES KN MF SE CH TW TT TC AE GB US UY VI',
};
const byCountry = new Map(groups.flatMap(group => codes[group].split(' ').map(code => [code, group] as const)));

export function groupFor(code: string) {
  return byCountry.get(code);
}

export function countryName(code: string, fr: boolean) {
  if (!byCountry.has(code)) return '';
  if (code === 'CHI') return fr ? 'Îles Anglo-Normandes' : 'Channel Islands';
  if (code === 'PS') return fr ? 'Cisjordanie et Gaza' : 'West Bank and Gaza';
  return new Intl.DisplayNames(fr ? 'fr' : 'en', { type: 'region' }).of(code)!;
}

export function countries(fr: boolean) {
  const order = new Intl.Collator(fr ? 'fr' : 'en');
  return Array.from(byCountry.keys(), code => ({ code, name: countryName(code, fr) }))
    .sort((a, b) => order.compare(a.name, b.name));
}

export function money(value: number, fr: boolean) {
  return fr ? value.toLocaleString('fr-FR') + ' $ US' : 'US$' + value.toLocaleString('en-US');
}

export function priceFor(group: Group, product: Product, plan: Plan) {
  return studioRates[group][product][plan];
}

interface Quote {
  country?: string;
  context: Product;
  plan: Plan;
}

// Read only names from the public comparison. A draft never uses prices supplied in a URL.
export function readQuote(params: URLSearchParams): Quote | null {
  const country = params.get('country');
  const context = params.get('context');
  const plan = plans.find(item => item === params.get('plan'));
  if (!plan || (context !== 'Service Designer' && context !== 'Service Builder')) return null;
  if (country !== null && !groupFor(country)) return null;
  return country ? { country, context, plan } : { context, plan };
}

export function quoteMessage({ country, context, plan }: Quote, fr: boolean) {
  const group = country && groupFor(country);
  const place = country ? ' (' + countryName(country, fr) + ')' : '';
  const product = context + ' ' + plan;
  const amount = group && money(priceFor(group, context, plan), fr);
  const builder = context === 'Service Builder';
  return (fr ? [
    `Merci de nous adresser un devis pour une démarche active avec ${product}${place}.`,
    builder && 'Service Builder comprend Service Designer.',
    amount && `Le tarif annuel indiqué est de ${amount} hors taxes.`,
    'Quel volume d’utilisation de l’IA hébergée est inclus ? Quelles sont les conditions d’utilisation et de renouvellement ?',
  ] : [
    `Please send us a quote for one active service using ${product}${place}.`,
    builder && 'Service Builder includes Service Designer.',
    amount && `The annual price shown is ${amount} before tax.`,
    'How much hosted AI use is included? What are the terms of use and renewal?',
  ]).filter(Boolean).join('\n');
}
