// Only installed copies use the unattended tablet flow.
(() => {
  const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches ||
    (matchMedia("(display-mode: fullscreen)").matches && !document.fullscreenElement);
  if (!installed) return;

  const idleMs = 180000;
  const warningMs = 20000;
  const recoveryMs = 600000;
  const choiceMs = 30000;
  const deadlineKey = "fluide-session-until";
  const generationKey = "fluide-session-generation";
  const launch = document.querySelector("body > .intro");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const generation = sessionStorage.getItem(generationKey) || "0";
  let deadline = Number(sessionStorage.getItem(deadlineKey));
  let choiceUntil = 0;
  let timer;
  let mode = "active";
  let lastWrite = 0;

  // A page from a finished session must not be restored via Back or the page cache.
  function stale() {
    return generation !== (sessionStorage.getItem(generationKey) || "0") ||
      (history.state?.fluideSession != null && history.state.fluideSession !== generation);
  }

  function goHome(enter) {
    document.documentElement.style.visibility = "hidden";
    if (launch) {
      history.replaceState({ entered: enter }, "", "index.html");
      location.reload();
    } else {
      location.replace(enter ? "index.html#menu" : "index.html#start");
    }
  }

  if (stale()) return goHome(false);
  history.replaceState({ ...history.state, fluideSession: generation }, "");

  const layer = document.createElement("dialog");
  layer.className = "session-layer";
  layer.setAttribute("aria-label", "Перерыв в подборе");
  layer.innerHTML = `
    <div class="intro" tabindex="-1" hidden>
      <video muted loop playsinline preload="none" poster="images/menu/petals.webp" aria-hidden="true"></video>
      <button class="enter" type="button">Перейти в каталог</button>
      <img src="логотип FLUIDE белый.svg" alt="FLUIDE ATELIER" />
    </div>
    <div class="session-panel" tabindex="-1">
      <div class="session-clock" role="timer" aria-label="Осталось секунд"></div>
      <h2></h2>
      <p></p>
      <div class="session-actions">
        <button type="button">Продолжить</button>
        <button type="button">Завершить</button>
      </div>
    </div>`;
  document.body.append(layer);
  const splash = layer.querySelector(".intro");
  const video = splash.querySelector("video");
  const enter = splash.querySelector(".enter");
  const panel = layer.querySelector(".session-panel");
  const clock = panel.querySelector(".session-clock");
  const [resume, finish] = panel.querySelectorAll("button");

  function endSession(enterMenu) {
    clearTimeout(timer);
    mode = "finished";
    sessionStorage.setItem(generationKey, String(Date.now()));
    for (const key of [deadlineKey, "fluide-selection", "fluide-wardrobe"]) {
      sessionStorage.removeItem(key);
    }
    window.FluideCart.clear();
    goHome(enterMenu);
  }

  function play() {
    if ((mode !== "paused" && mode !== "choice") || reduced.matches || document.hidden) {
      video.pause();
      return;
    }
    if (!video.src) video.src = "images/menu/petals-loop.mp4";
    video.play().catch(() => {}); // The poster also works without a connection.
  }

  function show(next) {
    if (next === mode) return;
    const returning = mode === "choice" && next === "paused";
    mode = next;
    const warning = mode === "warning";
    layer.classList.toggle("session-choice", mode === "choice");
    resume.classList.toggle("glass", mode === "choice");
    splash.hidden = warning;
    panel.hidden = mode === "paused";
    enter.hidden = !panel.hidden;
    if (!panel.hidden) {
      clock.hidden = !warning;
      panel.querySelector("h2").textContent = warning ? "Хотите продолжить?" : "Продолжить подбор?";
      panel.querySelector("p").textContent = warning
        ? "Скоро появится заставка. Ваш выбор сохранится еще на 10 минут."
        : "Если начать заново, подбор и корзина будут очищены.";
      finish.textContent = warning ? "Завершить" : "Начать заново";
    }
    if (!layer.open) layer.showModal();
    if (returning && !reduced.matches) {
      enter.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: "ease-out" });
    }
    (panel.hidden ? splash : panel).focus({ preventScroll: true });
    play();
  }

  function check() {
    clearTimeout(timer);
    if (mode === "finished") return;
    if (stale()) return goHome(false);
    if (!deadline) return;
    const now = Date.now();
    const remaining = deadline - now;
    if (remaining > 0) {
      timer = setTimeout(check, remaining);
    } else if (remaining <= -warningMs - recoveryMs) {
      endSession(false);
    } else if (remaining <= -warningMs) {
      // Reopening the choice never moves the original recovery deadline.
      const recoveryLeft = remaining + warningMs + recoveryMs;
      if (mode === "choice" && choiceUntil > now) {
        timer = setTimeout(check, Math.min(choiceUntil - now, recoveryLeft));
      } else {
        show("paused");
        timer = setTimeout(check, recoveryLeft);
      }
    } else {
      show("warning");
      const seconds = Math.ceil((remaining + warningMs) / 1000);
      clock.textContent = seconds;
      clock.style.setProperty("--remaining", seconds * 100000 / warningMs + "%");
      timer = setTimeout(check, remaining + warningMs - (seconds - 1) * 1000);
    }
  }

  function restart() {
    mode = "active";
    video.pause();
    if (layer.open) layer.close();
    lastWrite = Date.now();
    deadline = lastWrite + idleMs;
    sessionStorage.setItem(deadlineKey, String(deadline));
    check();
  }

  function activity(event) {
    if (mode !== "active" || (launch && !launch.hidden)) return;
    if (deadline && Date.now() >= deadline) {
      event.preventDefault();
      event.stopImmediatePropagation();
      check();
      return;
    }
    if (event.type !== "pointermove" || (event.buttons && Date.now() - lastWrite > 500)) restart();
  }

  enter.addEventListener("click", () => {
    check();
    if (mode !== "paused") return;
    choiceUntil = Date.now() + choiceMs;
    show("choice");
    check();
  });
  resume.addEventListener("click", () => {
    const before = mode;
    check();
    if (mode === before) restart();
  });
  finish.addEventListener("click", () => {
    const before = mode;
    check();
    if (mode === before) endSession(mode === "choice");
  });
  layer.addEventListener("cancel", event => {
    event.preventDefault();
    if (mode === "choice") {
      show("paused");
      check();
    }
  });
  for (const type of ["pointerdown", "pointermove", "keydown", "input", "wheel", "click"]) {
    document.addEventListener(type, activity, true);
  }
  document.addEventListener("fluide-menu", restart);
  window.addEventListener("pagehide", () => clearTimeout(timer));
  window.addEventListener("pageshow", check);
  document.addEventListener("visibilitychange", () => {
    check();
    play();
  });
  reduced.addEventListener("change", play);

  if (deadline) check();
  else if (!launch || launch.hidden) restart();
})();
