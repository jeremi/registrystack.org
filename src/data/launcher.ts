// Keep the launcher opt-in until both GitHub repositories are available.
const commands = {
  evidence: 'npx github:registrystack/cli try evidence',
  breg: 'npx github:registrystack/cli try breg',
  claude: 'claude plugin marketplace add registrystack/skills &&\n  claude plugin install registrystack-skills@registrystack',
  codex: 'codex plugin marketplace add registrystack/skills &&\n  codex plugin add registrystack-skills@registrystack',
  skills: 'npx skills@1.11.0 add registrystack/skills',
  tools: [
    { id: 'registrystack-try-contact-register', prompt: 'Start a local contact register. Compare what editors in two districts can see.' },
    { id: 'registrystack-try-signed-age-check', prompt: 'Show me a signed age check with fictional records.' },
    { id: 'registrystack-install-tools', prompt: 'Install Base Registry Engine without starting it.' },
    { id: 'registrystack-create-register', prompt: 'Create a facility register and check it offline.' },
    { id: 'registrystack-answer-from-existing-source', prompt: 'Check whether a licence is current using a synthetic SQLite extract.' },
    { id: 'registrystack-integrate-client-app', prompt: 'Verify a signed licence answer in my Python app.' },
  ],
} as const;

export function launcherFor(mode?: string) {
  if (mode !== 'preview' && mode !== 'github') return null;
  return { ...commands, preview: mode === 'preview' };
}

export const launcher = launcherFor(process.env.REGISTRY_STACK_SETUP);
export type Launcher = NonNullable<typeof launcher>;

export function assistantGuide(source: string, active: Launcher | null) {
  if (!active) return source;
  const heading = '## Choose a starting point';
  const trials = [
    '## Try Registry Stack locally',
    '',
    ...(active.preview ? ['These commands require access to the private GitHub repositories.', ''] : []),
    'The launcher needs Node.js 22.20+, npm and Git. It downloads tools for the selected product and does not add `rstack` to your PATH. Use synthetic data only.',
    '',
    '- [Try a writable contact register](https://registrystack.org/get-started/#try-breg): `' + active.breg + '` needs local Docker. Compare what two district editors can see.',
    '- [Verify a signed age check](https://registrystack.org/get-started/#try-evidence): `' + active.evidence + '` works without Docker.',
    '- [Install the six agent skills](https://registrystack.org/ai/#skills): `' + active.skills + '` lets you choose skills and an agent. The same page has Claude Code and Codex plugin commands.',
    '',
    'Trials stop after 30 minutes. Use the printed Stop command to finish early. The project, development keys, state and any database volume stay on disk.',
    '',
  ].join('\n');
  return source.replace(heading, trials + '\n' + heading);
}
