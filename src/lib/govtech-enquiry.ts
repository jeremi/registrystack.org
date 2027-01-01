import { mailtoHref } from '../data/contact.ts';
import { enquiryTypesFor, publicTopic, type EnquiryType } from './govtech-draft.ts';
import * as english from '../data/govtech-site.ts';
import * as french from '../data/fr/govtech-site.ts';

export type { EnquiryType } from './govtech-draft.ts';

export function comparisonTopicsFor(fr: boolean) {
  const { solutionPages, sectorPages, studioPages } = fr ? french : english;
  return [...solutionPages, ...sectorPages, ...studioPages.filter(page => page.key === 'partners')]
    .map(({ key, label }) => ({ key, label }));
}

export const comparisonTopics = comparisonTopicsFor(false);

export function pricingTopic(params: URLSearchParams) {
  return comparisonTopics.find(page => page.key === params.get('for'));
}

export function servicesFor(key: string) {
  const params = new URLSearchParams({ for: key });
  return '/govtech/services/' + (pricingTopic(params) ? '?' + params : '');
}

export function govtechEnquiry(context: string, type: EnquiryType = 'service') {
  const params = new URLSearchParams({ type });
  const topic = publicTopic(context);
  if (topic) params.set('context', topic);
  return '/govtech/contact/?' + params;
}

// The published mailbox and subject are fixed when the form is rendered.
export function draftTemplate(type: EnquiryType, fr = false) {
  return mailtoHref('GovTech Studio | ' + enquiryTypesFor(fr)[type].label, []);
}
