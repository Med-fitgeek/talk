import { createApp } from "./app.ts";
import { workersAiSpeechToText } from "./speech-to-text.ts";

export default createApp({ speechToText: (env) => workersAiSpeechToText(env.AI) });
