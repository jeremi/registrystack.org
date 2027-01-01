import { bookingCalls as calls } from '../booking-guide.ts';

const steps = {
  find: {
    label: 'Créneaux', title: 'Consulter les disponibilités',
    body: 'Demandez les créneaux de 30 minutes au guichet. Votre service peut proposer un horaire tant qu’un guichet est libre.',
    result: 'Chaque créneau indique l’heure de début et de fin ainsi que le nombre de places libres. Consulter la liste ne réserve aucune place.',
  },
  hold: {
    label: 'Bloquer', title: 'Bloquer un guichet pendant cinq minutes',
    body: 'Remplacez les valeurs de test par un créneau disponible et la version en vigueur des règles de réservation. Le champ duplicateKey identifie l’usager pour ces règles. Utilisez une nouvelle clé Idempotency-Key pour identifier la requête.',
    result: 'En cas de succès, la réponse 201 contient holdId et expiresAt. Si une autre personne a pris la dernière place, proposez un autre horaire.',
  },
  confirm: {
    label: 'Confirmer', title: 'Confirmer le rendez-vous',
    body: 'Remplacez <id> par la valeur de holdId. Utilisez une nouvelle clé Idempotency-Key. Conservez la clé et le corps de la requête ensemble au cas où la réponse se perdrait.',
    result: 'Le code 201 confirme le rendez-vous. La première version porte le numéro 1.',
  },
  recover: {
    label: 'Réponse perdue', title: 'Retrouver le reçu de la réservation',
    body: 'Gardez le même émetteur et le même sujet. Renvoyez le corps de la requête de confirmation et sa clé Idempotency-Key. Cette consultation ne crée aucun rendez-vous.',
    result: 'Le code 200 renvoie le reçu conservé. Avec 409 receipt.unresolved, le résultat reste inconnu. Vérifiez les rendez-vous existants avant de réserver à nouveau.',
  },
};

export const bookingCalls = calls.map(call => ({ ...call, ...steps[call.id] }));
