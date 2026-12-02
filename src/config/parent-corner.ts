/** Parent Corner topics. Add one here and it appears in the hub, the editor and the sitemap. */
export const ARTICLE_TOPICS = [
  { key: "tips", name: "Tips for parents", intro: "Small, practical ideas for learning at home." },
  { key: "writing", name: "Learning to write", intro: "Pencil grip, tracing, letters and first words." },
  { key: "fine-motor", name: "Fine motor skills", intro: "Cutting, colouring, playdough and strong little hands." },
  { key: "maths", name: "Early maths", intro: "Counting, numbers, shapes and patterns." },
  { key: "hindi", name: "Hindi at home", intro: "Swar, vyanjan and first Hindi words." },
  { key: "school", name: "Getting ready for school", intro: "Nursery, LKG, UKG and the first school year." },
  { key: "seasonal", name: "Seasonal activities", intro: "Festivals, holidays and activities for the time of year." },
] as const;

export type ArticleTopic = (typeof ARTICLE_TOPICS)[number]["key"];
export const TOPIC_KEYS = ARTICLE_TOPICS.map((t) => t.key) as [ArticleTopic, ...ArticleTopic[]];
export const topicName = (key: string) => ARTICLE_TOPICS.find((t) => t.key === key)?.name ?? "Parent Corner";

export const PARENT_CORNER = {
  name: "Parent Corner",
  path: "/parents",
  intro: "Simple, practical ideas for helping your 3 to 6 year old learn at home, with free printable worksheets to go with them.",
} as const;
