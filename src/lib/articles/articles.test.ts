import { test } from "node:test";
import assert from "node:assert/strict";
import { articleParts, embedRefs, readMinutes, sanitizeArticleHtml, slugify } from "./content";
import { checkKeywords, parseKeywords, seoDescriptionFor, seoTitleFor } from "./seo";
import { ARTICLE_TOPICS, TOPIC_KEYS } from "@/config/parent-corner";

test("pasted HTML is cleaned: no scripts, iframes, styles, handlers or javascript: links", () => {
  const html = sanitizeArticleHtml(
    '<p style="color:red" onclick="x()">Hi</p><script>alert(1)</script><iframe src="https://x.test"></iframe><img src="x.png" onerror="alert(1)"><img src="data:image/png;base64,AAAA"><p><a href="javascript:alert(1)">bad</a> <a href="https://example.com">ok</a> <a href="/worksheets">own</a></p>',
  );
  assert.ok(!/<script|<iframe|onerror|onclick|style=|javascript:|data:image/i.test(html), html);
  assert.match(html, /<a href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer nofollow">ok<\/a>/);
  assert.match(html, /<a href="\/worksheets">own<\/a>/);
});

test("h1 becomes h2 (the title is the only h1); empty paragraphs are dropped", () => {
  assert.equal(sanitizeArticleHtml("<h1>Big</h1><p>&nbsp;</p><h6>x</h6>"), "<h2>Big</h2><h4>x</h4>");
});

test("card paragraphs become embeds, in order; inline mentions stay text", () => {
  const html = "<p>Intro</p><p>[[worksheet:letter-a-tracing]]</p><p>Middle [[pack:x]] inline</p><p>&nbsp;[[workbook:scissor-skills]]&nbsp;</p>";
  assert.deepEqual(
    articleParts(html).map((p) => (p.type === "embed" ? `${p.kind}:${p.slug}` : "html")),
    ["html", "worksheet:letter-a-tracing", "html", "workbook:scissor-skills"],
  );
  assert.deepEqual(embedRefs(html), [
    { kind: "worksheet", slug: "letter-a-tracing" },
    { kind: "workbook", slug: "scissor-skills" },
  ]);
});

test("reading time, slugs and topics", () => {
  assert.equal(readMinutes(`<p>${"word ".repeat(50)}</p>`), 1);
  assert.equal(readMinutes(`<p>${"word ".repeat(1000)}</p>`), 5);
  assert.equal(slugify("How to Hold a Pencil? (Ages 3–4)"), "how-to-hold-a-pencil-ages-34");
  assert.equal(new Set(TOPIC_KEYS).size, ARTICLE_TOPICS.length);
});

test("SEO: defaults, keyword list and keyword checks", () => {
  const a = { title: "How to hold a pencil", seoTitle: "", excerpt: "Easy pencil grip tips.", seoDescription: null, slug: "pencil-grip-tips", body: "<p>A good pencil grip helps.</p><h2>Pencil grip games</h2><p>More pencil grip ideas.</p>" };
  assert.equal(seoTitleFor(a), "How to hold a pencil – Parent Corner · TraceTots");
  assert.equal(seoDescriptionFor(a), "Easy pencil grip tips.");
  assert.deepEqual(parseKeywords(" pencil grip, Pencil  Grip ,, tracing "), ["pencil grip", "tracing"]);
  const [grip, tracing] = checkKeywords(a, ["pencil grip", "tracing"]);
  assert.deepEqual({ ...grip }, { keyword: "pencil grip", title: false, description: true, slug: true, intro: true, heading: true, count: 3 });
  assert.equal(tracing!.count, 0);
});
