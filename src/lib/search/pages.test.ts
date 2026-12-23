import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPageIndex, matchPages, normalize } from "./pages";

const taxonomy = {
  categories: [
    { slug: "drawing", name: "Drawing & colouring", description: "Colouring pages, colour by number and shapes." },
    { slug: "tracing", name: "Letter tracing", description: "Letters with start dots and arrows." },
    { slug: "skills", name: "Fine motor skills", description: "Cutting, cut and paste." },
  ],
  sections: [
    { slug: "colouring-pages", name: "Colouring pages", language: "en", categorySlug: "drawing" },
    { slug: "capital-letters", name: "Capital letters", language: "en", categorySlug: "tracing" },
    { slug: "cutting", name: "Scissor cutting skills", language: "en", categorySlug: "skills" },
    { slug: "hindi-swar", name: "Swar tracing", language: "hi", categorySlug: "tracing" },
    { slug: "christmas-tracing", name: "Christmas tracing", language: "en", categorySlug: "tracing" },
  ],
};
const index = buildPageIndex(taxonomy, { hindi: false });
const hrefs = (q: string) => matchPages(q, index).map((p) => p.href);

test("normalize treats colour and color the same", () => {
  assert.equal(normalize("Coloring Pages!"), normalize("colouring pages"));
});

test("words match from their start, in any order", () => {
  assert.equal(hrefs("colouring pages")[0], "/worksheets/drawing/colouring-pages");
  assert.equal(hrefs("coloring")[0], "/worksheets/drawing/colouring-pages");
  assert.equal(hrefs("col pag")[0], "/worksheets/drawing/colouring-pages");
  assert.ok(hrefs("capital")[0] === "/worksheets/tracing/capital-letters");
  assert.deepEqual(hrefs("zebra crossing"), []);
  assert.deepEqual(hrefs("a"), [], "one letter is too short for page suggestions");
});

test("festival searches find festival pages", () => {
  assert.equal(hrefs("christmas")[0], "/festivals/christmas");
  assert.ok(hrefs("santa").includes("/festivals/christmas"));
  assert.equal(hrefs("christmas colouring")[0], "/festivals/christmas/coloring-pages");
  assert.equal(hrefs("free christmas worksheets for kids")[0], "/festivals/christmas");
});

test("skills, makers and maths point to their own pages", () => {
  assert.ok(hrefs("cutting").includes("/skills/cutting"));
  assert.ok(hrefs("name tracing").includes("/make/name-tracing"));
  assert.ok(hrefs("addition").includes("/maths/addition-worksheets"));
  assert.ok(hrefs("nursery").includes("/age/3-4"));
});

test("Hindi sections only in India; festival sections are not listed twice", () => {
  assert.ok(!index.some((p) => p.href.includes("hindi")));
  assert.ok(buildPageIndex(taxonomy, { hindi: true }).some((p) => p.href === "/hindi"));
  assert.ok(!index.some((p) => p.href.endsWith("/christmas-tracing")));
});
