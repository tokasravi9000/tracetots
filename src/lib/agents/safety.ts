/**
 * Output filter for a children's site. Agent text (reports, drafts made from templates and data
 * such as search queries) is checked before it is saved or shown.
 * Deliberately simple and strict: a flagged result is hidden and a person looks at the run.
 */
const BLOCKED: [RegExp, string][] = [
  [/\b(kill(ing|ed)?|murder|blood(y)?|gore|corpse|dead body|suicide|self[- ]harm)\b/i, "violence"],
  [/\b(gun|rifle|pistol|bomb|knife attack|weapon)s?\b/i, "weapons"],
  [/\b(sex(ual|y)?|porn\w*|nude|naked|erotic)\b/i, "adult content"],
  [/\b(cocaine|heroin|meth|marijuana|cannabis|weed|alcohol|beer|vodka|whisky|cigarette|vape)\b/i, "drugs or alcohol"],
  [/\b(fuck\w*|shit\w*|bitch\w*|bastard|crap|damn)\b/i, "bad language"],
  [/\b(demon|devil|zombie|horror|terrif(y|ying)|nightmare)\b/i, "scary content"],
  [/\b(hate|racist|stupid|idiot|dumb)\b/i, "unkind language"],
];

export function checkOutput(text: string): { ok: boolean; reasons: string[] } {
  const reasons = [...new Set(BLOCKED.filter(([re]) => re.test(text)).map(([, why]) => why))];
  return { ok: reasons.length === 0, reasons };
}

/** Placeholder used instead of a child's name in plans and logs. Filled in only when the PDF is built. */
export const CHILD_NAME = "{CHILD_NAME}";

/** Short notice shown wherever automatically drafted content appears. */
export const AUTO_DISCLOSURE = "Drafted automatically from our data and checked by the TraceTots team.";
