import { readFileSync } from 'node:fs';
import { breg } from '@registrystack/client-node';

const header = readFileSync(process.env.OFFICER_FILE, 'utf8').trim();
const client = new breg.BaseRegistryClient({
  baseUrl: process.env.REGISTRY_URL,
  authorization: { static: header.replace('Authorization: Bearer ', '') },
});

const page = await client.listRecords('licences');
for (const { domainData } of page.value.items) console.log(domainData.reference, domainData.status);

const licence = page.value.items.find((item) => item.domainData.status === 'suspended');
if (!licence) process.exit();

const contract = await client.registryContract('officer');
const draft = await client.startProposal(
  contract.selectAction('reinstate-licence', 'officer'),
  { licence: licence.recordId, reason: 'Outstanding fees paid' },
  `reinstate-${licence.recordId}-${licence.revisionId}`, // one proposal per revision
);
const submit = client.prepareProposal(draft, 'submit', {}, `submit-${draft.identifier}`);
const proposal = await client.executeProposal(submit);
console.log('proposal', proposal.identifier, JSON.parse(proposal.documentJson).state);
