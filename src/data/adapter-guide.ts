// The facade-recovery starter writes these exchanges to fixtures/recovery.yaml.
// They describe a simulation, including the response the fixture expects.
const data = { name: 'Example Person' };
const sourceId = 'source-17';

export const exchanges = [
  {
    id: 'application', label: 'Application', route: 'POST /v1/records/person',
    input: { data: { recordId: 'person-17', domainData: data } },
    status: 201,
    output: {
      data,
      meta: { registryId: 'facade-recovery-reference', datasetId: 'people', recordTypeId: 'person' },
    },
    note: 'The application sends one request with an Idempotency-Key. It gets a 201 after both source calls succeed.',
  },
  {
    id: 'draft', label: 'Draft', route: 'POST /drafts',
    input: data,
    status: 200,
    output: { sourceId },
    note: 'The source receives only the name. It assigns its own ID to the draft.',
  },
  {
    id: 'finalise', label: 'Finalise', route: 'POST /finalizations?source_id=' + sourceId,
    input: { command: 'finalize' },
    status: 200,
    output: data,
    note: 'The route uses the ID from the draft reply. It sends a fixed command to finish the record.',
  },
] as const;

// Excerpts from the starter created by rstack adapter init.
export const excerpts = [
  {
    id: 'project', file: 'project.yaml',
    code: `bindings:
  - id: person-create
    operation: records-create
    recordType: person
    route: person-create-and-finalize
    maximumUpstreamCalls: 2
accessProfiles:
  - id: records-writer
    scopes: [records.write]
    operations: [records-create]
    recordTypes: [person]`,
  },
  {
    id: 'pack', file: 'pack.yaml',
    code: `- to:
    uri: http:reference
    parameters:
      httpMethod: POST
      path: /drafts
      body:
        jsonpath: "$"
      operation: create-draft
      resumeBindings:
        - name: source_id
          path: $.sourceId
- to:
    uri: http:reference
    parameters:
      httpMethod: POST
      path: /finalizations
      query:
        source_id:
          exchangeProperty: AdapterResume.source_id
      body:
        constant:
          command: finalize
      operation: finalize-draft`,
  },
] as const;

export const commands = [
  'rstack adapter init ./adapter',
  'rstack adapter check ./adapter',
  'rstack adapter fixtures replay ./adapter',
].join('\n');
