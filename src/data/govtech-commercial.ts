import { products } from './products.ts';

export const serviceOptions = [
  {
    id: 'design',
    name: 'Service design',
    need: 'Test an idea with applicants and staff.',
    fee: 'Price depends on the brief',
  },
  {
    id: 'implementation',
    name: 'Pilot register implementation',
    need: 'Implement one pilot register with Aubex. Budget separately for operating costs.',
    fee: 'From US$20,000 per register',
  },
  {
    id: 'development',
    name: 'Development and test hosting',
    need: 'Aubex hosts your development and test environment with synthetic data only.',
    fee: 'Ask for a quote',
  },
  {
    id: 'support',
    name: 'Annual technical support',
    need: 'Aubex provides technical support. Your team or operator runs Registry Stack.',
    fee: 'From US$7,500 per year',
  },
  {
    id: 'hosting',
    name: 'Production hosting and operations',
    need: 'Agree what Aubex will run in production. You control the records and decisions.',
    fee: 'Separate quote',
  },
] as const;

export const deliveryTutorials = products.filter(({ key }) => key === 'base-registry' || key === 'casework');
