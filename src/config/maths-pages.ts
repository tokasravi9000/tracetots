/**
 * Maths landing pages (/maths, /maths/<topic>, /maths/<topic>/<class>): titles,
 * descriptions and the text for parents. Each page gets its own hand-written intro;
 * the level list and tips are added by mathsPageText().
 */
import { GRADES, LEVEL_INFO, OPERATION_INFO, type Grade, type Level, type Operation } from "@/lib/maths/generate";

export type MathsTopic = {
  slug: string;
  op: Operation;
  /** Levels this page is about (samples and "on these sheets"). */
  levels: Level[];
  h1: string;
  title: string;
  description: string;
  intro: string;
  /** Class pages under this topic (/maths/<slug>/<class>). */
  grades: Grade[];
  /** Sample sheets: [level, seed, word problems?, tables?]. */
  samples: [Level, number, boolean?, number[]?][];
};

const ALL: Grade[] = GRADES.map((g) => g.slug);

export const MATHS_TOPICS: MathsTopic[] = [
  {
    slug: "addition-worksheets",
    op: "add",
    levels: [1, 2, 3, 4, 5, 6],
    h1: "Addition worksheets",
    title: "Addition worksheets PDF free – Nursery to Class 5, with answers",
    description: "Free printable addition worksheets from Nursery to Class 5: picture sums, sums to 10 and 20, carrying, and 4- and 5-digit addition. Every sheet has an answer key.",
    intro:
      "Free printable addition worksheets for every stage, from picture sums for Nursery and LKG to five-digit column addition for Class 5. There are six levels: pictures up to 5, sums to 10, sums to 20, two-digit sums without carrying, carrying with two and three digits, and large numbers including three numbers at once. Choose your child's class below, or make your own sheet with word problems.",
    grades: ALL,
    samples: [[1, 11], [3, 12], [5, 13, true]],
  },
  {
    slug: "subtraction-worksheets",
    op: "subtract",
    levels: [1, 2, 3, 4, 5, 6],
    h1: "Subtraction worksheets",
    title: "Subtraction worksheets PDF free – Nursery to Class 5, with answers",
    description: "Free printable subtraction worksheets: picture take-away for Nursery, facts within 10 and 20, borrowing, and 4- and 5-digit subtraction. Answer key included.",
    intro:
      "Printable subtraction worksheets from Nursery to Class 5. Little ones cross out pictures to take away; older children work through facts within 10 and 20, two-digit sums without borrowing, then borrowing with two and three digits, and finally four- and five-digit subtraction that borrows across zeros. No answer is ever negative, so every sheet is fair for the level.",
    grades: ALL,
    samples: [[1, 21], [4, 22], [6, 23]],
  },
  {
    slug: "multiplication-worksheets",
    op: "multiply",
    levels: [1, 2, 3, 4, 5, 6],
    h1: "Multiplication worksheets",
    title: "Multiplication worksheets PDF free – Class 1 to Class 5",
    description: "Free multiplication worksheets: equal groups with pictures, times tables 2 to 10, 2-digit × 1-digit up to 3-digit × 2-digit. Printable PDF with answer key.",
    intro:
      "Multiplication worksheets for Class 1 to Class 5. They start with equal groups in pictures, move through the tables of 2, 5 and 10 and then all tables to 10, and finish with longer sums: two-digit × one-digit, three-digit × one-digit, two-digit × two-digit and three-digit × two-digit. Make as many different sheets as you like for extra practice.",
    grades: ["class-1", "class-2", "class-3", "class-4", "class-5"],
    samples: [[1, 31], [3, 32], [5, 33]],
  },
  {
    slug: "division-worksheets",
    op: "divide",
    levels: [1, 2, 3, 4, 5, 6],
    h1: "Division worksheets",
    title: "Division worksheets PDF free – Class 2 to Class 5, with remainders",
    description: "Free division worksheets: equal sharing with pictures, division facts, 2-digit ÷ 1-digit with remainders and long division. Answer key shows quotient and remainder.",
    intro:
      "Division worksheets for Class 2 to Class 5: equal sharing with pictures, division facts from the tables, two-digit ÷ one-digit sums with and without remainders, and long division with three- and four-digit numbers. The answer key shows every quotient and remainder, and no sheet ever divides by zero, so you can check your child's work in a minute.",
    grades: ["class-2", "class-3", "class-4", "class-5"],
    samples: [[1, 41], [4, 42], [5, 43]],
  },
  {
    slug: "subtraction-with-borrowing-worksheets",
    op: "subtract",
    levels: [5, 6],
    h1: "Subtraction with borrowing worksheets",
    title: "Subtraction with borrowing worksheets – 2, 3, 4 and 5 digits",
    description: "Printable subtraction with borrowing (regrouping) worksheets for Class 2 to 5, including borrowing across zeros like 5003 − 1278. Free PDF with answer key.",
    intro:
      "Borrowing, also called regrouping, is where many children get stuck, so these sheets give focused practice: every question needs at least one borrow. Class 2 and 3 children start with two- and three-digit sums like 52 − 27 and 604 − 278. Class 4 and 5 move on to four- and five-digit numbers, including the tricky sums that borrow across zeros, such as 5003 − 1278.",
    grades: [],
    samples: [[5, 51], [6, 52], [5, 53, true]],
  },
  {
    slug: "multiplication-tables-worksheets",
    op: "multiply",
    levels: [2, 3],
    h1: "Multiplication tables worksheets",
    title: "Multiplication tables worksheets – tables 2 to 10, free PDF",
    description: "Times tables practice sheets for Class 2 and 3: tables of 2, 5 and 10, then any tables from 2 to 10 in mixed order. Pick your own tables. Answer key included.",
    intro:
      "Times tables practice sheets for Class 2 and Class 3. Start with the tables of 2, 5 and 10, then practise any tables from 2 to 10 in mixed order, so your child has to think about each fact rather than recite the whole table. In the sheet maker you can choose exactly which tables go on a sheet, for example only 6, 7 and 8, the ones most children find hardest.",
    grades: [],
    samples: [[2, 61], [3, 62], [3, 63, false, [6, 7, 8]]],
  },
];

/** Hand-written intro for each operation and class. */
export const GRADE_INTROS: Partial<Record<Operation, Partial<Record<Grade, string>>>> = {
  add: {
    nursery:
      "In Nursery, addition means putting two small groups together and counting them all. These picture sheets show two groups of apples, stars or animals with no more than five things in all, so your child can touch and count every picture. Short, cheerful practice like this builds number sense long before written sums.",
    lkg: "LKG children move from counting pictures to their first written sums. These sheets start with picture addition up to 5, then simple number sums up to 10, like 4 + 3. Big, clear numbers and plenty of space make them easy for small hands to write in, and a few minutes a day is enough.",
    ukg: "In UKG, children practise sums up to 10 until they know them well, then begin adding up to 20. These sheets mix quick facts with a few harder sums like 8 + 7, so your child builds speed and confidence before Class 1. Saying each sum aloud helps the facts stick.",
    "class-1":
      "Class 1 addition covers sums up to 20 and the first two-digit sums. The sheets begin with facts like 9 + 7, then move to 2-digit + 1-digit and 2-digit + 2-digit sums without carrying, such as 34 + 25, which help children understand tens and ones before carrying arrives in Class 2.",
    "class-2":
      "In Class 2, children learn to carry. These sheets start with two-digit sums without carrying, then move to sums like 47 + 38, where the ones add up to more than ten. The column layout keeps tens and ones lined up, so the carried 1 has a clear place to go.",
    "class-3":
      "Class 3 addition uses two- and three-digit numbers with carrying, often more than once, like 586 + 247. Turn on word problems to add short stories about rupees, mangoes and laddoos, which help your child decide when to add in real life and not just how.",
    "class-4":
      "In Class 4, numbers grow to four and five digits. These sheets give practice in adding large numbers in columns and in adding three numbers at once, carrying across several places. They work well as quick revision before a class test or after a school holiday.",
    "class-5":
      "Class 5 addition works with five-digit numbers and three numbers at a time, the kind of sums found in money and measurement problems. Neat column work matters here: each digit in its place and each carry written small above the next column, so mistakes are easy to spot.",
  },
  subtract: {
    nursery:
      "In Nursery, subtraction simply means taking away. These picture sheets show up to five pictures; your child crosses out the ones taken away and counts what is left. It is a gentle first step that uses the counting skills they already have, with no tricky numbers.",
    lkg: "LKG subtraction starts with pictures within 5 and moves to simple number sums within 10, like 8 − 3. Children can still use fingers or counters while they learn what the minus sign means, and the answers are never below zero.",
    ukg: "UKG children practise taking away within 10 and then within 20, such as 15 − 6. Short, regular sheets help them remember the facts and see that subtraction undoes addition, which makes both easier in Class 1.",
    "class-1":
      "Class 1 subtraction covers facts within 20 and two-digit sums without borrowing, like 58 − 23. Working with tens and ones in columns now prepares your child for borrowing, which most schools teach in Class 2.",
    "class-2":
      "In Class 2, children meet borrowing. These sheets begin with two-digit subtraction without borrowing and then move to sums like 52 − 27, where the top ones digit is smaller. The column layout makes each borrow easy to show and to check.",
    "class-3":
      "Class 3 subtraction uses two- and three-digit numbers with borrowing, such as 604 − 278. Word problems about spending rupees at the market show why subtraction matters outside the classroom and give your child practice in reading carefully.",
    "class-4":
      "In Class 4, children subtract four-digit numbers, including the tricky ones that borrow across zeros, like 5003 − 1278. These sheets give steady practice on exactly those sums, which are the ones most often marked wrong in tests.",
    "class-5":
      "Class 5 subtraction works with five-digit numbers and borrowing across several zeros. Children who check each answer by adding it back to the smaller number catch most of their own mistakes, a habit worth building now.",
  },
  multiply: {
    "class-1":
      "In Class 1, multiplication starts as equal groups. These picture sheets show circles with the same number of things in each, and children write the repeated addition, like 3 + 3 + 3. This is the idea behind every times table they will learn next year.",
    "class-2":
      "Class 2 children learn their first times tables. These sheets cover the tables of 2, 5 and 10, then all tables from 2 to 10 in mixed order, so your child can practise until the facts come quickly without counting on fingers.",
    "class-3":
      "In Class 3, children use tables 2 to 10 and multiply a two-digit number by a one-digit number, like 47 × 6. In the sheet maker you can pick the tables your child finds hardest and print a sheet of only those.",
    "class-4":
      "Class 4 multiplication covers three-digit × one-digit and two-digit × two-digit sums, such as 36 × 24. The stacked layout leaves a line for each partial product and a line for the total, just as most textbooks show it.",
    "class-5":
      "In Class 5, children multiply three-digit numbers by two-digit numbers, like 245 × 36. These sheets leave room for all the working so each step can be checked, and the answer key gives the final product.",
  },
  divide: {
    "class-2":
      "In Class 2, division starts with fair sharing. These picture sheets show a group of pictures and some plates; your child shares them equally and writes how many go on each plate. Sharing real laddoos or biscuits is a lovely way to explain it at home.",
    "class-3":
      "Class 3 division covers facts from the tables and two-digit ÷ one-digit sums, first with no remainder and then with one, like 38 ÷ 5 = 7 r 3. Knowing the tables well makes these much easier, so mix in some table practice too.",
    "class-4":
      "In Class 4, children learn long division: three-digit numbers divided by a one-digit number, laid out with the bracket and room under each step. These sheets follow that layout, and the answer key gives the quotient and remainder.",
    "class-5":
      "Class 5 division covers four-digit ÷ one-digit and three-digit ÷ two-digit long division. The answer key gives each quotient and remainder so you can check a full sheet quickly and spot which step needs more practice.",
  },
};

const TIPS: Record<Operation, string> = {
  add: "Keep a few counters, buttons or beans nearby so your child can check an answer with real objects. For column sums, start with the ones. When the sheet is done, check it together with the answer key and praise the working, not only the answers.",
  subtract:
    "Start with real objects and take some away before writing. For column sums, start from the ones and borrow from the next column when the top digit is smaller. Check together with the answer key; a wrong answer is a good chance to talk through one step.",
  multiply:
    "Say the table aloud together before starting, and let your child skip count on their fingers. For longer sums, write the working neatly in columns. Check with the answer key and note which tables need more practice.",
  divide:
    "Division is sharing, so let your child share real objects into equal groups first. Any answer can be checked by multiplying back. For long division, use the same steps each time: divide, multiply, subtract, bring down.",
};

const CLOSING = "Preview any sheet for free; download the PDF with its answer key with a free account.";

export const AGES: Record<Grade, [number, number]> = {
  nursery: [3, 4],
  lkg: [4, 5],
  ukg: [5, 6],
  "class-1": [6, 7],
  "class-2": [7, 8],
  "class-3": [8, 9],
  "class-4": [9, 10],
  "class-5": [10, 11],
};

export const gradeName = (g: Grade) => GRADES.find((x) => x.slug === g)!.name;
/** Levels of an operation that are meant for a class. */
export const levelsForGrade = (op: Operation, grade: Grade) =>
  ([1, 2, 3, 4, 5, 6] as Level[]).filter((l) => LEVEL_INFO[op][l].grades.includes(grade));

const levelSentence = (op: Operation, levels: Level[]) =>
  `On these sheets: ${levels.map((l) => `level ${l}, ${LEVEL_INFO[op][l].label.toLowerCase()}`).join("; ")}.`;

/** How much to do at once, by class: [questions, minutes]. */
const ROUTINE: Record<Grade, [number, number]> = {
  nursery: [10, 5],
  lkg: [10, 5],
  ukg: [10, 10],
  "class-1": [20, 10],
  "class-2": [20, 15],
  "class-3": [20, 15],
  "class-4": [30, 20],
  "class-5": [30, 20],
};

const routineSentence = (grade: Grade) => {
  const [n, mins] = ROUTINE[grade];
  const [a, b] = AGES[grade];
  return `Most ${gradeName(grade)} children are ${a} to ${b} years old. For them, a sheet of ${n} questions, about ${mins} minutes, a few times a week works better than one long session. When a sheet is easy three times in a row, move up a level.`;
};

/** Paragraphs of text for a page: intro, what's on the sheets (and, on class pages, how often), tips, closing line. */
export function mathsPageText(topic: MathsTopic, grade?: Grade): string[] {
  const intro = grade ? GRADE_INTROS[topic.op]?.[grade] : topic.intro;
  const levels = grade ? levelsForGrade(topic.op, grade) : topic.levels;
  const what = levelSentence(topic.op, levels);
  return [intro ?? "", grade ? `${what} ${routineSentence(grade)}` : what, TIPS[topic.op], CLOSING];
}

export const findTopic = (slug: string) => MATHS_TOPICS.find((t) => t.slug === slug);

/** Title and description of a class page, e.g. "Addition worksheets for Class 1". */
export function gradePageMeta(topic: MathsTopic, grade: Grade) {
  const name = gradeName(grade);
  const [a, b] = AGES[grade];
  const op = OPERATION_INFO[topic.op].name;
  const levels = levelsForGrade(topic.op, grade).map((l) => LEVEL_INFO[topic.op][l].label.toLowerCase());
  // Drop the easiest levels until the description fits in a search result.
  const describe = (ls: string[]) => `Free ${op.toLowerCase()} worksheets for ${name} (age ${a}–${b}): ${ls.join("; ")}. A new sheet every time, with answer key.`;
  let shown = levels;
  while (shown.length > 1 && describe(shown).length > 160) shown = shown.slice(1);
  return {
    h1: `${op} worksheets for ${name}`,
    title: `${op} worksheets for ${name} – free PDF with answers`,
    description: describe(shown),
  };
}


/** The /maths index page. */
export const MATHS_INDEX = {
  h1: "Maths worksheets",
  title: "Maths worksheets PDF free – Nursery to Class 5, with answer keys",
  description:
    "Free printable maths worksheets for Nursery to Class 5: addition, subtraction, times tables and division, with word problems and an answer key on every sheet.",
  paragraphs: [
    "Free printable maths worksheets for children from Nursery to Class 5. Pick a topic or your child's class, look at the sample sheets, then make as many new sheets as you need: every one has different sums and its own answer key on the second page.",
    "The sheets follow the order most schools teach in. Nursery and LKG count and add with pictures. UKG and Class 1 learn facts within 10 and 20. Class 2 meets carrying and borrowing, Class 3 the times tables and simple division, and Class 4 and 5 work with large numbers and long division.",
    "Word problems use everyday Indian settings, like sharing laddoos or paying in rupees. Sums can be set out across the page or in columns, and there is a name and date line at the top.",
    CLOSING,
  ],
};

/** The three sample sheets of a class page: the class's levels in turn, each with its own seed. */
export function gradeSamples(topic: MathsTopic, grade: Grade): { level: Level; seed: number; words: boolean }[] {
  const levels = levelsForGrade(topic.op, grade);
  const g = GRADES.findIndex((x) => x.slug === grade);
  const t = MATHS_TOPICS.indexOf(topic);
  return [0, 1, 2].map((i) => {
    const level = levels[i % levels.length]!;
    return { level, seed: 100 * (t + 1) + 10 * g + i + 1, words: i === 2 && level > 1 };
  });
}

/** Classes a topic's levels are meant for, and their age range (for the LearningResource data). */
export function topicAudience(topic: MathsTopic) {
  const grades = GRADES.map((g) => g.slug).filter((g) => topic.levels.some((l) => LEVEL_INFO[topic.op][l].grades.includes(g)));
  return { grades, ages: [AGES[grades[0]!][0], AGES[grades.at(-1)!][1]] as [number, number] };
}
