const scene = document.querySelector(".scene");
const collectionStatus = document.querySelector("#status");
const choices = scene.querySelector("nav");
const bottle = scene.querySelector(".bottle");
const details = scene.querySelector(".details");
const screenElement = document.querySelector(".collection-screen");

// Keep the previous bottle in place until the next image is ready to paint.
async function showBottle(src, title) {
  const label = "Открыть аромат «" + title + "»";
  bottle.setAttribute("aria-label", label);
  const current = bottle.querySelector("img");
  if (!current.hasAttribute("src")) {
    current.src = src;
    return;
  }
  if (current.getAttribute("src") === src) return;

  const next = new Image();
  next.alt = "";
  next.src = src;
  const target = bottle.href;
  try {
    await next.decode();
  } catch {
    if (bottle.href === target) bottle.replaceChildren(next);
    return;
  }
  if (bottle.href !== target || current !== bottle.firstElementChild) return;
  bottle.prepend(next);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const fade = current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
    await fade.finished;
  }
  current.remove();
}

function showCollection(items) {
  const template = document.querySelector("#choice");
  const story = scene.querySelector(".story");
  const descriptions = items.map(item => {
    const paragraph = document.createElement("p");
    paragraph.textContent = item.description.split("\n\n")[0];
    story.append(paragraph);
    return paragraph;
  });
  const buttons = items.map((item, index) => {
    const button = template.content.firstElementChild.cloneNode(true);
    button.querySelector("small").textContent = String(index + 1).padStart(2, "0");
    button.querySelector("span").textContent = item.title[0] + item.title.slice(1).toLowerCase();
    button.addEventListener("click", () => select(index));
    choices.append(button);
    return button;
  });

  function select(index) {
    const item = items[index];
    screenElement.dataset.fragrance = item.id;
    const title = buttons[index].querySelector("span").textContent;
    const variant = item.variants[0];
    const returnUrl = "exclusive.html#" + item.id;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    scene.querySelector("h1").textContent = title;
    descriptions.forEach((paragraph, i) => { paragraph.hidden = i !== index; });
    scene.querySelector(".notes").textContent = item.highlights;
    scene.querySelector(".price").textContent = "от " + variant.price.toLocaleString("ru-RU") + " ₽";
    bottle.href = details.href = "product.html?id=" + item.id + "&return=" + encodeURIComponent(returnUrl);
    showBottle(variant.image, title);
    history.replaceState(history.state, "", "#" + item.id);
  }

  select(Math.max(0, items.findIndex(item => item.id === location.hash.slice(1))));
  collectionStatus.hidden = true;
  scene.hidden = false;
}

fetch("./author-fragrances.json?v=1")
  .then(response => {
    if (!response.ok) throw new Error("Не удалось загрузить коллекцию");
    return response.json();
  })
  .then(showCollection)
  .catch(() => {
    collectionStatus.textContent = "Коллекция недоступна. Проверьте подключение и обновите страницу.";
  });
