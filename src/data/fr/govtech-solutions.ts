import type { SolutionDetail } from '../govtech-solutions.ts';
import { marketplacePackHref } from '../../lib/marketplace-routes.mjs';
import packs from './govtech-packs.json' with { type: 'json' };

function configuration(slug: keyof typeof packs) {
  return { title: packs[slug].title, href: marketplacePackHref(slug) };
}

export const solutionDetails: SolutionDetail[] = [
  {
    slug: 'registration',
    heading: 'Une exploitation porte deux noms.',
    caption: 'Dans cet exemple fictif, une agricultrice du district du Nord veut inscrire son exploitation, la Ferme de la Colline.',
    stages: [
      {
        label: 'Règles',
        title: 'Le ministère définit les informations à recueillir',
        action: 'Le ministère précise les renseignements à demander pour chaque exploitation et qui peut créer une fiche. Le district a déjà enregistré 86 exploitations.',
        source: 'Ministère de l’Agriculture',
        fields: [['Informations requises', 'District et culture'], ['Création des fiches', 'Agents du registre'], ['Registre agricole', '86 fiches']],
      },
      {
        label: 'Demande',
        title: 'L’agricultrice indique le nom de son exploitation',
        action: 'Elle explique à l’agent du district où se trouve la Ferme de la Colline et ce qu’elle y cultive. L’agent transmet la demande pour examen.',
        source: 'Bureau du district',
        fields: [['District', 'Nord'], ['Culture', 'Haricots'], ['Registre agricole', '86 fiches']],
      },
      {
        label: 'Examen',
        title: 'Une agente recherche les deux noms',
        action: 'Les cartes locales indiquent « Champ de la Colline ». L’agente recherche les deux noms dans le registre. Elle ne trouve aucune fiche et approuve la demande.',
        source: 'Agente chargée de l’instruction',
        fields: [['Noms recherchés', 'Ferme de la Colline, Champ de la Colline'], ['Demande', 'Approuvée'], ['Registre agricole', '86 fiches']],
      },
      {
        label: 'Inscription',
        title: 'Le district inscrit la Ferme de la Colline',
        action: 'Un agent habilité inscrit l’exploitation et la rattache à l’agricultrice. Le district utilisera la même référence pour les prochaines modifications.',
        source: 'Registre agricole du district',
        fields: [['Référence', 'HLD-5582'], ['Exploitation', 'Ferme de la Colline'], ['Registre agricole', '87 fiches']],
      },
    ],
    office: 'Distinguez les exploitations d’un même agriculteur.',
    changes: [
      ['Un agriculteur gère plusieurs exploitations', 'Attribuez une référence à chaque exploitation et rattachez-la à l’agriculteur. Lorsqu’il change de culture, les agents savent quelle fiche mettre à jour.'],
      ['Deux districts écrivent un nom différemment', 'Proposez aux agents une liste commune de noms de lieux officiels. Gardez aussi les noms locaux à la disposition des agents qui examinent les demandes.'],
    ],
    design: 'Avec l’IA, préparez un contrôle des doublons. Demandez aux agents de rechercher les deux noms d’une exploitation pour vérifier qu’ils retrouvent la même fiche.',
    configurations: [configuration('farmer-registry'), configuration('geographic-reference')],
    scope: 'Partez d’un modèle de registre des exploitations et des agriculteurs. Vous pouvez aussi adapter une liste officielle des divisions administratives.',
    connections: 'Vos développeurs créent ou adaptent le formulaire de demande. Ils le relient au système d’authentification des agents et au répertoire des codes de district.',
    questions: [
      ['Peut-on commencer sans formulaire ?', 'Oui. Partez d’une décision d’inscription. Précisez quels renseignements fournir et qui peut approuver l’inscription. Testez le formulaire avec une exploitation fictive.'],
      ['L’inscription prouve-t-elle la propriété des terres ?', 'Non. La fiche identifie l’exploitation et la personne qui la gère. L’autorité foncière tient le registre des droits de propriété.'],
      ['Un programme de subventions peut-il vérifier uniquement le district ?', 'Oui. Vous pouvez l’autoriser à demander le district d’inscription sans lui communiquer les coordonnées de la parcelle ni les données du ménage. Le programme applique ses propres critères d’admissibilité.'],
    ],
  },
  {
    slug: 'licensing',
    heading: 'Un exploitant de taxi renouvelle sa licence.',
    caption: 'Dans cet exemple fictif, la licence expire le 31 octobre. La date du contrôle est difficile à lire.',
    stages: [
      {
        label: 'Demande',
        title: 'L’exploitant transmet son certificat',
        action: 'Il dépose son certificat de contrôle sur le portail de la mairie. Les agents peuvent consulter la demande de renouvellement et la licence en cours de validité.',
        source: 'Service des licences',
        fields: [['Licence', 'TX-2093'], ['Demande', 'Reçue'], ['Fin de validité', '31 octobre 2028']],
      },
      {
        label: 'Nouvel envoi',
        title: 'L’agent demande une copie plus lisible',
        action: 'L’agent clôt le premier examen en demandant un complément. L’exploitant joint une copie lisible et renvoie le dossier pour un nouvel examen.',
        source: 'Service des licences',
        fields: [['Premier examen', 'Complément demandé'], ['Certificat', 'Nouvelle copie reçue'], ['Fin de validité', '31 octobre 2028']],
      },
      {
        label: 'Décision',
        title: 'L’agent approuve le renouvellement',
        action: 'La date est lisible. L’agent vérifie que le contrôle répond aux exigences de la mairie et approuve le renouvellement pour un an.',
        source: 'Service des licences',
        fields: [['Renouvellement', 'Approuvé'], ['Nouvelle période', 'À enregistrer'], ['Fin de validité', '31 octobre 2028']],
      },
      {
        label: 'Inscription',
        title: 'La mairie enregistre la nouvelle période de validité',
        action: 'Un agent habilité inscrit la nouvelle date d’expiration dans le registre. Les agents peuvent toujours consulter l’ancienne date.',
        source: 'Registre municipal des licences',
        fields: [['Licence', 'TX-2093'], ['Ancienne échéance', '31 octobre 2028'], ['Fin de validité', '31 octobre 2029']],
      },
    ],
    office: 'Indiquez quelle licence est en vigueur.',
    changes: [
      ['La demande est en cours d’examen', 'Affichez la date d’expiration inscrite au registre à côté de l’état de la demande. Les agents peuvent ainsi renseigner l’exploitant pendant l’instruction.'],
      ['Le demandeur fournit un nouveau justificatif', 'Conservez la première décision. Soumettez le dossier complété à un nouvel examen pour que les agents puissent expliquer pourquoi il a fallu statuer une seconde fois.'],
    ],
    design: 'Si la mairie modifie la durée de validité du contrôle, utilisez l’IA pour préparer des tests avec des certificats datés juste avant et juste après la date limite. Les agents vérifient les résultats avant de valider la modification.',
    configurations: [configuration('road-transport-licensing'), configuration('premises-licences')],
    scope: 'Choisissez un modèle pour les licences de transport ou pour les autorisations d’exercer une activité à une adresse précise.',
    connections: 'Vos développeurs relient le portail de demande et le système d’authentification des agents au service. Ils prévoient le dépôt du certificat et l’enregistrement de la nouvelle période après approbation.',
    questions: [
      ['Que se passe-t-il si la licence expire pendant l’examen ?', 'Vous fixez la règle. Si vous autorisez une prolongation, précisez qui peut l’accorder et comment l’enregistrer. Dans cet exemple, le dépôt de la demande ne change pas la date d’expiration.'],
      ['Peut-on conserver notre service de paiement ?', 'Oui. Vos développeurs peuvent le relier au formulaire de renouvellement. Vous précisez quand le paiement est dû et comment les agents doivent réagir en cas d’échec.'],
    ],
  },
  {
    slug: 'applications',
    heading: 'Une commerçante signale une erreur dans le registre.',
    caption: 'Dans cet exemple fictif, le magasin se trouve au 12 rue du Moulin. Le registre des entreprises indique le numéro 21.',
    stages: [
      {
        label: 'Demande',
        title: 'La commerçante demande une rectification',
        action: 'Elle envoie une copie du bail sur le portail des entreprises. Le portail conserve ce justificatif avec sa demande.',
        source: 'Portail des entreprises',
        fields: [['Demande', 'COR-8821'], ['Adresse proposée', '12 rue du Moulin'], ['Adresse enregistrée', '21 rue du Moulin']],
      },
      {
        label: 'Attribution',
        title: 'Le responsable attribue le dossier',
        action: 'Le responsable confie le dossier à L. Mensah. Cet agent voit la date limite et peut comparer l’adresse proposée avec celle du registre.',
        source: 'Service des rectifications',
        fields: [['Agent chargé du dossier', 'L. Mensah'], ['Décision attendue le', '16 juin'], ['Adresse enregistrée', '21 rue du Moulin']],
      },
      {
        label: 'Décision',
        title: 'L’agent constate une erreur de saisie',
        action: 'La déclaration initiale et le bail indiquent tous deux le 12 rue du Moulin. L’agent approuve la rectification et consigne le motif de sa décision.',
        source: 'Service des rectifications',
        fields: [['Demande', 'Approuvée'], ['Motif', 'Erreur de saisie'], ['Adresse enregistrée', '21 rue du Moulin']],
      },
      {
        label: 'Correction',
        title: 'Le service du registre rectifie l’adresse',
        action: 'Un agent habilité inscrit le 12 rue du Moulin. Les agents peuvent retrouver l’ancienne adresse et savoir qui a effectué la rectification.',
        source: 'Registre des entreprises',
        fields: [['Entreprise', 'BR-20417'], ['Ancienne adresse', '21 rue du Moulin'], ['Adresse enregistrée', '12 rue du Moulin']],
      },
    ],
    office: 'Précisez qui statue sur chaque demande.',
    changes: [
      ['Personne ne sait qui traite la demande', 'Désignez un service et fixez un délai pour chaque type de demande. Les responsables peuvent repérer les dossiers en retard et relancer l’agent concerné.'],
      ['Une rectification ressemble à un déménagement', 'Demandez si le commerce a déménagé ou si le registre contient une erreur. Transmettez chaque demande au bon service avec les justificatifs nécessaires.'],
    ],
    design: 'Avec l’IA, formulez une question pour distinguer un déménagement d’une erreur de saisie. Avant de valider le formulaire, demandez aux agents d’essayer les deux réponses et de vérifier à quel service parvient chaque demande.',
    configurations: [configuration('business-register')],
    scope: 'Utilisez ce modèle pour la fiche de l’entreprise. Votre administration définit la procédure d’instruction et décide qui peut rectifier le registre.',
    connections: 'Vos développeurs peuvent conserver le portail actuel pour la connexion et les justificatifs. Ils le relient à la liste des dossiers à instruire et au registre.',
    questions: [
      ['Que faire si le bail manque ?', 'L’agent peut clore l’examen en demandant un complément. La personne joint le bail sur votre portail et renvoie son dossier pour un nouvel examen.'],
      ['Un même agent peut-il approuver la rectification et modifier le registre ?', 'Oui, si vous lui accordez les deux autorisations. Vous pouvez aussi réserver la mise à jour du registre à un autre agent.'],
      ['Comment la personne connaît-elle la suite donnée à sa demande ?', 'Votre portail peut afficher la décision. Si vous affichez aussi l’adresse officielle, reprenez celle du registre. La personne voit ainsi quand la rectification prend effet.'],
    ],
  },
  {
    slug: 'enrolment',
    heading: 'Une famille demande une aide.',
    caption: 'Dans cet exemple fictif, le service de restauration scolaire doit vérifier si un ménage est inscrit à un programme d’aide aux familles.',
    stages: [
      {
        label: 'Demande',
        title: 'La famille se rend au bureau du district',
        action: 'Un agent reçoit la demande et joint le compte rendu de visite à domicile au dossier d’évaluation. Il transmet le dossier complet au service chargé du programme.',
        source: 'Bureau du district',
        fields: [['Ménage', 'HH-30944'], ['Dossier d’évaluation', 'Complet'], ['Inscription', 'Non enregistrée']],
      },
      {
        label: 'Décision',
        title: 'Une agente du programme examine le dossier',
        action: 'L’agente compare l’évaluation aux critères du programme et approuve la demande. Elle transmet sa décision au service des inscriptions.',
        source: 'Service chargé du programme',
        fields: [['Ménage', 'HH-30944'], ['Demande', 'Approuvée'], ['Inscription', 'Non enregistrée']],
      },
      {
        label: 'Inscription',
        title: 'Le service des inscriptions met le registre à jour',
        action: 'Un agent habilité inscrit le ménage au programme. Le compte rendu de visite reste dans le dossier d’évaluation du programme.',
        source: 'Registre du programme',
        fields: [['Ménage', 'HH-30944'], ['Date d’effet', '1er septembre'], ['Inscription', 'Enregistrée']],
      },
      {
        label: 'Contrôle',
        title: 'Le service de restauration scolaire vérifie l’inscription',
        action: 'Le service peut poser une seule question. Il reçoit une réponse signée, sans le compte rendu de visite ni les revenus du ménage. Il applique ses propres critères pour la cantine.',
        source: 'Service de restauration scolaire',
        fields: [['Source', 'Registre du programme'], ['Vérification', '3 septembre'], ['Ménage inscrit ?', 'Oui']],
      },
    ],
    office: 'Gardez le dossier d’évaluation au sein du programme.',
    changes: [
      ['Les familles doivent fournir deux fois les mêmes justificatifs', 'Décidez quels services peuvent vérifier l’inscription. Donnez-leur accès à cette information pour que les familles n’aient plus à apporter le dossier d’évaluation.'],
      ['Une famille quitte le programme', 'Enregistrez la date de fin de participation. Si la famille demande des explications sur une décision passée, les agents peuvent retrouver la période concernée.'],
    ],
    design: 'Avec l’IA, préparez un test à partir d’un ménage fictif. Avant de valider la connexion, les agents du programme vérifient que l’école ne reçoit que la réponse prévue.',
    configurations: [configuration('programme-enrollment'), configuration('odk-central')],
    scope: 'Partez du registre des inscriptions. Si vos agents de terrain recueillent les formulaires avec ODK Central, vous pouvez aussi examiner le modèle de connexion.',
    connections: 'Vos développeurs relient le formulaire de demande et le système d’authentification des agents à la procédure d’instruction. Précisez comment le service de restauration scolaire identifiera le bon ménage.',
    questions: [
      ['Peut-on conserver notre système d’évaluation ?', 'Oui. Vos agents peuvent continuer à y évaluer les demandes. Précisez comment une personne ou un service habilité enregistrera ensuite l’inscription.'],
      ['La vérification de l’inscription détermine-t-elle le droit à la cantine ?', 'Non. La réponse indique si le ménage est inscrit. Le service de restauration scolaire décide comment utiliser cette information et quels autres justificatifs demander.'],
      ['Que faire si l’école ne reçoit pas de réponse ?', 'Prévoyez comment les agents contacteront le service chargé du programme. Une absence de réponse ne permet pas de savoir si le ménage est inscrit.'],
    ],
  },
  {
    slug: 'verification',
    heading: 'Une infirmière présente une attestation.',
    caption: 'Dans cet exemple fictif, un hôpital doit vérifier une autorisation d’exercice sans consulter tout le parcours professionnel de l’infirmière.',
    stages: [
      {
        label: 'Demande',
        title: 'L’infirmière demande une attestation',
        action: 'Elle se connecte au service de l’ordre des infirmiers. L’ordre consulte son registre et prépare la réponse qu’il l’autorise à partager.',
        source: 'Ordre des infirmiers',
        fields: [['Demandeuse', 'Titulaire de l’autorisation'], ['Source', 'Registre des autorisations'], ['Information communiquée', 'Aucune à ce stade']],
      },
      {
        label: 'Délivrance',
        title: 'L’ordre signe une attestation numérique',
        action: 'L’attestation indique si l’infirmière était autorisée à exercer au moment de la vérification. L’ordre omet le numéro de l’autorisation et les décisions antérieures.',
        source: 'Ordre des infirmiers',
        fields: [['Vérification', '2 juin'], ['Fin de validité', '9 juin'], ['Autorisation en vigueur ?', 'Oui']],
      },
      {
        label: 'Envoi',
        title: 'L’infirmière présente l’attestation à l’hôpital',
        action: 'Elle reçoit l’attestation dans un portefeuille numérique compatible. À la demande de l’hôpital, elle la présente depuis son portefeuille.',
        source: 'Portefeuille de l’infirmière',
        fields: [['Émetteur', 'Ordre des infirmiers'], ['Destinataire', 'Hôpital'], ['Autorisation en vigueur le 2 juin ?', 'Oui']],
      },
      {
        label: 'Contrôle',
        title: 'L’hôpital vérifie l’attestation',
        action: 'Les agents vérifient l’identité de l’infirmière. Le service contrôle la signature et la date d’expiration. Il vérifie que l’infirmière a la maîtrise du portefeuille associé et que la présentation correspond à cette demande. L’hôpital décide si la vérification est assez récente.',
        source: 'Service de recrutement de l’hôpital',
        fields: [['Signature', 'Vérifiée'], ['Présentation', '4 juin'], ['Autorisation en vigueur le 2 juin ?', 'Oui']],
      },
    ],
    office: 'Choisissez comment obtenir la réponse.',
    changes: [
      ['Un service a besoin d’une réponse à jour', 'Autorisez ce service à poser directement une question précise. Fixez l’ancienneté maximale des données, surtout si vous utilisez une copie du registre.'],
      ['Une personne a besoin d’un justificatif à présenter plus tard', 'Délivrez une attestation avec une durée de validité. Précisez comment le destinataire vérifiera l’identité de la personne et quand il devra demander une nouvelle attestation.'],
    ],
    design: 'Avec l’IA, préparez deux tests de présentation de l’attestation, juste avant et juste après son expiration. L’ordre et l’hôpital examinent les résultats et valident chacun leurs règles.',
    configurations: [configuration('professional-licensing')],
    scope: 'Ce modèle décrit le registre des autorisations d’exercice. Un registre existant peut aussi servir de source pour la vérification.',
    connections: 'Vos développeurs relient le registre au service qui signe la réponse. Ils raccordent et testent un portefeuille compatible. Le service destinataire doit empêcher la réutilisation d’une même présentation.',
    questions: [
      ['Faut-il un portefeuille pour chaque vérification ?', 'Non. Un service habilité peut demander directement une réponse signée. Pour permettre aux usagers de présenter eux-mêmes une attestation, vous devez choisir et tester un portefeuille distinct.'],
      ['Que se passe-t-il si l’autorisation est suspendue le lendemain ?', 'Une suspension le 3 juin ne révoque pas l’attestation. Celle-ci décrit toujours la situation au 2 juin. Si l’hôpital doit connaître la situation actuelle, il doit demander une nouvelle vérification auprès du registre de l’ordre.'],
      ['Que prouve la signature numérique ?', 'Elle permet de vérifier qui a émis la réponse et si quelqu’un l’a modifiée. L’ordre reste responsable de l’exactitude des informations inscrites au registre.'],
    ],
  },
];
