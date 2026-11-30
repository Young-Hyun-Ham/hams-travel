import { loadParty } from "./party.js";
import { currentWinner, isDrawing } from "./draw.js";

function createPlaceHeading(number, placeName, region) {
  const heading = document.createElement("span");
  heading.className = "inline-flex w-full items-center justify-between gap-2 whitespace-normal align-middle";

  const title = document.createElement("strong");
  title.className = "min-w-0";
  title.textContent = `${number} ${placeName}`;

  const mapLink = document.createElement("a");
  const query = encodeURIComponent(`${region} ${placeName}`);
  mapLink.href = `https://map.naver.com/p/search/${query}`;
  mapLink.target = "_blank";
  mapLink.rel = "noopener noreferrer";
  mapLink.className = "shrink-0 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600";
  mapLink.textContent = "네이버 지도";
  mapLink.setAttribute("aria-label", `${placeName} 네이버 지도에서 검색 (새 탭)`);

  heading.append(title, mapLink);
  return heading;
}

export function initRecommendations() {
  const recommendationModal = document.getElementById("recommendationModal");
  const recommendationMessage = document.getElementById("recommendationMessage");
  const recommendationKeyForm = document.getElementById("recommendationKeyForm");
  const recommendationKeyInput = document.getElementById("recommendationKeyInput");
  const recommendationRetry = document.getElementById("recommendationRetry");
  let recommendationContext = null;
  let recommendationController = null;
  let recommendationApiKey = "";

  function openRecommendationModal(type) {
    if (!currentWinner || isDrawing || recommendationModal.open) return;

    const region = `${currentWinner.sidoName} ${currentWinner.subName}`;
    recommendationContext = { region, type };
    document.getElementById("recommendationTitle").textContent = type === "restaurants" ? "추천 맛집" : "추천 여행지";
    document.getElementById("recommendationRegion").textContent = region;
    recommendationModal.showModal();
    loadRecommendation();
  }

  function closeRecommendationModal() {
    recommendationController?.abort();
    recommendationController = null;
    recommendationKeyForm.reset();
    recommendationKeyForm.hidden = true;
    recommendationRetry.hidden = true;
    recommendationModal.close();
  }

  function showRecommendationKeyForm(message) {
    recommendationMessage.textContent = message;
    recommendationKeyForm.hidden = false;
    recommendationKeyInput.focus();
  }

  async function loadRecommendation() {
    if (!recommendationModal.open || recommendationController) return;

    if (recommendationKeyForm.contains(document.activeElement) ||
        document.activeElement === recommendationRetry) {
      recommendationModal.querySelector("[autofocus]")?.focus();
    }

    recommendationKeyForm.hidden = true;
    recommendationRetry.hidden = true;
    recommendationMessage.textContent = "Gemini가 추천을 찾고 있어요…";

    const controller = new AbortController();
    recommendationController = controller;
    const timeout = setTimeout(() => {
      controller.abort(new DOMException("응답 시간 초과", "TimeoutError"));
    }, 30000);
    const { region, type } = recommendationContext;

    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region, type, party: loadParty(), apiKey: recommendationApiKey || undefined }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (recommendationController !== controller) return;

      if (data?.code === "GEMINI_KEY_REQUIRED") {
        showRecommendationKeyForm("Gemini API 키를 입력해 주세요.");
        return;
      }

      if (data?.code === "GEMINI_KEY_INVALID") {
        recommendationApiKey = "";
        showRecommendationKeyForm("Gemini API 키 또는 사용 권한을 확인해 주세요.");
        return;
      }

      if (!response.ok || typeof data?.text !== "string") {
        recommendationMessage.textContent = response.status === 429
          ? "Gemini 사용 한도에 도달했습니다. 잠시 후 다시 시도해 주세요."
          : "추천을 불러오지 못했습니다. 다시 시도해 주세요.";
        recommendationRetry.hidden = false;
        return;
      }

      if (type === "restaurants" || type === "attractions") {
        // 흰 배경에서도 읽기 쉽도록 어두운 무지개색을 사용합니다.
        const rainbowColors = [
          "#b91c1c", "#a14109", "#854d0e", "#166534",
          "#1d4ed8", "#3730a3", "#7e22ce",
        ];
        const nodes = data.text.split(/\r?\n/).map((line, lineIndex) => {
          const row = document.createDocumentFragment();
          if (lineIndex > 0) row.append("\n");

          const title = line.trim();
          const place = title.match(/^\*\*(\d+[.)])[ \t]+([^*]+)\*\*$/)
            ?? title.match(/^(\d+[.)])[ \t]+\*\*([^*]+)\*\*$/);
          if (place && place[2].trim()) {
            row.append(createPlaceHeading(place[1], place[2].trim(), region));
            return row;
          }

          const parts = line.split(/(\*\*(?:주소|대표메뉴)\*\*[ \t]*[:：][ \t]*.+|\*\*[^*]+\*\*)/g);
          const content = parts.map((part, index) => {
            if (index % 2 === 0) return part;

            const bold = document.createElement("strong");
            const field = part.match(/^\*\*(주소|대표메뉴)\*\*([ \t]*[:：][ \t]*)(.+)$/);
            if (!field) {
              bold.textContent = part.slice(2, -2);
              return bold;
            }

            const [, label, separator, value] = field;
            const color = rainbowColors[Math.floor(Math.random() * rainbowColors.length)];
            if (label === "주소") {
              bold.textContent = `${label}${separator}${value}`;
              bold.style.color = color;
              return bold;
            }

            bold.textContent = label;
            const menu = document.createElement("span");
            menu.textContent = value;
            menu.style.color = color;
            const fieldContent = document.createDocumentFragment();
            fieldContent.append(bold, separator, menu);
            return fieldContent;
          });
          row.append(...content);
          return row;
        });
        recommendationMessage.replaceChildren(...nodes);
      } else {
        recommendationMessage.textContent = data.text;
      }
    } catch (error) {
      if (recommendationController !== controller) return;

      recommendationMessage.textContent = error.name === "TimeoutError"
        ? "Gemini 응답이 늦어지고 있습니다. 다시 시도해 주세요."
        : "추천을 불러오지 못했습니다. 다시 시도해 주세요.";
      recommendationRetry.hidden = false;
    } finally {
      clearTimeout(timeout);
      if (recommendationController === controller) recommendationController = null;
    }
  }

  recommendationKeyForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const apiKey = recommendationKeyInput.value.trim();
    if (!apiKey) {
      showRecommendationKeyForm("Gemini API 키를 입력해 주세요.");
      return;
    }

    recommendationApiKey = apiKey;
    recommendationKeyForm.reset();
    loadRecommendation();
  });

  recommendationModal.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeRecommendationModal();
  });

  document.getElementById("recommendAttractionsBtn").addEventListener("click", () => openRecommendationModal("attractions"));
  document.getElementById("recommendRestaurantsBtn").addEventListener("click", () => openRecommendationModal("restaurants"));
  document.getElementById("closeRecommendationBtn").addEventListener("click", closeRecommendationModal);
  recommendationRetry.addEventListener("click", loadRecommendation);
}
