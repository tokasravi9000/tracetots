/**
 * Search keywords to track once Insights is built (free sources only: Google Search
 * Console and our own site search). Grouped by feature so reports can show which
 * pages should rank for them.
 */
export const TRACKED_KEYWORDS: Record<string, { keyword: string; page: string }[]> = {
  "how-to-draw": [
    { keyword: "how to draw a bird for kids", page: "/how-to-draw/bird" },
    { keyword: "easy drawing for kids step by step", page: "/how-to-draw" },
    { keyword: "drawing worksheets for kindergarten", page: "/how-to-draw" },
    { keyword: "how to draw a cat for kids", page: "/how-to-draw/cat" },
    { keyword: "how to draw a teddy bear easy", page: "/how-to-draw/teddy-bear" },
    { keyword: "step by step drawing printable", page: "/how-to-draw" },
    { keyword: "चिड़िया कैसे बनाएं", page: "/how-to-draw/bird" },
  ],
  "fine-motor": [
    { keyword: "scissor cutting practice worksheets", page: "/skills/scissor-cutting" },
    { keyword: "cut and paste worksheets for kindergarten", page: "/skills/cut-and-paste" },
    { keyword: "fine motor skills worksheets", page: "/skills/fine-motor" },
    { keyword: "playdough mats printable", page: "/skills/playdough-mats" },
    { keyword: "dot marker printables", page: "/skills/dot-marker" },
  ],
};
