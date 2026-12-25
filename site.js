const header = document.querySelector(".site-header");
const navigation = [...document.querySelectorAll(".nav-links a")];
let updatePending = false;

function highlightSection() {
  const offset = header.getBoundingClientRect().height + 48;
  let active = navigation[0];

  for (const link of navigation) {
    const section = document.getElementById(link.hash.slice(1));
    if (section.getBoundingClientRect().top <= offset) {
      active = link;
    }
  }

  for (const link of navigation) {
    if (link === active) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  updatePending = false;
}

function scheduleHighlight() {
  if (!updatePending) {
    updatePending = true;
    requestAnimationFrame(highlightSection);
  }
}

window.addEventListener("scroll", scheduleHighlight, { passive: true });
window.addEventListener("resize", scheduleHighlight);
highlightSection();

document.addEventListener("play", event => {
  if (!(event.target instanceof HTMLVideoElement)) return;

  for (const video of document.querySelectorAll("video")) {
    if (video !== event.target) video.pause();
  }
}, true);

// Start times follow the published media indexes. LIBERO clips last six seconds.
const chapters = {
  "libero-demo": [
    [30, "白杯 · 试次 2"],
    [36, "白杯 · 试次 9"],
    [48, "双壶 · 试次 4"],
    [54, "双壶 · 试次 8"]
  ],
  "ur5-demo": [
    [0, "按序完成"],
    [20.17, "滑落后重抓"],
    [37.27, "误放黄星"],
    [44.07, "仍持绿柱"]
  ],
  "ur5-early-video": [
    [6, "回看第 8 段 · 预测与实拍"]
  ]
};

for (const [id, clips] of Object.entries(chapters)) {
  const figure = document.getElementById(id);
  const video = figure.querySelector("video");
  const controls = document.createElement("div");
  controls.className = "clip-links";
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "跳转播放精选片段");

  for (const [start, title] of clips) {
    const button = document.createElement("button");
    button.type = "button";
    const time = document.createElement("span");
    time.textContent = "0:" + String(Math.floor(start)).padStart(2, "0");
    button.append(time, title);
    button.addEventListener("click", () => {
      video.currentTime = start;
      video.play().catch(() => {
        // Keep the native controls accessible if playback is blocked.
        if (video.paused) video.focus({ preventScroll: true });
      });
    });
    controls.append(button);
  }

  function markClip() {
    const position = video.currentTime;
    clips.forEach(([start], index) => {
      const end = id === "libero-demo" ? start + 6 : clips[index + 1]?.[0] ?? video.duration;
      const current = !video.ended && position >= start && position < end;
      const button = controls.children[index];
      if (current) button.setAttribute("aria-current", "time");
      else button.removeAttribute("aria-current");
    });
  }

  figure.querySelector("figcaption").append(controls);
  video.addEventListener("timeupdate", markClip);
  video.addEventListener("ended", markClip);
}

const copyEmail = document.querySelector(".copy-email");
const copyStatus = document.querySelector(".copy-status");
let clearFeedback;

if (navigator.clipboard?.writeText) {
  copyEmail.hidden = false;
  copyEmail.addEventListener("click", async () => {
    const email = document.querySelector(".email-link");
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      copyStatus.textContent = "邮箱已复制";
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(email);
      copyStatus.textContent = "已选中，请手动复制";
    }
    clearTimeout(clearFeedback);
    clearFeedback = setTimeout(() => { copyStatus.textContent = ""; }, 2500);
  });
}

const viewer = document.querySelector(".image-viewer");
if (viewer.showModal) {
  const enlarged = viewer.querySelector("img");
  const caption = viewer.querySelector("p");
  const original = viewer.querySelector("a");

  for (const link of document.querySelectorAll(".zoomable")) {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      enlarged.src = link.href;
      original.href = link.href;
      caption.textContent = link.querySelector("img").alt;
      viewer.showModal();
    });
  }

  viewer.querySelector("button").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) {
      viewer.close();
    }
  });
}
