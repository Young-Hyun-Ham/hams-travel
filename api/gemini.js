import { describeParty } from "../scripts/party.js";

const GEMINI_MODEL = "gemini-3.5-flash-lite"; 
const RECOMMENDATION_PROMPTS = {
  attractions: (party) => `여행 구성은 ${party}입니다. 이 구성으로 방문할 만한 실제 명소를 최대 5곳 추천해 주세요. 각 장소의 이름, 지역 내 위치, 볼거리나 체험할 거리를 적어 주세요.`,
  restaurants: (party) => `여행 구성은 ${party}입니다. 이 구성으로 식사하기 좋은 실제 식당을 최대 5곳 추천해 주세요. 각 식당의 이름, 지역 내 위치, 대표 메뉴와 추천 이유를 적어 주세요.`,
};

async function getTravelRecommendation(regionName, type, { apiKey, signal, party }) {
  const categoryPrompt = RECOMMENDATION_PROMPTS[type];
  if (!categoryPrompt) throw new Error("알 수 없는 추천 종류입니다.");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const prompt = [
    "당신은 한국 국내 여행 안내자입니다.",
    `추천 대상 지역은 "${regionName}"입니다.`,
    categoryPrompt(describeParty(party)),
    `당첨 지역에 있는 장소만 한국어로 소개해 주세요. 장소명과 설명을 줄바꿈으로 구분해 번호를 붙이고, 
    ${type === "restaurants"
    ? [
        "당첨 지역에 있는 식당만 한국어로 소개해 주세요.",
        "각 식당은 아래 형식으로 작성하고, 식당 사이에는 빈 줄을 넣어 주세요.",
        "**1. 식당 이름**",
        "**위치**: 위치 설명",
        "**대표메뉴**: 메뉴 이름",
        "**추천이유**: 추천 이유",
        "굵게 표시하는 기호(**)는 식당 이름과 항목 이름에만 사용해 주세요.",
      ].join("\n")
    : [
        "당첨 지역에 있는 여행지만 한국어로 소개해 주세요.",
        "각 여행지는 아래 형식으로 작성하고, 여행지 사이에는 빈 줄을 넣어 주세요.",
        "**1. 여행지 이름**",
        "**영업시간**: 평일 및 주말 영업시간, 휴무일",
        "**가격**: 가격정보",
        "**주소**: 도로명주소",
        "**볼거리·체험**: 선택한 구성원이 즐길 수 있는 활동",
        "주소가 확실하지 않으면 '주소 확인 필요'라고 적어 주세요.",
      ].join("\n")
    }`,
    "실재 여부가 불확실한 장소는 제외하고, 확인되지 않은 영업시간, 가격, 휴무일을 단정하지 마세요. 추천할 만한 곳이 확실하지 않으면 솔직하게 알려 주세요.",
  ].join("\n");
  
  console.log("Gemini prompt:", prompt);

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

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ code: "METHOD_NOT_ALLOWED" });
  }

  const { region, type, party, apiKey: inputKey } = req.body ?? {};
  if (typeof region !== "string" || !region.trim() ||
      (type !== "restaurants" && type !== "attractions")) {
    return res.status(400).json({ code: "INVALID_REQUEST" });
  }

  const serverKey = process.env.GEMINI_API_KEY?.trim();
  const userKey = typeof inputKey === "string" ? inputKey.trim() : "";
  const apiKey = serverKey || userKey;

  if (!apiKey) {
    return res.status(400).json({ code: "GEMINI_KEY_REQUIRED" });
  }

  try {
    const text = await getTravelRecommendation(region.trim(), type, { apiKey, party });
    return res.status(200).json({ text });
  } catch (error) {
    if (error.invalidKey) {
      return serverKey
        ? res.status(500).json({ code: "GEMINI_CONFIG_ERROR" })
        : res.status(401).json({ code: "GEMINI_KEY_INVALID" });
    }

    if (error.status === 429) {
      return res.status(429).json({ code: "GEMINI_RATE_LIMITED" });
    }

    return res.status(502).json({ code: "GEMINI_REQUEST_FAILED" });
  }
}