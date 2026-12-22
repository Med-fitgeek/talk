// French UI strings (F-06). Every user-facing text goes through this file.

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** "2026-12-18" -> "18 décembre". */
function frenchDate(isoDay: string): string {
  return dateFormatter.format(new Date(`${isoDay}T00:00:00Z`));
}
export const fr = {
  app: {
    name: "Talk",
    tagline: "Repartie, structure, vocabulaire : quelques minutes par jour.",
  },
  status: {
    offlineReady: "L'app est prête à fonctionner hors-ligne.",
    install: "Pour l'installer, ajoute-la à l'écran d'accueil depuis le menu du navigateur.",
  },
  privacy: {
    title: "Avant de commencer",
    local: "Talk garde tes réponses, tes mesures et ta progression sur cet appareil.",
    external:
      "Pour transcrire et évaluer, certaines fonctions envoient ce que tu dis ou écris à des services externes : l'audio part vers Cloudflare pour être transcrit, et Talk ne le conserve pas ; tes réponses partent vers Anthropic (Claude) pour être évaluées.",
    rule: "N'y mets jamais de donnée confidentielle, de ton employeur ou de ses clients, ni le nom réel d'une personne ou d'une entreprise.",
    acknowledge: "J'ai compris",
    fieldReminder: "Ni donnée confidentielle ni nom réel : ce texte part vers un service externe.",
  },
  micTest: {
    title: "Test du micro",
    intro: "Dis une phrase : elle revient transcrite, avec le moment de chaque mot.",
    privacy:
      "L'audio part vers Cloudflare pour être transcrit ; Talk ne le conserve pas. N'y mets ni donnée confidentielle ni nom réel.",
    start: "Démarrer l'enregistrement",
    stop: "Arrêter",
    recording: "Enregistrement en cours…",
    transcribing: "Transcription…",
    transcriptLabel: "Transcription (modifiable)",
    wordsTitle: "Mots horodatés",
    needsNetwork: "La transcription demande une connexion réseau.",
    micDenied: "Accès au micro refusé. Autorise-le dans les réglages du navigateur.",
    unsupported: "Ce navigateur ne permet pas d'enregistrer l'audio.",
    failed: "La transcription a échoué. Réessaie.",
    audioQuota: (resetsOn: string) =>
      `Quota d'enregistrement du jour atteint. Il se renouvelle le ${frenchDate(resetsOn)}.`,
    seconds: (ms: number) => `${(ms / 1000).toFixed(2).replace(".", ",")} s`,
  },
  flashDrill: {
    title: "Drill éclair",
    objective: (seconds: number) =>
      `Objectif : répondre à la réplique en moins de ${String(seconds)} secondes.`,
    objectiveWithTechnique: (name: string, seconds: number) =>
      `Objectif : appliquer « ${name} » en moins de ${String(seconds)} secondes.`,
    imposedTechnique: (name: string) => `Technique imposée : ${name}`,
    register: {
      "pro-assertif": "Pro assertif",
      "pro-diplomatique": "Pro diplomatique",
      informel: "Informel",
      humour: "Humour",
    },
    modeLegend: "Répondre",
    modeVoice: "À l'oral",
    modeText: "À l'écrit",
    voiceNeedsNetwork: "La réponse orale demande une connexion réseau pour la transcription.",
    voiceUnsupported: "Ce navigateur ne permet pas d'enregistrer l'audio : réponds à l'écrit.",
    micDenied:
      "Accès au micro refusé. Autorise-le dans les réglages du navigateur, ou réponds à l'écrit.",
    start: "Lancer le drill",
    contextLabel: "Contexte",
    theirLineLabel: "On te dit",
    secondsLeft: (seconds: number) => `${String(seconds)} s`,
    timerLabel: "Temps restant",
    recording: "Enregistrement en cours : réponds à voix haute.",
    answerLabel: "Ta réponse",
    finishVoice: "J'ai fini",
    finishText: "Valider",
    transcribing: "Transcription…",
    transcriptLabel: "Transcription (corrige-la si besoin)",
    confirm: "Valider la réponse",
    transcriptionFailed: "La transcription a échoué.",
    noScenario: "Aucune situation disponible pour ton niveau.",
    latency: "Délai avant de répondre",
    rate: "Débit",
    latencyValue: (ms: number) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`,
    rateValue: (wpm: number) => `${String(Math.round(wpm))} mots par minute`,
    unmeasured: "non mesuré",
    next: "Drill suivant",
  },
  nav: {
    label: "Navigation",
    today: "Aujourd'hui",
    techniques: "Techniques",
  },
  catalogue: {
    title: "Techniques",
    intro:
      "Les techniques de repartie débloquées, par niveau. Elles restent consultables hors-ligne.",
    level: (n: number) => `Niveau ${String(n)}`,
    status: {
      new: "Nouvelle",
      learning: "En apprentissage",
      recognized: "Reconnue",
      acquired: "Acquise",
    },
    statusLabel: "Statut",
    back: "Retour aux techniques",
    principle: "Principe",
    whenToUse: "Quand l'utiliser",
    whenToAvoid: "Quand l'éviter",
    examples: "Exemples",
    theySay: "On dit",
    answer: "Réponse",
    notes: "À retenir",
    empty: "Aucune technique débloquée pour l'instant.",
  },
  reviews: {
    title: "Révisions du jour",
    loading: "Chargement des révisions…",
    dueCount: (n: number) =>
      n === 0
        ? "Aucune révision due."
        : n === 1
          ? "1 révision due."
          : `${String(n)} révisions dues.`,
    start: "Commencer",
    newTitle: { technique: "Nouvelle technique", word: "Nouveau mot", figure: "Nouvelle figure" },
    principle: "Principe",
    whenToUse: "Quand l'utiliser",
    whenToAvoid: "Quand l'éviter",
    example: "Exemple",
    toCard: "Passer à la carte",
    toCards: "Passer aux cartes",
    register: {
      courant: "courant",
      soutenu: "soutenu",
      familier: "familier",
      professionnel: "professionnel",
    },
    definition: "Définition",
    nuances: "Nuances",
    examples: "Exemples",
    commonMistakes: "Erreurs fréquentes",
    effect: "Effet",
    oralUse: "À l'oral",
    confusions: "À ne pas confondre",
    figureQuestion: "Quelle figure est employée dans cet exemple ?",
    wordHint: (partOfSpeech: string, letter: string) =>
      `${partOfSpeech}, commence par « ${letter} »`,
    yourWord: "Ton mot",
    submit: "Valider",
    explainWord: "Explique ce mot avec tes propres mots.",
    explainFigure: "Définis cette figure et dis quel effet elle produit.",
    yourExplanation: "Ton explication",
    staysHere: "Elle n'est ni envoyée ni conservée.",
    reveal: "Voir la définition",
    selfQuestion: "Ta réponse était-elle juste ?",
    succeeded: "Réussi",
    failedCard: "Raté",
    question: "Quelle technique est employée dans cette réponse ?",
    theySay: "On dit",
    answered: "Réponse",
    right: "Juste.",
    wrong: (name: string) => `Non : c'était « ${name} ».`,
    next: "Suivant",
    done: "Révisions terminées pour aujourd'hui.",
    nothing: "Rien à réviser aujourd'hui. Reviens demain.",
    failed: "Les révisions n'ont pas pu être chargées.",
  },
  feedback: {
    title: "Feedback",
    selfTitle: "Auto-évaluation (facultative)",
    selfIntro:
      "Note ta réponse avant de voir l'évaluation : savoir te juger fait partie de l'entraînement.",
    selfSubmit: "Voir l'évaluation",
    selfSkip: "Passer",
    criteria: {
      pertinence: "Pertinence",
      rapidite: "Rapidité",
      ton: "Ton",
      concision: "Concision",
      effet: "Effet",
      technique: "Technique",
    },
    score: (score: number) => `${String(score)}/3`,
    scoreOption: (score: number) => String(score),
    yourScore: (score: number) => `toi : ${String(score)}/3`,
    rapiditeMeasured: "Mesurée par l'app à partir du délai.",
    rapiditeUnmeasured: "Délai non mesuré.",
    evaluating: "Évaluation en cours…",
    improvement: "Piste d'amélioration",
    modelAnswers: "Réponses modèles",
    detected: "Techniques repérées dans ta réponse",
    noneDetected: "Aucune",
    privacyFlag:
      "Ta réponse semble contenir une donnée confidentielle ou un nom réel. Évite-le : le texte part vers un service externe.",
    offline: "L'évaluation demande une connexion réseau. Ta réponse est gardée sur l'appareil.",
    failed: "L'évaluation a échoué. Ta réponse est gardée sur l'appareil.",
    quota: (resetsOn: string) =>
      `Quota d'évaluations du jour atteint. Il se renouvelle le ${frenchDate(resetsOn)}. Ta réponse est gardée.`,
    budget: "Plafond mensuel atteint : plus d'évaluation ce mois-ci. Ta réponse est gardée.",
    noAnswer: "Temps écoulé sans réponse : rien à évaluer cette fois.",
  },
  reminder: {
    title: "Rappel quotidien",
    intro: "Une notification chaque jour à l'heure choisie pour lancer ta session.",
    timeLabel: "Heure du rappel",
    enable: "Activer le rappel",
    update: "Changer l'heure",
    disable: "Désactiver le rappel",
    test: "Tester dans 1 minute",
    enabledAt: (time: string) => `Rappel actif chaque jour à ${time.replace(":", " h ")}.`,
    testScheduled: "Notification de test prévue dans une minute. Tu peux fermer l'app.",
    disabled: "Rappel désactivé.",
    installFirst:
      "Pour recevoir des notifications sur iPhone, installe d'abord l'app sur l'écran d'accueil, puis ouvre-la depuis l'icône.",
    unsupported: "Ce navigateur ne permet pas les notifications.",
    denied: "Notifications refusées. Autorise-les dans les réglages de l'appareil pour Talk.",
    failed: "Le rappel n'a pas pu être enregistré. Réessaie.",
    notification: {
      daily: {
        title: "C'est l'heure de Talk",
        body: "Ta session du jour t'attend : 10 minutes suffisent.",
      },
      test: {
        title: "Talk : notification de test",
        body: "Le rappel fonctionne. Celui-ci était un test.",
      },
    },
  },
} as const;

export type Messages = typeof fr;
