import { initPartySettings } from "./party.js";
import { initBackup } from "./backup.js";
import { initDraw, renderDraw, resetDraw, updateWinnerActionUI } from "./draw.js";
import { initHistory, renderRecentHistory } from "./history.js";
import { initRecommendations } from "./recommendations.js";
import { KOREA_REGIONS } from "./regions.js";
import { initSound } from "./sound.js";
import { isVisited, loadState } from "./state.js";
import { initVisits, quickToggleVisited, renderDex } from "./visits.js";
import { initWinnerMap } from "./winner-map.js";

function updateDashboard() {
  let totalCount = 0;
  let visitedCount = 0;

  KOREA_REGIONS.forEach((sido) => {
    totalCount += sido.items.length;
    sido.items.forEach((sub) => {
      if (isVisited(sido.id, sub)) visitedCount++;
    });
  });

  const pct = totalCount === 0 ? 0 : ((visitedCount / totalCount) * 100).toFixed(1);
  document.getElementById("totalProgressText").textContent = `${visitedCount} / ${totalCount} 지역 (${pct}%)`;
  document.getElementById("remainingText").textContent = `남은 여행지: ${totalCount - visitedCount}곳`;
  document.getElementById("totalProgressBar").style.width = `${pct}%`;

  renderDraw();
  renderHistory();
  if (!document.getElementById("viewDex").classList.contains("hidden")) {
    renderDex(refreshVisits);
  }
}

function renderHistory() {
  renderRecentHistory((sidoId, subName) => quickToggleVisited(sidoId, subName, refreshVisits));
}

function refreshVisits() {
  updateWinnerActionUI();
  updateDashboard();
}

function switchTab(tab) {
  const drawBtn = document.getElementById("tabDrawBtn");
  const dexBtn = document.getElementById("tabDexBtn");
  const viewDraw = document.getElementById("viewDraw");
  const viewDex = document.getElementById("viewDex");

  if (tab === "draw") {
    drawBtn.className = "flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition shadow-sm bg-white text-rose-600";
    dexBtn.className = "flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition text-slate-600 hover:text-slate-900";
    viewDraw.classList.remove("hidden");
    viewDex.classList.add("hidden");
  } else {
    dexBtn.className = "flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition shadow-sm bg-white text-indigo-600";
    drawBtn.className = "flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition text-slate-600 hover:text-slate-900";
    viewDex.classList.remove("hidden");
    viewDraw.classList.add("hidden");
    renderDex(refreshVisits);
  }
  lucide.createIcons();
}

async function loadView(file) {
  const url = new URL("../views/" + file, import.meta.url);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`화면을 불러오지 못했습니다 (${file}: ${response.status}).`);
  return response.text();
}

async function startApp() {
  const content = document.getElementById("travelContent");
  const loading = document.getElementById("travelLoading");

  try {
    const [draw, checklist, dialogs] = await Promise.all([
      loadView("draw.html"),
      loadView("checklist.html"),
      loadView("dialogs.html"),
    ]);

    content.insertAdjacentHTML("beforeend", draw + checklist);
    document.getElementById("toastContainer").insertAdjacentHTML("beforebegin", dialogs);

    loadState();
    initSound();
    initDraw(renderHistory);
    initHistory(renderHistory);
    initVisits(refreshVisits);
    initWinnerMap();
    initRecommendations();
    initPartySettings();
    initBackup({
      onImport: updateDashboard,
      onReset: () => {
        resetDraw();
        updateDashboard();
      },
    });
    document.getElementById("tabDrawBtn").addEventListener("click", () => switchTab("draw"));
    document.getElementById("tabDexBtn").addEventListener("click", () => switchTab("dex"));
    updateDashboard();
    lucide.createIcons();

    for (const id of ["soundToggleBtn", "openPartySettingsBtn", "openDataModalBtn", "tabDrawBtn", "tabDexBtn"]) {
      document.getElementById(id).disabled = false;
    }
    loading.remove();
  } catch (error) {
    console.error("여행 화면 초기화 실패:", error);
    loading.textContent = "여행 화면을 불러오지 못했습니다. 페이지를 새로고침해 주세요.";
  } finally {
    content.removeAttribute("aria-busy");
  }
}

startApp();
