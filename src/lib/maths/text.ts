/**
 * Words printed on maths sheets, in English and Hindi. Client-safe.
 *
 * HINDI IS NOT REVIEWED YET. The "Hindi" instructions option stays hidden (and the
 * server refuses language "hi") until a Hindi speaker has checked every line below
 * and HINDI_REVIEWED is set to true. Numbers and signs stay as 0–9 and + − × ÷.
 */
import type { Layout, Operation } from "./generate";

export const MATHS_LANGUAGES = ["en", "hi"] as const;
export type MathsLanguage = (typeof MATHS_LANGUAGES)[number];

/** Set to true only after a Hindi speaker has reviewed `hi` below. */
export const HINDI_REVIEWED = false;
export const mathsLanguages = (): MathsLanguage[] => (HINDI_REVIEWED ? ["en", "hi"] : ["en"]);

type Words = {
  name: string;
  date: string;
  answerKey: string;
  answer: string;
  remainderNote: string;
  mixed: string;
  /** Instruction for an operation in a layout ("picture" or the written sums). */
  instruction: Record<Operation, { picture: string; written: string; remainder?: string }>;
};

export const MATHS_WORDS: Record<MathsLanguage, Words> = {
  en: {
    name: "Name:",
    date: "Date:",
    answerKey: "Answer key",
    answer: "Answer:",
    remainderNote: "r = remainder (what is left over)",
    mixed: "Look at each sign (+ − × ÷) carefully, then write the answer.",
    instruction: {
      add: { picture: "Count the pictures and add. Write the answer in the box.", written: "Add the numbers and write the answer." },
      subtract: { picture: "Cross out the pictures you take away. Write how many are left.", written: "Subtract and write the answer." },
      multiply: { picture: "Count the equal groups. Write how many there are in all.", written: "Multiply and write the answer." },
      divide: {
        picture: "Share the pictures equally. Write how many go on each plate.",
        written: "Divide and write the answer.",
        remainder: "Divide. Write the answer and the remainder (r).",
      },
    },
  },
  hi: {
    name: "नाम:",
    date: "तारीख़:",
    answerKey: "उत्तर",
    answer: "उत्तर:",
    remainderNote: "r = शेषफल (जो बच जाए)",
    mixed: "हर चिह्न (+ − × ÷) ध्यान से देखिए, फिर उत्तर लिखिए।",
    instruction: {
      add: { picture: "चित्र गिनिए और जोड़िए। उत्तर डिब्बे में लिखिए।", written: "संख्याएँ जोड़िए और उत्तर लिखिए।" },
      subtract: { picture: "जितने चित्र घटाने हैं, उन्हें काटिए। बचे हुए गिनकर लिखिए।", written: "घटाइए और उत्तर लिखिए।" },
      multiply: { picture: "बराबर समूह गिनिए। कुल कितने हैं, लिखिए।", written: "गुणा कीजिए और उत्तर लिखिए।" },
      divide: {
        picture: "चित्रों को बराबर बाँटिए। हर प्लेट में कितने आए, लिखिए।",
        written: "भाग दीजिए और उत्तर लिखिए।",
        remainder: "भाग दीजिए। भागफल और शेषफल (r) लिखिए।",
      },
    },
  },
};

/** The instruction line for a sheet: one operation, or the "mixed" line. */
export function instructionFor(language: MathsLanguage, ops: Operation[], layout: Layout, hasRemainder: boolean) {
  const w = MATHS_WORDS[language];
  if (new Set(ops).size > 1) return w.mixed;
  const i = w.instruction[ops[0]!];
  if (layout === "picture") return i.picture;
  return hasRemainder && i.remainder ? i.remainder : i.written;
}
