import type { Starter } from './starters';
import { marketplacePackHref } from '../lib/marketplace-routes.mjs';

// Select fields shared by the website snapshot and the Marketplace model.
// The catalogue supplies their types and the targets of reference fields.
export function bregModels(starters: readonly Starter[]) {
  function sample(id: string, title: string, initial: string, selection: Record<string, string[]>) {
    const starter = starters.find(entry => entry.id === id);
    const records = Object.entries(selection).map(([record, names]) => {
      const source = starter?.recordTypes.find(type => type.id === record);
      const fields = names.map(name => {
        const field = source?.fields.find(item => item.id === name);
        if (!field) throw new Error(`Missing model field: ${id}/${record}/${name}`);
        if (field.type === 'reference' && (!field.target || !Object.hasOwn(selection, field.target))) {
          throw new Error(`Missing reference target: ${id}/${record}/${name}`);
        }
        return field;
      });
      return { id: record, open: record === initial, fields };
    });
    return { id, title, href: marketplacePackHref(id), records };
  }

  const organization = ['name', 'formation-date', 'jurisdiction'];
  return [
    sample('professional-licensing', 'Professional licences', 'licence', {
      licence: ['licence-number', 'profession', 'authority'],
      'licence-term': ['licence', 'valid-from', 'valid-until'],
      'regulatory-action': ['licence', 'action-type', 'effective-from'],
      'suspension-lift': ['licence', 'suspension', 'effective-on'],
    }),
    sample('business-register', 'Businesses', 'organization', {
      organization,
      'organization-registration': ['organization', 'registration-kind', 'valid-from'],
    }),
    sample('farmer-registry', 'Farmers and farms', 'farmer-registration', {
      farm: ['record-code', 'name', 'jurisdiction'],
      'farmer-registration': ['farm', 'purpose', 'valid-from'],
    }),
    sample('health-facilities', 'Health facilities', 'health-facility', {
      organization,
      'health-facility': ['name', 'operator', 'location-reference'],
      'facility-authorization': ['holder', 'facility', 'activity'],
    }),
    sample('education-institutions', 'Education providers', 'provider-site', {
      'education-provider': ['name', 'formation-date', 'jurisdiction'],
      'provider-site': ['name', 'provider', 'site-reference'],
      'provider-authorization': ['holder', 'site', 'activity'],
    }),
    sample('public-transport-stops', 'Public transport stops', 'stop', {
      stop: ['name', 'kind', 'location'],
    }),
  ];
}
