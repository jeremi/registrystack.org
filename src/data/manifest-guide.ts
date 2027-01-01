// Selected fields from products/manifest/fixtures/cpsv-ap/health-linked-child-support
// and the matching data service in products/manifest/examples/README.md.
const serviceId = 'https://health.example.gov/data-services/coverage-verification';

export const files = [
  {
    id: 'review', label: 'Public service', name: 'cpsv-ap.jsonld',
    fields: {
      '@type': 'cpsv:PublicService',
      'dcterms:title': 'Health-linked child support eligibility review',
      'registry_manifest:usesDataService': [{ '@id': serviceId }],
    },
    note: 'Follow the service identifier to the verification API in the data catalogue.',
  },
  {
    id: 'api', label: 'Verification API', name: 'dcat.jsonld',
    fields: {
      '@id': serviceId,
      '@type': 'dcat:DataService',
      'dcterms:title': 'Health coverage verification API',
      'dcat:endpointURL': 'https://health.example.gov/api/coverage/verify',
    },
    note: 'The provider decides who can use this address to check coverage.',
  },
] as const;

const base = 'https://child-support.example.gov';
const source = `apiVersion: id.registrystack.org/formats/manifest/metadata/v1
kind: ManifestMetadata
catalog:
  id: health-linked-child-support
  baseUrl: ${base}`;

// The invalid variant removes only the URL scheme. Show the code and pointer
// instead of transplanting a location from the validator guide's shorter file.
export const validation = [
  {
    id: 'invalid', label: 'Missing scheme', exit: 1,
    source: source.replace('https://', ''),
    result: 'manifest.metadata.invalid-url · /catalog/baseUrl',
    note: 'Add https:// to the catalogue address so other systems can resolve its links.',
  },
  {
    id: 'valid', label: 'Add https://', exit: 0,
    source,
    result: '0 errors, 0 warnings in 1 file',
    note: 'Manifest reports a digest of the description. You can now preview the catalogue.',
  },
] as const;

export const publish = `fixture="$PWD/products/manifest/fixtures/cpsv-ap/health-linked-child-support.metadata.yaml"
site="$(mktemp -d)" &&
rstack manifest validate "$fixture" &&
rstack manifest render "$fixture" --artifact-format dcat > "$site/preview.json" &&
rstack manifest publish "$fixture" \\
  --output "$site/metadata" --site-root "$site" &&
rstack manifest validate-dcat "$site/metadata/dcat.jsonld" \\
  --document-url ${base}/metadata/dcat.jsonld &&
jq -se '.[0] == .[1]' "$site/preview.json" "$site/metadata/dcat.jsonld"`;
