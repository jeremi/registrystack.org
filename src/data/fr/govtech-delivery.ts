import { securityReferences as references } from '../govtech-delivery.ts';

export const correctionSteps = [
  {
    id: 'brief',
    label: 'Demande',
    title: 'Préciser qui peut demander une correction',
    body: 'Dans Service Designer, les agents demandent à l’IA de comparer la règle proposée au formulaire de changement d’adresse. Qui peut demander une correction ? Le service de l’état civil décide que la demande doit porter uniquement sur la fiche de la personne qui la dépose.',
    owner: 'Service de l’état civil',
    document: 'Note de cadrage',
    rows: [
      ['À conserver', 'Correction de l’adresse de contact'],
      ['À ajouter', 'Correction du numéro de téléphone'],
      ['Qui peut faire la demande ?', 'La personne concernée uniquement'],
    ],
  },
  {
    id: 'draft',
    label: 'Projet',
    title: 'Comparer les deux versions du service',
    body: 'Dans Service Builder, les développeurs demandent à l’IA de proposer un nouveau champ et les tests correspondants. Les agents comparent les deux versions et vérifient que les mêmes restrictions s’appliquent au numéro de téléphone.',
    owner: 'Équipe de développement',
    document: 'Modifications proposées',
    rows: [
      ['Version 4', 'Adresse uniquement'],
      ['Version 5', 'Adresse ou numéro de téléphone'],
      ['Sans changement', 'Uniquement sa propre fiche'],
    ],
  },
  {
    id: 'tests',
    label: 'Tests',
    title: 'Vérifier quelles demandes le service doit refuser',
    body: 'Les agents testent quatre demandes sur des fiches fictives. Les usagers peuvent demander la correction de leur adresse ou de leur numéro de téléphone. Le formulaire refuse toute demande portant sur la date de naissance ou sur la fiche d’une autre personne.',
    owner: 'Agents de l’état civil',
    document: 'Résultats des tests de la version 5',
    rows: [
      ['Mon numéro de téléphone', 'Autorisée'],
      ['Mon adresse de contact', 'Autorisée'],
      ['La fiche d’une autre personne', 'Refusée'],
      ['Ma date de naissance', 'Refusée'],
    ],
  },
  {
    id: 'handover',
    label: 'Livraison',
    title: 'Approuver la mise en service et conserver les tests',
    body: 'Les quatre résultats respectent les règles convenues. Le service de l’état civil approuve la version 5. Son équipe informatique la met en production et conserve les fichiers et les tests pour la prochaine modification.',
    owner: 'Service de l’état civil',
    document: 'Décision de mise en production',
    rows: [
      ['Version 5', 'Approuvée'],
      ['Exploitation', 'Équipe informatique du service'],
      ['Éléments remis', 'Fichiers du service, tests et instructions'],
    ],
  },
] as const;

export const securityReferences = [
  {
    label: 'Modèle de sécurité',
    href: references[0].href,
    detail: 'Distinguez les contrôles que le logiciel effectue de ceux qui incombent à l’exploitant.',
  },
  {
    label: 'Limites connues',
    href: references[1].href,
    detail: 'Vérifiez que le logiciel répond aux exigences de votre service.',
  },
  {
    label: 'Code source et versions',
    href: references[2].href,
    detail: 'Consultez le code du cœur open source et l’historique des versions sur GitHub.',
  },
  {
    label: 'Vérification d’une version',
    href: references[3].href,
    detail: 'Vérifiez un fichier téléchargé à l’aide des sommes de contrôle signées de la version.',
  },
] as const;
