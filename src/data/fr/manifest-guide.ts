import { files as catalogues, validation as checks } from '../manifest-guide.ts';

const descriptions = {
  review: {
    label: 'Service public',
    note: 'Retrouvez l’API de vérification dans le catalogue de données grâce à l’identifiant du service.',
  },
  api: {
    label: 'API de vérification',
    note: 'L’organisme qui fournit l’API décide qui peut utiliser cette adresse pour vérifier la couverture maladie.',
  },
};

const results = {
  invalid: {
    label: 'Sans protocole',
    note: 'Ajoutez https:// au début de l’adresse du catalogue pour que les autres systèmes puissent suivre ses liens.',
  },
  valid: {
    label: 'Avec https://',
    note: 'Manifest affiche l’empreinte de la description. Vous pouvez maintenant prévisualiser le catalogue.',
  },
};

export const files = catalogues.map(file => ({ ...file, ...descriptions[file.id] }));
export const validation = checks.map(check => ({ ...check, ...results[check.id] }));
