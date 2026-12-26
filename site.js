// Existing résumés may point to a project or a chapter of the old one-page site.
const routeData = document.getElementById("project-routes");
const routes = routeData ? JSON.parse(routeData.textContent) : {};
function followOldLink() {
  const id = location.hash.slice(1);
  if (!Object.hasOwn(routes, id)) return false;
  const destination = routes[id] + (routes[id] === "projects/" + id + ".html" ? "" : "#" + id);
  location.replace(destination);
  return true;
}
if (!followOldLink()) {
  addNavigation();
  addCopyButton();
  addCatalogFilters();
  addImageViewer();
  addDemoPlayer();
  addPreviewPlayback();
  document.querySelectorAll("main .media-card").forEach(addChapters);
  document.querySelector(".case-actions .action")?.addEventListener("click", event => {
    if (!shouldOpenInPage(event)) return;
    const target = document.getElementById(event.currentTarget.hash.slice(1));
    const video = target.querySelector("video");
    video.play().catch(() => video.focus({ preventScroll: true }));
  });
}
window.addEventListener("hashchange", followOldLink);

function addNavigation() {
  const header = document.querySelector(".site-header");
  const links = [...document.querySelectorAll(".nav-links a, .case-nav a")]
    .filter(link => link.getAttribute("href").startsWith("#"));
  const targets = links.map(link => document.getElementById(link.hash.slice(1)));
  let scheduled = false;
  function update() {
    scheduled = false;
    const threshold = header.offsetHeight + 52;
    let active = 0;
    targets.forEach((element, index) => {
      if (element.getBoundingClientRect().top <= threshold) active = index;
    });
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) {
      active = targets.length - 1;
    }
    links.forEach((link, index) => {
      if (index === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  function schedule() {
    if (!scheduled) requestAnimationFrame(update);
    scheduled = true;
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("pageshow", schedule);
  update();
}

function addCatalogFilters() {
  const filters = document.querySelector(".filters");
  if (!filters) return;
  const groups = [...document.querySelectorAll("[data-category]")];
  const buttons = [...filters.querySelectorAll("button")];
  filters.hidden = groups.length < 2;
  function select(value) {
    for (const group of groups) {
      group.hidden = Boolean(value && group.dataset.category !== value);
    }
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === value));
    }
  }
  for (const button of buttons) {
    button.addEventListener("click", () => select(button.dataset.filter));
  }
  window.addEventListener("hashchange", () => {
    const entry = document.getElementById(location.hash.slice(1));
    if (entry?.closest("[data-category][hidden]")) {
      select("");
      entry.scrollIntoView();
    }
  });
}

function addChapters(figure) {
  const controls = figure.querySelector(".clip-links");
  if (!controls) return;
  const video = figure.querySelector("video");
  const buttons = [...controls.querySelectorAll("button")];
  controls.hidden = false;
  for (const button of buttons) {
    button.addEventListener("click", () => {
      video.currentTime = Number(button.dataset.start);
      video.play().catch(() => video.focus({ preventScroll: true }));
    });
  }
  function highlight() {
    buttons.forEach((button, i) => {
      const end = button.dataset.end ?? buttons[i + 1]?.dataset.start ?? video.duration;
      if (!video.ended && video.currentTime >= Number(button.dataset.start) && video.currentTime < Number(end)) {
        button.setAttribute("aria-current", "time");
      } else {
        button.removeAttribute("aria-current");
      }
    });
  }
  video.addEventListener("timeupdate", highlight);
  video.addEventListener("ended", highlight);
}

document.addEventListener("play", event => {
  if (!event.target.matches("video[controls]")) return;
  for (const other of document.querySelectorAll("video[controls]")) {
    if (other !== event.target) other.pause();
  }
}, true);

function addCopyButton() {
  const button = document.querySelector(".copy-email");
  if (!button || !navigator.clipboard?.writeText) return;
  const status = document.querySelector(".copy-status");
  const link = document.querySelector(".email-link");
  let clearFeedback;
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(link.textContent.trim());
      status.textContent = "邮箱已复制";
    } catch {
      window.getSelection().selectAllChildren(link);
      status.textContent = "已选中，请手动复制";
    }
    clearTimeout(clearFeedback);
    clearFeedback = setTimeout(() => { status.textContent = ""; }, 2500);
  });
}

function setupDialog(dialog) {
  if (!dialog?.showModal) return false;
  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  return true;
}

function shouldOpenInPage(event) {
  return !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented);
}

function addImageViewer() {
  const viewer = document.querySelector(".image-viewer");
  if (!setupDialog(viewer)) return;
  for (const link of document.querySelectorAll(".zoomable")) {
    link.addEventListener("click", event => {
      if (!shouldOpenInPage(event)) return;
      event.preventDefault();
      viewer.querySelector("img").src = link.href;
      viewer.querySelector("a").href = link.href;
      viewer.querySelector("p").textContent = link.querySelector("img").alt;
      viewer.showModal();
    });
  }
}

function addDemoPlayer() {
  const dialog = document.querySelector(".screening");
  if (!setupDialog(dialog)) return;
  const playlist = dialog.querySelector(".playlist");
  const player = dialog.querySelector(".player");
  function play(id) {
    const selected = playlist.querySelector(`template[data-video="${id}"]`);
    for (const button of playlist.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.clip === id));
    }
    player.querySelector("video")?.pause();
    player.replaceChildren(selected.content.cloneNode(true));
    addChapters(player.querySelector("figure"));
    const video = player.querySelector("video");
    video.play().catch(() => video.focus({ preventScroll: true }));
  }
  playlist.addEventListener("click", event => {
    const choice = event.target.closest("[data-clip]");
    if (choice) play(choice.dataset.clip);
  });
  for (const link of document.querySelectorAll("a[data-demo]")) {
    link.addEventListener("click", event => {
      if (!shouldOpenInPage(event)) return;
      event.preventDefault();
      const template = document.getElementById("demo-" + link.dataset.demo);
      playlist.replaceChildren(template.content.cloneNode(true));
      dialog.querySelector(".open-case").href = link.href.split("#")[0];
      dialog.showModal();
      play(template.dataset.initial);
    });
  }
  dialog.addEventListener("close", () => {
    player.querySelector("video")?.pause();
    player.replaceChildren();
  });
}

function addPreviewPlayback() {
  const clips = [...document.querySelectorAll("video.preview")];
  if (!clips.length || !window.IntersectionObserver) return;
  const toggle = document.querySelector(".motion-switch");
  const dialog = document.querySelector(".screening");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const visible = new Set();
  let enabled = !reduced.matches && !navigator.connection?.saveData;
  function sync() {
    toggle.dataset.playing = String(enabled);
    toggle.querySelector("span").textContent = enabled ? "暂停预览" : "播放预览";
    for (const clip of clips) {
      if (!enabled || document.hidden || dialog.open || !visible.has(clip)) {
        clip.pause();
        continue;
      }
      if (!clip.src) clip.src = clip.dataset.src;
      if (clip.paused) clip.play().catch(() => {
        if (clips.every(item => item.paused) && !dialog.open && !document.hidden && visible.size) {
          enabled = false;
          sync();
        }
      });
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sync();
  }, { threshold: 0.1 });
  clips.forEach(clip => observer.observe(clip));
  toggle.hidden = false;
  toggle.addEventListener("click", () => { enabled = !enabled; sync(); });
  reduced.addEventListener("change", () => { enabled = !reduced.matches; sync(); });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pageshow", sync);
  new MutationObserver(sync).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  sync();
}
