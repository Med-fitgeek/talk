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
  assessment: {
    proposal: {
      baselineTitle: "Test de départ",
      baseline:
        "15 à 20 minutes pour mesurer d'où tu pars : repartie, prise de parole, vocabulaire et figures.",
      monthlyTitle: "Bilan",
      monthly: "Quatre semaines ont passé : mesure tes progrès avec un test équivalent.",
      resumeTitle: "Test en cours",
      resume: "Tu peux le reprendre là où tu t'es arrêté.",
      resultsTitle: "Résultats du test",
      results: "Ton test est fini. Il reste à évaluer tes réponses.",
      startBaseline: "Faire le test de départ",
      startMonthly: "Faire le bilan",
      resumeButton: "Reprendre le test",
      resultsButton: "Voir les résultats",
    },
    intro:
      "Aucun feedback pendant le test : les résultats arrivent à la fin. Tu peux t'arrêter et reprendre plus tard.",
    modeLegend: "Répondre aux drills et aux prises de parole",
    modeHint: "Le mode choisi vaut pour tout le test.",
    voiceNeedsNetwork: "Le test à l'oral demande une connexion réseau.",
    begin: "Commencer",
    back: "Retour à l'accueil",
    progress: (number: number, total: number) => `Question ${String(number)} sur ${String(total)}`,
    saveFailed: "La réponse n'a pas pu être enregistrée.",
    retry: "Réessayer",
    sentenceTitle: "Phrase à préciser",
    sentenceInstruction:
      "Remplace le mot entre crochets par un mot plus précis, à la forme du dictionnaire : verbe à l'infinitif, nom au singulier, adjectif au masculin singulier.",
    sentenceNature: (partOfSpeech: string) => `Nature du mot attendu : ${partOfSpeech}`,
    sentenceLabel: "Ton mot",
    excerptTitle: "Figure à reconnaître",
    excerptQuestion: "Quelle figure de style reconnais-tu ?",
    validate: "Valider",
    unknown: "Je ne sais pas",
    evaluating: (number: number, total: number) =>
      `Évaluation ${String(number)} sur ${String(total)}…`,
    results: "Résultats",
    criterionMean: (value: string) => `${value}/3`,
    structure: "Structure des prises de parole",
    latency: "Délai médian avant de répondre",
    rate: "Débit moyen",
    sentences: "Phrases précisées",
    excerpts: "Figures reconnues",
    right: (correct: number, total: number) => `${String(correct)} sur ${String(total)}`,
    detail: "Détail des réponses",
    yourAnswer: "Ta réponse",
    noAnswer: "Sans réponse",
    correct: "Juste",
    wrong: "Faux",
    accepted: "Réponses acceptées",
    expectedFigure: "Figure attendue",
  },
  flashDrill: {
    title: "Drill éclair",
    objective: (seconds: number) =>
      `Objectif : répondre à la réplique en moins de ${String(seconds)} secondes.`,
    objectiveWithTechnique: (name: string, seconds: number) =>
      `Objectif : appliquer « ${name} » en moins de ${String(seconds)} secondes.`,
    objectiveShortFramework: (name: string, steps: string, seconds: number) =>
      `Objectif : répondre en ${name} court (${steps}) en moins de ${String(seconds)} secondes.`,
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
    noImposed:
      "Aucune technique à imposer pour l'instant : une technique le devient une fois reconnue en révision.",
    latency: "Délai avant de répondre",
    rate: "Débit",
    latencyValue: (ms: number) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`,
    rateValue: (wpm: number) => `${String(Math.round(wpm))} mots par minute`,
    unmeasured: "non mesuré",
    next: "Drill suivant",
  },
  joute: {
    title: "Joute",
    objective: (turns: number) =>
      `${String(turns)} répliques chronométrées, puis un debrief. Une joute quittée avant la fin ne compte pas.`,
    start: "Lancer la joute",
    offline: "La joute demande une connexion réseau.",
    noPersona: "Aucun personnage disponible pour ton niveau.",
    turn: (number: number, total: number) => `Tour ${String(number)} sur ${String(total)}`,
    against: (name: string) => `Joute contre ${name}`,
    reading: "La réplique est lue.",
    skipReading: "Passer la lecture",
    readLine: "Lis la réplique : le chrono va partir.",
    replying: (name: string) => `${name} répond…`,
    retry: "Réessayer",
    writeInstead: "Répondre à l'écrit",
    debrief: "Debrief",
    debriefing: "Debrief en cours…",
    debriefLater: "Tes réponses sont gardées : tu peux aussi le demander depuis l'historique.",
    askAgain: "Redemander le debrief",
    tip: "La piste",
    betterVersion: "Une meilleure version",
    again: "Nouvelle joute",
  },
  nav: {
    label: "Navigation",
    today: "Aujourd'hui",
    path: "Parcours",
    progress: "Progression",
    settings: "Réglages",
  },
  streak: (days: number) =>
    days === 0
      ? "Série : aucune pour l'instant. Une réponse aujourd'hui la lance."
      : `Série : ${String(days)} ${days === 1 ? "jour" : "jours"}`,
  notebook: {
    title: "Carnet de l'esprit de l'escalier",
    intro:
      "Une réplique à laquelle tu as mal répondu ? Note-la : elle devient trois drills, proposés en priorité la première semaine.",
    add: "Noter une situation",
    empty: "Aucune situation pour l'instant.",
    writeTitle: "Noter une situation",
    warning:
      "Ce que tu écris part vers des services externes pour être anonymisé. N'écris ni nom réel, ni nom d'entreprise, ni information confidentielle.",
    fields: {
      context: "Le contexte (lieu, relation, enjeu)",
      theirLine: "La phrase de l'autre",
      myLine: "Ce que tu as répondu (facultatif)",
      wishedLine: "Ce que tu aurais voulu répondre (facultatif)",
    },
    register: "Registre",
    anonymize: "Anonymiser",
    anonymizing: "Anonymisation en cours…",
    checkTitle: "Vérifie la version anonymisée",
    checkHint:
      "Corrige ce qui permet encore de reconnaître quelqu'un. Seule cette version sera enregistrée.",
    privacyFlag: "Ce texte semblait contenir une donnée sensible : relis-le avec soin.",
    validate: "Valider et créer les drills",
    generating: "Création des drills en cours…",
    needsNetwork: "La saisie et la création des drills demandent une connexion réseau.",
    failed: "L'opération a échoué. Réessaie.",
    quota: (resetsOn: string) => `Le quota d'appels du jour est atteint. Il repart le ${resetsOn}.`,
    budget: (resetsOn: string) => `Le plafond du mois est atteint. Il repart le ${resetsOn}.`,
    variants: "Les trois drills",
    train: "S'entraîner",
    delete: "Supprimer",
    confirmDelete: "Supprimer cette situation et ses drills ? C'est définitif.",
    confirm: "Supprimer définitivement",
    cancel: "Annuler",
    backToList: "Retour au carnet",
  },
  path: {
    title: "Parcours",
    reviewAll: (due: number) =>
      due === 0
        ? "Réviser tout (aucune carte due)"
        : due === 1
          ? "Réviser tout (1 carte due)"
          : `Réviser tout (${String(due)} cartes dues)`,
    categories: {
      repartie: "Repartie",
      structuration: "Structuration",
      vocabulaire: "Vocabulaire",
      figures: "Figures de style",
    },
    count: (acquired: number, total: number) => `${String(acquired)} sur ${String(total)}`,
    progressLabel: (category: string) => `Étapes acquises : ${category}`,
    currentStep: (name: string) => `En cours : ${name}`,
    nextStep: (name: string) => `À découvrir : ${name}`,
    currentLevel: (level: number, seen: string, acquired: string) =>
      `Niveau ${String(level)} : ${seen}, ${acquired}`,
    seen: {
      vocabulaire: (n: number) => `${String(n)} ${n > 1 ? "vus" : "vu"}`,
      figures: (n: number) => `${String(n)} ${n > 1 ? "vues" : "vue"}`,
    },
    acquired: {
      vocabulaire: (n: number) => `${String(n)} acquis`,
      figures: (n: number) => `${String(n)} ${n > 1 ? "acquises" : "acquise"}`,
    },
    allAcquired: "Toutes les étapes sont acquises.",
    noCurrent: "Aucune étape en cours.",
    home: "Retour au parcours",
    back: (name: string) => `Retour : ${name}`,
    level: (n: number) => `Niveau ${String(n)}`,
    repartieLevels: {
      1: "Fondations",
      2: "Pression",
      3: "Informel",
      4: "Humour",
      5: "Maîtrise",
    } as Record<number, string>,
    upcoming: "Niveaux 2 à 6",
    upcomingHint: "À venir.",
    opensAfter: (level: number) => `S'ouvre après le niveau ${String(level)}.`,
    opensWhenPresented: (level: number) =>
      `S'ouvre quand tout le niveau ${String(level)} a été présenté.`,
    requires: (framework: string) => `S'ouvre quand le cadre ${framework} est reconnu.`,
    states: {
      locked: "Verrouillée",
      "to-discover": "À découvrir",
      "in-progress": "En cours",
      acquired: "Acquise",
    },
    acquiredMark: "OK",
    levelName: {
      vocabulaire: (n: number) => `${String(n)} ${n > 1 ? "mots et expressions" : "mot"}`,
      figures: (n: number) => `${String(n)} ${n > 1 ? "figures" : "figure"}`,
    },
    mixedDrill: "Drill mélangé",
    joute: "Joute",
    notebook: "Carnet",
    understand: "Comprendre",
    train: "S'entraîner",
    afterDiscovery: "S'entraîner s'ouvre après la découverte.",
    afterRecognition: "Le drill s'ouvre quand la technique est reconnue en révision.",
    formats: {
      imposed: "Drill à technique imposée",
      talk: "Prise de parole",
      production: "Production libre",
      guidedProduction: "Production guidée",
    },
    cards: {
      repartie: "Carte de la technique",
      structuration: "Carte du cadre",
      vocabulaire: "Cartes de mots",
      figures: "Cartes de figures",
    },
    dueCards: (label: string, due: number) =>
      `${label} (${String(due)} ${due === 1 ? "due" : "dues"})`,
    noCardDue: "Aucune carte due sur cette étape.",
    dayCapReached: "Les cartes du jour sont faites.",
    discover: "Découvrir",
    discoverMore: {
      vocabulaire: "Découvrir un nouveau mot",
      figures: "Découvrir une nouvelle figure",
    },
    discoverLater: (days: number) =>
      `${days === 1 ? "Au plus tôt demain" : `Au plus tôt dans ${String(days)} jours`} : une seule nouvelle notion par jour.`,
    discoveryTitle: "Découvrir",
    discovered: "Découverte faite.",
    stepCardsDone: "Cartes de cette étape terminées.",
    levelProgress: {
      vocabulaire: (seen: number, total: number, acquired: number) =>
        `${String(seen)} ${seen > 1 ? "vus" : "vu"} sur ${String(total)}, ${String(acquired)} acquis`,
      figures: (seen: number, total: number, acquired: number) =>
        `${String(seen)} ${seen > 1 ? "vues" : "vue"} sur ${String(total)}, ${String(acquired)} ${acquired > 1 ? "acquises" : "acquise"}`,
    },
    items: (n: number) => `Les éléments du niveau (${String(n)})`,
  },
  session: {
    title: "Session du jour",
    /** Only the steps the session will have. */
    intro: (
      minutes: number,
      kinds: readonly ("warmup" | "production" | "repartie" | "joute")[],
    ) => {
      const names = {
        warmup: "tes révisions",
        production: "un temps de production",
        repartie: "des drills",
        joute: "une joute",
      };
      const parts = kinds.map((kind) => names[kind]);
      const last = parts.pop();
      const list = parts.length === 0 ? last : `${parts.join(", ")}, puis ${String(last)}`;
      return list === undefined
        ? `${String(minutes)} minutes environ.`
        : `${String(minutes)} minutes environ : ${list}.`;
    },
    start: "Commencer la session",
    resume: "Reprendre la session",
    steps: {
      warmup: "Échauffement",
      talk: "Prise de parole",
      items: "Production",
      repartie: "Repartie",
      joute: "Joute",
    },
    cards: (done: number, total: number) =>
      `${String(done)} sur ${String(total)} ${total === 1 ? "carte" : "cartes"}`,
    units: (done: number, total: number) => `${String(done)} sur ${String(total)}`,
    current: (step: string, number: number, total: number) =>
      total === 1 ? step : `${step} : ${String(number)} sur ${String(total)}`,
    continue: "Continuer",
    offline: "Hors-ligne, seules les révisions se font. Le reste t'attend au retour du réseau.",
    nothing: "Rien au programme aujourd'hui. Le parcours reste ouvert.",
    finished: "Session terminée.",
    done: "Ce que tu as fait",
    doneCards: (n: number) => (n === 1 ? "1 carte révisée" : `${String(n)} cartes révisées`),
    doneTalks: (n: number) => (n === 1 ? "1 prise de parole" : `${String(n)} prises de parole`),
    doneProductions: (n: number) => (n === 1 ? "1 production" : `${String(n)} productions`),
    doneDrills: (n: number) => (n === 1 ? "1 drill éclair" : `${String(n)} drills éclairs`),
    doneJoutes: (n: number) => (n === 1 ? "1 joute" : `${String(n)} joutes`),
    strength: "Point fort",
    weakness: "Point à travailler",
    rubrics: {
      "repartie-v1": "repartie",
      "structuration-v1": "prise de parole",
      "production-v1": "production",
    },
    criterion: (name: string, rubric: string) => `${name} (${rubric})`,
    toPath: "Continuer dans le parcours",
  },
  progress: {
    title: "Progression",
    tabs: { curves: "Courbes", history: "Historique" },
    failed: "La progression n'a pas pu être lue.",
    regularity: "Régularité",
    sessions: "Sessions du jour terminées par semaine",
    repartie: "Repartie",
    speech: "Parole",
    memory: "Vocabulaire et mémoire",
    chronoChange: (day: string) =>
      `Pointillés au ${day} : depuis, le chrono part après la lecture ; les mesures d'avant l'incluent`,
    latency: {
      voice: "Délai avant de répondre en drill, à l'oral",
      text: "Délai avant de répondre en drill, à l'écrit",
    },
    rate: "Débit",
    structure: "Structure (PREP)",
    vocabulary: "Mots et figures employés correctement (cumul)",
    acquired: (count: number) => `Mots et figures acquis en production : ${String(count)}`,
    retention: "Réussite en révision, hors premières présentations",
    selfGap: "Écart entre ton auto-évaluation et celle de Claude",
    noData: "Pas encore de donnée.",
    latest: (value: string, week: string) => `${value}, semaine du ${week}`,
    week: (day: string) => `Semaine du ${day}`,
    values: "Valeurs par semaine",
    noValue: "aucune",
    outOfThree: (value: string) => `${value}/3`,
    points: (value: string) => `${value} point`,
    percent: (value: number) => `${String(value)} %`,
    tests: "Comparaison des tests",
    noTest: "Tes tests évalués apparaîtront ici.",
    testName: (kind: "baseline" | "monthly", date: string, mode: "voice" | "text") =>
      `${kind === "baseline" ? "Départ" : "Bilan"} du ${date}, ${mode === "voice" ? "oral" : "écrit"}`,
  },
  level: {
    title: (level: number) => `Repartie : niveau ${String(level)}`,
    content: {
      1: "Fondations : 5 techniques de base, registre pro assertif, 20 secondes par réponse.",
      2: "Pression : registre pro diplomatique, 15 secondes par réponse, de nouvelles techniques et la joute dans la session.",
      3: "Informel : taquineries et famille, deux techniques de plus et des personnages informels.",
      4: "Humour : autodérision, décalage et exagération.",
      5: "Maîtrise : tous les registres mêlés et des joutes de 6 tours.",
    } as Record<number, string>,
    toOpen: (level: number) => `Pour ouvrir le niveau ${String(level)}`,
    last: "C'est le dernier niveau.",
    sinceOpening: "Seuls comptent les drills et les joutes faits depuis l'ouverture de ce niveau.",
    met: "fait",
    techniques: (done: number, target: number) =>
      `Techniques de base acquises : ${String(done)} sur ${String(target)}`,
    joutes: (done: number, target: number) =>
      `Joutes terminées : ${String(done)} sur ${String(target)}`,
    delay: (drills: number, value: string | null) =>
      `Délai médian sous 4 s sur les 10 derniers drills répondus : ${value ?? "pas encore mesuré"} (${String(drills)} sur 10)`,
    score: (informal: boolean, drills: number, value: string | null) =>
      `Moyenne d'au moins 2 sur 3 sur les 10 derniers drills${informal ? " informels" : ""} évalués : ${value ?? "pas encore de note"} (${String(drills)} sur 10)`,
    effect: (drills: number, value: string | null) =>
      `Note « Effet » d'au moins 2 sur 3 sur les 10 derniers drills d'humour évalués : ${value ?? "pas encore de note"} (${String(drills)} sur 10)`,
    opened: (level: number) => `Niveau ${String(level)} de repartie ouvert`,
    acknowledge: "Compris",
  },
  history: {
    title: "Historique",
    empty: "Aucune réponse pour l'instant.",
    types: {
      "flash-drill": "Drill éclair",
      production: "Production libre",
      speaking: "Prise de parole",
      joute: "Joute",
    },
    test: "Test",
    notEvaluated: "Pas d'évaluation pour cette réponse.",
    evaluate: "Évaluer",
    askDebrief: "Demander le debrief de la joute",
    evaluateNeedsNetwork: "L'évaluation demande une connexion réseau.",
    more: "Voir plus",
  },
  dispute: {
    unfair: "Injuste",
    marked: "Évaluation marquée injuste. Appuie de nouveau pour l'enlever.",
  },
  attempt: {
    turn: (number: number, total: number) => `Tour ${String(number)} sur ${String(total)}`,
    theirLine: "On te dit",
    yourAnswer: "Ta réponse",
    noAnswer: "Sans réponse",
  },
  settings: {
    voiceTitle: "Joute",
    opponentVoice: "Lire les répliques de l'adversaire à voix haute",
    duration: "Durée de la session",
    durationHint: "Elle vaut à partir de la prochaine session créée.",
    minutes: (n: number) => `${String(n)} minutes`,
  },
  catalogue: {
    status: {
      new: "Nouvelle",
      learning: "En apprentissage",
      recognized: "Reconnue",
      acquired: "Acquise",
    },
    statusLabel: "Statut",
    principle: "Principe",
    whenToUse: "Quand l'utiliser",
    whenToAvoid: "Quand l'éviter",
    examples: "Exemples",
    theySay: "On dit",
    answer: "Réponse",
    notes: "À retenir",
  },
  frameworks: {
    // "Cadre" is masculine: these replace the feminine labels of the techniques. Words too.
    status: {
      new: "Nouveau",
      learning: "En apprentissage",
      recognized: "Reconnu",
      acquired: "Acquis",
    },
    steps: "Les étapes",
    useCases: "Pour quoi faire",
    targetLabel: "Temps de parole visé",
    target: (min: number, max: number) => `${String(min)} à ${String(max)} s`,
    example: "Exemple annoté",
    counterExample: "À éviter",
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
    newTitle: {
      framework: "Nouveau cadre",
      technique: "Nouvelle technique",
      word: "Nouveau mot",
      figure: "Nouvelle figure",
    },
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
    preciseWord: "Remplace le mot entre crochets par un mot plus précis.",
    yourWord: "Ton mot",
    stepsQuestion: (name: string) => `Quelles sont les étapes du cadre ${name}, dans l'ordre ?`,
    step: (n: number) => `Étape ${String(n)}`,
    wrongSteps: (labels: readonly string[]) => `Non : les étapes sont ${labels.join(", ")}.`,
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
      exactitude: "Exactitude",
      naturel: "Naturel",
      registre: "Registre",
      cadre: "Respect du cadre",
      clarte: "Clarté du message",
      appuis: "Qualité des appuis",
      enchainements: "Enchaînements",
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
  data: {
    title: "Mes données",
    intro:
      "Tes données restent sur cet appareil. Tu peux les exporter, les reprendre ailleurs ou tout effacer.",
    inClear:
      "Le fichier exporté contient tes réponses en clair : range-le dans un endroit sûr et ne le partage pas.",
    exportDisputed: "Exporter les évaluations contestées",
    noDispute: "Aucune évaluation n'est marquée injuste.",
    export: "Exporter mes données",
    import: "Importer un fichier",
    confirmImport: (answers: number) =>
      `Ce fichier contient ${String(answers)} réponses. L'importer remplace toutes les données de cet appareil. Le rappel quotidien ne change pas.`,
    replace: "Remplacer mes données",
    refused: {
      unreadable: "Ce fichier n'est pas un export de Talk.",
      version: "Ce fichier vient d'une version de Talk que cette app ne connaît pas.",
      invalid: "Ce fichier est incomplet ou abîmé.",
    },
    unchanged: "Rien n'a changé.",
    erase: "Tout effacer",
    confirmErase:
      "Effacer toutes les données de cet appareil et couper le rappel ? C'est définitif : sans export, rien ne pourra être récupéré.",
    eraseForGood: "Effacer définitivement",
    reminderStillOn:
      "Le rappel n'a pas pu être coupé : hors-ligne ou serveur injoignable. Rien n'a été effacé. Réessaie avec une connexion.",
    retry: "Réessayer",
    eraseAnyway: "Effacer quand même",
    erasedServerKept:
      "Tes données sont effacées et cet appareil ne recevra plus le rappel. Le serveur n'a pas été prévenu : il garde l'adresse d'abonnement et l'heure du rappel, et devrait les supprimer à son prochain envoi.",
    erasedMayRing:
      "Tes données sont effacées, mais le rappel peut encore arriver : coupe les notifications de Talk dans les réglages de l'appareil.",
    reload: "Recharger l'app",
    cancel: "Annuler",
    failed: "L'opération a échoué. Recharge l'app et vérifie tes données.",
  },
  production: {
    title: "Production libre",
    intro: "Emploie dans une phrase à toi un mot ou une figure déjà vus en révision.",
    nothing:
      "Rien à produire pour l'instant : les mots et figures vus en révision arrivent ici tant qu'ils ne sont pas acquis.",
    start: "Produire une phrase",
    objective: (name: string, register: string) =>
      `Objectif : employer « ${name} » dans une phrase naturelle, en registre ${register}.`,
    figureObjective: (name: string, register: string) =>
      `Objectif : construire la figure « ${name} » dans une phrase naturelle, en registre ${register}.`,
    register: { courant: "courant", soutenu: "soutenu", professionnel: "professionnel" },
    yourSentence: "Ta phrase",
    dictate: "Dicter",
    dictationNeedsNetwork: "La dictée demande une connexion réseau : écris ta phrase.",
    stop: "Arrêter la dictée",
    submit: "Faire évaluer",
    another: "Autre production",
    correction: "Correction",
    betterExample: "Un emploi plus naturel",
    valid: "Emploi validé.",
    invalid: "Emploi non validé : il faut au moins 2 en Exactitude et en Naturel.",
    acquired: (name: string) => `« ${name} » est acquis.`,
    towardsAcquired: "Deux emplois validés à des jours différents le font passer à « acquis ».",
  },
  speaking: {
    title: "Prise de parole",
    locked: (name: string) =>
      `Disponible dès que le cadre ${name} t'aura été présenté dans les révisions.`,
    noTopic: "Aucun sujet disponible pour ton niveau.",
    objective: (name: string, mode: "voice" | "text", seconds: number) =>
      mode === "voice"
        ? `Objectif : structurer ta réponse avec ${name}, en ${String(seconds)} secondes à l'oral.`
        : `Objectif : structurer ta réponse avec ${name}, en 3 minutes à l'écrit.`,
    constraintFramework: (name: string) => `Cadre imposé : ${name}`,
    constraintVoice: (seconds: number, stop: number) =>
      `${String(seconds)} secondes visées, arrêt à ${String(stop)} secondes`,
    constraintText: "3 minutes",
    start: "Lancer la prise de parole",
    topicLabel: "Sujet",
    timeLeft: (seconds: number) => `${String(seconds)} s`,
    overTime: (seconds: number) => `+${String(seconds)} s`,
    clock: (seconds: number) =>
      `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, "0")}`,
    targetReached: "Temps visé atteint : conclus.",
    answerLabel: "Ta prise de parole",
    save: "Valider",
    retry: "Réessayer la transcription",
    abandon: "Abandonner",
    nothing: "Aucune réponse : rien n'est enregistré.",
    saved: "Prise de parole enregistrée.",
    yourTalk: "Ta prise de parole",
    breakdown: (name: string) => `Ta réponse selon ${name}`,
    missingStep: "Absente",
    restructured: "Version restructurée",
    capped: (score: number) =>
      score === 0
        ? "Ramenée à 0 : l'enregistrement a été coupé à 150 % du temps visé."
        : "Ramenée à 1 : le temps visé est dépassé.",
    followed: (name: string) => `Cadre ${name} suivi.`,
    notFollowed: (name: string) =>
      `Cadre ${name} pas encore suivi : il compte à partir de 2/3 en respect du cadre.`,
    towardsAcquired: "Deux jours différents le rendent acquis.",
    acquired: "Il est acquis.",
    saveFailed: "La prise de parole n'a pas pu être enregistrée.",
    duration: "Durée",
    durationValue: (seconds: number, target: number) =>
      `${String(seconds)} s pour ${String(target)} s visées`,
    cut: "coupée à la limite",
    again: "Nouvelle prise de parole",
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
    needsNetwork: "Régler le rappel demande une connexion réseau.",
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
