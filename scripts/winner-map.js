import { currentWinner, isDrawing } from "./draw.js";

const winnerTownFilters = {
  "조치원권역 (북부)": "emd_kor_nm = '조치원읍'",
  "정부청사·나성권역": "emd_kor_nm IN ('어진동','나성동')",
  "보람·소담권역": "emd_kor_nm IN ('보람동','소담동')",
  "연서·장군권역": "emd_kor_nm IN ('연서면','장군면')",
  "제주시 동지역 (신·구제주)": "sig_kor_nm = '제주시' AND emd_kor_nm LIKE '%동'",
  "제주시 읍·면 (애월·한림·조천·구좌)": "sig_kor_nm = '제주시' AND emd_kor_nm IN ('애월읍','한림읍','조천읍','구좌읍')",
  "서귀포시 동지역 (중문·시내)": "sig_kor_nm = '서귀포시' AND emd_kor_nm LIKE '%동'",
  "서귀포시 읍·면 (성산·표선·안덕·대정)": "sig_kor_nm = '서귀포시' AND emd_kor_nm IN ('성산읍','표선면','안덕면','대정읍')",
};

function getWinnerBoundaryUrl(winner) {
  const townFilter = winnerTownFilters[winner.subName];
  const layer = townFilter ? "GEMD_view" : "SGG_view";
  const district = winner.subName.replace(/^광주권 /, "").replaceAll("'", "''");
  const province = winner.sidoName.replaceAll("'", "''");
  const areaFilter = townFilter || `(sig_kor_nm = '${district}' OR sig_kor_nm LIKE '${district} %')`;
  const params = new URLSearchParams({
    where: `ctp_kor_nm = '${province}' AND ${areaFilter}`,
    f: "geojson",
    outFields: "objectid",
    returnGeometry: "true",
    outSR: "4326",
    geometryPrecision: "4",
    maxAllowableOffset: "0.001",
  });
  return `https://portal.esrikr.com/arcgis/rest/services/Hosted/${layer}/FeatureServer/0/query?${params}`;
}

export function initWinnerMap() {
  const winnerMapDialog = document.getElementById("winnerMapDialog");
  const winnerMapCanvas = document.getElementById("winnerMapCanvas");
  const winnerMapStatus = document.getElementById("winnerMapStatus");
  const winnerMapBoundaries = new Map();
  let winnerMap = null;
  let winnerMapRequest = null;

  async function openWinnerMap() {
    if (!currentWinner || isDrawing || winnerMapDialog.open) return;

    const winner = currentWinner;
    const title = `${winner.sidoName} ${winner.subName}`;
    const boundsUrl = getWinnerBoundaryUrl(winner);
    document.getElementById("winnerMapTitle").textContent = title;
    document.getElementById("winnerMapExternalLink").href = `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: title })}`;
    winnerMapStatus.textContent = "당첨 지역 지도를 불러오는 중이에요…";
    winnerMapStatus.hidden = false;
    winnerMapCanvas.hidden = true;
    winnerMapDialog.showModal();

    const request = new AbortController();
    winnerMapRequest = request;
    const timeout = setTimeout(() => request.abort(), 15000);

    try {
      let boundary = winnerMapBoundaries.get(boundsUrl);
      if (!boundary) {
        const response = await fetch(boundsUrl, { signal: request.signal });
        if (!response.ok) throw new Error("행정 경계 요청 실패");
        boundary = await response.json();
      }
      if (winnerMapRequest !== request) return;
      if (!boundary.features?.length) throw new Error("행정 경계 없음");

      const outline = L.geoJSON(boundary, { style: { color: "#4338ca", weight: 2, fillOpacity: 0.22 } });
      const bounds = outline.getBounds();
      if (!bounds.isValid()) throw new Error("잘못된 행정 경계");
      winnerMapBoundaries.set(boundsUrl, boundary);
      winnerMapCanvas.hidden = false;
      winnerMap = L.map(winnerMapCanvas, { scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(winnerMap);
      outline.addTo(winnerMap);
      winnerMap.fitBounds(bounds, { padding: [24, 24], maxZoom: 14 });
      winnerMapStatus.hidden = true;
    } catch {
      if (winnerMapRequest !== request) return;
      winnerMap?.remove();
      winnerMap = null;
      winnerMapCanvas.hidden = true;
      winnerMapStatus.textContent = "지도를 불러오지 못했어요. 아래 링크에서 당첨 지역을 검색할 수 있습니다.";
    } finally {
      clearTimeout(timeout);
      if (winnerMapRequest === request) winnerMapRequest = null;
    }
  }

  function closeWinnerMap() {
    winnerMapRequest?.abort();
    winnerMapRequest = null;
    winnerMap?.remove();
    winnerMap = null;
    winnerMapDialog.close();
  }

  winnerMapDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeWinnerMap();
  });

  document.getElementById("winnerMapBtn").addEventListener("click", openWinnerMap);
  document.getElementById("closeWinnerMapBtn").addEventListener("click", closeWinnerMap);
}
