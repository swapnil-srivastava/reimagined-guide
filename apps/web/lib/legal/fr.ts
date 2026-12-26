// French texts of the legal pages. The German version is the binding one.
import { SITE_HOST } from "./host";
import { TEST_SHOP, VAT_MODE } from "../shopMode";
import { EXTERNAL_MEDIA, NECESSARY, ON_USE, storageTable } from "./storage";
import type { Business, LegalBlock, LegalDocument } from "./types";

type Page = (b: Business) => LegalDocument;

export const impressum: Page = (b) => ({
  title: "Mentions légales (Impressum)",
  description: "Qui exploite swapnilsrivastava.eu",
  sections: [
    { heading: "Informations selon le § 5 DDG", body: [b.name, b.address] },
    { heading: "Contact", body: [`E-mail : ${b.email}`, `Téléphone : ${b.phone}`] },
    ...(b.taxId ? [{ heading: "Informations fiscales", body: [`Numéro de TVA ou numéro d'identification économique : ${b.taxId}`] }] : []),
    { heading: "Responsable du contenu selon le § 18, al. 2 MStV", body: [`${b.name}, ${b.address}`] },
    {
      heading: "Règlement des litiges de consommation",
      body: ["[À COMPLÉTER : déclaration selon le § 36 VSBG indiquant si vous participez à une procédure devant un organisme de médiation de la consommation]"],
    },
    { heading: "Crédits et licences", body: ["Les logiciels, polices et icônes utilisés figurent sur la page [Licences](/credits)."] },
  ],
});

export const cookies: Page = () => ({
  title: "Cookies et stockage du navigateur",
  description: "Tout ce que swapnilsrivastava.eu enregistre dans votre navigateur",
  intro: ["Cette page énumère chaque élément que ce site enregistre dans votre navigateur. Il n'y a ni cookies publicitaires ni cookies d'analyse."],
  sections: [
    {
      heading: "Nécessaires",
      body: ["Sans ces éléments, la connexion, le panier ou vos réglages ne fonctionnent pas. Ils ne nécessitent pas votre consentement (§ 25, al. 2, n° 2 TDDDG).", storageTable("fr", NECESSARY)],
    },
    {
      heading: "Seulement si vous utilisez la fonction",
      body: ["Ces prestataires ne sont chargés que lorsque vous payez, vous connectez ou commandez en tant qu'invité.", storageTable("fr", ON_USE)],
    },
    {
      heading: "Médias externes",
      body: [
        "Ces contenus ne sont chargés que si vous cliquez dessus ou autorisez les médias externes (§ 25, al. 1 TDDDG, art. 6, par. 1, point a) du RGPD). « Autoriser les médias externes » concerne Giphy et Spotify ; les vidéos attendent toujours un clic.",
        storageTable("fr", EXTERNAL_MEDIA),
      ],
    },
    {
      heading: "Modifier votre choix",
      body: ["Vous pouvez modifier votre choix à tout moment avec le bouton à l'empreinte digitale ou dans les [paramètres de confidentialité](/user-preferences). Vous pouvez aussi supprimer tous les éléments dans les réglages de votre navigateur."],
    },
  ],
});

export const privacy: Page = (b) => ({
  title: "Politique de confidentialité",
  description: "Quelles données swapnilsrivastava.eu traite, pourquoi, pendant combien de temps, et quels sont vos droits",
  sections: [
    {
      heading: "Responsable du traitement",
      body: [`${b.name}, ${b.address}`, `E-mail : ${b.email}`, "[À COMPLÉTER : nom et coordonnées du délégué à la protection des données s'il y en a un, sinon supprimer cette phrase]"],
    },
    {
      heading: "Quelles données nous traitons",
      body: [
        "« Contrat » désigne l'art. 6, par. 1, point b) du RGPD, « consentement » le point a), « obligation légale » le point c) et « intérêt légitime » le point f).",
        {
          table: {
            head: ["Données", "Finalité", "Base juridique", "Durée de conservation"],
            rows: [
              ["Données de connexion comme l'adresse IP, l'heure, la page et le navigateur", "Affichage et sécurité du site", "Intérêt légitime (fonctionnement sûr)", "[À COMPLÉTER : durée de conservation des journaux de serveur chez Vercel et Supabase]"],
              ["Compte : adresse e-mail, mot de passe (uniquement sous forme de hachage) ou identifiant Google", "Connexion et compte", "Contrat", "Jusqu'à la suppression du compte"],
              ["Profil : nom d'utilisateur, nom, photo, site web (visibles publiquement)", "Profil public", "Contrat", "Jusqu'à la suppression du compte"],
              ["Adresse enregistrée", "Livraison", "Contrat", "Jusqu'à ce que vous la supprimiez ou que le compte soit supprimé"],
              ["Commande : nom, e-mail, adresse de livraison, produits, prix, mode et référence de paiement", "Exécution, remboursement, comptabilité", "Contrat ; obligation légale (§ 147 AO, § 257 HGB)", "Pièces comptables 8 ans, correspondance commerciale 6 ans, à partir de la fin de l'année"],
              ["Téléchargement : e-mail, pays de résidence (au Canada, aussi la province), pays de facturation, fichier, nombre de téléchargements", "Livraison des produits numériques, TVA", "Contrat", "Avec la commande"],
              ["Réservation : nom, e-mail, fuseau horaire, notes, rendez-vous", "Tenue de l'appel et rappels", "Contrat", "[À COMPLÉTER : durée, p. ex. 3 ans à partir de la fin de l'année]"],
              ["Panier du compte : numéros de produit et quantités", "Le même panier sur tous vos appareils", "Contrat", "90 jours sans modification ou jusqu'à la suppression du compte"],
              ["Favoris", "Vos produits enregistrés", "Contrat", "Jusqu'à ce que vous les retiriez ou que le compte soit supprimé"],
              ["Newsletter : e-mail, langue, dates d'inscription, de confirmation et de désinscription, adresse IP sous forme de hachage à sens unique", "Envoi après votre confirmation par e-mail (double opt-in), protection contre les abus", "Consentement ; preuve et protection contre les abus : intérêt légitime", "Jusqu'au retrait du consentement ; ensuite preuve du consentement [À COMPLÉTER : p. ex. 3 ans]"],
              ["Réponse à une invitation : nom de famille, prénoms et âges des enfants, allergies, e-mail, téléphone, message", "Organisation de la fête", "Consentement ; pour les allergies (données de santé), consentement explicite selon l'art. 9, par. 2, point a) du RGPD", "[À COMPLÉTER : p. ex. 30 jours après la fête]"],
              ["Consultations d'articles, de pages et de liens : hachage à sens unique de l'adresse IP, qui change chaque jour", "Compter sans reconnaître les personnes", "Intérêt légitime (connaître l'audience)", "90 jours, puis uniquement des totaux"],
              ["Limitation du nombre de requêtes : hachage à sens unique de l'adresse IP", "Protection contre les abus", "Intérêt légitime (sécurité)", "2 jours au maximum"],
              ["Rétractation ou demande sur vos données envoyée par notre formulaire : nom, e-mail, commande, message, langue, heure", "Traitement et accusé de réception", "Obligation légale (§ 356a du BGB, art. 12 du RGPD)", "Rétractation : 6 ans à partir de la fin de l'année ; demande sur vos données : [À COMPLÉTER : p. ex. 3 ans à partir de la fin de l'année]"],
              ["Rapports d'erreur : message d'erreur, navigateur, page sans paramètres de recherche ; en cas d'erreur, un enregistrement dont les textes et images sont masqués", "Trouver et corriger les erreurs", "Intérêt légitime (site stable)", "90 jours au maximum"],
            ],
          },
        },
        "Les informations nécessaires à une commande, une réservation ou un compte sont signalées comme obligatoires. Sans elles, nous ne pouvons ni conclure ni exécuter le contrat. Toutes les autres sont facultatives. Nous ne prenons aucune décision automatisée et n'établissons aucun profil.",
      ],
    },
    {
      heading: "Enfants dans les réponses aux invitations",
      body: ["Seul un titulaire de l'autorité parentale peut fournir des informations sur un enfant. N'indiquez des allergies que si nous devons les connaître pour la fête."],
    },
    {
      heading: "Qui reçoit des données",
      body: [
        "Les prestataires qui travaillent pour notre compte sont liés par contrat (art. 28 du RGPD). Les services de paiement et Google agissent en partie sous leur propre responsabilité.",
        {
          table: {
            head: ["Prestataire", "Rôle", "Lieu"],
            rows: [
              ["Supabase", "Base de données, connexion, fichiers", "Stockage à Francfort-sur-le-Main ; le prestataire peut avoir son siège hors de l'UE"],
              ["Vercel", "Hébergement", "Serveurs à Francfort-sur-le-Main et réseau de diffusion mondial ; siège aux États-Unis"],
              ["Stripe", "Paiement par carte", "Irlande, États-Unis"],
              ["PayPal", "Paiement avec PayPal", "Luxembourg, États-Unis"],
              ["Postmark (ActiveCampaign)", "Envoi d'e-mails", "États-Unis"],
              ["Sentry", "Rapports d'erreur", "Stockage dans l'UE ; siège aux États-Unis"],
              ["hCaptcha (Intuition Machines)", "Protection contre les robots", "États-Unis"],
              ["Google", "Uniquement avec « Se connecter avec Google »", "Irlande, États-Unis"],
              ["Giphy, Spotify, YouTube, Vimeo, Loom, Dailymotion", "Médias externes, uniquement après un clic ou votre consentement", "UE, États-Unis"],
              ["Le transporteur de votre choix (DHL, Hermes ou UPS)", "Livraison", "UE"],
            ],
          },
        },
        "[À COMPLÉTER : pour chaque prestataire hors de l'UE, confirmer la base du transfert : cadre de protection des données UE-États-Unis (art. 45 du RGPD) ou clauses contractuelles types (art. 46 du RGPD)]",
      ],
    },
    {
      heading: "Cookies et médias externes",
      body: ["Les éléments enregistrés dans votre navigateur figurent sur la page [Cookies](/cookies). Vous pouvez retirer votre consentement à tout moment pour l'avenir dans les [paramètres de confidentialité](/user-preferences)."],
    },
    {
      heading: "Vos droits",
      body: [
        "Vous avez le droit :",
        { list: ["d'accéder à vos données et d'en obtenir une copie (art. 15 du RGPD)", "de les faire rectifier (art. 16 du RGPD)", "de les faire effacer (art. 17 du RGPD)", "de faire limiter leur traitement (art. 18 du RGPD)", "à la portabilité de vos données (art. 20 du RGPD)", "de retirer un consentement à tout moment pour l'avenir (art. 7, par. 3 du RGPD)"] },
        `Sous [Vos données](/user-preferences#your-data), vous pouvez télécharger vos données, supprimer votre compte ou nous envoyer une demande, même sans compte. Ou écrivez à ${b.email}. Vous pouvez modifier vous-même votre profil et votre adresse dans votre compte.`,
        { h3: "Droit d'opposition (art. 21 du RGPD)" },
        "Vous pouvez vous opposer à tout moment, pour des raisons tenant à votre situation particulière, à un traitement fondé sur un intérêt légitime.",
        { h3: "Réclamation" },
        "Vous pouvez introduire une réclamation auprès d'une autorité de protection des données, par exemple là où vous habitez ou là où nous sommes établis (art. 77 du RGPD).",
      ],
    },
    { heading: "Dernière mise à jour", body: ["Décembre 2026"] },
  ],
});

const vat = {
  none: "En tant que petite entreprise au sens du § 19 UStG (loi allemande sur la TVA), nous ne facturons ni n'indiquons de TVA.",
  included: "Tous les prix comprennent la TVA légale.",
}[VAT_MODE];

export const terms: Page = (b) => ({
  title: "Conditions générales de vente",
  description: "Conditions applicables aux commandes, téléchargements, appels et forfaits sur swapnilsrivastava.eu",
  intro: TEST_SHOP
    ? ["Cette boutique est actuellement une boutique de test. Aucun paiement réel n'est encaissé, rien n'est expédié et aucun contrat de vente n'est conclu. Les conditions ci-dessous s'appliqueront à l'ouverture de la boutique."]
    : undefined,
  sections: [
    {
      heading: "1. Champ d'application et cocontractant",
      body: [`Ces conditions s'appliquent à toutes les commandes passées sur swapnilsrivastava.eu. Votre cocontractant est ${b.name}, ${b.address}. Toutes les coordonnées figurent dans les [mentions légales](/impressum).`, "Ces conditions ne portent pas atteinte aux droits impératifs des consommateurs."],
    },
    {
      heading: "2. Âge minimum",
      body: ["Il faut avoir au moins 18 ans pour commander. Les personnes plus jeunes ont besoin de l'accord d'un titulaire de l'autorité parentale. Il faut avoir au moins 16 ans pour s'abonner à la newsletter."],
    },
    {
      heading: "3. Commande et conclusion du contrat",
      body: [
        "La présentation des produits ne constitue pas encore une offre ferme. Voici comment commander :",
        { list: ["Vous ajoutez des produits au panier et, pour les biens, choisissez une adresse et un mode de livraison.", "À la caisse, vous vérifiez vos informations et pouvez encore les modifier.", "En effectuant le paiement avec Stripe ou PayPal, vous passez une commande ferme."] },
        "Le contrat est conclu lorsque nous confirmons votre commande par e-mail ou expédions le bien, selon ce qui intervient en premier. Si nous ne pouvons pas accepter une commande, vous êtes remboursé sans délai.",
        "Nous enregistrons votre commande. Les clients connectés la retrouvent sous [Mes commandes](/orders). Les langues du contrat sont l'allemand et l'anglais.",
      ],
    },
    {
      heading: "4. Prix, frais de livraison et paiement",
      body: [
        `Les prix affichés, en euros, s'appliquent. ${vat}`,
        "Les frais de livraison sont affichés avant la commande. Vous payez par carte via Stripe ou avec PayPal, dans les deux cas immédiatement lors de la commande.",
      ],
    },
    {
      heading: "5. Livraison des biens",
      body: ["Nous livrons actuellement les biens uniquement à des adresses en Allemagne.", "Le délai de livraison est de [À COMPLÉTER : p. ex. 3 à 5 jours ouvrables] à compter de la conclusion du contrat.", "Les biens restent notre propriété jusqu'à leur paiement intégral."],
    },
    {
      heading: "6. Téléchargements",
      body: [
        "Nous vendons actuellement les téléchargements uniquement aux clients résidant dans l'UE, en Suisse, aux États-Unis, au Canada (sauf en Saskatchewan), en Australie ou en Nouvelle-Zélande. Si votre moyen de paiement provient d'un autre endroit, nous pouvons annuler la commande ; rien ne vous sera alors facturé.",
        "Vous recevez le lien de téléchargement par e-mail. Le nombre de téléchargements autorisés est indiqué avec le produit ou dans l'e-mail.",
        "Vous recevez un droit simple et non cessible d'utiliser le fichier à titre privé, sauf indication contraire pour le produit. Vous n'avez pas le droit de revendre le fichier, de le publier ou de le transmettre à des tiers.",
      ],
    },
    {
      heading: "7. Appels et forfaits",
      body: [
        "Le contenu et l'étendue sont décrits sur la page [Tarifs](/pricing). Vous choisissez l'heure d'un appel avec le lien reçu par e-mail. Jusqu'au délai qui y est indiqué, vous pouvez le déplacer ou l'annuler vous-même.",
        "Nous devons un conseil et un travail soigneux, mais aucun résultat économique précis, sauf accord contraire.",
      ],
    },
    { heading: "8. Droit de rétractation", body: ["Les consommateurs disposent d'un droit légal de rétractation. Les détails et le formulaire se trouvent sur la page [Droit de rétractation](/withdrawal). Le déroulement des remboursements est expliqué sous [Remboursement et annulation](/refunds)."] },
    {
      heading: "9. Garantie légale",
      body: ["Les droits légaux en cas de défaut s'appliquent. Pour les biens neufs, le délai est de deux ans à compter de la livraison pour les consommateurs. Pour les produits numériques, les §§ 327 et suivants BGB s'appliquent."],
    },
    {
      heading: "10. Responsabilité",
      body: [
        "Notre responsabilité est illimitée en cas de faute intentionnelle ou de négligence grave, d'atteinte à la vie, au corps ou à la santé, selon la loi allemande sur la responsabilité du fait des produits et dans la mesure où nous avons accordé une garantie.",
        "En cas de négligence légère, nous ne sommes responsables que si nous manquons à une obligation contractuelle essentielle, c'est-à-dire une obligation sur le respect de laquelle vous pouvez normalement compter. La responsabilité est alors limitée au dommage prévisible et typique du contrat.",
      ],
    },
    {
      heading: "11. Dispositions finales",
      body: ["Le droit allemand s'applique, à l'exclusion de la Convention des Nations unies sur les contrats de vente internationale de marchandises. En tant que consommateur, vous conservez la protection des règles impératives du pays où vous avez votre résidence habituelle.", "Si une disposition est nulle, les autres restent valables."],
    },
    { heading: "Dernière mise à jour", body: ["Décembre 2026"] },
  ],
});

// Wording of the official French text of Annex I to Directive 2011/83/EU.
// Using the model text unchanged is what makes it safe, so don't "improve" it.
const instructions = (b: Business, start: string, extra: LegalBlock[], goods = false): LegalBlock[] => [
  { h3: "Droit de rétractation" },
  "Vous avez le droit de vous rétracter du présent contrat sans donner de motif dans un délai de quatorze jours.",
  `Le délai de rétractation expire quatorze jours après le jour ${start}`,
  `Pour exercer le droit de rétractation, vous devez nous notifier (${b.name}, ${b.address}, téléphone : ${b.phone}, e-mail : ${b.email}) votre décision de rétractation du présent contrat au moyen d'une déclaration dénuée d'ambiguïté (par exemple, lettre envoyée par la poste ou courrier électronique). Vous pouvez utiliser le modèle de formulaire de rétractation mais ce n'est pas obligatoire.`,
  `Vous pouvez également remplir et transmettre le modèle de formulaire de rétractation ou toute autre déclaration dénuée d'ambiguïté sur notre site internet [${SITE_HOST}/withdraw](/withdraw). Si vous utilisez cette option, nous vous enverrons sans délai un accusé de réception de la rétractation sur un support durable (par exemple, par courriel), avec son contenu ainsi que la date et l'heure de sa réception.`,
  "Pour que le délai de rétractation soit respecté, il suffit que vous transmettiez votre communication relative à l'exercice du droit de rétractation avant l'expiration du délai de rétractation.",
  { h3: "Effets de la rétractation" },
  `En cas de rétractation de votre part du présent contrat, nous vous rembourserons tous les paiements reçus de vous, y compris les frais de livraison (à l'exception des frais supplémentaires découlant du fait que vous avez choisi, le cas échéant, un mode de livraison autre que le mode moins coûteux de livraison standard proposé par nous) sans retard excessif et, en tout état de cause, au plus tard quatorze jours à compter du jour où nous sommes informés de votre décision de rétractation du présent contrat. Nous procéderons au remboursement en utilisant le même moyen de paiement que celui que vous aurez utilisé pour la transaction initiale, sauf si vous convenez expressément d'un moyen différent ; en tout état de cause, ce remboursement n'occasionnera pas de frais pour vous.${
    goods ? " Nous pouvons différer le remboursement jusqu'à ce que nous ayons reçu le bien ou jusqu'à ce que vous ayez fourni une preuve d'expédition du bien, la date retenue étant celle du premier de ces faits." : ""
  }`,
  ...extra,
];

export const withdrawal: Page = (b) => ({
  title: "Droit de rétractation",
  description: "Votre droit de rétractation de 14 jours et le modèle de formulaire",
  intro: ["Le droit de rétractation s'applique aux consommateurs, c'est-à-dire aux personnes qui achètent principalement à des fins privées. Veuillez lire la partie qui correspond à votre commande."],
  sections: [
    {
      heading: "Pour les biens",
      body: instructions(
        b,
        "où vous-même, ou un tiers autre que le transporteur et désigné par vous, prend physiquement possession du bien. Si plusieurs biens d'une même commande sont livrés séparément, le délai commence le jour où vous prenez physiquement possession du dernier bien.",
        [
          "Vous devrez renvoyer ou rendre le bien, à nous-mêmes, sans retard excessif et, en tout état de cause, au plus tard quatorze jours après que vous nous aurez communiqué votre décision de rétractation du présent contrat. Ce délai est réputé respecté si vous renvoyez le bien avant l'expiration du délai de quatorze jours.",
          "[À COMPLÉTER : « Vous devrez » ou « Nous devrons »] prendre en charge les frais directs de renvoi du bien.",
          "Votre responsabilité n'est engagée qu'à l'égard de la dépréciation du bien résultant de manipulations autres que celles nécessaires pour établir la nature, les caractéristiques et le bon fonctionnement de ce bien.",
        ],
        true
      ),
    },
    {
      heading: "Pour les téléchargements (contenu numérique)",
      body: instructions(b, "de la conclusion du contrat.", [
        { h3: "Extinction anticipée du droit de rétractation" },
        "Le droit de rétractation s'éteint lorsque nous avons commencé à exécuter le contrat après que vous avez expressément accepté que nous commencions avant la fin du délai de rétractation, que vous avez confirmé savoir que vous perdez ainsi votre droit de rétractation et que nous vous avons fourni une confirmation du contrat (§ 356 BGB).",
      ]),
    },
    {
      heading: "Pour les services (appels et forfaits)",
      body: instructions(b, "de la conclusion du contrat.", [
        "Si vous avez demandé de commencer la prestation de services pendant le délai de rétractation, vous devrez nous payer un montant proportionnel à ce qui vous a été fourni jusqu'au moment où vous nous avez informé de votre rétractation du présent contrat, par rapport à l'ensemble des prestations prévues par le contrat.",
        "Le droit de rétractation s'éteint une fois le service entièrement fourni, si vous avez expressément accepté au préalable que nous commencions avant la fin du délai de rétractation et confirmé savoir que vous perdez votre droit de rétractation une fois le contrat entièrement exécuté (§ 356 BGB).",
      ]),
    },
    {
      heading: "Exceptions",
      body: ["Il n'y a pas de droit de rétractation, entre autres, pour les biens confectionnés selon vos spécifications personnelles (§ 312g, al. 2 BGB)."],
    },
    {
      heading: "Modèle de formulaire de rétractation",
      body: [
        "(Veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat)",
        {
          list: [
            `À l'attention de ${b.name}, ${b.address}, e-mail : ${b.email} :`,
            "Je/Nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la vente du bien (*)/pour la prestation de service (*) ci-dessous",
            "Commandé le (*)/reçu le (*)",
            "Nom du (des) consommateur(s)",
            "Adresse du (des) consommateur(s)",
            "Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier)",
            "Date",
          ],
        },
        "(*) Biffez la mention inutile.",
      ],
    },
  ],
});

export const refunds: Page = (b) => ({
  title: "Remboursement et annulation",
  description: "Comment annuler une commande et être remboursé",
  intro: ["Cette page explique les étapes. Vos droits légaux, surtout le [droit de rétractation](/withdrawal) et vos droits en cas de défaut, s'appliquent toujours."],
  sections: [
    { heading: "Biens", body: ["Vous pouvez vous rétracter dans les 14 jours suivant la réception, sans donner de motif, et renvoyer le bien."] },
    { heading: "Téléchargements", body: ["À la caisse, vous acceptez que le téléchargement commence immédiatement et confirmez que votre droit de rétractation prend ainsi fin. Si un fichier est défectueux, contactez-nous. Vous conservez vos droits en cas de défaut."] },
    { heading: "Appels", body: ["Avec le lien de votre confirmation, vous pouvez déplacer ou annuler vous-même un rendez-vous jusqu'au délai qui y est indiqué. Une annulation seule n'entraîne pas de remboursement : vous pouvez choisir un nouveau rendez-vous ou, pendant le délai de rétractation, vous rétracter du contrat."] },
    { heading: "Forfaits", body: ["Vous pouvez vous rétracter dans les 14 jours suivant la conclusion du contrat. Si nous avons déjà commencé à votre demande, vous ne payez que la partie déjà fournie."] },
    {
      heading: "Comment faire",
      body: [{ list: [`Utilisez le formulaire [Se rétracter du contrat](/withdraw) ou écrivez à ${b.email} en indiquant votre numéro de commande.`, "Pour les biens : renvoyez-les dans les 14 jours suivant votre message.", "Nous vous remboursons au plus tard 14 jours après réception de votre rétractation, par le même moyen de paiement. Pour les biens, nous pouvons attendre leur retour ou votre preuve d'expédition."] }],
    },
    { heading: "Bien endommagé ou erreur de livraison", body: ["Écrivez-nous, si possible avec une photo. Nous remplaçons le bien ou vous remboursons selon les règles légales et prenons les frais en charge."] },
  ],
});
