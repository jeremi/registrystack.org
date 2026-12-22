import guide from '../data/llms.txt?raw';
import { assistantGuide, launcher } from '../data/launcher';

export function GET() {
  return new Response(assistantGuide(guide, launcher), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
