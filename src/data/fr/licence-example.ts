// Keep the identifiers and responses from the same project in both languages.
const descriptions: Record<string, string> = {
  'register-licence': 'L’agent inscrit une autorisation d’exercer au registre.',
  'read-licence': 'Il consulte la fiche. L’autorisation est suspendue.',
  'edit-the-record-directly': 'Il tente de lever la suspension directement. Le registre refuse la modification.',
  'clerk-reads-licence': 'La personne qui a le rôle clerk consulte la fiche.',
  'clerk-tries-to-edit': 'Elle tente de modifier la fiche. Le registre refuse la modification.',
};

export function frenchSteps(steps: { id: string; status: number; text: string }[]) {
  return steps.map(step => {
    const text = descriptions[step.id];
    if (!text) throw new Error('Missing French description for ' + step.id);
    return { ...step, text };
  });
}

export const clerkPrompt = 'Dans ce registre des autorisations d’exercer, proposez un rôle clerk en lecture seule. Suivez le modèle du rôle officer dans registry.yaml, service.yaml et dev.yaml. Ajoutez deux étapes à journeys.yaml. Avec le rôle clerk, la lecture de la fiche doit renvoyer 200 et la tentative de modification doit renvoyer 403 avec le code profile.not-authorized. Utilisez les données fictives. Montrez-moi les changements avant de modifier les fichiers.';
