// Schema.org JSON-LD for the site layout. Kept here so the markup can be
// tested without building the site.
import { authorFor } from '../data/authors.ts';
import { repository } from '../data/developer.ts';

const SITE_URL = 'https://registrystack.org';
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
// Registry Stack uses the square brand mark here. The social card is 1200x630.
export const SITE_LOGO_URL = `${SITE_URL}/icon-512.png`;

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: 'Aubex',
    legalName: 'Aubex Consulting LLC',
    url: `${SITE_URL}/about/`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '28 Geary St, Ste 650 #189',
      addressLocality: 'San Francisco',
      addressRegion: 'CA',
      postalCode: '94108',
      addressCountry: 'US',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'contact@registrystack.org',
      contactType: 'customer support',
    },
  };
}

// Google reads the site name it shows in results from a WebSite node on the
// home page.
export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'Registry Stack',
    url: `${SITE_URL}/`,
    publisher: { '@id': ORGANIZATION_ID },
    about: {
      '@type': 'SoftwareSourceCode',
      '@id': `${SITE_URL}/#software`,
      name: 'Registry Stack',
      image: SITE_LOGO_URL,
      codeRepository: repository,
      sameAs: ['https://github.com/registrystack'],
      publisher: { '@id': ORGANIZATION_ID },
    },
  };
}

interface ArticleInput {
  headline: string;
  description: string;
  url: string;
  image: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
}

export function articleLd({ headline, description, url, image, publishedAt, updatedAt, author }: ArticleInput) {
  const byline = authorFor(author);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline,
    description,
    datePublished: publishedAt,
    ...(updatedAt ? { dateModified: updatedAt } : {}),
    author: {
      '@type': byline.kind === 'person' ? 'Person' : 'Organization',
      name: byline.name,
      url: byline.url,
    },
    publisher: { '@id': ORGANIZATION_ID },
    mainEntityOfPage: url,
    image,
  };
}
