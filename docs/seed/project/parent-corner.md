---
title: Parent Corner (articles)
order: 22
---
Articles for parents at **/parents**, written in **Admin → Parent Corner**. No comments, no trackers, and nothing about readers is stored.

## Writing an article
1. Admin → Parent Corner → **New article**. The editor starts with a simple outline.
2. Fill in **Title**, **Topic**, **Summary** (shown under the title and on cards, max 200 characters) and, optionally, a **cover image** with a short description (alt text, required to publish).
3. Write in the **TinyMCE editor** (works like a word processor):
   - **Paragraph ▾** menu: Heading 2 for sections, Heading 3 inside them.
   - Bold, italic, strikethrough, bullet and numbered lists, **quote** (shows as a blue tip box), links, tables, find and replace, and a source-code view.
   - **Images**: the image button (Upload tab), drag and drop, or paste. Images are uploaded to our storage (PNG, JPG or WebP, max 5 MB) and never stored inside the text.
   - **Insert a card at the cursor** (above the editor) adds a worksheet, pack, workbook or How to Draw card as a line like `[[worksheet:trace-the-letter-a]]`. Keep it on its own line. Cards for items that are missing or not published don't show; saving lists them as warnings.
4. Fill in **Search (SEO)** (below).
5. **Save draft** (only admins can see it), **Publish** (live now) or set a **publish date** in the future and **Schedule**. **Unpublish** takes it back to draft.
6. The byline defaults to "TraceTots team". Use an adult author's name only, never a child's.

## Search (SEO)
- **SEO title** (optional): the page title in Google, used exactly as typed. Empty = "Title – Parent Corner · TraceTots". Counter: aim for 30–60 characters.
- **Meta description** (optional): the text under the title in Google. Empty = the Summary. Aim for 70–160 characters.
- **Focus keywords**: comma-separated, up to 8. The table shows ✓/✗ for each keyword in the title, description, link name, first paragraph and a heading, and how many times it appears. Keywords also go into the article's structured data (`keywords`); there is **no** `<meta name="keywords">` tag, because Google ignores it and Bing treats it as spam.
- **Google preview** shows how the result will look as you type.

## The editor (TinyMCE)
- Self-hosted TinyMCE 7 (`tinymce`, `@tinymce/tinymce-react`), free under GPL (`licenseKey="gpl"`). Nothing is loaded from Tiny's cloud: no API key, no third-party requests.
- `npm install` copies it into `public/tinymce` (`scripts/copy-tinymce.mjs`, run by `postinstall`; the folder is in `.gitignore`). On a server, run `npm install` (or `node scripts/copy-tinymce.mjs`) after deploying.
- `/tinymce/…` is skipped by `proxy.ts`.

## What's safe
The HTML is cleaned with `sanitize-html` when it is saved **and** when it is shown: scripts, iframes, forms, styles, colours, fonts, event handlers, `data:` images and `javascript:` links are removed. h1 becomes h2 (the title is the only h1). Links to other sites open in a new tab with `nofollow`.

## Where articles show
- `/parents`: newest first, the newest one large; topic chips once there are 2+ topics.
- `/parents/topic/<topic>`: one topic. Topics live in `src/config/parent-corner.ts`.
- `/parents/<link-name>`: the article, with "Keep reading" (same topic first).
- Home page "From Parent Corner" row (latest 3, hidden when there are none), header link, phone menu and footer.
- Sitemap: live articles and topics that have articles.
- **Hindi articles** (Language: Hindi) are listed for visitors in India only, like Hindi worksheets; direct links work everywhere. See [[regions-pricing]].
- Titles and summaries switch to American spelling for US visitors; the article text is shown as written.

## For Google
Each article has a title and description, a canonical link, share data (`og:type article`, cover image) and Article + BreadcrumbList structured data. Drafts and scheduled articles show "not found" with `noindex`.

## Code
- Table `Article` (status DRAFT / PUBLISHED; live when published and `publishedAt` ≤ now; `body` is cleaned HTML; `seoTitle`, `seoDescription`, `focusKeywords`).
- `src/lib/articles/`: `content.ts` (cleaning, card parts, reading time), `seo.ts` (SEO title/description defaults, keyword checks), `queries.ts` (cached with tag `articles`), `actions.ts` (save, delete, image upload).
- Images: storage key `articles/<random>.<ext>`, served publicly by `/api/articles/images/<name>`.
- Components: `src/components/articles/` (cards, body with embeds, editor). Tests: `src/lib/articles/articles.test.ts`.
