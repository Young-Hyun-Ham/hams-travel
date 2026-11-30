const STORAGE_KEY = "korea_family_travel_draw_v1";

export const appState = {
  visited: {}, // key: `${sidoId}::${subName}`, value: { visited: true, date: 'YYYY-MM-DD', memo: '' }
  history: [], // [{ sidoId, sidoName, subName, drawnAt }]
  soundEnabled: true
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      appState.visited = parsed.visited || {};
      appState.history = parsed.history || [];
      appState.soundEnabled = parsed.soundEnabled !== undefined ? parsed.soundEnabled : true;
    }
  } catch (e) {
    console.error("데이터 로드 실패:", e);
  }
}

export function saveState(state = appState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    console.error("데이터 저장 실패:", e);
    return false;
  }
}

export function getRegionKey(sidoId, subName) {
  return `${sidoId}::${subName}`;
}

export function isVisited(sidoId, subName) {
  const entry = appState.visited[getRegionKey(sidoId, subName)];
  return Boolean(entry && entry.visited);
}

export function getEntry(sidoId, subName) {
  return appState.visited[getRegionKey(sidoId, subName)] || { visited: false, date: "", memo: "" };
}

export function getTodayStr() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function toggleVisit(sidoId, subName) {
  const prev = getEntry(sidoId, subName);
  const visited = !prev.visited;

  appState.visited[getRegionKey(sidoId, subName)] = {
    visited,
    date: visited ? (prev.date || getTodayStr()) : prev.date,
    memo: prev.memo || ""
  };
  saveState();
  return visited;
}
