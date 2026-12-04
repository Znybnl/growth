const menuButton = document.querySelector("[data-menu-toggle]");
const mobileNav = document.querySelector("#navigation-mobile");

if (menuButton && mobileNav) {
  const closeMenu = (restoreFocus = false) => {
    mobileNav.hidden = true;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Ouvrir le menu");
    if (restoreFocus) menuButton.focus();
  };

  menuButton.addEventListener("click", () => {
    const opening = mobileNav.hidden;
    mobileNav.hidden = !opening;
    menuButton.setAttribute("aria-expanded", String(opening));
    menuButton.setAttribute("aria-label", opening ? "Fermer le menu" : "Ouvrir le menu");
    if (opening) mobileNav.querySelector("a")?.focus();
  });
  mobileNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!mobileNav.hidden && !mobileNav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileNav.hidden) closeMenu(true);
  });
}

const demoStates = {
  wheel: {
    image: "assets/demo/wheel-restaurant.webp",
    alt: "Capture réelle du jeu Le Bistro avant participation, avec la roue et le segment dessert.",
    title: "La roue avant participation",
    description: "Le Bistro · une capture réelle du jeu, avec un segment Dessert cohérent avec l’affiche et le gain présenté.",
    caption: "Roue restaurant · état avant participation",
    email: false,
  },
  scratch: {
    image: "assets/demo/scratch-retail.webp",
    alt: "Capture réelle du ticket à gratter boutique avant participation.",
    title: "Le ticket à gratter avant participation",
    description: "La petite boutique · la capture présente le ticket dans son état initial, avant toute interaction.",
    caption: "Ticket boutique · état avant participation",
    email: false,
  },
  win: {
    image: "assets/demo/gain-confirmation.webp",
    alt: "Capture réelle de confirmation : Votre gain est confirmé ! 1 dessert. QR de démonstration non utilisable.",
    title: "Après le gain : le message de confirmation",
    description: "Le Bistro · le message reprend le dessert annoncé et s’affiche à une adresse de test.",
    caption: "Gain confirmé · 1 dessert",
    email: true,
  },
};

const demoStage = document.querySelector("[data-demo-stage]");
if (demoStage) {
  const demoImage = demoStage.querySelector("[data-demo-image]");
  const demoCaption = demoStage.querySelector("[data-demo-caption]");
  const email = demoStage.querySelector("[data-demo-email]");
  const title = document.querySelector("[data-demo-title]");
  const description = document.querySelector("[data-demo-description]");
  document.querySelectorAll("[data-demo-state]").forEach((button) => {
    button.addEventListener("click", () => {
      const stateName = button.dataset.demoState;
      const state = demoStates[stateName];
      if (!state) return;
      document.querySelectorAll("[data-demo-state]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      demoStage.dataset.state = stateName;
      demoImage.src = state.image;
      demoImage.alt = state.alt;
      demoCaption.textContent = state.caption;
      title.textContent = state.title;
      description.textContent = state.description;
      email.hidden = !state.email;
    });
  });
}

const modelGrid = document.querySelector("[data-model-grid]");
const galleryCatalog = window.okadoTemplateCatalog;
const galleryTemplates = galleryCatalog?.templates ?? [];
const galleryTemplateById = new Map(galleryTemplates.map((template) => [template.id, template]));
const gallerySectorFilter = document.querySelector("[data-sector-filter]");
const galleryCount = document.querySelector("[data-catalog-count]");
const galleryFilters = [...document.querySelectorAll("[data-filter]")];
const modelDialog = document.querySelector("[data-model-dialog]");
const modelDialogImage = modelDialog?.querySelector("[data-model-image]");
let lastModelOpener = null;
let selectedMechanic = "all";

function templateTypeLabel(template) {
  return template.gameType === "scratch" ? "Ticket à gratter" : "Roue de la fortune";
}

function templateSectorLabel(template) {
  if (template.status === "existing_campaign") return "Exemple boutique";
  if (template.sectors.includes("beauty")) return "Beauté";
  if (template.sectors.includes("travel")) return "Voyage";
  return "Tous secteurs";
}

function createTemplateCard(template) {
  const article = document.createElement("article");
  article.className = `model-card${template.status === "existing_campaign" ? " is-existing-campaign" : ""}`;
  article.dataset.type = template.gameType;
  article.dataset.status = template.status ?? "available";
  article.dataset.templateId = template.id;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "model-open";
  button.dataset.modelOpen = template.id;
  button.setAttribute("aria-label", `Agrandir ${template.name}, ${templateTypeLabel(template)} · ${templateSectorLabel(template)}`);

  const preview = document.createElement("span");
  preview.className = "model-preview";
  preview.setAttribute("aria-hidden", "true");
  const image = document.createElement("img");
  image.src = `assets/gallery/catalog-${template.id}.webp`;
  image.alt = "";
  image.loading = "lazy";
  image.decoding = "async";
  preview.append(image);

  const info = document.createElement("span");
  info.className = "model-info";
  const title = document.createElement("strong");
  title.textContent = template.name;
  const type = document.createElement("small");
  type.className = "model-type";
  type.textContent = templateTypeLabel(template);
  const description = document.createElement("span");
  description.className = "model-description";
  description.textContent = template.description;
  const meta = document.createElement("span");
  meta.className = "model-meta";
  const sector = document.createElement("span");
  sector.className = "model-sector-tag";
  sector.textContent = templateSectorLabel(template);
  meta.append(sector);
  if (template.status === "existing_campaign") {
    const status = document.createElement("span");
    status.className = "model-status-tag";
    status.textContent = "Campagne existante";
    meta.append(status);
  }
  const expand = document.createElement("span");
  expand.className = "model-expand";
  expand.append("Voir l’aperçu ");
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  expand.append(arrow);
  info.append(title, type, description, meta, expand);
  button.append(preview, info);
  article.append(button);
  return article;
}

function renderTemplateCatalog() {
  if (!modelGrid) return;
  modelGrid.replaceChildren(...galleryTemplates.map(createTemplateCard));
}

function updateGalleryFilters() {
  if (!modelGrid) return;
  const sector = gallerySectorFilter?.value ?? "all";
  let visibleAvailable = 0;
  let visibleExisting = 0;
  for (const card of modelGrid.querySelectorAll(".model-card")) {
    const template = galleryTemplateById.get(card.dataset.templateId);
    const matchesMechanic = selectedMechanic === "all" || template?.gameType === selectedMechanic;
    const matchesSector = sector === "all" || template?.sectors.includes("all") || template?.sectors.includes(sector);
    const visible = Boolean(template && matchesMechanic && matchesSector);
    card.hidden = !visible;
    if (visible && template.status === "existing_campaign") visibleExisting += 1;
    else if (visible) visibleAvailable += 1;
  }
  if (galleryCount) {
    const availableText = `${visibleAvailable} modèle${visibleAvailable === 1 ? "" : "s"} proposé${visibleAvailable === 1 ? "" : "s"} à la création`;
    const existingText = visibleExisting ? ` · ${visibleExisting} exemple${visibleExisting === 1 ? "" : "s"} de campagne existante` : "";
    galleryCount.textContent = `${availableText}${existingText}`;
  }
  modelGrid.scrollTo({ left: 0, behavior: "instant" });
  updateGalleryScrollControls();
}

const previousGalleryButton = document.querySelector('[data-gallery-scroll="left"]');
const nextGalleryButton = document.querySelector('[data-gallery-scroll="right"]');
function updateGalleryScrollControls() {
  if (!modelGrid) return;
  const maxScroll = Math.max(0, modelGrid.scrollWidth - modelGrid.clientWidth);
  if (previousGalleryButton) previousGalleryButton.disabled = modelGrid.scrollLeft <= 1;
  if (nextGalleryButton) nextGalleryButton.disabled = modelGrid.scrollLeft >= maxScroll - 1;
}

renderTemplateCatalog();
updateGalleryFilters();
galleryFilters.forEach((button) => {
  button.addEventListener("click", () => {
    selectedMechanic = button.dataset.filter ?? "all";
    galleryFilters.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    updateGalleryFilters();
  });
});
gallerySectorFilter?.addEventListener("change", updateGalleryFilters);
modelGrid?.addEventListener("scroll", () => requestAnimationFrame(updateGalleryScrollControls), { passive: true });
window.addEventListener("resize", updateGalleryScrollControls);

document.querySelectorAll("[data-gallery-scroll]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!modelGrid) return;
    const direction = button.dataset.galleryScroll === "left" ? -1 : 1;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    modelGrid.scrollBy({ left: direction * Math.round(modelGrid.clientWidth * 0.82), behavior });
  });
});
updateGalleryScrollControls();

const imageDialog = document.querySelector("[data-image-dialog]");
const dialogImage = imageDialog?.querySelector("[data-dialog-image]");
let lastZoomOpener = null;
document.querySelectorAll("[data-zoom-src]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!imageDialog || !dialogImage) return;
    lastZoomOpener = button;
    const mobileSource = window.matchMedia("(max-width: 600px)").matches ? button.dataset.zoomSrcMobile : null;
    dialogImage.src = mobileSource || button.dataset.zoomSrc;
    dialogImage.alt = button.dataset.zoomAlt ?? "Capture Okado de démonstration avec des données fictives.";
    imageDialog.showModal();
  });
});
imageDialog?.addEventListener("close", () => lastZoomOpener?.focus({ preventScroll: true }));

modelGrid?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-model-open]");
  if (!button || !modelDialog || !modelDialogImage) return;
  const model = galleryTemplateById.get(button.dataset.modelOpen);
  if (!model) return;
  lastModelOpener = button;
  modelDialogImage.src = `assets/gallery/catalog-${model.id}.webp`;
  modelDialogImage.alt = `Aperçu de démonstration : ${templateTypeLabel(model).toLowerCase()} ${model.name}.`;
  modelDialog.querySelector("[data-model-title]").textContent = model.name;
  modelDialog.querySelector("[data-model-type]").textContent = templateTypeLabel(model);
  modelDialog.querySelector("[data-model-description]").textContent = model.description;
  const status = modelDialog.querySelector("[data-model-status]");
  status.hidden = model.status !== "existing_campaign";
  status.textContent = model.status === "existing_campaign" ? "Exemple de campagne existante · retiré des choix de nouveaux jeux." : "";
  modelDialog.showModal();
});
modelDialog?.addEventListener("close", () => lastModelOpener?.focus({ preventScroll: true }));

const money = (value) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
const calculatorInputs = [...document.querySelectorAll("[data-calc]")];
if (calculatorInputs.length) {
  const calculatorRanges = [...document.querySelectorAll("[data-calc-range]")];
  const rangeByKey = new Map(calculatorRanges.map((range) => [range.dataset.calcRange, range]));
  const updateCalculator = () => {
    const values = Object.fromEntries(calculatorInputs.map((input) => [input.dataset.calc, input.value === "" ? Number.NaN : Number(input.value)]));
    const { basket, rate, gift, costs } = values;
    const valid = Object.values(values).every((value) => Number.isFinite(value) && value >= 0) && rate <= 100;
    const margin = basket * (rate / 100) - gift;
    const monthlyCosts = 20 + costs;
    const purchases = Math.ceil(monthlyCosts / margin);
    const output = document.querySelector("[data-calc-output]");
    const marginOutput = document.querySelector("[data-calc-margin]");
    const totalOutput = document.querySelector("[data-calc-total]");
    if (!valid) {
      output.textContent = "Vérifiez les valeurs saisies.";
      marginOutput.textContent = "—";
      totalOutput.textContent = "—";
    } else if (margin <= 0) {
      marginOutput.textContent = money(margin);
      totalOutput.textContent = money(monthlyCosts);
      output.textContent = "La marge par achat doit être positive.";
    } else if (!Number.isSafeInteger(purchases)) {
      marginOutput.textContent = money(margin);
      totalOutput.textContent = money(monthlyCosts);
      output.textContent = "Le nombre d’achats dépasse la plage de calcul.";
    } else {
      marginOutput.textContent = money(margin);
      totalOutput.textContent = money(monthlyCosts);
      output.textContent = `${purchases.toLocaleString("fr-FR")} achat${purchases > 1 ? "s" : ""} supplémentaire${purchases > 1 ? "s" : ""} par mois`;
    }
  };
  calculatorInputs.forEach((input) => input.addEventListener("input", () => {
    const range = rangeByKey.get(input.dataset.calc);
    const value = Number(input.value);
    if (range && Number.isFinite(value) && value >= 0) {
      const fixedMaximum = input.dataset.calc === "rate";
      if (!fixedMaximum && value > Number(range.max)) range.max = String(Math.ceil(value / 100) * 100);
      range.value = String(Math.min(Number(range.max), Math.max(Number(range.min), value)));
    }
    updateCalculator();
  }));
  calculatorRanges.forEach((range) => range.addEventListener("input", () => {
    const input = calculatorInputs.find((candidate) => candidate.dataset.calc === range.dataset.calcRange);
    if (input) input.value = range.value;
    updateCalculator();
  }));
}
