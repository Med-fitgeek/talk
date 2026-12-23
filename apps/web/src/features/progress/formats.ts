import { messages } from "../../i18n/index.ts";

const t = messages.progress;
const measures = messages.flashDrill;

const decimal = (value: number) => value.toFixed(1).replace(".", ",");

export const format = {
  grade: (value: number) => t.outOfThree(decimal(value)),
  points: (value: number) => t.points(decimal(value)),
  delay: measures.latencyValue,
  rate: measures.rateValue,
  share: (value: number) => t.percent(Math.round(value * 100)),
  count: (value: number) => String(value),
};
