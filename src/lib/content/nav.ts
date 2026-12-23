/** Site navigation, shared by the header, mobile menu and footer. */
/** Items with `indiaOnly` (Hindi) are shown to visitors in India only. */
export const MAIN_NAV = [
  { href: "/worksheets", label: "Worksheets" },
  { href: "/hindi", label: "Hindi", indiaOnly: true },
  { href: "/workbooks", label: "Workbooks" },
  { href: "/make/name-tracing", label: "Name sheet" },
  { href: "/make/counting", label: "Counting sheet" },
  { href: "/make/maths", label: "Maths sheet" },
  { href: "/make/blank-paper", label: "Handwriting paper" },
  { href: "/new", label: "New" },
  { href: "/parents", label: "Parent Corner" },
  { href: "/pricing", label: "Pricing" },
] as const;

/** "Browse" column of the desktop Worksheets menu. */
export const BROWSE_NAV = [
  { href: "/worksheets", label: "All worksheets", sub: "Search and filter every sheet" },
  { href: "/new", label: "New sheets", sub: "The latest sheets" },
  { href: "/hindi", label: "Hindi worksheets", sub: "हिंदी letters, matras and words", indiaOnly: true },
  { href: "/workbooks", label: "Workbooks", sub: "Ready-made printable books" },
  // Also in the bar from 1280 px when no festival is on; below that, and during festivals, only here.
  { href: "/parents", label: "Parent Corner", sub: "Ideas for learning at home" },
] as const;

/** Desktop "Make a sheet" menu. */
export const MAKE_NAV = [
  { href: "/make/name-tracing", label: "Name tracing sheet", sub: "Type a name, print a tracing sheet" },
  { href: "/make/counting", label: "Counting sheet", sub: "Choose the numbers and pictures" },
  { href: "/make/maths", label: "Maths sheet", sub: "Add, subtract, times tables, divide, with answers" },
  { href: "/make/blank-paper", label: "Blank handwriting paper", sub: "Lined paper in any size, free" },
] as const;

export const AGE_NAV = [
  { href: "/age/3-4", label: "Age 3–4", sub: "Nursery · Preschool" },
  { href: "/age/4-5", label: "Age 4–5", sub: "LKG · Pre-K · Reception" },
  { href: "/age/5-6", label: "Age 5–6", sub: "UKG · Kindergarten · Year 1" },
] as const;

export const ACTIVITY_NAV = [
  { href: "/worksheets/drawing", label: "Drawing & colouring" },
  { href: "/worksheets/tracing", label: "Letter tracing" },
  { href: "/worksheets/counting", label: "Counting & maths" },
  { href: "/worksheets/puzzles", label: "Puzzles & mazes" },
  { href: "/skills/fine-motor", label: "Fine motor skills" },
  { href: "/how-to-draw", label: "How to Draw" },
] as const;

export const FOOTER_NAV = [
  {
    title: "Worksheets",
    links: [
      { href: "/worksheets", label: "All worksheets" },
      ...ACTIVITY_NAV,
      { href: "/festivals", label: "Festival worksheets" },
      { href: "/hindi", label: "Hindi worksheets", indiaOnly: true },
      { href: "/workbooks", label: "Workbooks" },
      { href: "/new", label: "New sheets" },
    ],
  },
  { title: "By age", links: AGE_NAV.map(({ href, label }) => ({ href, label })) },
  {
    title: "Make a sheet",
    links: [
      { href: "/make/name-tracing", label: "Name tracing sheet" },
      { href: "/make/counting", label: "Counting sheet" },
      { href: "/make/maths", label: "Maths sheet" },
      { href: "/make/blank-paper", label: "Handwriting paper" },
    ],
  },
  {
    title: "TraceTots",
    links: [
      { href: "/parents", label: "Parent Corner" },
      { href: "/about", label: "About us" },
      { href: "/pricing", label: "Plans and prices" },
      { href: "/packs", label: "Packs" },
      { href: "/school", label: "For schools" },
      { href: "/supplies", label: "Helpful supplies" },
      { href: "/faq", label: "Questions" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: "/cookies", label: "Cookies" },
    ],
  },
];
