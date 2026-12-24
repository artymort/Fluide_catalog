const banner = document.querySelector(".collection");
const intro = document.querySelector(".intro");
const video = intro.querySelector("video");
const enter = intro.querySelector(".enter");
const main = document.querySelector("main");
const home = document.querySelector(".home");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function playIntro() {
  if (intro.hidden || document.hidden || reduced.matches) {
    video.pause();
    return;
  }
  if (!video.src) video.src = "images/menu/petals-loop.mp4";
  video.play().catch(() => { /* Keep the static poster when autoplay is unavailable. */ });
}

function showIntro(event) {
  history.replaceState({ ...history.state, entered: false }, "");
  window.scrollTo(0, 0);
  main.inert = true;
  intro.hidden = false;
  if (event?.detail === 0) enter.focus({ preventScroll: true });
  playIntro();
}

async function openMenu(event) {
  if (intro.inert) return;
  intro.inert = true;
  history.replaceState({ ...history.state, entered: true }, "");
  if (!reduced.matches && intro.animate) {
    const box = banner.getBoundingClientRect();
    const clip = box.bottom < innerHeight && box.width > innerWidth * .75;
    const fade = intro.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 460, delay: clip ? 530 : 0, easing: "ease-in-out", fill: "forwards" }
    );
    if (clip) {
      const bounds = [box.top, innerWidth - box.right, innerHeight - box.bottom, box.left];
      const inset = bounds.map(value => value + "px").join(" ");
      intro.animate([
        { clipPath: "inset(0 round 0)" },
        { clipPath: "inset(" + inset + " round " + getComputedStyle(banner).borderRadius + ")" }
      ], { duration: 820, delay: 60, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" });
    }
    for (const element of [enter, intro.querySelector("img")]) {
      element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" });
    }
    await fade.finished;
    intro.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
  }
  intro.hidden = true;
  intro.inert = false;
  main.inert = false;
  video.pause();
  if (event.detail === 0) home.focus({ preventScroll: true });
}

enter.addEventListener("click", openMenu);
home.addEventListener("click", showIntro);
reduced.addEventListener("change", playIntro);
document.addEventListener("visibilitychange", playIntro);
window.addEventListener("pageshow", () => {
  playIntro();
  updateSiteCart();
});

// Internal links and returning from any catalogue section should skip the welcome screen.
const internal = document.referrer && new URL(document.referrer).origin === location.origin;
const entered = history.state?.entered ?? Boolean(internal);
if (entered) {
  history.replaceState({ ...history.state, entered: true }, "");
} else {
  showIntro();
}
