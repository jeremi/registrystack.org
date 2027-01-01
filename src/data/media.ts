// Pictures and films from the Registry Stack explainer series. Pictures live
// in public/illustrations/ at 800, 1600 and 2400 pixels wide; films live in
// public/films/ with a poster and English and French captions. Each page that shows one
// passes its own caption.

export const illustrations = {
  'same-parts-many-services': { width: 2400, height: 960 },
  'same-definitions': { width: 2400, height: 1191 },
  'requests-and-signed-answers': { width: 2400, height: 1335 },
  'service-template': { width: 2400, height: 1050 },
  'ai-drafted-change': { width: 2400, height: 923 },
} as const;

export const films = {
  'registry-stack-film': { length: '2 minutes 30 seconds' },
  'registry-stack-studio-film': { length: '1 minute 25 seconds' },
} as const;

// The French reading of each film's length, for the French pages.
export const filmLengthsFr: Record<keyof typeof films, string> = {
  'registry-stack-film': '2 minutes 30 secondes',
  'registry-stack-studio-film': '1 minute 25 secondes',
};

// The homepage film. It stays on YouTube so that the repository holds no video
// file for it. The transcript is the narration, for people who prefer to read.
const introFilmId = 'nW884p5rX4Q';
export const introFilm = {
  id: introFilmId,
  title: 'Build your own public service',
  length: '1:56',
  duration: 'PT1M56S',
  watch: 'https://www.youtube.com/watch?v=' + introFilmId,
  player: 'https://www.youtube-nocookie.com/embed/' + introFilmId + '?autoplay=1&rel=0',
  transcript: [
    'Registry Stack gives you open-source components for building public services and the registers behind them.',
    'Imagine you’re building a farm registration service in Solmara, our fictional demo country. A seed company needs to prove to a buyer that its farm is registered. How would you build a service that makes that possible?',
    'Well, Solmara already has a business register, so you can use it to check the company. For the farm itself, you can design your own model or adapt one from the Marketplace.',
    'Let’s say the company needs to provide the boundaries of its farm, and an independent officer needs to review the application. You can define all of that in YAML. And if you’re working with an AI assistant, it can draft the configuration for you to review and test locally.',
    'Now, when the company applies, your service can ask the existing business register a simple question. Is this company registered? That signed answer is all your service needs. The full company record stays with the business register.',
    'But the officer still needs to see exactly which land the application covers. Remember the boundary we included in our model earlier? Your application can use it to draw the farm directly on the officer’s map.',
    'Once the officer approves the application, Casework records the decision, and your service adds the farm to the register.',
    'And now the seed company can give the buyer the proof they asked for. That could be a verifiable credential delivered to a digital wallet, or a digitally signed PDF.',
    'What public service would you build? Start with your own model, or adapt one from the Marketplace.',
  ],
} as const;
