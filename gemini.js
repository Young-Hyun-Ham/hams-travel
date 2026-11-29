const GEMINI_MODEL = "gemini-3.5-flash-lite"; 
const RECOMMENDATION_PROMPTS = {
  attractions: "가족과 방문할 만한 실제 명소를 최대 3곳 추천해 주세요. 각 장소의 이름, 지역 내 위치, 볼거리나 체험할 거리를 적어 주세요.",
  restaurants: "가족과 식사하기 좋은 실제 식당을 최대 3곳 추천해 주세요. 각 식당의 이름, 지역 내 위치, 대표 메뉴와 추천 이유를 적어 주세요.",
};

async function getTravelRecommendation(regionName, type, { apiKey, signal }) {
  const categoryPrompt = RECOMMENDATION_PROMPTS[type];
  if (!categoryPrompt) throw new Error("알 수 없는 추천 종류입니다.");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const prompt = [
    "당신은 한국 국내 여행 안내자입니다.",
    `추천 대상 지역은 "${regionName}"입니다.`,
    categoryPrompt,
    "당첨 지역에 있는 장소만 한국어로 소개해 주세요. 장소명과 설명을 줄바꿈으로 구분해 번호를 붙이고, 마크다운 기호 없이 작성해 주세요.",
    "실재 여부가 불확실한 장소는 제외하고, 확인되지 않은 영업시간, 가격, 휴무일을 단정하지 마세요. 추천할 만한 곳이 확실하지 않으면 솔직하게 알려 주세요.",
  ].join("\n");

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    signal,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const invalidKey = payload?.error?.details?.some((detail) => detail.reason === "API_KEY_INVALID");
    const error = new Error("Gemini API 요청에 실패했습니다.");
    error.status = response.status;
    error.invalidKey = invalidKey || response.status === 401 || response.status === 403;
    throw error;
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts
    ?.filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) throw new Error("Gemini 응답이 비어 있습니다.");
  return text;
}
