import { defineSectors } from '../govtech-sectors.ts';

export const sectorPages = defineSectors({
  licensing: {
    label: 'Autorisations et registres professionnels',
    title: 'Que peut vérifier un employeur sur une autorisation d’exercice ?',
    lead: 'Gardez la trace de chaque renouvellement et de chaque suspension. Permettez aux employeurs de vérifier une autorisation d’exercice sans consulter les justificatifs fournis.',
    description: 'Suivez le renouvellement d’une autorisation fictive, de la demande d’un certificat plus lisible à la vérification par l’employeur.',
    example: 'Une professionnelle renouvelle son autorisation.',
    steps: [
      ['Dépôt de la demande', 'La titulaire de l’autorisation LIC-2093 transmet un formulaire de renouvellement et un certificat. La date d’expiration reste inchangée.'],
      ['Certificat illisible', 'Un agent demande une copie plus lisible. La titulaire complète sa demande et la soumet à nouveau. L’agent réexamine le dossier et approuve le renouvellement.'],
      ['Nouvelle période de validité', 'Un agent habilité enregistre la septième période de validité, qui court jusqu’au 31 octobre 2029. Les périodes précédentes restent consultables.'],
      ['Vérification par l’employeur', 'Un employeur habilité demande si l’autorisation est en règle. Il reçoit une réponse par oui ou par non, signée numériquement. Le certificat reste auprès de l’autorité compétente.'],
    ],
    fit: [
      ['Règles d’exercice', 'Précisez qui peut renouveler ou suspendre une autorisation. Décidez de la réponse à donner à l’employeur en cas de suspension et désignez les personnes habilitées à la lever.'],
      ['Démarche de renouvellement', 'Vos développeurs peuvent adapter votre portail ou créer un formulaire. Ils prévoient la connexion au service et le remplacement des justificatifs. Le registre vérifie séparément le droit d’inscrire la nouvelle période.'],
    ],
  },
  'business-and-tax': {
    label: 'Entreprises et fiscalité',
    title: 'Qui peut modifier l’adresse du siège social ?',
    lead: 'Reliez chaque entreprise à ses immatriculations fiscales et conservez l’historique de ses déclarations. Une banque ou un service des marchés publics peut vérifier l’immatriculation sans consulter les pièces du dossier.',
    description: 'Dans cet exemple fictif, une entreprise transfère son siège social. Suivez la déclaration jusqu’à la demande d’envoi du courriel de confirmation.',
    example: 'Une entreprise transfère son siège social.',
    steps: [
      ['Déclaration', 'La représentante de l’entreprise BR-20417 déclare la nouvelle adresse. À ce stade, le registre indique toujours l’ancienne.'],
      ['Instruction', 'Un agent du registre vérifie les pièces jointes à la déclaration et approuve le changement.'],
      ['Mise à jour de la fiche', 'Une habilitation distincte permet à l’agent d’enregistrer la nouvelle adresse. La version 23 indique l’auteur de la modification. Les agents habilités peuvent encore consulter la version 22.'],
      ['Confirmation par courriel', 'Le service de dépôt demande l’envoi d’un courriel à la représentante de l’entreprise. Les agents voient que le prestataire a accepté la demande. La remise du message reste à confirmer.'],
    ],
    fit: [
      ['Identifiants des entreprises', 'Convenez avec l’administration fiscale de la manière de retrouver une entreprise dans les deux registres. Précisez quel service peut rectifier chaque adresse.'],
      ['Dépôt des déclarations', 'Gardez votre système de dépôt s’il répond à vos besoins. Votre équipe le relie au registre et met en place les vérifications autorisées pour les banques et les services des marchés publics.'],
    ],
  },
  'agriculture-food-and-environment': {
    label: 'Agriculture, alimentation et environnement',
    title: 'Comment créer un registre agricole ?',
    lead: 'Reliez chaque producteur à ses exploitations et chaque autorisation au site concerné. Un programme de subventions peut vérifier le district d’une exploitation sans connaître les coordonnées des parcelles.',
    description: 'Un ministère fictif crée un registre agricole sans formulaire préexistant. Suivez la première inscription et la vérification du district.',
    example: 'Un district inscrit sa première exploitation.',
    steps: [
      ['Nouvelle mission', 'Le ministère ne dispose encore d’aucun formulaire ni registre. Il définit une fiche pour l’agriculteur et une autre pour l’exploitation. Cette dernière doit préciser le district et les cultures.'],
      ['Deux noms pour une exploitation', 'Un agriculteur dépose sa demande au bureau du district. Un agent vérifie que l’exploitation ne figure pas déjà sous un autre nom et approuve la demande.'],
      ['Première inscription', 'L’agent est habilité à inscrire l’exploitation HLD-5582. L’agriculteur y cultive du maïs et des haricots dans le district du Nord. Le registre conserve le nom de l’agent.'],
      ['Demande de subvention', 'Un programme habilité demande dans quel district se situe l’exploitation. La réponse signée indique « Nord ». Le programme applique ses propres critères d’attribution.'],
    ],
    fit: [
      ['Établissements distincts', 'Une entreprise agroalimentaire peut gérer deux établissements. Précisez de quelles autorisations relève chaque site et les conséquences de la suspension de l’une sur l’autre.'],
      ['Visites de terrain', 'Votre équipe crée le formulaire ou adapte une application de terrain. Précisez comment retrouver les sites sur vos cartes et quelles informations le programme peut vérifier.'],
    ],
  },
  'land-property-and-assets': {
    label: 'Foncier, immobilier et patrimoine',
    title: 'Comment enregistrer un transfert de propriété ?',
    lead: 'Retrouvez le titulaire d’un droit sur une parcelle à une date donnée. Conservez les plans et les actes dans vos systèmes et reliez-les à la fiche de la parcelle.',
    description: 'Suivez une mutation immobilière fictive, du dépôt de l’acte par le notaire à la remise d’un extrait imprimé au nouveau propriétaire.',
    example: 'Une parcelle change de propriétaire.',
    steps: [
      ['Dépôt de l’acte', 'Un notaire dépose une demande de transfert de pleine propriété de la parcelle P-11-0482, acte à l’appui. Le registre indique toujours le propriétaire actuel.'],
      ['Contrôle du levé', 'Un agent du registre compare l’acte aux données du levé topographique avant d’approuver la mutation.'],
      ['Inscription des droits', 'L’agent habilité inscrit le nouveau titulaire dans la version 9. L’historique conserve le droit antérieur et sa période de validité.'],
      ['Remise d’un extrait', 'Le service demande un PDF de la version 9 et conserve le fichier délivré avec son empreinte numérique. Le nouveau propriétaire reçoit une copie imprimée.'],
    ],
    fit: [
      ['Droits et accès', 'Précisez comment consigner les quotes-parts et les dates de validité. Déterminez les informations accessibles au service d’évaluation foncière et celles que le public peut demander.'],
      ['Plans et extraits', 'Vos développeurs relient les références cadastrales au système cartographique. Votre service décide quand délivrer un extrait et où le conserver pour pouvoir en fournir une copie exacte.'],
    ],
  },
  'people-and-social-programmes': {
    label: 'Population et programmes sociaux',
    title: 'Que doit savoir le service de restauration scolaire ?',
    lead: 'Distinguez la composition du ménage de son inscription à un programme. Une école peut vérifier l’inscription d’une famille sans connaître ses revenus ni consulter les notes du dossier.',
    description: 'Suivez la demande fictive d’un ménage qui sollicite une aide sociale. Voyez ce que la cantine scolaire peut vérifier.',
    example: 'Un ménage rejoint un programme d’aide.',
    steps: [
      ['Demande', 'Un ménage dépose une demande au bureau du district. Les agents y joignent le rapport de visite à domicile et transmettent le dossier complet pour examen.'],
      ['Évaluation', 'Un agent du programme consulte l’évaluation et consigne la décision d’accepter la demande du ménage.'],
      ['Inscription', 'L’agent est habilité à mettre à jour le registre. Il enregistre l’inscription du ménage HH-30944. Ses collègues peuvent retrouver l’auteur de la modification.'],
      ['Restauration scolaire', 'La cantine est habilitée à vérifier l’inscription de ce ménage. Elle reçoit une confirmation signée et applique ses propres critères d’admission.'],
    ],
    fit: [
      ['Évolution du ménage', 'Précisez comment enregistrer le départ d’un membre et quels liens antérieurs les agents peuvent consulter. Chaque programme détermine les conséquences de ce départ sur les droits du ménage.'],
      ['Accès des autres programmes', 'Votre équipe permet à la cantine de vérifier l’inscription d’un ménage précis. Vous pouvez autoriser cette vérification sans donner accès à la liste des ménages.'],
    ],
  },
  'health-and-safety': {
    label: 'Santé et sécurité',
    title: 'Comment vérifier qu’une clinique est autorisée à fonctionner ?',
    lead: 'Inscrivez les suites d’une inspection sur la fiche d’autorisation de l’établissement. Une caisse d’assurance maladie peut vérifier le statut de la clinique sans consulter le rapport d’inspection.',
    description: 'Une clinique fictive répond à un rapport d’inspection. Suivez la décision de suspension et la vérification par la caisse d’assurance maladie.',
    example: 'Une inspection entraîne une suspension.',
    steps: [
      ['Inspection de la clinique', 'Un inspecteur signale un défaut d’entretien du matériel de la clinique HF-0732. L’exploitant répond avant la transmission du rapport à l’autorité de contrôle.'],
      ['Décision de l’autorité', 'Une agente examine le rapport et la réponse de l’exploitant. Elle décide de suspendre l’autorisation de fonctionnement de la clinique.'],
      ['Inscription de la suspension', 'Un agent habilité inscrit la suspension au registre. Si l’autorité la lève par la suite, les deux modifications restent dans l’historique.'],
      ['Vérification par la caisse', 'La caisse demande si la clinique HF-0732 est autorisée à fonctionner. Elle reçoit une réponse négative signée. Le rapport et la réponse de l’exploitant restent confidentiels.'],
    ],
    fit: [
      ['Codes des établissements', 'Un même prestataire peut gérer plusieurs cliniques. Convenez du code qui identifie chaque établissement et de la manière de lui associer la bonne autorisation.'],
      ['Inspection et assurance maladie', 'Vos développeurs relient le système d’inspection au circuit d’examen des dossiers. Précisez quelles caisses peuvent vérifier une autorisation et de quand doit dater la réponse.'],
    ],
  },
  'reference-registers': {
    label: 'Registres de référence',
    title: 'Que devient le code d’un district après une fusion ?',
    lead: 'Publiez les noms de lieux et les codes en vigueur pour les autres services. Gardez les anciennes entrées pour que les agents puissent encore interpréter une adresse antérieure.',
    description: 'Suivez la fusion fictive de deux districts, de l’avis du ministère à la diffusion de la nouvelle liste de codes.',
    example: 'Deux districts fusionnent le 1er janvier.',
    steps: [
      ['Avis du ministère', 'Le ministère informe votre service du rattachement du district NR-07 au district NR-05. La proposition laisse la liste en vigueur inchangée.'],
      ['Examen de la proposition', 'Une agente vérifie l’avis et confirme la date d’effet avant d’approuver la modification.'],
      ['Code de remplacement', 'Un agent habilité clôt le code NR-07 au 1er janvier et indique que NR-05 le remplace. Les anciennes adresses restent liées à l’entrée NR-07.'],
      ['Diffusion', 'Votre service publie la nouvelle liste en précisant sa version et où la télécharger. Les services chargés des statistiques et des adresses peuvent alors la récupérer.'],
    ],
    fit: [
      ['Responsabilité de la liste', 'Désignez le service habilité à créer ou à retirer un code. Précisez qui vérifie les dates d’effet et comment représenter le rattachement des districts aux régions.'],
      ['Mise à jour des autres services', 'Convenez du moyen de récupérer chaque version. Les développeurs des services concernés prévoient comment intégrer les nouveaux codes aux formulaires tout en préservant les anciennes valeurs dans les dossiers.'],
    ],
  },
  'local-government': {
    label: 'Collectivités territoriales',
    title: 'Comment gérer les autorisations et les déclarations en mairie ?',
    lead: 'Suivez une demande d’emplacement au marché jusqu’au renouvellement. Comparez les contrôles à prévoir pour les établissements alimentaires et les logements locatifs.',
    description: 'Une commune fictive examine une demande d’emplacement au marché. Voyez comment d’autres communes peuvent adapter la procédure à leurs règles.',
    example: 'Une commerçante demande une place au marché.',
    steps: [
      ['Pièces justificatives', 'La commerçante dépose sa demande. La mairie lui réclame le rapport d’inspection manquant. Elle le joint au même dossier.'],
      ['Décision de la mairie', 'Un agent examine le dossier complété et approuve la demande. Sa responsable peut voir qui a instruit le dossier.'],
      ['Délivrance de l’autorisation', 'Une agente habilitée enregistre l’autorisation. La mairie la remet à la commerçante. Les inspecteurs peuvent vérifier sa validité sans consulter le dossier.'],
      ['Renouvellement', 'La commerçante demande le renouvellement. Les agents contrôlent le nouveau rapport avant de se prononcer. À chaque mise à jour autorisée, les agents gardent accès à l’historique.'],
    ],
    fit: [
      ['Établissements alimentaires', 'Une entreprise peut déclarer chaque site séparément. La commune décide du traitement des doublons et des renseignements qu’elle peut publier sur chaque établissement.'],
      ['Logements locatifs', 'Un propriétaire peut signaler une modification à l’aide de la référence du logement. Vos développeurs peuvent relier le formulaire au fichier immobilier de la commune et conserver les systèmes de paiement et de gestion documentaire.'],
    ],
  },
}, 'Suivre l’exemple');
