// Screens of the public App Blocks gallery, with the licence example as their
// data. To take them again, run scripts/capture-screens.mjs.
export const appBlocks = {
  site: 'https://ui.registrystack.org/',
  gallery: 'https://ui.registrystack.org/gallery/',
  /** The version used to capture the licence screens. */
  release: '0.60',
  catalogueRelease: '0.62',
};

/** Says whether the published blocks match the release this site documents, such as '0.60' and 'v0.60.0'. */
export const screensNote = (blocks: string, stack: string) => stack.startsWith(`v${blocks}.`)
  ? `This is an early preview for Registry Stack ${blocks}.`
  : `This early preview was made for Registry Stack ${blocks} and hasn’t been updated for ${stack} yet.`;

type Size = [width: number, height: number];
interface Shot { alt: string; fr: string; wide: Size; narrow: Size }

export const screens = {
  request: {
    fr: 'Écran en anglais. La géomètre a demandé la levée de la suspension de son autorisation SUR-0042. Sa demande est en attente d’examen.',
    alt: 'The surveyor’s page. The request to reinstate licence SUR-0042 is waiting for review. Its status would change from suspended to active.',
    wide: [1600, 1274], narrow: [780, 1704],
  },
  review: {
    fr: 'Écran en anglais. Les arriérés ont été réglés. L’agente peut approuver la demande ou la renvoyer pour correction.',
    alt: 'The officer’s page. The reason given is that outstanding fees are paid. The officer can approve the request or send it back for changes.',
    wide: [1600, 1274], narrow: [780, 1704],
  },
  record: {
    fr: 'Écran en anglais. L’autorisation SUR-0042 d’Amina Diallo est de nouveau en vigueur. L’historique de la fiche indique la suspension antérieure.',
    alt: 'The record of licence SUR-0042, held by Amina Diallo. It is active. Its history shows that it was suspended before.',
    wide: [1600, 1243], narrow: [780, 2372],
  },
} satisfies Record<string, Shot>;
