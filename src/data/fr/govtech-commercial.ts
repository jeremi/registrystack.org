import { products } from './products.ts';

export const serviceOptions = [
  {
    id: 'design',
    name: 'Conception du service',
    need: 'Testez une idée avec les usagers et les agents.',
    fee: 'Tarif selon vos besoins',
  },
  {
    id: 'implementation',
    name: 'Mise en œuvre d’un registre pilote',
    need: 'Mettez en place un registre pilote avec Aubex. Prévoyez un budget distinct pour son exploitation.',
    fee: 'À partir de 20 000 $ US par registre',
  },
  {
    id: 'development',
    name: 'Hébergement pour le développement et les tests',
    need: 'Aubex héberge votre environnement de développement et de test. Utilisez uniquement des données fictives.',
    fee: 'Sur devis',
  },
  {
    id: 'support',
    name: 'Assistance technique annuelle',
    need: 'Aubex assure l’assistance technique. Votre équipe ou votre prestataire exploite Registry Stack.',
    fee: 'À partir de 7 500 $ US par an',
  },
  {
    id: 'hosting',
    name: 'Hébergement et exploitation en production',
    need: 'Définissez avec Aubex les tâches à lui confier en production. Vous gardez la maîtrise des données et des décisions.',
    fee: 'Sur devis séparé',
  },
] as const;

export const deliveryTutorials = products.filter(({ key }) => key === 'base-registry' || key === 'casework');
