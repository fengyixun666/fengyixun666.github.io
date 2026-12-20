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
