import { z } from "zod";

// Corpus schemas (ADR 0005). Spec: specs/content/schemas.md, which this file follows field by field.
// Objects are strict: an unknown field is a typo, and a typo must break the build.

export const ModuleId = z.enum(["repartie", "structuration", "vocabulaire", "figures", "aisance"]);
export type ModuleId = z.infer<typeof ModuleId>;
export const Register = z.enum(["pro-assertif", "pro-diplomatique", "informel", "humour"]);
export type Register = z.infer<typeof Register>;
export const ContentStatus = z.enum(["draft", "validated"]);
export type ContentStatus = z.infer<typeof ContentStatus>;
/** Where a situation happens (ADR 0019): the draw aims at 70 % of everyday life. */
export const Setting = z.enum(["quotidien", "travail"]);
export type Setting = z.infer<typeof Setting>;
/** "user": validated by the user; "agent": accepted by the reviewer agent (specs/docs/content-validation.md). */
export const ValidatedBy = z.enum(["user", "agent"]);
export type ValidatedBy = z.infer<typeof ValidatedBy>;

export const CONTENT_KINDS = [
  "technique",
  "framework",
  "word",
  "figure",
  "persona",
  "scenario",
  "topic",
  "sentence",
  "excerpt",
  "introduction",
  "lesson",
] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

const text = z.string().trim().min(1);

const Base = z.strictObject({
  id: z.string().regex(/^[a-z]+\.[a-z0-9-]+$/), // "technique.recadrer"
  module: ModuleId,
  level: z.number().int().min(1),
  version: z.number().int().min(1),
  status: ContentStatus,
  // Required when status is validated (ADR 0009): who validated the item, and on which day.
  validatedBy: ValidatedBy.optional(),
  validatedAt: z.iso.date().optional(), // YYYY-MM-DD
  // Place in its module and level, for introduction and display (unique per module and level);
  // required for techniques and frameworks. Presentation only: changing it does not bump version.
  order: z.number().int().min(1).optional(),
  sources: z.array(z.string()).default([]), // keys of content/SOURCES.md
});

/**
 * A test version (ADR 0012). An item carrying a form is reserved for the start test and the
 * check-ups: training never offers it.
 */
export const Form = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type Form = z.infer<typeof Form>;

const oneBracket = text.regex(
  /^[^[\]]*\[[^[\]]+\][^[\]]*$/,
  "exactly one vague word between brackets",
);

export const Technique = Base.extend({
  kind: z.literal("technique"),
  order: z.number().int().min(1),
  name: text,
  principle: text,
  whenToUse: z.array(text).min(1),
  whenToAvoid: z.array(text).min(1),
  examples: z
    .array(z.strictObject({ register: Register, theirLine: text, answer: text, comment: text }))
    .min(2),
  // A framework id: available once that framework is recognized, whatever the level (ADR 0011).
  requires: text.optional(),
});

export const Framework = Base.extend({
  kind: z.literal("framework"),
  order: z.number().int().min(1),
  name: text,
  steps: z.array(z.strictObject({ key: text, label: text, guidance: text })).min(2),
  useCases: z.array(text).min(1),
  targetSeconds: z.tuple([z.number().positive(), z.number().positive()]),
  example: z.strictObject({ topic: text, parts: z.record(z.string(), text) }),
  counterExample: text,
}).check((ctx) => {
  const { steps, example, targetSeconds } = ctx.value;
  const keys = steps.map((step) => step.key);
  if (new Set(keys).size !== keys.length) {
    ctx.issues.push({
      code: "custom",
      input: keys,
      path: ["steps"],
      message: "Duplicate step key",
    });
  }
  const parts = Object.keys(example.parts);
  if (parts.length !== keys.length || !keys.every((key) => parts.includes(key))) {
    ctx.issues.push({
      code: "custom",
      input: parts,
      path: ["example", "parts"],
      message: `example.parts must have exactly the step keys: ${keys.join(", ")}`,
    });
  }
  if (targetSeconds[0] > targetSeconds[1]) {
    ctx.issues.push({
      code: "custom",
      input: targetSeconds,
      path: ["targetSeconds"],
      message: "targetSeconds must be [min, max]",
    });
  }
});

export const Word = Base.extend({
  kind: z.literal("word"),
  form: text,
  partOfSpeech: text,
  definition: text,
  register: z.enum(["courant", "soutenu", "familier", "professionnel"]),
  nuances: z.array(z.strictObject({ other: text, difference: text })).default([]),
  examples: z.array(text).min(2),
  commonMistakes: z.array(text).default([]),
  theme: text,
  frequency: z.number().nonnegative().optional(), // per million, open lexical database
  // "Mot plus précis" card (F-40): a sentence whose vague word, between brackets, this word replaces.
  vagueSentence: oneBracket.optional(),
});

export type Word = z.infer<typeof Word>;

export const Figure = Base.extend({
  kind: z.literal("figure"),
  name: text,
  family: z.enum([
    "analogie",
    "insistance",
    "attenuation",
    "opposition",
    "substitution",
    "construction",
    "ironie-jeu",
  ]),
  definition: text,
  effect: text,
  oralUse: text,
  classicExamples: z.array(text).min(2),
  conversationExamples: z.array(text).min(2),
  confusions: z.array(z.strictObject({ with: text, difference: text })).default([]),
  overlaps: z.array(text).default([]), // ids of figures whose examples would answer to this one too
});

export type Figure = z.infer<typeof Figure>;

export const Persona = Base.extend({
  kind: z.literal("persona"),
  name: text,
  role: text,
  register: Register,
  setting: Setting,
  hiddenGoal: text,
  style: text,
  aggressiveness: z.number().int().min(1).max(5),
  openingLines: z.array(text).min(2),
});

export const Scenario = Base.extend({
  kind: z.literal("scenario"),
  register: Register,
  setting: Setting,
  context: text,
  theirLine: text,
  suggestedTechniques: z.array(z.string()), // technique ids
  form: Form.optional(),
});

/** A question to speak on (ADR 0011), in the structuration module. */
export const Topic = Base.extend({
  kind: z.literal("topic"),
  question: text,
  theme: text,
  form: Form.optional(),
});

/** A vague sentence to make precise, in a test (ADR 0012). */
export const Sentence = Base.extend({
  kind: z.literal("sentence"),
  form: Form,
  sentence: oneBracket,
  partOfSpeech: text,
  accepted: z.array(text).min(3), // dictionary forms
});

/** A passage whose figure the learner names, in a test (ADR 0012). */
export const Excerpt = Base.extend({
  kind: z.literal("excerpt"),
  form: Form,
  text,
  figure: text, // id of a validated figure
});

/** The short text that presents a level of words or figures on its step page (T6.3d). */
export const Introduction = Base.extend({
  kind: z.literal("introduction"),
  module: z.enum(["vocabulaire", "figures"]),
  text,
});

/** A question answered by touching one option, graded on the device. */
export const LessonQuestion = z
  .strictObject({
    question: text,
    quote: text.optional(),
    options: z.array(text).min(2).max(3),
    answer: z.number().int().min(0), // index of the right option
    explanation: text,
  })
  .check((ctx) => {
    const { options, answer } = ctx.value;
    if (answer < options.length) return;
    ctx.issues.push({
      code: "custom",
      input: answer,
      path: ["answer"],
      message: `no option ${String(answer)}`,
    });
  });
export type LessonQuestion = z.infer<typeof LessonQuestion>;

/** A line to answer in a technique's path (ADR 0022): who says it, when, and in which register. */
export const LessonLine = z.strictObject({ speaker: text, line: text, register: Register });
export type LessonLine = z.infer<typeof LessonLine>;

/** A line the learner picks by its setting in step 4: family, friends, work... */
export const LessonSituation = LessonLine.extend({ situation: text });
export type LessonSituation = z.infer<typeof LessonSituation>;

/** The practice of steps 3 to 5, by the kind of notion the lesson teaches. */
const PRACTICE = {
  figure: ["applyTopics", "freeTopics", "replies"],
  technique: ["applyLines", "situations", "challengeLines"],
} as const;

/** An exchange written « line » Toi : « reply »: how a technique's lesson words its examples. */
export function splitExample(text: string): { line: string; reply: string } | null {
  const [, line, reply] = /^«\s*([^«»]+?)\s*»\s*Toi\s*:\s*«\s*([^«»]+?)\s*»$/.exec(text) ?? [];
  return line === undefined || reply === undefined ? null : { line, reply };
}

/** What teaches a figure, technique or framework before any exercise (ADR 0019, ADR 0022). */
export const Lesson = Base.extend({
  kind: z.literal("lesson"),
  target: text, // id of a figure, technique or framework
  idea: text,
  illustration: z.strictObject({ from: text, to: text, sentence: text }).optional(),
  examples: z.array(z.strictObject({ situation: text, text })).min(3),
  trap: LessonQuestion,
  recognize: z.array(LessonQuestion).min(2),
  // A figure's lesson.
  applyTopics: z.array(text).min(3).optional(), // given topics, step 3
  freeTopics: z.array(text).min(4).optional(), // subjects to choose from, step 4
  replies: z.array(text).min(2).optional(), // lines to answer, step 5
  // A technique's lesson.
  applyLines: z.array(LessonLine).min(3).optional(), // lines to answer, step 3
  situations: z.array(LessonSituation).min(4).optional(), // situations to choose from, step 4
  challengeLines: z.array(LessonLine).min(2).optional(), // lines to answer against the clock, step 5
}).check((ctx) => {
  const kind = ctx.value.target.split(".")[0];
  if (kind !== "figure" && kind !== "technique") return;
  if (kind === "technique") {
    ctx.value.examples.forEach((example, i) => {
      if (splitExample(example.text)) return;
      ctx.issues.push({
        code: "custom",
        input: ctx.value,
        path: ["examples", i, "text"],
        message: "must read « line » Toi : « reply »",
      });
    });
  }
  const other = kind === "figure" ? "technique" : "figure";
  for (const [keys, wanted] of [
    [PRACTICE[kind], true],
    [PRACTICE[other], false],
  ] as const) {
    for (const key of keys) {
      if ((ctx.value[key] !== undefined) === wanted) continue;
      ctx.issues.push({
        code: "custom",
        input: ctx.value,
        path: [key],
        message: wanted ? `required for a ${kind}` : `only for a ${other}`,
      });
    }
  }
});
export type Lesson = z.infer<typeof Lesson>;

export const ContentItem = z
  .discriminatedUnion("kind", [
    Technique,
    Framework,
    Word,
    Figure,
    Persona,
    Scenario,
    Topic,
    Sentence,
    Excerpt,
    Introduction,
    Lesson,
  ])
  .check((ctx) => {
    // A validation trace exists exactly when the item is validated: an item sent back to draft
    // after an audit must not keep a misleading one.
    const validated = ctx.value.status === "validated";
    for (const key of ["validatedBy", "validatedAt"] as const) {
      const present = ctx.value[key] !== undefined;
      if (present === validated) continue;
      ctx.issues.push({
        code: "custom",
        input: ctx.value,
        path: [key],
        message: validated
          ? "required when status is validated"
          : "only allowed when status is validated",
      });
    }
  });
export type ContentItem = z.infer<typeof ContentItem>;

/** A corpus item with its Markdown body (the long explanation under the YAML header). */
export type CorpusEntry = ContentItem & { body: string };
