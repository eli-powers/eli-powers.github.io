// ============================================================
// Pages: the URL's #hash says what is showing.
//   #home, #research, #resume      -> one of the three tabs
//   #research/fed-challenge (etc.) -> one project page inside Research
// Using the hash means every page has its own link and the
// browser's Back button works. Sections are labeled with
// data-page / data-project rather than id, so the browser
// doesn't jump down the page to an anchor.
// ============================================================
const tabs = document.querySelectorAll(".tab");
const navLinks = document.querySelectorAll(".nav a[data-tab]");
const researchList = document.querySelector(".research-list");
const projectPages = document.querySelectorAll(".project-page");

let listScroll = 0;       // where the reader was on the research list
let lastProject = "";     // which project page was showing before this change

function showPage() {
  // "#research/fed-challenge" -> tab "research", project "fed-challenge"
  const parts = location.hash.slice(1).split("/");
  let tabName = parts[0];
  let project = parts[1] || "";

  // Unknown tab: fall back to Home. Unknown project: fall back to the list.
  if (!document.querySelector('.tab[data-page="' + tabName + '"]')) {
    tabName = "home";
    project = "";
  }
  if (project && !document.querySelector('.project-page[data-project="' + project + '"]')) {
    project = "";
  }

  // Remember the list's scroll position when leaving it for a project
  const leavingList = tabName === "research" && project && !lastProject && !researchList.hidden;
  if (leavingList) listScroll = window.scrollY;

  // Show the chosen tab, hide the others (CSS fades it in)
  tabs.forEach(function (tab) {
    tab.hidden = tab.dataset.page !== tabName;
  });

  // Inside Research: show either the list or one project page
  researchList.hidden = project !== "";
  projectPages.forEach(function (page) {
    page.hidden = page.dataset.project !== project;
  });

  // Underline the matching nav link (Research stays underlined on project pages)
  navLinks.forEach(function (link) {
    if (link.dataset.tab === tabName) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  // Coming back from a project to the list: return to where the reader was.
  // Anything else: start at the top.
  const backToList = tabName === "research" && !project && lastProject;
  window.scrollTo(0, backToList ? listScroll : 0);
  lastProject = tabName === "research" ? project : "";
  buildPageMap(tabName === "research" ? project : "");

  // Browser tab title, e.g. "College Fed Challenge 2026 · Eli Powers"
  const tabTitles = { home: "", research: "Research", resume: "Résumé" };
  let pageTitle = tabTitles[tabName] || "";
  if (project) {
    pageTitle = document.querySelector('.project-page[data-project="' + project + '"] .project-title')
      .textContent.split(":")[0];   // short form: the part before any colon
  }
  document.title = pageTitle ? pageTitle + " · Eli Powers" : "Eli Powers | Economics, University of Maryland";
}

// ============================================================
// "Next project" link at the bottom of each project page, in the
// same order as the cards on the Research list. The last project
// points to the Workflow page instead of looping back to the first.
// ============================================================
const cards = Array.from(document.querySelectorAll(".project-card"));
cards.forEach(function (card, i) {
  const page = document.querySelector('.project-page[data-project="' + card.dataset.project + '"]');
  if (!page) return;
  const link = document.createElement("a");
  link.className = "next-project";
  const next = cards[i + 1];
  if (next) {
    link.href = next.getAttribute("href");
    link.innerHTML = '<span>Next project</span>' + next.querySelector("h3").textContent;
  } else {
    link.href = "#research/workflow";
    link.innerHTML = '<span>Next</span>See my workflow';
  }
  page.appendChild(link);
});

window.addEventListener("hashchange", showPage);

// After choosing a page from the Research menu, drop focus so the
// menu closes (it stays open while anything inside it has focus).
const menuItem = document.querySelector(".has-menu");
const researchLink = menuItem.querySelector(":scope > a");
const isTouch = window.matchMedia("(hover: none)").matches;   // phones, iPads

function setMenu(open) {
  menuItem.classList.toggle("open", open);
  // When closing, drop focus from anything in the menu so it can't hold it open
  if (!open && menuItem.contains(document.activeElement)) document.activeElement.blur();
}

// Any page change closes the menu too (covers taps that change the page directly)
window.addEventListener("hashchange", function () { setMenu(false); });

// Choosing a page from the menu: drop focus and close the menu.
document.querySelectorAll(".nav-menu a").forEach(function (link) {
  link.addEventListener("click", function () { link.blur(); setMenu(false); });
});

// Research itself. Computers: a click goes to Projects (hover shows the menu).
// Phones/iPads: the first tap opens the menu; tapping Research again goes to Projects.
researchLink.addEventListener("click", function (e) {
  if (isTouch && !menuItem.classList.contains("open")) {
    e.preventDefault();
    setMenu(true);
    return;
  }
  researchLink.blur();
  setMenu(false);
});

// Tapping anywhere else closes the menu.
document.addEventListener("click", function (e) {
  if (!menuItem.contains(e.target)) setMenu(false);
});

// ============================================================
// Section map: on a project page, list its section headings on
// the left. Clicking one scrolls smoothly to it; the heading you
// are currently reading is highlighted as you scroll.
// (Shown only on wide screens; see .page-map in style.css.)
// ============================================================
const pageMap = document.querySelector(".page-map");
let mapHeadings = [];     // the headings the map currently points to
let mapButtons = [];

function buildPageMap(project) {
  pageMap.innerHTML = "";
  mapHeadings = [];
  mapButtons = [];
  const page = project && document.querySelector('.project-page[data-project="' + project + '"]');
  const headings = page ? page.querySelectorAll(".sub-title") : [];

  // Short pages don't need a map
  if (headings.length < 3) {
    pageMap.hidden = true;
    return;
  }

  const list = document.createElement("ol");
  headings.forEach(function (h) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = h.textContent;
    btn.addEventListener("click", function () {
      h.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    const item = document.createElement("li");
    item.appendChild(btn);
    list.appendChild(item);
    mapHeadings.push(h);
    mapButtons.push(btn);
  });
  pageMap.appendChild(list);
  pageMap.hidden = false;
  highlightCurrentSection();
}

// The current section = the last heading that has scrolled past
// a line 35% of the way down the screen.
function highlightCurrentSection() {
  if (pageMap.hidden) return;
  const line = window.innerHeight * 0.35;
  let current = 0;
  mapHeadings.forEach(function (h, i) {
    if (h.getBoundingClientRect().top < line) current = i;
  });
  // At the very bottom of the page, the last section is current
  if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2) {
    current = mapHeadings.length - 1;
  }
  mapButtons.forEach(function (b, i) {
    b.classList.toggle("is-current", i === current);
  });
}

// Re-check on scroll, at most once per animation frame
let mapTicking = false;
window.addEventListener("scroll", function () {
  if (mapTicking) return;
  mapTicking = true;
  requestAnimationFrame(function () {
    highlightCurrentSection();
    mapTicking = false;
  });
});

// ============================================================
// Research list previews: copy the first paragraph of each
// project's Overview into its card on the list (CSS cuts it to
// two lines). Until an overview is written, show a short note.
// ============================================================
document.querySelectorAll(".project-card").forEach(function (card) {
  const firstPara = document.querySelector(
    '.project-page[data-project="' + card.dataset.project + '"] .overview > p'
  );
  const preview = card.querySelector(".preview");
  if (firstPara) {
    preview.textContent = firstPara.textContent;
  } else {
    preview.textContent = "Overview coming soon.";
    preview.classList.add("empty");
  }
});

showPage();

// ============================================================
// Slides fade up as they scroll into view. An
// IntersectionObserver tells us when an element enters the
// screen; we add a class once, then stop watching it.
// ============================================================
const revealObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { rootMargin: "0px 0px -8% 0px" });

document.querySelectorAll(".reveal").forEach(function (el) {
  revealObserver.observe(el);
});

// ============================================================
// Lightbox: click a slide or photo to see it large. Click or
// press Esc to close; the left/right arrow keys move to the
// previous/next image in the same group (slides or photos).
// ============================================================
const lightbox = document.querySelector(".lightbox");
const lightboxImg = lightbox.querySelector("img");
let group = [];      // the images the arrow keys move through
let current = 0;     // which one is showing

function showImage(i) {
  current = (i + group.length) % group.length;   // wrap around at the ends
  lightboxImg.src = group[current].src;
  lightboxImg.alt = group[current].alt;
}

document.querySelectorAll(".slide img, .photo img").forEach(function (img) {
  img.addEventListener("click", function () {
    const container = img.closest(".slides, .photos");
    group = Array.from(container.querySelectorAll("img"));
    showImage(group.indexOf(img));
    lightbox.hidden = false;
  });
});

function closeLightbox() { lightbox.hidden = true; }
lightbox.addEventListener("click", closeLightbox);
document.addEventListener("keydown", function (e) {
  if (lightbox.hidden) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowRight") showImage(current + 1);
  if (e.key === "ArrowLeft") showImage(current - 1);
});

// ============================================================
// Light/dark toggle. The starting theme was already set in the
// <head> (saved choice, else system setting). Clicking flips it
// and remembers the choice for next visit.
// ============================================================
document.querySelector(".theme-toggle").addEventListener("click", function () {
  const root = document.documentElement;
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  try { localStorage.setItem("theme", next); } catch (e) {}
});

// ============================================================
// Text size. The page's base size is a percentage (100% = the
// browser default). Two controls change it, and both go through
// setSize() so they always agree:
//   - wide screens: the vertical slider on the right (5 ticks)
//   - narrow screens: the A-/A+ buttons in the nav bar
// The choice is remembered for next visit.
// ============================================================
const SIZES = [87.5, 100, 112.5, 125, 137.5];     // one entry per tick
const navSizeButtons = document.querySelectorAll(".size-btn");   // [A-, A+]
const slider = document.querySelector(".slider-input");
const sliderEnds = document.querySelectorAll(".slider-end");    // big A, small A

function currentSizeIndex() {
  const saved = parseFloat(document.documentElement.style.fontSize) || 100;
  const i = SIZES.indexOf(saved);
  return i === -1 ? 1 : i;          // unknown value: treat as 100%
}

function setSize(i) {
  i = Math.min(SIZES.length - 1, Math.max(0, i));  // keep i inside 0..4
  document.documentElement.style.fontSize = SIZES[i] + "%";
  try { localStorage.setItem("textSize", SIZES[i]); } catch (e) {}
  showSize(i);
}

// Make every control display the current step
function showSize(i) {
  slider.value = i;
  slider.setAttribute("aria-valuetext", SIZES[i] + "%");
  navSizeButtons[0].disabled = i === 0;                 // can't go smaller
  navSizeButtons[1].disabled = i === SIZES.length - 1;  // can't go larger
}

// Dragging the slider (or arrow keys on it) snaps to a tick
slider.addEventListener("input", function () {
  setSize(Number(slider.value));
});

// Buttons (nav A-/A+ and the slider's end letters) step by -1 or +1
navSizeButtons.forEach(addStepClick);
sliderEnds.forEach(addStepClick);
function addStepClick(btn) {
  btn.addEventListener("click", function () {
    setSize(currentSizeIndex() + Number(btn.dataset.step));
  });
}

showSize(currentSizeIndex());
