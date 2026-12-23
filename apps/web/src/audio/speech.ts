// F-14: the opponent's lines read aloud by the browser (speechSynthesis), in French.

/** Some browsers never report the end of a long reading: give up after about its length. */
const MS_PER_CHARACTER = 100;
const MARGIN_MS = 3000;

/**
 * Reads the line and calls `onDone` once, when it has been read or cannot be. Returns a function
 * that stops the reading without calling `onDone`.
 */
export function speak(text: string, onDone: () => void): () => void {
  const synth = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
    const timer = setTimeout(onDone, 0);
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
  const finish = () => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    onDone();
  };
  const timer = setTimeout(finish, text.length * MS_PER_CHARACTER + MARGIN_MS);
  utterance.onend = finish;
  utterance.onerror = finish;
  synth.cancel();
  synth.speak(utterance);
  return () => {
    over = true;
    clearTimeout(timer);
    synth.cancel();
  };
}
