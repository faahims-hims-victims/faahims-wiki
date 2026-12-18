# faahims.wiki

A sourced reference work on the **Human Intervention Motivation Study (HIMS)**, the
Federal Aviation Administration program that governs identification, treatment,
monitoring and return-to-duty for aviation professionals with substance use disorders.

**Live site: [faahims.wiki](https://faahims.wiki/)**

The site is a single static article backed by a searchable archive of the primary
sources it cites. No trackers, no analytics, no third-party requests, no build step.

---

## What is here

| | |
|---|---|
| `index.html` | The article. 172 cited references, full-text search, table of contents. |
| `documents.html` | Index to the document archive, grouped by provenance. |
| `search-guide.html` | How to use the document search, with worked examples. |
| `viewer.html`, `js/viewer.mjs` | The document viewer. Opens an archive PDF at a given page with the search words highlighted, the same way in every current browser. |
| `vendor/pdfjs/` | Mozilla PDF.js 6.5.438 (Apache-2.0), unmodified, served from this site. Used only by the viewer. |
| `docs/paf/` | 93 primary source documents, 1,567 pages. |
| `docs/paf/titles.json` | File name, title and page count of each archive PDF. The viewer opens only files listed here. |
| `search-index.json` | Page-level full-text index of every document, built from the PDFs. Words printed inside pictures (charts, diagrams, slide titles) are kept beside each page's text and searched with it. |
| `sitemap-index.xml` | Sitemap index; children are `sitemap.xml` and `sitemap-documents.xml`. |
| `llms.txt` | Structured summary for language models, per the llms.txt convention. |
| `robots.txt` | Open to all crawlers, including AI and archival agents. |

## The document archive

Ninety-three documents, every page searchable from the article itself. The archive draws on
four sources:

- **The FAA's Other Transaction Agreement with the Air Line Pilots Association**
  (693KA9-20-H-00004, 22 September 2020, $530,632.07) — the agreement in force during
  the congressionally mandated National Academies study. Its scanned pages were put
  through optical character recognition, so the statement of work is searchable.
- **The National Academies public access file** for project DBASSE-BBCSS-22-01,
  released by the Public Access Records Office in August 2026, with an updated
  transmission dated 14 October 2026.
- **The FAA Guide for Aviation Medical Examiners** — the certification and monitoring
  instruments HIMS AMEs work from, including four successive versions of the Step Down
  Plan.
- **Federal audit, court and rulemaking records**, and the operational documents the
  program publishes itself.

Journal articles under publisher copyright are cited rather than hosted.

## Search

Two independent search modes, both client-side:

- **Find in this article** — jumps between matches in the page text.
- **Search the source documents** — queries the full text of all 93 documents. Each result
  opens the site's own viewer at the matching page with the search words highlighted.
  When the words on that page are printed inside a picture, the viewer says so and offers
  the arrows to the next match.

The document index is fetched only on first use. [search-guide.html](https://faahims.wiki/search-guide.html) explains
how to search, with worked examples.

## Building and editing

There is no build step. The site is hand-authored HTML with inline CSS and JavaScript,
served directly by GitHub Pages. Editing `index.html` in the browser is a supported
workflow, which is why the code avoids anything requiring recompilation.

When adding documents to `docs/paf/`, `search-index.json`, `sitemap-documents.xml` and
`docs/paf/titles.json` must be regenerated together — the archive page, the index and the sitemap are checked
against each other and must list exactly the same files. The viewer refuses any file
that is not in `titles.json`, so a new PDF opens in it only after that file is updated.

When `sitemap.xml` or `sitemap-documents.xml` changes, give that sitemap's entry in
`sitemap-index.xml` the same `<lastmod>` date. Search engines read the index first and may skip
a sitemap whose date there has not moved.

`vendor/pdfjs/` is the one piece of code the project did not write. It is copied unchanged
from the `pdfjs-dist` npm release named in `vendor/pdfjs/README.txt`; to update it, replace
the folder with the same files from a newer release and check the viewer in Chrome,
Firefox and Safari.

## Corrections

Factual corrections are welcome and acted on. Open an issue, or write to the address in
[`.well-known/security.txt`](.well-known/security.txt).

Every quotation in the article is checked against the source document it cites, and
where that document is in the archive, readers can verify it without leaving the site.

## License

Page content is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

United States government works and program records reproduced in `docs/paf/` are
public records and carry their own status. Journal articles remain the copyright of
their publishers and are listed rather than reproduced.

## Not affiliated

FAA HIMS Wiki is not affiliated with the Federal Aviation Administration, the Air Line
Pilots Association, or himsprogram.com.
