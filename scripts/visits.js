import { currentWinner, triggerConfetti } from "./draw.js";
import { KOREA_REGIONS } from "./regions.js";
import { playTickSound } from "./sound.js";
import { appState, getEntry, getRegionKey, getTodayStr, isVisited, saveState, toggleVisit } from "./state.js";
import { escapeHtml, showToast } from "./ui.js";

const filterButtonIds = { all: "filterAllBtn", unvisited: "filterUnvisitedBtn", visited: "filterVisitedBtn" };
const openAccordions = new Set(["gyeonggi"]); // 도감에서 펼쳐진 시·도 ID
let dexFilter = "all";
let editingTarget = null; // 모달에서 편집 중인 { sidoId, sidoName, subName }

function setDexFilter(filter, onVisitChange) {
  dexFilter = filter;
  for (const [value, id] of Object.entries(filterButtonIds)) {
    document.getElementById(id).className = value === filter
      ? "px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-slate-800 shadow-sm transition"
      : "px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition";
  }
  renderDex(onVisitChange);
}

function toggleAccordion(sidoId, onVisitChange) {
  if (openAccordions.has(sidoId)) {
    openAccordions.delete(sidoId);
  } else {
    openAccordions.add(sidoId);
  }
  renderDex(onVisitChange);
}

export function renderDex(onVisitChange) {
  const container = document.getElementById("dexContainer");
  const query = document.getElementById("dexSearchInput").value.trim().toLowerCase();
  container.innerHTML = "";

  let matchAnySido = false;

  KOREA_REGIONS.forEach((sido) => {
    const total = sido.items.length;
    const doneCount = sido.items.filter((sub) => isVisited(sido.id, sub)).length;
    const pct = Math.round((doneCount / total) * 100);

    // 필터 및 검색 적용
    const filteredItems = sido.items.filter((sub) => {
      const entry = getEntry(sido.id, sub);
      if (dexFilter === "visited" && !entry.visited) return false;
      if (dexFilter === "unvisited" && entry.visited) return false;

      if (query) {
        const hay = `${sido.name} ${sub} ${entry.memo || ""}`.toLowerCase();
        return hay.includes(query);
      }
      return true;
    });

    if (filteredItems.length === 0) return;
    matchAnySido = true;

    const isOpen = query.length > 0 || openAccordions.has(sido.id);

    const card = document.createElement("div");
    card.className = "bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden";

    // 아코디언 헤더
    const header = document.createElement("button");
    header.type = "button";
    header.addEventListener("click", () => toggleAccordion(sido.id, onVisitChange));
    header.className = "w-full p-4 sm:px-6 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition text-left";
    header.innerHTML = `
      <div class="flex items-center gap-3 min-w-0">
        <span class="w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 ${
          doneCount === total
            ? "bg-emerald-100 text-emerald-700"
            : "bg-slate-100 text-slate-700"
        }">
          ${pct}%
        </span>
        <div class="min-w-0">
          <div class="font-extrabold text-sm sm:text-base text-slate-800 truncate">${sido.name}</div>
          <div class="text-xs text-slate-500">${doneCount} / ${total} 지역 방문 완료</div>
        </div>
      </div>

      <div class="flex items-center gap-3 shrink-0">
        <div class="hidden sm:block w-28 h-2 bg-slate-100 rounded-full overflow-hidden">
          <div class="h-full ${doneCount === total ? "bg-emerald-500" : "bg-indigo-500"}" style="width: ${pct}%"></div>
        </div>
        <i data-lucide="${isOpen ? "chevron-up" : "chevron-down"}" class="w-5 h-5 text-slate-400"></i>
      </div>
    `;
    card.appendChild(header);

    // 아코디언 바디
    if (isOpen) {
      const body = document.createElement("div");
      body.className = "p-4 sm:px-6 pt-2 pb-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 bg-slate-50/40";

      filteredItems.forEach((sub) => {
        const entry = getEntry(sido.id, sub);
        const itemCard = document.createElement("div");
        itemCard.className = `p-3 rounded-2xl border transition flex items-start justify-between gap-2 ${
          entry.visited
            ? "bg-emerald-50/60 border-emerald-200"
            : "bg-white border-slate-200/80 hover:border-slate-300"
        }`;

        itemCard.innerHTML = `
          <div class="flex items-start gap-2.5 min-w-0 flex-1">
            <button type="button" data-visit-toggle
              class="mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border transition shrink-0 ${
                entry.visited
                  ? "bg-emerald-500 border-emerald-500 text-white"
                  : "bg-white border-slate-300 hover:border-emerald-400"
              }"
              aria-label="${sub} 방문 체크">
              ${entry.visited ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ""}
            </button>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold ${entry.visited ? "text-emerald-950" : "text-slate-800"} break-keep">
                ${sub}
              </div>
              ${entry.date ? `<div class="text-[11px] text-emerald-700 font-medium mt-0.5">📅 ${escapeHtml(entry.date)}</div>` : ""}
              ${entry.memo ? `<div class="text-xs text-slate-600 mt-1 line-clamp-2 break-keep">💬 ${escapeHtml(entry.memo)}</div>` : ""}
            </div>
          </div>

          <button type="button" data-memo-edit
            class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition shrink-0"
            title="방문 날짜 및 메모 편집">
            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
          </button>
        `;
        itemCard.querySelector("[data-visit-toggle]").addEventListener("click", () => {
        quickToggleVisited(sido.id, sub, onVisitChange);
      });
      itemCard.querySelector("[data-memo-edit]").addEventListener("click", () => {
        openMemoModal(sido.id, sido.name, sub);
      });
      body.appendChild(itemCard);
      });

      card.appendChild(body);
    }

    container.appendChild(card);
  });

  if (!matchAnySido) {
    container.innerHTML = `
      <div class="bg-white rounded-3xl p-10 text-center border border-slate-200/80 text-sm text-slate-400">
        조건에 일치하는 지역이 없습니다.
      </div>
    `;
  }

  lucide.createIcons();
}

function openMemoModal(sidoId, sidoName, subName) {
  editingTarget = { sidoId, sidoName, subName };
  const entry = getEntry(sidoId, subName);

  document.getElementById("memoModalSido").textContent = sidoName;
  document.getElementById("memoModalTitle").textContent = subName;
  document.getElementById("memoVisitedCheck").checked = entry.visited;
  document.getElementById("memoDateInput").value = entry.date || getTodayStr();
  document.getElementById("memoTextInput").value = entry.memo || "";

  const modal = document.getElementById("memoModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeMemoModal() {
  const modal = document.getElementById("memoModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  editingTarget = null;
}

function saveMemoModal(onVisitChange) {
  if (!editingTarget) return;
  const { sidoId, sidoName, subName } = editingTarget;
  const visited = document.getElementById("memoVisitedCheck").checked;
  const date = document.getElementById("memoDateInput").value;
  const memo = document.getElementById("memoTextInput").value.trim();

  appState.visited[getRegionKey(sidoId, subName)] = {
    visited,
    date: visited || memo ? date : "",
    memo
  };
  saveState();
  closeMemoModal();
  onVisitChange();
  showToast(`[${sidoName} ${subName}] 기록이 저장되었습니다!`);
}

export function quickToggleVisited(sidoId, subName, onVisitChange) {
  const visited = toggleVisit(sidoId, subName);
  onVisitChange();
  if (visited) playTickSound("C6");
}

function toggleWinnerVisited(onVisitChange) {
  if (!currentWinner) return;
  const { sidoId, sidoName, subName } = currentWinner;
  const visited = toggleVisit(sidoId, subName);
  onVisitChange();

  if (visited) {
    showToast(`✅ [${sidoName} ${subName}] 방문 완료 처리되었습니다!`);
    triggerConfetti();
  } else {
    showToast("방문 완료 체크가 해제되었습니다.");
  }
}

function openMemoModalForWinner() {
  if (!currentWinner) return;
  openMemoModal(currentWinner.sidoId, currentWinner.sidoName, currentWinner.subName);
}

export function initVisits(onVisitChange) {
  document.getElementById("dexSearchInput").addEventListener("input", () => renderDex(onVisitChange));
  for (const [filter, id] of Object.entries(filterButtonIds)) {
    document.getElementById(id).addEventListener("click", () => setDexFilter(filter, onVisitChange));
  }

  for (const button of document.querySelectorAll("[data-close-memo]")) {
    button.addEventListener("click", closeMemoModal);
  }
  document.getElementById("saveMemoBtn").addEventListener("click", () => saveMemoModal(onVisitChange));
  document.getElementById("markWinnerVisitedBtn").addEventListener("click", () => toggleWinnerVisited(onVisitChange));
  document.getElementById("openWinnerMemoBtn").addEventListener("click", openMemoModalForWinner);
}
