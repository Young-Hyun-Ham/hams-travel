export const defaultParty = {
  category: "family", father: true, mother: true, sons: 1, daughters: 1, groupSize: 3,
  men: null, women: null, groupAge: "", coupleAge: "", singleAge: "",
};

const ageRanges = {
  teens: "10대", twenties: "20대", thirties: "30대", forties: "40대",
  fifties: "50대", older: "60대 이상", mixed: "여러 연령대",
};

export function normalizeParty(value) {
  const party = { ...defaultParty };
  if (["family", "group", "couple", "single"].includes(value?.category)) {
    party.category = value.category;
  }
  for (const key of ["father", "mother"]) {
    if (typeof value?.[key] === "boolean") party[key] = value[key];
  }
  for (const key of ["sons", "daughters", "groupSize"]) {
    const count = value?.[key];
    const minimum = key === "groupSize" ? 2 : 0;
    if (Number.isSafeInteger(count) && count >= minimum) party[key] = count;
  }
  if (familySize(party) === 0) {
    Object.assign(party, { father: true, mother: true, sons: 1, daughters: 1 });
  }
  if (validGroup(value)) {
    party.men = value.men;
    party.women = value.women;
    party.groupSize = value.men + value.women;
  }
  for (const key of ["groupAge", "coupleAge", "singleAge"]) {
    if (Object.hasOwn(ageRanges, value?.[key])) party[key] = value[key];
  }
  return party;
}

function validGroup(party) {
  return Number.isSafeInteger(party?.men) && party.men >= 0
    && Number.isSafeInteger(party?.women) && party.women >= 0
    && Number.isSafeInteger(party.men + party.women) && party.men + party.women >= 2;
}

function familySize(party) {
  return Number(party.father) + Number(party.mother) + party.sons + party.daughters;
}

export function describeParty(value) {
  const party = normalizeParty(value);
  if (party.category === "group") {
    const breakdown = validGroup(party) ? ` (남자 ${party.men}명, 여자 ${party.women}명)` : "";
    return `모임 ${party.groupSize}명${breakdown}${describeAge(party.groupAge)}`;
  }
  if (party.category === "couple") return `커플 2명${describeAge(party.coupleAge)}`;
  if (party.category === "single") return `혼자 여행하는 1명${describeAge(party.singleAge)}`;
  const members = [
    party.father && "아빠 1명",
    party.mother && "엄마 1명",
    party.sons > 0 && `아들 ${party.sons}명`,
    party.daughters > 0 && `딸 ${party.daughters}명`,
  ].filter(Boolean);
  return `가족 ${familySize(party)}명 (${members.join(", ")})`;
}

function describeAge(age) {
  return age ? `, 연령대 ${ageRanges[age]}` : "";
}

const storageKey = "hams_travel_party_v1";

export function loadParty() {
  try {
    return normalizeParty(JSON.parse(localStorage.getItem(storageKey)));
  } catch {
    return { ...defaultParty };
  }
}

export function initPartySettings() {
  const dialog = document.getElementById("partySettingsDialog");
  const form = document.getElementById("partySettingsForm");
  const fields = form.elements;
  const status = document.getElementById("partySettingsStatus");
  const family = document.getElementById("partyFamilyFields");
  const group = document.getElementById("partyGroupFields");
  const ageField = document.getElementById("partyAgeField");
  const age = fields.age;
  const summary = document.getElementById("partySettingsSummary");
  let saved;
  const ageSelections = {};

  for (const [value, label] of Object.entries(ageRanges)) {
    age.add(new Option(label, value));
  }

  function readForm() {
    return {
      category: fields.category.value,
      father: fields.father.checked,
      mother: fields.mother.checked,
      sons: Number(fields.sons.value),
      daughters: Number(fields.daughters.value),
      groupSize: saved.groupSize,
      men: Number(fields.men.value),
      women: Number(fields.women.value),
      ...ageSelections,
    };
  }

  function refresh() {
    const party = readForm();
    family.hidden = family.disabled = party.category !== "family";
    group.hidden = group.disabled = party.category !== "group";
    ageField.hidden = age.disabled = party.category === "family";
    age.value = ageSelections[`${party.category}Age`] ?? "";
    summary.textContent = party.category === "family" && !familySize(party)
      ? "가족 구성원을 1명 이상 선택해 주세요."
      : describeParty(party);
  }

  document.getElementById("openPartySettingsBtn").addEventListener("click", () => {
    saved = loadParty();
    for (const key of ["category", "father", "mother", "sons", "daughters", "men", "women"]) {
      if (typeof saved[key] === "boolean") fields[key].checked = saved[key];
      else fields[key].value = saved[key] ?? "";
    }
    for (const key of ["groupAge", "coupleAge", "singleAge"]) {
      ageSelections[key] = saved[key];
    }
    status.textContent = "";
    refresh();
    dialog.showModal();
  });
  document.getElementById("closePartySettingsBtn").addEventListener("click", () => dialog.close());
  form.addEventListener("input", (event) => {
    if (event.target === age) ageSelections[`${fields.category.value}Age`] = age.value;
    refresh();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const party = readForm();
    if (party.category === "family" && familySize(party) === 0) {
      status.textContent = "가족 구성원을 1명 이상 선택해 주세요.";
      return;
    }
    if (party.category === "group" && !validGroup(party)) {
      status.textContent = "남자와 여자 인원의 합계를 2명 이상으로 설정해 주세요.";
      return;
    }
    if (!validGroup(party)) {
      party.men = saved.men;
      party.women = saved.women;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(normalizeParty(party)));
      dialog.close();
    } catch {
      status.textContent = "설정을 저장할 수 없습니다. 브라우저 저장소를 확인해 주세요.";
    }
  });
}
