/* FAA HIMS Wiki document viewer.
   Shows one archived PDF from /docs/paf/ at a requested page, with the search
   terms highlighted, in every browser, including those with no PDF viewer of
   their own. Rendering is done by PDF.js (Apache License 2.0), copied unmodified
   into /vendor/pdfjs/.

   Address: /viewer.html?f=<file name>&p=<page>&q=<terms>
     f  a file listed in /docs/paf/titles.json (anything else is refused)
     p  page number, 1-based
     q  terms separated by "|"; a term may be a phrase */
import * as pdfjsLib from "/vendor/pdfjs/build/pdf.min.mjs";

var BASE = "/vendor/pdfjs/";
var FILE_RE = /^[a-z0-9][a-z0-9._-]{0,150}\.pdf$/i;

function $(id) { return document.getElementById(id); }

function note(html) { $("note").innerHTML = html || ""; }

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function fail(title, body) {
  document.title = title + " | FAA HIMS Wiki";
  $("doctitle").textContent = title;
  $("docfile").textContent = "";
  var c = $("viewerContainer");
  c.innerHTML = '<div class="fail"><h2>' + esc(title) + "</h2>" + body + "</div>";
}

/* Reduce a word to a stem that also finds its other forms as a substring:
   monitoring -> monitor, screens -> screen, policies -> polic. */
function stem(w) {
  if (w.length >= 6 && /ing$/.test(w)) { return w.slice(0, -3); }
  if (w.length >= 5 && /ies$/.test(w)) { return w.slice(0, -3); }
  if (w.length >= 5 && /ed$/.test(w)) { return w.slice(0, -2); }
  if (w.length >= 4 && /s$/.test(w) && !/ss$/.test(w)) { return w.slice(0, -1); }
  return w;
}

/* Terms from the search page ("a|b c|d") or typed into the find box
   (quoted phrases stay together). Returns lower-case strings. */
function parseTerms(raw, fromLink) {
  var parts = [];
  raw = String(raw || "").slice(0, 200);
  if (fromLink) {
    parts = raw.split("|");
  } else {
    raw.replace(/"([^"]+)"|(\S+)/g, function (m, ph, w) { parts.push(ph || w); return m; });
  }
  var out = [];
  for (var i = 0; i < parts.length && out.length < 8; i++) {
    var t = parts[i].toLowerCase().replace(/[^0-9a-zÀ-ɏ\s'’.%$-]/g, " ").replace(/\s+/g, " ").trim();
    t = t.replace(/^[-.']+|[-.']+$/g, "");
    if (t.length < 2) { continue; }
    if (t.indexOf(" ") < 0) { t = stem(t); }
    if (t.length >= 2 && out.indexOf(t) < 0) { out.push(t); }
  }
  return out;
}

/* Does the text of page n contain any of the terms? Mirrors the find
   controller loosely: case-folded, whitespace collapsed, soft hyphens dropped. */
function pageHasTerms(pdf, n, terms) {
  return pdf.getPage(n).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
    var text = tc.items.map(function (it) { return (it.str || "") + (it.hasEOL ? " " : ""); }).join(" ");
    text = text.toLowerCase().replace(/\u00ad/g, "").replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ");
    return terms.some(function (t) { return text.indexOf(t) >= 0; });
  }).catch(function () { return true; });
}

function intParam(v, dflt) {
  var n = parseInt(v, 10);
  return isFinite(n) && n > 0 ? n : dflt;
}

/* Keep the pages below the toolbar, which wraps onto more lines on small screens. */
function fitContainer() {
  var h = Math.round($("bar").getBoundingClientRect().height) + "px";
  var c = $("viewerContainer");
  if (c.style.top !== h) { c.style.top = h; $("note").style.top = h; }
}

async function main() {
  fitContainer();
  window.addEventListener("resize", fitContainer);
  /* resize in the next frame: changing the pages' box inside the observer's own
     callback would re-trigger observers in the same frame */
  if (window.ResizeObserver) {
    new ResizeObserver(function () { requestAnimationFrame(fitContainer); }).observe($("bar"));
  }

  var qs = new URLSearchParams(location.search);
  var hs = new URLSearchParams(location.hash.replace(/^#/, ""));
  var file = qs.get("f") || "";
  var wantPage = intParam(qs.get("p") || hs.get("page"), 1);
  var terms = parseTerms(qs.get("q") || hs.get("search") || "", true);

  var titles = {};
  try {
    var r = await fetch("/docs/paf/titles.json", { credentials: "same-origin" });
    if (r.ok) { titles = await r.json(); }
  } catch (e) { titles = {}; }

  if (!FILE_RE.test(file) || !Object.prototype.hasOwnProperty.call(titles, file)) {
    fail("Document not found",
      "<p>This link does not name a document in the archive.</p>" +
      '<p>Every document is listed on the <a href="/documents.html">primary source documents</a> page, ' +
      'and the search box on the <a href="/">main article</a> finds pages inside them.</p>');
    return;
  }

  var info = titles[file];
  var url = "/docs/paf/" + encodeURIComponent(file);
  $("doctitle").textContent = info.t;
  $("doctitle").title = info.t;
  $("docfile").textContent = file;
  $("openpdf").href = url + "#page=" + wantPage;
  $("download").href = url;
  $("download").setAttribute("download", file);
  document.title = info.t + ", page " + wantPage + " | FAA HIMS Wiki";

  pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + "build/pdf.worker.min.mjs";
  var lib = await import(BASE + "web/pdf_viewer.mjs");

  var container = $("viewerContainer");
  var eventBus = new lib.EventBus();
  var linkService = new lib.PDFLinkService({
    eventBus: eventBus,
    externalLinkTarget: lib.LinkTarget.BLANK,
    externalLinkRel: "noopener noreferrer nofollow"
  });
  var findController = new lib.PDFFindController({ eventBus: eventBus, linkService: linkService });
  var viewer = new lib.PDFViewer({
    container: container,
    viewer: $("viewer"),
    eventBus: eventBus,
    linkService: linkService,
    findController: findController,
    textLayerMode: 1,
    annotationMode: pdfjsLib.AnnotationMode.ENABLE,
    imageResourcesPath: BASE + "web/images/"
  });
  linkService.setViewer(viewer);

  var pageInput = $("pagenum"), total = 0, firstFind = terms.length > 0, findTerms = terms;

  function setPage(n) {
    if (!total) { return; }
    n = Math.min(Math.max(1, n | 0), total);
    viewer.currentPageNumber = n;
  }
  function find(type, previous) {
    if (!findTerms.length) { $("findcount").textContent = ""; return; }
    eventBus.dispatch("find", {
      source: null,
      type: type,
      query: findTerms,
      caseSensitive: false,
      entireWord: false,
      highlightAll: true,
      findPrevious: !!previous,
      matchDiacritics: false
    });
  }

  eventBus.on("pagesinit", function () {
    viewer.currentScaleValue = window.innerWidth < 900 ? "page-width" : "auto";
    setPage(wantPage);
    if (!terms.length) { return; }
    /* Highlight only when the requested page's own text holds a term; otherwise
       PDF.js would move to the first match elsewhere in the document. */
    pageHasTerms(pdf, wantPage, terms).then(function (has) {
      if (has) { find("", false); return; }
      firstFind = false;
      note("The search words are not in the text of page " + wantPage +
        ". They may be inside a picture or scan on the page, which the site search reads but the page text does not hold." +
        " Use the arrows beside the find box to look for them on other pages.");
    });
  });
  eventBus.on("pagechanging", function (e) {
    pageInput.value = e.pageNumber;
    $("prev").disabled = e.pageNumber <= 1;
    $("next").disabled = e.pageNumber >= total;
  });
  eventBus.on("updatefindmatchescount", function (e) {
    var m = e.matchesCount || {};
    $("findcount").textContent = m.total ? (m.current || 0) + " of " + m.total : "";
  });
  eventBus.on("updatefindcontrolstate", function (e) {
    var m = e.matchesCount || {};
    if (e.state === lib.FindState.NOT_FOUND) {
      $("findcount").textContent = "not found";
    } else if (m.total) {
      $("findcount").textContent = (m.current || 0) + " of " + m.total;
    }
    if (!firstFind || e.state === lib.FindState.PENDING) { return; }
    firstFind = false;
    var sel = findController.selected || {};
    if (sel.pageIdx !== wantPage - 1) { setPage(wantPage); }
  });

  $("prev").addEventListener("click", function () { setPage(viewer.currentPageNumber - 1); });
  $("next").addEventListener("click", function () { setPage(viewer.currentPageNumber + 1); });
  pageInput.addEventListener("change", function () { setPage(intParam(pageInput.value, viewer.currentPageNumber)); });
  pageInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { setPage(intParam(pageInput.value, viewer.currentPageNumber)); }
  });
  $("zoomin").addEventListener("click", function () { viewer.increaseScale(); });
  $("zoomout").addEventListener("click", function () { viewer.decreaseScale(); });
  var findbox = $("findbox");
  findbox.value = String(qs.get("q") || hs.get("search") || "").slice(0, 200).split("|")
    .map(function (x) { x = x.replace(/["<>]/g, "").trim(); return x.indexOf(" ") >= 0 ? '"' + x + '"' : x; })
    .filter(Boolean).join(" ");
  findbox.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") { return; }
    e.preventDefault();
    var t = parseTerms(findbox.value, false);
    if (t.join("|") !== findTerms.join("|")) {
      findTerms = t; note(""); find("", false);
    } else {
      find("again", e.shiftKey);
    }
  });
  $("findnext").addEventListener("click", function () { find("again", false); });
  $("findprev").addEventListener("click", function () { find("again", true); });

  var loadingTask = pdfjsLib.getDocument({
    url: url,
    standardFontDataUrl: BASE + "standard_fonts/",
    wasmUrl: BASE + "wasm/",
    enableXfa: false
  });
  loadingTask.onProgress = function (p) {
    if (p.total) { $("docfile").textContent = file + " · loading " + Math.round(100 * p.loaded / p.total) + "%"; }
  };
  var pdf;
  try {
    pdf = await loadingTask.promise;
  } catch (err) {
    fail("The document could not be shown here",
      "<p>" + esc(info.t) + "</p>" +
      '<p><a href="' + esc(url) + '">Open the PDF file directly</a>, or return to the <a href="/documents.html">primary source documents</a> page.</p>');
    return;
  }
  total = pdf.numPages;
  $("docfile").textContent = file + " · " + total + " page" + (total === 1 ? "" : "s");
  $("pagecount").textContent = "of " + total;
  pageInput.max = String(total);
  ["prev", "next", "zoomin", "zoomout", "findbox", "findprev", "findnext"].forEach(function (id) { $(id).disabled = false; });
  pageInput.disabled = false;
  if (wantPage > total) { wantPage = total; }
  pageInput.value = wantPage;
  viewer.setDocument(pdf);
  linkService.setDocument(pdf, null);
  container.focus({ preventScroll: true });
}

main().catch(function (err) {
  fail("The document viewer could not start",
    '<p>Your browser may be out of date. Every document is also listed with a direct link on the ' +
    '<a href="/documents.html">primary source documents</a> page.</p>');
  if (window.console) { console.warn(err); }
});
