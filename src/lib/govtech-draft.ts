import { quoteMessage, type readQuote } from './govtech-pricing.ts';

// Client-side drafting is independent of the developer site's submission and tracking scripts.
export function publicTopic(input: string) {
  const topic = input.trim();
  return topic.length <= 200 && !/[\u0000-\u001f\u007f]/.test(topic) ? topic : '';
}

export function accessHeading(context: string, fr = false) {
  const product = context.trim();
  const tool = product === 'Service Designer' || product === 'Service Builder' ? product : 'GovTech Studio';
  return (fr ? 'Demander un accès à ' : 'Request access to ') + tool + '.';
}

export const enquiryTypes = {
  preview: {
    label: 'Request access',
    question: 'What public service would you like to try?',
    hint: 'Access is by invitation for selected organisations and partners. Tell us whether you want to try Service Designer, Service Builder or both. Use fictional data only.',
  },
  service: {
    label: 'Discuss a service',
    question: 'What do you want people to be able to do?',
    hint: 'Tell us who will use the service and what they need to do. If you already run it, explain what you want to keep or change.',
  },
  proposal: {
    label: 'Request a proposal',
    question: 'What should the proposal cover?',
    hint: 'Tell us what the service must do and who will use it. Details about existing systems, team roles and target dates are optional.',
  },
  partner: {
    label: 'Explore a partnership',
    question: 'Where would you like to work together?',
    hint: 'Describe your role in the project, what you can deliver and where you need help.',
  },
};

export type EnquiryType = keyof typeof enquiryTypes;

const french: typeof enquiryTypes = {
  preview: {
    label: 'Demander un accès',
    question: 'Quelle démarche souhaitez-vous concevoir ou améliorer ?',
    hint: 'L’accès se fait sur invitation pour les organisations et partenaires sélectionnés. Précisez si vous souhaitez essayer Service Designer, Service Builder ou les deux. Utilisez uniquement des données fictives.',
  },
  service: {
    label: 'Parler d’un service',
    question: 'Que doivent pouvoir faire les usagers ?',
    hint: 'Décrivez le public concerné et la démarche à accomplir. Si le service existe déjà, dites-nous ce que vous souhaitez conserver ou modifier.',
  },
  proposal: {
    label: 'Demander une proposition',
    question: 'Que doit couvrir le devis ?',
    hint: 'Décrivez le service et son public. Si vous les connaissez déjà, vous pouvez préciser les outils en place, le rôle de chacun et le calendrier envisagé.',
  },
  partner: {
    label: 'Proposer un partenariat',
    question: 'Sur quoi souhaitez-vous travailler avec nous ?',
    hint: 'Précisez votre rôle dans le projet, ce que vous pouvez prendre en charge et les points sur lesquels vous souhaitez un appui.',
  },
};

export const enquiryTypesFor = (fr: boolean) => fr ? french : enquiryTypes;

export function enquiryDefaults(params: URLSearchParams): { type: EnquiryType; context: string } {
  const intent = params.get('type');
  const context = publicTopic(params.get('context') ?? '');
  return {
    type: intent === 'partner' || intent === 'proposal' || intent === 'preview' ? intent : 'service',
    context: intent === 'preview' && context === 'Registry Studio' ? 'Service Builder' : context,
  };
}

// Build the language link from public choices only. Never copy free text to it.
export function contactIntent(
  type: EnquiryType, context: string, topics: ReadonlyMap<string, string>,
  quote: ReturnType<typeof readQuote>, fr: boolean,
) {
  const params = new URLSearchParams({ type });
  const parts = context.split(' / ');
  if (parts.length <= 2 && parts.every(item => topics.has(item))) {
    params.set('context', parts.map(item => topics.get(item)).join(' / '));
  }
  if (type === 'proposal' && quote && quote.context === context) {
    params.set('plan', quote.plan);
    if (quote.country) params.set('country', quote.country);
    return { params, suggestion: quoteMessage(quote, fr) };
  }
  return { params, suggestion: '' };
}

export function hasDraftEdits(fields: FormData, intent: ReturnType<typeof contactIntent>) {
  return fields.get('message') !== intent.suggestion
    || (!!fields.get('context') && !intent.params.has('context'))
    || ['organisation', 'name', 'email'].some(field => fields.get(field));
}

// Use a fixed subject. The visitor's text belongs only in the encoded body.
// Long mailto URLs may be truncated by email apps. Offer the complete text instead.
export function draftMailto(template: string, draft: string) {
  const url = template + encodeURIComponent(draft.replace(/\r?\n/g, '\r\n'));
  return url.length <= 1800 ? url : null;
}

interface Enquiry {
  type: EnquiryType;
  context: string;
  organisation: string;
  name: string;
  email: string;
  message: string;
}

export function formatEnquiry(draft: Enquiry, fr = false) {
  const heading = [enquiryTypesFor(fr)[draft.type].label, draft.context.trim()].filter(Boolean).join(' / ');
  const signature = [draft.name, draft.organisation, draft.email].map(value => value.trim()).filter(Boolean);
  return [heading, draft.message.trim(), signature.join('\n')].filter(Boolean).join('\n\n');
}
