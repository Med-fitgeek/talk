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
    audioQuota: (resetsOn: string) =>
      `Quota d'enregistrement du jour atteint. Il se renouvelle le ${frenchDate(resetsOn)}.`,
    seconds: (ms: number) => `${(ms / 1000).toFixed(2).replace(".", ",")} s`,
  },
} as const;

export type Messages = typeof fr;
