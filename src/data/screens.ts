// Screens of the public App Blocks gallery, with the licence example as their
// data. To take them again, run scripts/capture-screens.mjs.
export const appBlocks = {
  site: 'https://ui.registrystack.org/',
  gallery: 'https://ui.registrystack.org/gallery/',
  /** The Registry Stack version that the published App Blocks work with. */
  release: '0.43',
};

type Size = [width: number, height: number];
interface Shot { alt: string; wide: Size; narrow: Size }

export const screens = {
  request: {
    alt: 'The surveyor’s page. The request to reinstate licence SUR-0042 is waiting for review. Its status would change from suspended to active.',
    wide: [1600, 1215], narrow: [780, 1760],
  },
  review: {
    alt: 'The officer’s page. The reason given is that outstanding fees are paid. The officer can approve the request or send it back for changes.',
    wide: [1600, 1215], narrow: [780, 1720],
  },
  record: {
    alt: 'The record of licence SUR-0042, held by Amina Diallo. It is active. Its history shows that it was suspended before.',
    wide: [1600, 1243], narrow: [780, 2372],
  },
} satisfies Record<string, Shot>;
