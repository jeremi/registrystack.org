export const formExcerpt = 'Joignez une copie de votre lettre de nomination.';
export const lawExcerpt = 'L’autorité compétente vérifie l’identité de la personne qui dépose la demande. Elle obtient du Registre des sociétés la confirmation que la société est toujours immatriculée et que le mandat de cette personne est en cours de validité.';

export const specification = [
  {
    id: 'flow',
    label: 'Déroulement de la démarche',
    title: 'Comment le service vérifie le mandat de la dirigeante',
    rows: [
      ['Déposer la demande', 'La dirigeante demande l’autorisation d’ouvrir une pharmacie sans joindre de lettre de nomination.'],
      ['Vérifier l’identité', 'Le service chargé des autorisations vérifie l’identité de la dirigeante.'],
      ['Vérifier l’immatriculation et le mandat', 'Les agents demandent au Registre des sociétés de confirmer que la société est toujours immatriculée et que le mandat de la dirigeante est en cours de validité.'],
      ['En cas de contestation', 'La dirigeante peut fournir une lettre plus récente. Les agents demandent au Registre des sociétés de vérifier à nouveau son mandat.'],
    ],
  },
  {
    id: 'decisions',
    label: 'Tableau de décision',
    title: 'Quelle suite donner à la réponse du Registre des sociétés ?',
    columns: ['Situation', 'Suite à donner'],
    rows: [
      ['Immatriculation et mandat confirmés', 'Terminer cette étape une fois l’identité de la dirigeante vérifiée.'],
      ['La dirigeante conteste la réponse', 'Lui permettre de fournir une lettre plus récente. Demander une nouvelle confirmation au Registre des sociétés.'],
      ['Aucune réponse', 'Laisser la vérification en attente et relancer le Registre des sociétés. L’absence de réponse ne signifie pas que le mandat a expiré.'],
    ],
  },
  {
    id: 'evidence',
    label: 'Justificatifs',
    title: 'Pourquoi demande-t-on cette lettre ?',
    rows: [
      ['Formulaire PH-01, p. 2, rubrique 4.2', `« ${formExcerpt} »`],
      ['Loi sur les sociétés, article CO-3', `« ${lawExcerpt} »`],
      ['Proposition de l’équipe', 'Ne plus exiger systématiquement la lettre. Continuer à vérifier l’identité et à demander confirmation au Registre des sociétés.'],
    ],
  },
  {
    id: 'scenarios',
    label: 'Cas de test',
    title: 'Cas à tester avant de modifier le formulaire',
    columns: ['Cas de test', 'Résultat attendu'],
    rows: [
      ['La dirigeante n’a pas de lettre à joindre', 'Elle peut déposer sa demande. Les agents vérifient son identité et demandent confirmation au Registre des sociétés.'],
      ['La dirigeante conteste la réponse et dispose d’une lettre plus récente', 'Elle peut fournir cette lettre. Les agents demandent une nouvelle confirmation au Registre des sociétés.'],
      ['Le Registre des sociétés ne répond pas', 'La vérification reste en attente. Les agents relancent le Registre des sociétés. L’absence de réponse ne suffit pas pour conclure que le mandat a expiré.'],
    ],
  },
  {
    id: 'questions',
    label: 'Questions en suspens',
    title: 'Quelles décisions reste-t-il à prendre ?',
    rows: [
      ['Qui informe la dirigeante ?', 'Est-ce au service chargé des autorisations ou au Registre des sociétés de lui signaler que la vérification est toujours en cours ?'],
      ['Quand faut-il la prévenir ?', 'Au moment de la relance ou à une autre étape de la démarche ?'],
      ['La lettre sert-elle à autre chose ?', 'Avant de supprimer la rubrique 4.2, le service chargé des autorisations doit vérifier si d’autres personnes utilisent la lettre.'],
    ],
  },
  {
    id: 'summary',
    label: 'Synthèse',
    title: 'Simplifier la demande d’autorisation d’ouverture d’une pharmacie',
    rows: [
      ['Modification proposée', 'Ne plus exiger systématiquement la lettre de nomination à la rubrique 4.2 du formulaire PH-01.'],
      ['Avant validation', 'Le service chargé des autorisations doit vérifier si la lettre sert à autre chose.'],
      ['Vérifications à maintenir', 'Vérifier l’identité de la dirigeante. Faire confirmer par le Registre des sociétés que l’immatriculation et le mandat sont toujours valides.'],
      ['En cas de contestation', 'Permettre à la dirigeante de fournir une lettre plus récente et demander une nouvelle confirmation.'],
      ['En l’absence de réponse', 'Laisser la vérification en attente et relancer le Registre des sociétés. L’équipe doit encore décider qui informe la dirigeante et à quel moment.'],
    ],
  },
] as const;
