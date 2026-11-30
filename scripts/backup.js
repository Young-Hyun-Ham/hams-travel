import { isDrawing } from "./draw.js";
import { appState, getTodayStr, saveState } from "./state.js";
import { showToast } from "./ui.js";

export function initBackup({ onImport, onReset }) {
  const dataModal = document.getElementById("dataModal");
  const resetConfirmModal = document.getElementById("resetConfirmModal");
  const resetConfirmInput = document.getElementById("resetConfirmInput");
  const resetConfirmCancel = document.getElementById("resetConfirmCancel");
  const resetConfirmDelete = document.getElementById("resetConfirmDelete");
  const resetConfirmStatus = document.getElementById("resetConfirmStatus");
  let pendingDataImports = 0;

  function openDataModal() {
    dataModal.classList.remove("hidden");
    dataModal.classList.add("flex");
    lucide.createIcons();
  }

  function closeDataModal() {
    dataModal.classList.add("hidden");
    dataModal.classList.remove("flex");
    closeResetConfirmModal();
    document.getElementById("openDataModalBtn").focus();
  }

  function exportJsonData() {
    const dataStr = JSON.stringify(appState, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `korea-travel-record-${getTodayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("백업 JSON 파일이 다운로드되었습니다.");
  }

  function importJsonData(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || typeof parsed.visited !== "object") {
          throw new Error("올바르지 않은 백업 파일 형식입니다.");
        }
        appState.visited = parsed.visited || {};
        appState.history = Array.isArray(parsed.history) ? parsed.history : [];
        saveState();
        onImport();
        closeDataModal();
        showToast("✅ 백업 데이터를 성공적으로 복원했습니다!");
      } catch (err) {
        showToast("❌ 파일을 읽을 수 없습니다. 올바른 JSON 백업 파일인지 확인해주세요.");
      }
    };
    reader.onloadend = () => {
      pendingDataImports--;
    };
    reader.readAsText(file);
    pendingDataImports++;
    event.target.value = "";
  }

  function handleResetData() {
    resetConfirmInput.value = "";
    resetConfirmDelete.disabled = true;
    resetConfirmStatus.textContent = "";

    dataModal.inert = true;
    resetConfirmModal.classList.remove("hidden");
    resetConfirmModal.classList.add("flex");
    resetConfirmInput.focus();
  }

  function closeResetConfirmModal() {
    resetConfirmModal.classList.add("hidden");
    resetConfirmModal.classList.remove("flex");
    dataModal.inert = false;

    if (!dataModal.classList.contains("hidden")) {
      document.getElementById("resetConfirmBtn").focus();
    }
  }

  function confirmResetData() {
    if (resetConfirmModal.classList.contains("hidden") || resetConfirmInput.value !== "삭제") return;

    if (isDrawing || pendingDataImports > 0) {
      resetConfirmStatus.textContent = "진행 중인 추첨이나 복원이 끝난 뒤 다시 시도해 주세요.";
      return;
    }

    const resetState = { ...appState, visited: {}, history: [] };
    if (!saveState(resetState)) {
      resetConfirmStatus.textContent = "브라우저에 변경 사항을 저장할 수 없습니다. 다시 시도해 주세요.";
      return;
    }

    Object.assign(appState, resetState);
    onReset();
    closeDataModal();
    showToast("모든 방문 기록이 초기화되었습니다.");
  }

  resetConfirmInput.addEventListener("input", () => {
    resetConfirmDelete.disabled = resetConfirmInput.value !== "삭제";
    resetConfirmStatus.textContent = "";
  });
  resetConfirmCancel.addEventListener("click", closeResetConfirmModal);
  resetConfirmDelete.addEventListener("click", confirmResetData);

  resetConfirmModal.addEventListener("keydown", (event) => {
    if (event.isComposing) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeResetConfirmModal();
    }

    if (event.key === "Tab") {
      const lastButton = resetConfirmDelete.disabled ? resetConfirmCancel : resetConfirmDelete;
      const edge = event.shiftKey ? resetConfirmInput : lastButton;

      if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? lastButton : resetConfirmInput).focus();
      }
    }
  });

  document.getElementById("openDataModalBtn").addEventListener("click", openDataModal);
  document.getElementById("closeDataModalBtn").addEventListener("click", closeDataModal);
  document.getElementById("exportDataBtn").addEventListener("click", exportJsonData);
  document.getElementById("importDataInput").addEventListener("change", importJsonData);
  document.getElementById("resetConfirmBtn").addEventListener("click", handleResetData);
}
