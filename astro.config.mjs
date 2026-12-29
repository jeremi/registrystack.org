// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { productRedirects } from './src/lib/product-redirects.mjs';
import startersData from './src/data/starters.json' with { type: 'json' };
import { assertMarketplaceIndexingDecision, inspectMarketplace, marketplaceMigrationEnabled } from './src/lib/marketplace-routes.mjs';

const indexingDecision = process.env.MARKETPLACE_INDEXING_DECISION;
const migrateStarters = marketplaceMigrationEnabled(process.env.PUBLIC_MARKETPLACE_MIGRATION_ENABLED, indexingDecision);
const starterIds = startersData.starters.map((starter) => starter.id);
if (migrateStarters) {
  const report = await inspectMarketplace({ starterIds, collectionKeys: ['licensing', 'business-and-tax', 'people-and-social-programmes', 'land-property-and-assets', 'agriculture-food-and-environment', 'health-and-safety', 'reference-registers'] });
  assertMarketplaceIndexingDecision(report, indexingDecision);
  console.info(`[marketplace] Verified ${report.pages.length} destinations; indexing decision: ${indexingDecision}. Static redirects are HTML refresh documents, not HTTP 301s.`);
}

export default defineConfig({
  site: 'https://registrystack.org',
  output: 'static',
  trailingSlash: 'always',
  // Keep old inbound links useful while the marketing site stays organized
  // around solutions. Product routes hand technical readers straight to docs.
  // Static output renders each redirect as a meta-refresh page, which is what
  // GitHub Pages can serve.
  redirects: {
    // Product and starter source pages own their fragment-aware redirects.
    // Config redirects would replace those pages with bare meta refreshes.
    '/why/': '/',
    '/problem/': '/',
    '/ecosystem/': '/',
    '/use-cases/': '/solutions/',
    '/how-it-fits/': '/',
    '/solutions/base-registry/': '/products/base-registry/',
    '/solutions/casework/': '/products/casework/',
    '/manifest/': 'https://docs.registrystack.org/products/registry-manifest/',
  },
  // Keep compatibility pages and tracking infrastructure out of search.
  integrations: [sitemap({ filter: (page) => {
    const pathname = new URL(page).pathname;
    return !Object.hasOwn(productRedirects, pathname) &&
      !['/pilot/', '/tracking-bridge/'].includes(pathname) &&
      !(migrateStarters && pathname.startsWith('/starters/'));
  } })],
});
