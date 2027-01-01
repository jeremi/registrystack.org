// The tutorial's mappings/adult-status.yaml requires an exact jurisdiction.
// Omitting it leaves no matching alternative, even for the same requirement.
const requirementId = 'urn:example:requirement:adult-status';
const evidenceType = 'urn:example:evidence-type:adult-status';
export const attempts = [
  {
    id: 'exact', label: 'With jurisdiction',
    request: { requirementId, jurisdiction: 'urn:example:jurisdiction' },
    alternatives: [{
      evidenceTypeListId: 'urn:example:evidence-type-list:adult-status',
      evidenceTypeIds: [evidenceType],
      mappingId: 'urn:example:mapping:adult-status',
      mappingAuthorityId: 'urn:example:mapping-authority',
    }],
  },
  {
    id: 'missing', label: 'Without jurisdiction',
    request: { requirementId },
    alternatives: [],
  },
] as const;

// Selected fields from the first item in the published Discovery tutorial.
export const listing = {
  serviceKind: 'evidence',
  endpointUrl: 'https://evidence.example.org',
  originUrl: 'http://127.0.0.1:38090/evidence.jsonld',
  recordId: 'urn:registrystack:discovery:record:sha256:676659c10ce5cc9d353f4fd2816673c7947e612151efbbe1cc4d42372d9be9d5',
  bindingId: 'urn:registrystack:discovery:binding:sha256:2f9ccc4629c7ea2409d986a9c0ee6e3afe6e63326ca7b1be7d9eb8c69082d96c',
} as const;

export const resolvePath = '/v1/evidence-types/resolve';
export const searchPath = '/v1/services?serviceKind=evidence&evidenceType=' + encodeURIComponent(evidenceType);

export const local = {
  source: `python3 products/discovery/tutorial/publication_server.py \\
  --descriptions products/discovery/fixtures/descriptions/v1`,
  index: `project="$(mktemp -d "$PWD/discovery.XXXXXXXX")" &&
cp -R products/discovery/tutorial/project/. "$project" &&
rstack discovery check "$project" --posture development &&
rstack discovery package "$project" \\
  --output "$project/package" --posture development &&
DISCOVERY_PACKAGE_ROOT="$project/package" \\
  rstack discovery serve --runtime-config "$project/runtime.yaml" \\
  --posture development`,
  query: `url=http://127.0.0.1:38080
curl -fsS --write-out '\\n' "$url${resolvePath}" \\
  -H 'Content-Type: application/json' \\
  -d '${JSON.stringify(attempts[0].request)}' &&
curl -fsS --write-out '\\n' "$url${searchPath}"`,
} as const;
