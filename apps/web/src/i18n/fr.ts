// French UI strings (F-06). Every user-facing text goes through this file.
export const fr = {
  app: {
    name: "Talk",
    tagline: "Repartie, structure, vocabulaire : quelques minutes par jour.",
  },
  status: {
    offlineReady: "L'app est prête à fonctionner hors-ligne.",
    install: "Pour l'installer, ajoute-la à l'écran d'accueil depuis le menu du navigateur.",
  },
  micTest: {
    title: "Test du micro",
    intro: "Dis une phrase : elle revient transcrite, avec le moment de chaque mot.",
    privacy:
      "L'audio part vers Cloudflare pour être transcrit, puis il est supprimé. N'y mets ni donnée confidentielle ni nom réel.",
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
    seconds: (ms: number) => `${(ms / 1000).toFixed(2).replace(".", ",")} s`,
  },
} as const;

export type Messages = typeof fr;
