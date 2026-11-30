import { KOREA_REGIONS } from "./regions.js";
import { playTickSound, playWinFanfare } from "./sound.js";
import { appState, isVisited, saveState } from "./state.js";
import { showToast } from "./ui.js";

let selectedSidoId = null;
export let currentWinner = null; // { sidoId, sidoName, subName }
export let isDrawing = false;

function renderSidoMiniGrid() {
  const container = document.getElementById("sidoMiniGrid");
  container.innerHTML = "";

  KOREA_REGIONS.forEach((sido) => {
    const total = sido.items.length;
    const done = sido.items.filter((sub) => isVisited(sido.id, sub)).length;
    const remain = total - done;
    const isCompleted = remain === 0;
    const isSelected = selectedSidoId === sido.id;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.disabled = isCompleted || isDrawing;
    btn.addEventListener("click", () => selectSidoDirectly(sido.id));

    let cardClass = "p-3 rounded-2xl border text-left transition flex flex-col justify-between ";
    if (isCompleted) {
      cardClass += "bg-emerald-50/70 border-emerald-200 opacity-75 cursor-not-allowed";
    } else if (isSelected) {
      cardClass += "bg-rose-50 border-rose-500 ring-2 ring-rose-200 shadow-xs";
    } else {
      cardClass += "bg-white border-slate-200 hover:border-rose-300 hover:bg-rose-50/30";
    }

    btn.className = cardClass;
    btn.innerHTML = `
      <div class="flex items-center justify-between w-full gap-1">
        <span class="font-bold text-xs sm:text-sm ${isCompleted ? "text-emerald-800" : "text-slate-800"} truncate">
          ${sido.shortName}
        </span>
        ${isCompleted
          ? '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-200/80 text-emerald-800">완주!</span>'
          : `<span class="text-[11px] font-semibold text-slate-500">${done}/${total}</span>`
        }
      </div>
      <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
        <div class="h-full ${isCompleted ? "bg-emerald-500" : "bg-rose-400"}" style="width: ${(done / total) * 100}%"></div>
      </div>
    `;
    container.appendChild(btn);
  });
}

function getAvailableSidos() {
  return KOREA_REGIONS.filter((sido) =>
    sido.items.some((sub) => !isVisited(sido.id, sub))
  );
}

function startSidoDraw() {
  if (isDrawing) return;
  const candidates = getAvailableSidos();
  if (candidates.length === 0) {
    showToast("🎉 축하합니다! 대한민국 228개 모든 지역을 완주하셨습니다!");
    return;
  }

  isDrawing = true;
  const drawBtn = document.getElementById("drawSidoBtn");
  const box = document.getElementById("sidoTicketBox");
  const display = document.getElementById("sidoDisplay");
  const subDisplay = document.getElementById("sidoSubDisplay");

  drawBtn.disabled = true;
  disableStage2Button();
  box.classList.add("animate-shake", "border-rose-500", "bg-rose-50/40");
  subDisplay.textContent = "쪽지함을 힘차게 흔드는 중...";

  const targetSido = candidates[Math.floor(Math.random() * candidates.length)];
  const totalSteps = 22;
  let step = 0;

  function tick() {
    step++;
    const randomItem = candidates[Math.floor(Math.random() * candidates.length)];
    display.textContent = randomItem.name;
    playTickSound(step % 2 === 0 ? "E5" : "G5");

    if (step < totalSteps) {
      // 점점 느려지는 감속 이징
      const delay = 45 + Math.pow(step / totalSteps, 2.2) * 240;
      setTimeout(tick, delay);
    } else {
      // 최종 당첨
      selectedSidoId = targetSido.id;
      display.textContent = `🎊 ${targetSido.name}`;
      display.classList.add("animate-pop");
      setTimeout(() => display.classList.remove("animate-pop"), 500);

      const remainCount = targetSido.items.filter((s) => !isVisited(targetSido.id, s)).length;
      subDisplay.textContent = `남은 세부 여행지 ${remainCount}곳이 기다리고 있어요!`;

      box.classList.remove("animate-shake");
      drawBtn.disabled = false;
      isDrawing = false;

      enableStage2Button();
      renderSidoMiniGrid();
      playTickSound("C6");
    }
  }

  tick();
}

function selectSidoDirectly(sidoId) {
  if (isDrawing) return;
  const sido = KOREA_REGIONS.find((s) => s.id === sidoId);
  if (!sido) return;

  selectedSidoId = sidoId;
  const remainCount = sido.items.filter((s) => !isVisited(sido.id, s)).length;

  document.getElementById("sidoDisplay").textContent = `📍 ${sido.name}`;
  document.getElementById("sidoSubDisplay").textContent = `직접 선택됨 · 남은 세부 여행지 ${remainCount}곳`;
  document.getElementById("sidoTicketBox").classList.add("border-rose-500");

  enableStage2Button();
  renderSidoMiniGrid();
  playTickSound("A5");
}

function enableStage2Button() {
  const goBtn = document.getElementById("goStage2Btn");
  goBtn.disabled = false;
  goBtn.className = "w-full sm:w-auto py-4 px-6 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-base shadow-md transition flex items-center justify-center gap-2 cursor-pointer animate-pop";
}

function disableStage2Button() {
  const goBtn = document.getElementById("goStage2Btn");
  goBtn.disabled = true;
  goBtn.className = "w-full sm:w-auto py-4 px-6 rounded-2xl bg-slate-200 text-slate-400 font-bold text-base transition flex items-center justify-center gap-2 cursor-not-allowed";
}

function proceedToStage2() {
  if (!selectedSidoId || isDrawing) return;
  const sido = KOREA_REGIONS.find((s) => s.id === selectedSidoId);
  if (!sido) return;

  // 스텝퍼 UI 업데이트
  document.getElementById("stepConnector").style.width = "100%";
  document.getElementById("step2Badge").className = "w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm bg-indigo-600 text-white shadow-md shadow-indigo-200 transition";
  document.getElementById("step2Title").className = "text-sm font-bold text-slate-800";

  // 패널 전환
  document.getElementById("stage1Panel").classList.add("hidden");
  document.getElementById("stage2Panel").classList.remove("hidden");

  // 2단계 초기화
  currentWinner = null;
  document.getElementById("winnerMapBtn").classList.add("hidden");
  document.getElementById("winnerActionArea").classList.add("hidden");
  document.getElementById("selectedSidoPill").textContent = `📍 선택된 쪽지함: ${sido.name}`;
  document.getElementById("subTicketHeader").textContent = `${sido.name} 쪽지함`;
  document.getElementById("subDisplay").textContent = "🎫 쪽지를 뽑아주세요";
  document.getElementById("subSubDisplay").textContent = "아래 버튼을 누르면 미방문 세부 지역 중 1곳이 추첨됩니다.";

  renderStage2SubList();
  lucide.createIcons();
}

function backToStage1() {
  if (isDrawing) return;
  document.getElementById("stepConnector").style.width = "0%";
  document.getElementById("step2Badge").className = "w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm bg-slate-200 text-slate-500 transition";
  document.getElementById("step2Title").className = "text-sm font-bold text-slate-400";

  document.getElementById("stage2Panel").classList.add("hidden");
  document.getElementById("stage1Panel").classList.remove("hidden");
  renderSidoMiniGrid();
}

function renderStage2SubList() {
  const sido = KOREA_REGIONS.find((s) => s.id === selectedSidoId);
  if (!sido) return;

  const remain = sido.items.filter((sub) => !isVisited(sido.id, sub)).length;
  document.getElementById("stage2BadgeInfo").textContent = `남은 쪽지: ${remain} / ${sido.items.length}개`;

  const listEl = document.getElementById("stage2SubList");
  listEl.innerHTML = "";

  sido.items.forEach((sub) => {
    const done = isVisited(sido.id, sub);
    const isCurrentWin = currentWinner && currentWinner.sidoId === sido.id && currentWinner.subName === sub;

    const chip = document.createElement("button");
    chip.type = "button";
    chip.dataset.subRegion = sub;
    chip.disabled = isDrawing;
    chip.setAttribute("aria-pressed", String(Boolean(isCurrentWin)));
    let cls = "px-2.5 py-1 rounded-lg text-xs font-semibold border transition hover:border-indigo-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50 ";
    if (isCurrentWin) {
      cls += "bg-amber-100 border-amber-400 text-amber-900 ring-2 ring-amber-300 font-bold";
    } else if (done) {
      cls += "bg-slate-100 border-slate-200 text-slate-400 line-through";
    } else {
      cls += "bg-white border-slate-200 text-slate-700";
    }
    chip.className = cls;
    chip.textContent = sub;
    listEl.appendChild(chip);
  });
}

function startSubDraw(onHistoryChange) {
  if (isDrawing || !selectedSidoId) return;
  const sido = KOREA_REGIONS.find((s) => s.id === selectedSidoId);
  if (!sido) return;

  const candidates = sido.items.filter((sub) => !isVisited(sido.id, sub));
  if (candidates.length === 0) {
    showToast(`${sido.name}의 모든 지역을 이미 방문하셨습니다! 다른 시·도를 골라주세요.`);
    return;
  }

  isDrawing = true;
  const drawBtn = document.getElementById("drawSubBtn");
  const box = document.getElementById("subTicketBox");
  const display = document.getElementById("subDisplay");
  const subDisplay = document.getElementById("subSubDisplay");
  const actionArea = document.getElementById("winnerActionArea");
  const winnerMapBtn = document.getElementById("winnerMapBtn");

  drawBtn.disabled = true;
  renderStage2SubList();
  winnerMapBtn.classList.add("hidden");
  actionArea.classList.add("hidden");
  box.classList.add("animate-shake", "border-indigo-500", "bg-indigo-50/40");
  subDisplay.textContent = `${sido.name} 쪽지함에서 황금 쪽지를 고르는 중...`;

  const targetSub = candidates[Math.floor(Math.random() * candidates.length)];
  const totalSteps = 26;
  let step = 0;

  function tick() {
    step++;
    const randomSub = candidates[Math.floor(Math.random() * candidates.length)];
    display.textContent = randomSub;
    playTickSound(step % 2 === 0 ? "F5" : "A5");

    if (step < totalSteps) {
      const delay = 40 + Math.pow(step / totalSteps, 2.3) * 660;
      setTimeout(tick, delay);
    } else {
      isDrawing = false;
      drawBtn.disabled = false;
      finishSubSelection(sido, targetSub, onHistoryChange);
    }
  }

  tick();
}

function finishSubSelection(sido, targetSub, onHistoryChange) {
  const box = document.getElementById("subTicketBox");
  const display = document.getElementById("subDisplay");
  const subDisplay = document.getElementById("subSubDisplay");
  const winnerMapBtn = document.getElementById("winnerMapBtn");
  box.classList.remove("animate-shake", "bg-indigo-50/40", "border-indigo-500");
  box.classList.add("border-amber-400", "bg-amber-50/30");

  currentWinner = {
    sidoId: sido.id,
    sidoName: sido.name,
    subName: targetSub
  };

  display.textContent = `🎉 ${targetSub}`;
  winnerMapBtn.setAttribute("aria-label", `${targetSub} 지도 보기`);
  winnerMapBtn.classList.remove("hidden");
  display.classList.add("animate-pop");
  setTimeout(() => display.classList.remove("animate-pop"), 500);

  subDisplay.textContent = `이번주 여행지는 [${sido.name} ${targetSub}] 입니다!`;

  // 히스토리 추가
  appState.history.unshift({
    sidoId: sido.id,
    sidoName: sido.name,
    subName: targetSub,
    drawnAt: new Date().toLocaleString("ko-KR", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  });
  if (appState.history.length > 20) appState.history.pop();
  saveState();

  updateWinnerActionUI();
  renderStage2SubList();
  onHistoryChange();
  triggerConfetti();
  playWinFanfare();
}

export function triggerConfetti() {
  if (typeof confetti === "undefined") return;
  confetti({
    particleCount: 85,
    spread: 70,
    origin: { y: 0.6 }
  });
}

export function updateWinnerActionUI() {
  if (!currentWinner) return;
  const actionArea = document.getElementById("winnerActionArea");
  const btn = document.getElementById("markWinnerVisitedBtn");
  actionArea.classList.remove("hidden");

  const done = isVisited(currentWinner.sidoId, currentWinner.subName);
  if (done) {
    btn.className = "w-full sm:w-auto px-5 py-3 rounded-xl bg-slate-700 hover:bg-slate-800 text-white font-bold text-sm transition flex items-center justify-center gap-2";
    btn.innerHTML = `<i data-lucide="check" class="w-4 h-4 text-emerald-400"></i><span>방문 완료됨 (취소하려면 클릭)</span>`;
  } else {
    btn.className = "w-full sm:w-auto px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-200 transition flex items-center justify-center gap-2";
    btn.innerHTML = `<i data-lucide="check-circle-2" class="w-4 h-4"></i><span>이 여행지 방문 완료 체크하기!</span>`;
  }
  lucide.createIcons();
}

export function initDraw(onHistoryChange) {
  document.getElementById("drawSidoBtn").addEventListener("click", startSidoDraw);
  document.getElementById("goStage2Btn").addEventListener("click", proceedToStage2);
  document.getElementById("backToStage1Btn").addEventListener("click", backToStage1);
  document.getElementById("drawSubBtn").addEventListener("click", () => startSubDraw(onHistoryChange));
  document.getElementById("stage2SubList").addEventListener("click", (event) => {
    const targetSub = event.target.closest("button[data-sub-region]")?.dataset.subRegion;
    if (!targetSub || isDrawing) return;
    const sido = KOREA_REGIONS.find((region) => region.id === selectedSidoId);
    if (!sido?.items.includes(targetSub)) return;

    finishSubSelection(sido, targetSub, onHistoryChange);
    document.getElementById("winnerMapBtn").focus();
  });
}

export function renderDraw() {
  renderSidoMiniGrid();
  if (selectedSidoId) renderStage2SubList();
}

export function resetDraw() {
  selectedSidoId = null;
  currentWinner = null;
  backToStage1();
  disableStage2Button();
  document.getElementById("sidoDisplay").textContent = "❓ 두근두근 시·도 뽑기";
  document.getElementById("sidoSubDisplay").textContent = "아래 버튼을 눌러 16개 시·도 중 한 곳을 추첨하거나, 아래 카드에서 직접 골라보세요!";
}
