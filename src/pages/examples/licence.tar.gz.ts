import { exampleFolders } from '../../data/licence-example';
import { buildArchive } from '../../lib/archive';

export const GET = () => new Response(new Uint8Array(buildArchive(exampleFolders)), {
  headers: { 'Content-Type': 'application/gzip' },
});
