(() => {
  "use strict";

  // Navigation and reading progress.
  const nav = document.querySelector("nav");
  const header = document.querySelector(".masthead");
  const menu = document.querySelector(".menu-button");
  const progress = document.querySelector(".progress");
  const links = [...nav.querySelectorAll("a")];
  const sections = links.map(link => document.querySelector(link.hash));

  function setMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
    menu.firstChild.textContent = open ? "Close" : "Menu";
  }

  menu.addEventListener("click", () => {
    const open = !nav.classList.contains("open");
    setMenu(open);
    if (open) links[0].focus({preventScroll: true});
  });

  document.addEventListener("click", event => {
    if (!menu.contains(event.target) && nav.classList.contains("open")) setMenu(false);
  });
  document.addEventListener("focusin", event => {
    if (!header.contains(event.target) && nav.classList.contains("open")) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      menu.focus();
    }
  });

  let pending = false;
  function updatePosition() {
    const distance = document.documentElement.scrollHeight - innerHeight;
    const fraction = Math.min(1, Math.max(0, window.scrollY / Math.max(distance, 1)));
    const marker = header.offsetHeight + innerHeight * .18;
    let active = -1;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= marker) active = index;
    });
    if (fraction > .995) active = sections.length - 1;
    links.forEach((link, index) => {
      if (index === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    progress.style.transform = "scaleX(" + fraction + ")";
    pending = false;
  }
  function queueUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updatePosition);
  }
  window.addEventListener("scroll", queueUpdate, {passive: true});
  window.addEventListener("resize", queueUpdate);
  window.matchMedia("(max-width: 47rem)").addEventListener("change", () => setMenu(false));
  document.querySelector("details").addEventListener("toggle", queueUpdate);
  window.addEventListener("load", queueUpdate);
  updatePosition();

  // Leave content readable when scripts are unavailable or motion is reduced.
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if ("IntersectionObserver" in window && !reduced.matches) {
    const observer = new IntersectionObserver(entries => {
      let step = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const node = entry.target;
        node.style.setProperty("--delay", Math.min(step++, 3) * 65 + "ms");
        node.classList.add("reveal-in");
        observer.unobserve(node);
      }
    }, {rootMargin: "0px 0px 0px 0px"});
    document.querySelectorAll("[data-reveal]").forEach(item => observer.observe(item));
  }

  const diagram = document.querySelector(".diagram");
  const choices = diagram.querySelectorAll("[data-state-choice]");
  choices.forEach(button => button.addEventListener("click", () => {
    const state = button.dataset.stateChoice;
    if (state === diagram.dataset.state) return;
    diagram.dataset.state = state;
    choices.forEach(choice => choice.setAttribute("aria-pressed", String(button === choice)));
    diagram.querySelector(".diagram-label").textContent = state === "before"
      ? "The default was sold out."
      : "The new default was in stock.";
  }));

  // A single native dialog keeps focus within the viewer and restores it on close.
  const viewer = document.querySelector("#viewer");
  if (!viewer.showModal) return;
  const canvas = viewer.querySelector(".canvas");
  const zoom = viewer.querySelector(".toggle-zoom");
  const chooser = viewer.querySelector(".switch");
  const shotButtons = viewer.querySelectorAll("[data-shot]");
  const preview = new Image();
  const images = {
    before: {title: "Original product page", alt: "The four-layer size appears first and is crossed out. Five layers is selected."},
    after: {title: "Revised product page", alt: "Five layers is selected and now appears first in a list of four sizes."},
    report: {title: "A/B test report", alt: document.querySelector(".report img").alt}
  };

  function setZoom(zoomed) {
    canvas.classList.toggle("zoomed", zoomed);
    zoom.textContent = zoomed ? "Fit image" : "Zoom in";
    canvas.scrollTo(0, 0);
  }
  function showImage(key) {
    const data = images[key];
    viewer.querySelector("#viewer-title").textContent = data.title;
    preview.alt = data.alt;
    preview.src = document.querySelector('[data-view="' + key + '"]').href;
    preview.classList.toggle("wide", key === "report");
    canvas.replaceChildren(preview);
    chooser.hidden = key === "report";
    shotButtons.forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.shot === key)));
    setZoom(false);
  }

  document.querySelectorAll("[data-view]").forEach(link => {
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showImage(link.dataset.view);
      viewer.showModal();
    });
  });
  shotButtons.forEach(button => button.addEventListener("click", () => showImage(button.dataset.shot)));
  zoom.addEventListener("click", () => setZoom(!canvas.classList.contains("zoomed")));
  preview.addEventListener("click", event => {
    const rect = preview.getBoundingClientRect();
    const ratio = Math.min(rect.width / preview.naturalWidth, rect.height / preview.naturalHeight);
    const x = .5 + (event.clientX - rect.left - rect.width / 2) / (preview.naturalWidth * ratio);
    const y = .5 + (event.clientY - rect.top - rect.height / 2) / (preview.naturalHeight * ratio);
    const zooming = !canvas.classList.contains("zoomed");
    setZoom(zooming);
    if (zooming) canvas.scrollTo(x * preview.offsetWidth - canvas.clientWidth / 2, y * preview.offsetHeight - canvas.clientHeight / 2);
  });
  viewer.querySelector(".close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
})();
