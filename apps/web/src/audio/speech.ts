// F-14: the opponent's lines read aloud by the browser (speechSynthesis), in French.

/** Some browsers never report the end of a long reading: give up after about its length. */
const MS_PER_CHARACTER = 100;
const MARGIN_MS = 3000;

/**
 * Reads the line and calls `onDone` once, saying whether it was read to the end: false when it
 * cannot be, or when the browser never says so. Returns a function that stops the reading without
 * calling `onDone`.
 */
export function speak(text: string, onDone: (read: boolean) => void): () => void {
  const synth = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
    const timer = setTimeout(() => {
      onDone(false);
    }, 0);
    return () => {
      clearTimeout(timer);
    };
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  // Without a matching voice listed, the browser picks one from `lang`.
  const voice = synth.getVoices().find((v) => v.lang.replace("_", "-") === "fr-FR");
  if (voice) utterance.voice = voice;
  let over = false;
  const finish = (read: boolean) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    onDone(read);
  };
  const giveUp = () => {
    finish(false);
  };
  const timer = setTimeout(giveUp, text.length * MS_PER_CHARACTER + MARGIN_MS);
  utterance.onend = () => {
    finish(true);
  };
  utterance.onerror = giveUp;
  synth.cancel();
  synth.speak(utterance);
  return () => {
    over = true;
    clearTimeout(timer);
    synth.cancel();
  };
}
