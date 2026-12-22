import { readFileSync } from 'node:fs';
import { breg } from '@registrystack/client-node';

const { REGISTRY_URL, OFFICER_FILE } = process.env;
const token = readFileSync(OFFICER_FILE, 'utf8').trim()
  .replace('Authorization: Bearer ', '');
const client = new breg.BaseRegistryClient({
  baseUrl: REGISTRY_URL,
  authorization: { static: token },
});

const { items } = (await client.listRecords('licences')).value;
for (const { domainData } of items) {
  console.log(domainData.reference, domainData.status);
}

const licence = items.find(
  ({ domainData }) => domainData.status === 'suspended',
);
if (!licence) process.exit();

const contract = await client.registryContract('officer');
const draft = await client.startProposal(
  contract.selectAction('reinstate-licence', 'officer'),
  { licence: licence.recordId, reason: 'Outstanding fees paid' },
  // The key allows one proposal for each revision of the licence.
  `reinstate-${licence.recordId}-${licence.revisionId}`,
);
const submit = client.prepareProposal(
  draft, 'submit', {}, `submit-${draft.identifier}`,
);
const proposal = await client.executeProposal(submit);
const { state } = JSON.parse(proposal.documentJson);
console.log('proposal', proposal.identifier, state);
