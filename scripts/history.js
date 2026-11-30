import { appState, isVisited, saveState } from "./state.js";
import { escapeHtml, showToast } from "./ui.js";

export function renderRecentHistory(onToggleVisited) {
  const container = document.getElementById("recentHistoryList");
  if (appState.history.length === 0) {
    container.innerHTML = `
      <div class="text-center py-6 text-xs text-slate-400">
        아직 추첨 기록이 없습니다. 위에서 첫 번째 여행지를 뽑아보세요!
      </div>
    `;
    return;
  }

  container.innerHTML = "";
  appState.history.slice(0, 6).forEach((item) => {
    const done = isVisited(item.sidoId, item.subName);
    const row = document.createElement("div");
    row.className = "flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100";
    row.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-100 text-indigo-700 shrink-0">
          ${escapeHtml(item.sidoName)}
        </span>
        <span class="font-bold text-sm text-slate-800 truncate">${escapeHtml(item.subName)}</span>
        <span class="text-[11px] text-slate-400 shrink-0">${escapeHtml(item.drawnAt)}</span>
      </div>
      <button type="button"
        class="px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 transition ${
          done
            ? "bg-emerald-100 text-emerald-700"
            : "bg-white border border-slate-200 text-slate-600 hover:border-emerald-400"
        }">
        ${done ? "✓ 방문완료" : "방문체크"}
      </button>
    `;
    row.querySelector("button").addEventListener("click", () => onToggleVisited(item.sidoId, item.subName));
    container.appendChild(row);
  });
}

function clearHistory(onHistoryChange) {
  appState.history = [];
  saveState();
  onHistoryChange();
  showToast("최근 추첨 히스토리를 비웠습니다.");
}

export function initHistory(onHistoryChange) {
  document.getElementById("clearHistoryBtn").addEventListener("click", () => clearHistory(onHistoryChange));
}
