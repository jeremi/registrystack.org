// Expected download results for the institutional-custody example. Both
// copies are verified. Only the reviewed version is named in the grant.
export const access = [
  {
    id: 'before', label: 'Before grant', approved: 404, original: 404, custodian: 200,
    note: 'Both copies are ready. The officer has permission to use the service but no grant for either copy.',
  },
  {
    id: 'active', label: 'Active', approved: 200, original: 404, custodian: 200,
    note: 'The named officer can open the reviewed PDF for 24 hours. The earlier copy stays private.',
  },
  {
    id: 'revoked', label: 'Revoked', approved: 404, original: 404, custodian: 200,
    note: 'The officer can no longer start a download. The office still holds the reviewed PDF.',
  },
] as const;

export const stages = [
  {
    title: 'Reserve and verify each PDF',
    detail: 'Reserve each copy separately with its size, media type and SHA-256 digest. Each gets its own documentId and versionId. Upload each file and wait for the verifier to mark it ready.',
    routes: [
      'POST /v1/documents',
      'PUT /v1/uploads/{uploadId}/content',
      'GET /v1/documents/{documentId}',
    ],
  },
  {
    title: 'Grant one officer access',
    detail: 'The custodian names the officer and the versionId of the reviewed copy. The officer must still sign in with a profile that permits downloads.',
    routes: [
      'POST /v1/documents/{documentId}/grants',
      'GET /v1/documents/{documentId}/versions/{versionId}/content',
    ],
  },
  {
    title: 'Revoke the grant',
    detail: 'When an assignment ends, your application must revoke access. A download in progress can finish. You cannot recall a copy the officer has saved.',
    routes: ['DELETE /v1/document-grants/{grantId}'],
  },
] as const;

export const commands = [
  'rstack documents init my-documents',
  'rstack documents check my-documents --runtime-config my-documents/runtime.example.yaml',
].join('\n');
