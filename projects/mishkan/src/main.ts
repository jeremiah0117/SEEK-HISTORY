import "./style.css";
import { detectQuality, QUALITY_PROFILES, type QualityLevel } from "./config";
import { STATIONS, TIER_LABEL } from "./content";
import { createWorld, type WorldController } from "./scene";
import { claimsForStation, RECONSTRUCTION } from "./domain/geometry-contract";
import { AdaptiveQuality } from "./adaptive-quality";
import { NPC_MOTION_DEFAULTS } from "./npc-motion";

function required<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing UI element: ${selector}`);
  return element;
}

const canvas = required<HTMLCanvasElement>("#render-canvas");
const loading = required<HTMLElement>("#loading-screen");
const loadingProgress = required<HTMLElement>("#loading-progress");
const loadingStatus = required<HTMLElement>("#loading-status");
const hero = required<HTMLElement>("#hero-copy");
const panel = required<HTMLElement>("#tour-panel");
const stationRail = required<HTMLElement>("#station-rail");
const runtimeLabel = required<HTMLElement>("#runtime-label");
const qualityLabel = required<HTMLElement>("#quality-label");
const toast = required<HTMLElement>("#toast");
const infoDialog = required<HTMLDialogElement>("#info-dialog");
const sourceCard = required<HTMLElement>("#source-card");
const sourceDialog = required<HTMLDialogElement>("#source-dialog");
const directoryDialog = required<HTMLDialogElement>("#directory-dialog");
const visitStorageKey = "mishkan.visited-stations.v1";
const visitedStations = new Set<string>();
try {
  const saved: unknown = JSON.parse(sessionStorage.getItem(visitStorageKey) ?? "[]");
  if (Array.isArray(saved)) for (const key of saved) {
    if (typeof key === "string" && STATIONS.some(station => station.key === key)) visitedStations.add(key);
  }
} catch { /* Storage may be unavailable in private or embedded browsers. */ }
let focusedView = false;
let focusOrigin: HTMLElement | null = null;
const focusChrome = Array.from(document.querySelectorAll<HTMLElement>(".topbar, #hero-copy, #tour-panel, #source-card, #station-rail, .scene-hud, #walk-guide, #walk-help, #exhibit-hud, #camp-hud"));

let world: WorldController;
let selectedStation = -1;
let toastTimer = 0;
let nearbyStation: number | null = null;
let compassVisible = true;
let view: "orbit" | "walk" | "exhibit" = "orbit";
let observingCamp = false;
let exhibitOrigin: "walk" | "station" | "home" = "home";
const arkIndex = STATIONS.findIndex(station => station.key === "ark");
const veilIndex = STATIONS.findIndex(station => station.key === "veil");

function setView(next: typeof view) {
  view = next;
  observingCamp = false;
  document.body.dataset.camp = "false";
  required<HTMLElement>("#camp-hud").hidden = true;
  document.body.dataset.view = next;
  required<HTMLElement>("#walk-guide").hidden = next !== "walk";
  required<HTMLElement>("#walk-help").hidden = next !== "walk";
  required<HTMLElement>("#walk-stick").hidden = next !== "walk";
  required<HTMLElement>("#exhibit-hud").hidden = next !== "exhibit";
  required<HTMLButtonElement>("#btn-veil-exhibit").hidden = next !== "walk" || nearbyStation !== veilIndex;
  required<HTMLButtonElement>("#btn-cutaway").disabled = next !== "orbit";
  updateViewUrl(next);
  updateDirectory();
}

function updateDirectory(): void {
  required<HTMLElement>("#visit-progress").textContent = `本次已看 ${visitedStations.size} / ${STATIONS.length}`;
  required<HTMLProgressElement>("#visit-meter").value = visitedStations.size;
  const current = view === "exhibit" ? arkIndex : view === "walk" ? nearbyStation : selectedStation;
  required<HTMLElement>("#directory-current").textContent = current !== null && current >= 0
    ? `当前 · ${STATIONS[current].name}` : view === "walk" ? "步行参观中" : observingCamp ? "院外营地观察" : "全景观察";
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-directory-station]")) {
    const key = button.dataset.directoryStation!;
    const visited = visitedStations.has(key);
    const isCurrent = current !== null && current >= 0 && STATIONS[current].key === key;
    button.dataset.visited = String(visited);
    if (isCurrent) button.setAttribute("aria-current", "location");
    else button.removeAttribute("aria-current");
    button.querySelector<HTMLElement>(".station-state")!.textContent = isCurrent ? "当前" : visited ? "已看" : "探索 →";
  }
}

function markVisited(index: number): void {
  visitedStations.add(STATIONS[index].key);
  try { sessionStorage.setItem(visitStorageKey, JSON.stringify([...visitedStations])); } catch { /* In-memory progress still works. */ }
  updateDirectory();
}

function setFocusedView(next: boolean): void {
  if (next && (infoDialog.open || sourceDialog.open || directoryDialog.open)) return;
  if (next) focusOrigin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  focusedView = next;
  document.body.dataset.focus = String(next);
  for (const element of focusChrome) element.inert = next;
  required<HTMLButtonElement>("#btn-focus").ariaPressed = String(next);
  required<HTMLButtonElement>("#btn-restore-ui").hidden = !next;
  if (next) canvas.focus({ preventScroll: true });
  else if (focusOrigin?.isConnected && focusOrigin.getClientRects().length) focusOrigin.focus({ preventScroll: true });
  else canvas.focus({ preventScroll: true });
}

function openDirectory(): void {
  if (focusedView || infoDialog.open || sourceDialog.open) return;
  updateDirectory();
  if (view === "walk") world.setWalkPaused(true);
  directoryDialog.showModal();
}

function buildDirectory(): void {
  const groups = [
    { title: "01 · 东面与外院", keys: ["courtyard", "gate", "altar", "laver"] },
    { title: "02 · 帐幕与圣所", keys: ["tent-door", "menorah", "table", "incense", "veil"] },
    { title: "03 · 至圣所", keys: ["ark"] },
    { title: "04 · 织物与服饰", keys: ["coverings", "priest"] },
  ];
  const container = required<HTMLElement>("#directory-stations");
  for (const group of groups) {
    const section = document.createElement("section");
    const heading = document.createElement("h3");
    heading.textContent = group.title;
    section.append(heading);
    const entries = document.createElement("div");
    entries.className = "directory-entries";
    for (const key of group.keys) {
      const index = STATIONS.findIndex(station => station.key === key);
      if (index < 0) continue;
      const station = STATIONS[index];
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.directoryStation = key;
      const number = document.createElement("span");
      number.className = "station-number";
      number.textContent = String(index + 1).padStart(2, "0");
      const title = document.createElement("strong");
      title.textContent = station.name;
      const reference = document.createElement("small");
      reference.textContent = station.verse.ref;
      const state = document.createElement("span");
      state.className = "station-state";
      button.append(number, title, reference, state);
      button.addEventListener("click", () => {
        directoryDialog.close();
        openStation(index);
        required<HTMLButtonElement>("#btn-close-tour").focus({ preventScroll: true });
      });
      entries.append(button);
    }
    section.append(entries);
    container.append(section);
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-map-station]")) {
    button.addEventListener("click", () => {
      const index = STATIONS.findIndex(station => station.key === button.dataset.mapStation);
      if (index < 0) return;
      directoryDialog.close();
      openStation(index);
      required<HTMLButtonElement>("#btn-close-tour").focus({ preventScroll: true });
    });
  }
  updateDirectory();
}

function updateViewUrl(next: typeof view) {
  const url = new URL(location.href);
  if (next === "orbit") url.searchParams.delete("view");
  else { url.searchParams.set("view", next); url.searchParams.delete("station"); }
  history.replaceState(null, "", url);
}

function startWalk(resume = false) {
  closeTour();
  hero.classList.add("is-hidden");
  showHistoricalReference(null);
  setView("walk");
  if (resume) {
    required<HTMLElement>("#walk-place").textContent = STATIONS[veilIndex].name;
    required<HTMLElement>("#walk-route").textContent = "在此查看内幔织物或进入约柜数字展柜。";
  } else {
    required<HTMLElement>("#walk-place").textContent = "东面院门";
    required<HTMLElement>("#walk-route").textContent = "向西穿过门帘，沿院内通道前行。";
  }
  world.startWalk(resume);
  syncCutawayButton();
  canvas.focus({ preventScroll: true });
}

function inspectArk() {
  if (!world.inspectArk()) return;
  exhibitOrigin = view === "walk" ? "walk" : selectedStation === arkIndex ? "station" : "home";
  closeTour();
  hero.classList.add("is-hidden");
  setView("exhibit");
  showHistoricalReference(arkIndex);
  selectArkDetail("overall");
  required<HTMLElement>("#exhibit-context").textContent = canvas.dataset.arkAsset === "procedural-fallback"
    ? "当前显示简化模型。重新载入可再试狮面精模。"
    : "狮面基路伯 · 用户设计 T3（经文未指定狮面）";
  const comparison = STATIONS[arkIndex].historical.related;
  required<HTMLButtonElement>("#btn-exhibit-comparison").hidden = !comparison;
  if (comparison) {
    required<HTMLImageElement>("#exhibit-comparison-img").src = comparison.image;
    required<HTMLElement>("#exhibit-comparison-title").textContent = comparison.title;
  }
  required<HTMLButtonElement>("#btn-exhibit-return").textContent = exhibitOrigin === "walk" ? "返回幔前" : exhibitOrigin === "station" ? "返回导览" : "返回全景";
}

function leaveExhibit() {
  if (exhibitOrigin === "walk") startWalk(true);
  else if (exhibitOrigin === "station") openStation(arkIndex);
  else returnHome();
}

function returnHome() {
  setView("orbit");
  closeTour(true);
  showHistoricalReference(null);
  world.overview();
  syncCutawayButton();
}

function syncCampHud(): void {
  const moving = world.getCampMoving();
  required<HTMLElement>("#camp-status").textContent = world.getCampStatus();
  const button = required<HTMLButtonElement>("#btn-camp-motion");
  button.textContent = moving ? "暂停活动" : "继续活动";
  button.ariaPressed = String(!moving);
}

function observeCamp(): void {
  setView("orbit");
  closeTour();
  hero.classList.add("is-hidden");
  showHistoricalReference(null);
  world.viewCamp();
  observingCamp = true;
  document.body.dataset.camp = "true";
  required<HTMLElement>("#camp-hud").hidden = false;
  const speed = (kind: keyof typeof NPC_MOTION_DEFAULTS) => NPC_MOTION_DEFAULTS[kind].speed.join("–");
  required<HTMLElement>("#camp-motion-note").textContent = `巡游速度设置：人约 ${speed("human")} m/s，牛约 ${speed("cow")} m/s，羊约 ${speed("sheep")} m/s，途中会停留或转向。这些是本演示的动作参数，并非古代记录。`;
  syncCampHud();
  syncCutawayButton();
  updateDirectory();
  const url = new URL(location.href);
  url.searchParams.set("view", "camp");
  url.searchParams.delete("station");
  history.replaceState(null, "", url);
  canvas.focus({ preventScroll: true });
}

const showToast = (message: string) => {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
};

function showLicense(selector: string, text: string, url?: string): void {
  const element = required<HTMLElement>(selector);
  element.replaceChildren(document.createTextNode(text));
  if (!url) return;
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = " 许可条款 ↗";
  element.append(link);
}

function showHistoricalReference(index: number | null): void {
  if (observingCamp && index !== null) return;
  nearbyStation = index;
  if (index !== null && (view === "walk" || view === "exhibit")) markVisited(index);
  required<HTMLButtonElement>("#btn-veil-exhibit").hidden = view !== "walk" || index !== veilIndex;
  if (index === null) {
    sourceCard.hidden = true;
    sourceCard.ariaHidden = "true";
    sourceCard.classList.remove("is-visible");
    if (sourceDialog.open) sourceDialog.close();
    return;
  }

  const { historical: source, verse } = STATIONS[index];
  if (view === "walk") {
    const station = STATIONS[index];
    required<HTMLElement>("#walk-place").textContent = station.name;
    required<HTMLElement>("#walk-route").textContent = station.key === "veil" ? "在此查看内幔织物或进入约柜数字展柜。"
      : station.interior ? "沿圣所走向西侧内幔。" : station.key === "gate" ? "向西穿过门帘，沿院内通道前行。"
      : "绕过器物，走向西侧帐幕门帘。";
  }
  const image = required<HTMLImageElement>("#source-image");
  image.src = source.image;
  image.alt = `${source.title}，${source.repository}`;
  required<HTMLElement>("#source-kind").textContent = source.kindLabel;
  required<HTMLElement>("#source-title").textContent = source.title;
  required<HTMLElement>("#source-date").textContent = `${source.date} · ${source.repository}`;
  required<HTMLElement>("#source-relation").textContent = source.relation;
  required<HTMLElement>("#source-caution").textContent = source.caution;
  showLicense("#source-license", source.license, source.licenseUrl);
  const sourceLink = required<HTMLAnchorElement>("#source-link");
  sourceLink.href = source.sourceUrl;
  sourceLink.textContent = source.kind === "design-reference" ? "查看设计原图 ↗" : "查看资料原页 ↗";
  // Preserve the complete reference image, including inscriptions and labels.
  image.style.objectFit = "contain";
  sourceCard.dataset.kind = source.kind;
  sourceCard.hidden = false;
  sourceCard.ariaHidden = "false";
  requestAnimationFrame(() => sourceCard.classList.add("is-visible"));

  const dialogImage = required<HTMLImageElement>("#source-dialog-image");
  dialogImage.src = source.image;
  dialogImage.alt = image.alt;
  required<HTMLElement>("#source-dialog-kind").textContent = source.kindLabel;
  required<HTMLElement>("#source-dialog-title").textContent = source.title;
  required<HTMLElement>("#source-dialog-date").textContent = `${source.date} · ${source.repository}`;
  required<HTMLElement>("#source-dialog-scripture").textContent = `经文节意 · ${verse.ref}`;
  required<HTMLElement>("#source-dialog-excerpt").textContent = verse.text;
  const chapter = /^(出埃及记|利未记) (\d+):/.exec(verse.ref);
  const scriptureLink = required<HTMLAnchorElement>("#source-scripture-link");
  scriptureLink.hidden = !chapter;
  if (chapter) {
    const book = chapter[1] === "利未记" ? "leviticus" : "exodus";
    scriptureLink.href = `https://bible.usccb.org/bible/${book}/${chapter[2]}`;
  }
  required<HTMLElement>("#source-dialog-relation").textContent = source.relation;
  required<HTMLElement>("#source-dialog-caution").textContent = source.caution;
  showLicense("#source-dialog-license", source.license, source.licenseUrl);
  const dialogLink = required<HTMLAnchorElement>("#source-dialog-link");
  dialogLink.href = source.sourceUrl;
  dialogLink.textContent = source.kind === "design-reference" ? "打开用户设计原图 ↗" : "打开博物馆 / 资料机构原页 ↗";

  const relatedSection = required<HTMLElement>("#source-dialog-related");
  if (source.related) {
    const related = source.related;
    const relatedImage = required<HTMLImageElement>("#source-related-image");
    relatedImage.src = related.image;
    relatedImage.alt = `${related.title}，${related.repository}`;
    required<HTMLElement>("#source-related-title").textContent = related.title;
    required<HTMLElement>("#source-related-date").textContent = `${related.date} · ${related.repository}`;
    required<HTMLElement>("#source-related-relation").textContent = related.relation;
    required<HTMLElement>("#source-related-caution").textContent = related.caution;
    required<HTMLAnchorElement>("#source-related-link").href = related.sourceUrl;
    showLicense("#source-related-license", related.license, related.licenseUrl);
    relatedSection.hidden = false;
  } else {
    relatedSection.hidden = true;
  }
}

const railButtons = STATIONS.map((station, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.ariaLabel = `${index + 1}. ${station.name}`;
  button.title = `${index + 1}. ${station.name}`;
  button.addEventListener("click", () => openStation(index));
  stationRail.append(button);
  return button;
});

function syncCutawayButton(): void {
  const button = required<HTMLButtonElement>("#btn-cutaway");
  button.ariaPressed = String(world.getCutaway());
}

function updateCompass(degrees: number, label: string): void {
  required<HTMLElement>("#compass-ring").style.transform = `rotate(${-degrees}deg)`;
  required<HTMLElement>("#compass-heading").textContent = `朝向${label} · ${String(Math.round(degrees)).padStart(3, "0")}°`;
}

function toggleCompass(): void {
  compassVisible = !compassVisible;
  const widget = required<HTMLElement>("#compass-widget");
  const button = required<HTMLButtonElement>("#btn-compass");
  widget.hidden = !compassVisible;
  button.ariaPressed = String(compassVisible);
  showToast(compassVisible ? "指南针已显示：院门朝东" : "指南针已隐藏");
}

function openStation(index: number): void {
  const station = STATIONS[index];
  if (!station || !world) return;
  setView("orbit");
  selectedStation = index;
  markVisited(index);
  hero.classList.add("is-hidden");
  panel.classList.add("is-open");
  panel.ariaHidden = "false";
  required<HTMLElement>("#tour-index").textContent = `${String(index + 1).padStart(2, "0")} / ${String(STATIONS.length).padStart(2, "0")}`;
  required<HTMLElement>("#tour-title").textContent = station.name;
  required<HTMLElement>("#tour-desc").textContent = station.description;
  required<HTMLElement>("#tour-verse").innerHTML = `${station.verse.text}<cite>${station.verse.ref}</cite>`;
  const tier = required<HTMLElement>("#tour-tier");
  const claims = claimsForStation(station.key);
  tier.textContent = claims.length ? "经文 T1 · 模型含推断/待修" : TIER_LABEL[station.verse.tier];
  tier.className = `evidence ${station.verse.tier}`;
  const note = required<HTMLElement>("#tour-note");
  note.textContent = station.note;
  if (claims.length) {
    const heading = document.createElement("h3");
    heading.textContent = `分项依据 · 工程草案 ${RECONSTRUCTION.version}`;
    const list = document.createElement("ul");
    list.className = "claim-list";
    const labels: Record<string, string> = { t1: "T1 明文", t2: "T2 复原", t3: "T3 演绎" };
    const statuses: Record<string, string> = { applied: "已用于原型", partial: "部分实现", "open-defect": "已知待修" };
    for (const claim of claims) {
      const item = document.createElement("li");
      item.dataset.claimId = claim.id;
      item.dataset.implementation = claim.implementation;
      const title = document.createElement("strong");
      const basisLabel = claim.basis === "engineering-assumption" ? "工程暂定" : claim.basis === "translation-question" ? "译法待核" : labels[claim.tier];
      title.textContent = `${basisLabel} · ${claim.label}`;
      const text = document.createElement("p");
      text.textContent = claim.statement;
      const status = document.createElement("small");
      status.textContent = `${statuses[claim.implementation]} · ${claim.locator}`;
      item.append(title, text, status);
      for (const sourceId of claim.sources) {
        const source = RECONSTRUCTION.sources.find((entry) => entry.id === sourceId);
        if (!source) continue;
        const link = document.createElement("a");
        link.href = source.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = `相关出处：${source.title} ↗`;
        item.append(link);
      }
      list.append(item);
    }
    note.append(heading, list);
  }
  note.hidden = true;
  const noteButton = required<HTMLButtonElement>("#btn-note");
  required<HTMLButtonElement>("#btn-tour-exhibit").hidden = index !== arkIndex;
  noteButton.textContent = "复原说明";
  noteButton.ariaExpanded = "false";
  railButtons.forEach((button, buttonIndex) => button.classList.toggle("is-active", buttonIndex === index));
  world.goToStation(index);
  syncCutawayButton();
  const url = new URL(location.href);
  url.searchParams.set("station", station.key);
  history.replaceState(null, "", url);
}

function closeTour(showHero = false): void {
  selectedStation = -1;
  panel.classList.remove("is-open");
  panel.ariaHidden = "true";
  railButtons.forEach((button) => button.classList.remove("is-active"));
  if (showHero) hero.classList.remove("is-hidden");
  const url = new URL(location.href);
  url.searchParams.delete("station");
  history.replaceState(null, "", url);
  updateDirectory();
}

type ArkDetail = "overall" | "mercy" | "rings" | "lion";
const arkDetails: Record<ArkDetail, string> = {
  overall: "柜体长宽高为 5:3:3（出 25:10）；肘的米制换算为工程暂定。",
  mercy: "双翼向上遮掩施恩座（出 25:20）；羽片细节为艺术演绎。",
  rings: "四环与杠见出 25:12–15；环的准确高度有解释差异。",
  lion: "狮面来自用户设计图，属 T3 艺术设计；经文未指定基路伯为狮面。",
};
function selectArkDetail(detail: ArkDetail): void {
  world.setArkView(detail);
  required<HTMLElement>("#exhibit-detail-caption").textContent = arkDetails[detail];
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-ark-detail]")) {
    button.ariaPressed = String(button.dataset.arkDetail === detail);
  }
}

function stepStation(direction: number): void {
  const base = selectedStation < 0 ? (direction > 0 ? -1 : 0) : selectedStation;
  const next = (base + direction + STATIONS.length) % STATIONS.length;
  openStation(next);
}

const qualityOrder: QualityLevel[] = ["high", "balanced", "mobile"];
const qualityPreferenceKey = "mishkan.manual-quality.v1";
let manualQuality: QualityLevel | null = null;
try {
  const saved = sessionStorage.getItem(qualityPreferenceKey);
  if (qualityOrder.includes(saved as QualityLevel)) manualQuality = saved as QualityLevel;
} catch { /* Manual control still works when session storage is unavailable. */ }
const adaptiveQuality = new AdaptiveQuality(performance.now());
if (manualQuality) adaptiveQuality.disable(performance.now());

function cycleQuality(): void {
  const current = qualityOrder.indexOf(world.getQuality());
  const next = qualityOrder[(current + 1) % qualityOrder.length];
  manualQuality = next;
  adaptiveQuality.disable(performance.now());
  try { sessionStorage.setItem(qualityPreferenceKey, next); } catch { /* Keep the in-memory choice. */ }
  world.setQuality(next);
  qualityLabel.textContent = QUALITY_PROFILES[next].label;
  canvas.dataset.qualityMode = "manual";
  canvas.dataset.qualityLevel = next;
  required<HTMLButtonElement>("#btn-quality").title = "手动画质，本次会话不再自动调整";
  showToast(`已选「${QUALITY_PROFILES[next].label}」画质，本次会话保持手动控制`);
}

function bindUi(): void {
  buildDirectory();
  required<HTMLButtonElement>("#btn-directory").addEventListener("click", openDirectory);
  required<HTMLButtonElement>("#btn-close-directory").addEventListener("click", () => directoryDialog.close());
  directoryDialog.addEventListener("click", event => { if (event.target === directoryDialog) directoryDialog.close(); });
  required<HTMLButtonElement>("#btn-focus").addEventListener("click", () => setFocusedView(!focusedView));
  required<HTMLButtonElement>("#btn-restore-ui").addEventListener("click", () => setFocusedView(false));
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-ark-detail]")) {
    button.addEventListener("click", () => selectArkDetail(button.dataset.arkDetail as ArkDetail));
  }
  required<HTMLButtonElement>("#btn-walk").addEventListener("click", () => startWalk());
  required<HTMLButtonElement>("#btn-open-camp").addEventListener("click", observeCamp);
  required<HTMLButtonElement>("#btn-camp-return").addEventListener("click", returnHome);
  required<HTMLButtonElement>("#btn-camp-motion").addEventListener("click", () => {
    world.setCampMoving(!world.getCampMoving());
    syncCampHud();
  });
  required<HTMLButtonElement>("#btn-leave-walk").addEventListener("click", returnHome);
  for (const id of ["#btn-open-exhibit", "#btn-tour-exhibit", "#btn-veil-exhibit"])
    required<HTMLButtonElement>(id).addEventListener("click", inspectArk);
  required<HTMLButtonElement>("#btn-exhibit-return").addEventListener("click", leaveExhibit);
  required<HTMLButtonElement>("#btn-exhibit-reset").addEventListener("click", () => selectArkDetail("overall"));
  required<HTMLButtonElement>("#btn-exhibit-evidence").addEventListener("click", () => {
    sourceDialog.showModal();
    sourceDialog.scrollTop = 0;
  });
  required<HTMLButtonElement>("#btn-exhibit-comparison").addEventListener("click", () => {
    sourceDialog.showModal();
    required<HTMLElement>("#source-dialog-related").scrollIntoView({block:"start"});
  });
  bindWalkStick();
  required<HTMLButtonElement>("#btn-start").addEventListener("click", () => openStation(0));
  required<HTMLButtonElement>("#btn-free").addEventListener("click", () => {
    hero.classList.add("is-hidden");
    closeTour(false);
    world.overview();
    showToast("自由观察：拖动旋转 · 滚轮或双指缩放");
  });
  required<HTMLButtonElement>("#btn-overview").addEventListener("click", returnHome);
  required<HTMLButtonElement>("#btn-close-tour").addEventListener("click", () => closeTour(false));
  required<HTMLButtonElement>("#btn-prev").addEventListener("click", () => stepStation(-1));
  required<HTMLButtonElement>("#btn-next").addEventListener("click", () => stepStation(1));
  required<HTMLButtonElement>("#btn-note").addEventListener("click", (event) => {
    const note = required<HTMLElement>("#tour-note");
    note.hidden = !note.hidden;
    (event.currentTarget as HTMLButtonElement).textContent = note.hidden ? "复原说明" : "收起说明";
    (event.currentTarget as HTMLButtonElement).ariaExpanded = String(!note.hidden);
  });
  required<HTMLButtonElement>("#btn-cutaway").addEventListener("click", (event) => {
    world.setCutaway(!world.getCutaway());
    (event.currentTarget as HTMLButtonElement).ariaPressed = String(world.getCutaway());
    showToast(world.getCutaway() ? "帐幕南侧已剖开" : "帐幕外层已复原");
  });
  required<HTMLButtonElement>("#btn-time").addEventListener("click", (event) => {
    world.setNight(!world.getNight());
    (event.currentTarget as HTMLButtonElement).ariaPressed = String(world.getNight());
    required<HTMLElement>("#btn-time span").textContent = world.getNight() ? "日出" : "黄昏";
  });
  required<HTMLButtonElement>("#btn-compass").addEventListener("click", toggleCompass);
  required<HTMLButtonElement>("#btn-quality").addEventListener("click", cycleQuality);
  required<HTMLButtonElement>("#btn-info").addEventListener("click", () => {
    if (view === "walk") world.setWalkPaused(true);
    infoDialog.showModal();
  });
  required<HTMLButtonElement>("#btn-close-info").addEventListener("click", () => infoDialog.close());
  required<HTMLButtonElement>("#btn-source-detail").addEventListener("click", () => {
    if (nearbyStation !== null) {
      if (view === "walk") world.setWalkPaused(true);
      sourceDialog.showModal();
      sourceDialog.scrollTop = 0;
    }
  });
  for (const dialog of [infoDialog, sourceDialog, directoryDialog]) dialog.addEventListener("close", () => {
    if (view === "walk" && !sourceDialog.open && !infoDialog.open && !directoryDialog.open) {
      world.setWalkPaused(false);
      canvas.focus({ preventScroll: true });
    }
  });
  required<HTMLButtonElement>("#btn-close-source").addEventListener("click", () => sourceDialog.close());
  infoDialog.addEventListener("click", (event) => {
    if (event.target === infoDialog) infoDialog.close();
  });
  sourceDialog.addEventListener("click", (event) => {
    if (event.target === sourceDialog) sourceDialog.close();
  });
  addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLElement && event.target.isContentEditable)) return;
    if (infoDialog.open || sourceDialog.open || directoryDialog.open) return;
    if (event.code === "KeyH" && !event.repeat) {
      event.preventDefault();
      setFocusedView(!focusedView);
      return;
    }
    if (focusedView) {
      if (event.key === "Escape") { event.preventDefault(); setFocusedView(false); }
      return;
    }
    if (event.code === "KeyM" && !event.repeat) { event.preventDefault(); openDirectory(); return; }
    if (observingCamp && event.key === "Escape") { event.preventDefault(); returnHome(); return; }
    if (view !== "orbit" && event.key === "Escape") {
      if (view === "walk") returnHome(); else leaveExhibit();
      return;
    }
    if (view === "walk" && event.code === "KeyE" && !event.repeat) {
      if (nearbyStation === veilIndex) inspectArk();
      else if (nearbyStation !== null) required<HTMLButtonElement>("#btn-source-detail").click();
    }
    if (view === "exhibit" || (view === "walk" && !["g", "t"].includes(event.key.toLowerCase()))) return;
    if (event.key === "n" || event.key === "N") stepStation(1);
    if (event.key === "p" || event.key === "P") stepStation(-1);
    if (event.key === "c" || event.key === "C") required<HTMLButtonElement>("#btn-cutaway").click();
    if (event.key === "t" || event.key === "T") required<HTMLButtonElement>("#btn-time").click();
    if (event.key === "g" || event.key === "G") required<HTMLButtonElement>("#btn-compass").click();
    if (event.key === "Escape") {
      if (infoDialog.open) infoDialog.close();
      else if (sourceDialog.open) sourceDialog.close();
      else closeTour(false);
    }
  });
}

function bindWalkStick() {
  const pad = required<HTMLElement>("#walk-stick");
  const thumb = required<HTMLElement>("#walk-stick i");
  let active: number | null = null;
  const move = (e: PointerEvent) => {
    if (active !== e.pointerId) return;
    const box = pad.getBoundingClientRect();
    const x = (e.clientX - box.left - box.width / 2) / (box.width * .37);
    const y = (e.clientY - box.top - box.height / 2) / (box.height * .37);
    const scale = Math.max(1, Math.hypot(x, y));
    world.setWalkInput(x / scale, -y / scale);
    thumb.style.transform = `translate(${x / scale * 23}px,${y / scale * 23}px)`;
  };
  pad.addEventListener("pointerdown", e => {
    if (active !== null) return;
    active = e.pointerId; pad.setPointerCapture(active); move(e);
  });
  pad.addEventListener("pointermove", move);
  const release = () => {
    active = null;
    thumb.style.transform = "";
    world.setWalkInput(0, 0);
  };
  pad.addEventListener("lostpointercapture", release);
  window.addEventListener("blur", release);
}

async function boot(): Promise<void> {
  const profile = QUALITY_PROFILES[manualQuality ?? detectQuality()];
  qualityLabel.textContent = profile.label;
  try {
    world = await createWorld(canvas, profile, (progress, status) => {
      loadingProgress.style.width = `${progress}%`;
      loadingStatus.textContent = status;
    });
    world.onStationPicked(openStation);
    world.onProximityChanged(showHistoricalReference);
    world.onHeadingChanged(updateCompass);
    bindUi();
    const params = new URL(location.href).searchParams;
    const requested = params.get("station");
    const index = STATIONS.findIndex((station) => station.key === requested);
    if (index >= 0) openStation(index);
    else if (params.get("view") === "walk") startWalk();
    else if (params.get("view") === "exhibit") inspectArk();
    else if (params.get("view") === "camp") observeCamp();

    loading.classList.add("is-done");
    window.setTimeout(() => loading.remove(), 800);
    adaptiveQuality.reset(performance.now());
    canvas.dataset.qualityMode = manualQuality ? "manual" : "auto";
    canvas.dataset.qualityLevel = profile.level;
    required<HTMLButtonElement>("#btn-quality").title = manualQuality
      ? "手动画质，本次会话不再自动调整" : "持续低帧率时自动降低画质；点击可手动选择";
    document.addEventListener("visibilitychange", () => adaptiveQuality.reset(performance.now()));
    window.setInterval(() => {
      const fps = Math.round(world.engine.getFps());
      const next = adaptiveQuality.sample(performance.now(), world.engine.getFps(), document.visibilityState === "visible", world.getQuality());
      if (next) {
        world.setQuality(next);
        qualityLabel.textContent = `${QUALITY_PROFILES[next].label}·自动`;
        canvas.dataset.qualityLevel = next;
        canvas.dataset.qualityMode = "auto-downgraded";
        showToast(`为保持流畅，已自动切换「${QUALITY_PROFILES[next].label}」画质，可点击画质手动选择`);
      }
      const assetNotice = canvas.dataset.arkAsset === "procedural-fallback" ? " · 约柜模型未加载（旧模型）" : "";
      runtimeLabel.textContent = `实时渲染${assetNotice} · ${fps} FPS · ${QUALITY_PROFILES[world.getQuality()].label}画质`;
      if (observingCamp) syncCampHud();
    }, 700);
  } catch (error) {
    console.error(error);
    loadingProgress.style.width = "100%";
    loadingStatus.textContent = "渲染初始化失败，请使用支持 WebGL 2 的新版 Chrome / Edge / Firefox";
    loading.querySelector("p")!.textContent = "无法进入场景";
  }
}

void boot();
