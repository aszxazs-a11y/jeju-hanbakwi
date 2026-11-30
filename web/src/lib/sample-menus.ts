import type { MenuEntry } from "./types";

// 컨셉을 보여 주기 위한 임시 사전 6건. 아직 공식 자료로 확인하지 않아서 source 는 모두 null 입니다.
// D6 "내 데이터 30건" 때 출처를 채워 서버 DB 로 옮깁니다.
export const SAMPLE_MENUS: MenuEntry[] = [
  {
    id: 1,
    name_ko: "몸국",
    name_en: "Momguk (pork broth soup with gulfweed)",
    description_en: "Pork bone broth simmered with gulfweed, a seaweed Jeju people call 'mom'.",
    jeju_word: "'몸'은 제주말로 해초 모자반",
    source: null,
  },
  {
    id: 2,
    name_ko: "고기국수",
    name_en: "Gogi-guksu (pork noodle soup)",
    description_en: "Wheat noodles in rich pork bone broth, topped with sliced boiled pork.",
    jeju_word: null,
    source: null,
  },
  {
    id: 3,
    name_ko: "각재기국",
    name_en: "Gakjaegi-guk (horse mackerel soup)",
    description_en: "Fresh horse mackerel and napa cabbage in a light soybean paste broth.",
    jeju_word: "'각재기'는 제주말로 전갱이",
    source: null,
  },
  {
    id: 4,
    name_ko: "멜국",
    name_en: "Melguk (fresh anchovy soup)",
    description_en: "Fresh anchovies and napa cabbage in a clear, light broth.",
    jeju_word: "'멜'은 제주말로 멸치",
    source: null,
  },
  {
    id: 5,
    name_ko: "갈치국",
    name_en: "Galchi-guk (hairtail fish soup)",
    description_en: "Fresh hairtail fish with pumpkin and napa cabbage in a clear broth.",
    jeju_word: null,
    source: null,
  },
  {
    id: 6,
    name_ko: "빙떡",
    name_en: "Bingtteok (buckwheat crepe roll)",
    description_en: "A thin buckwheat crepe rolled around seasoned shredded radish.",
    jeju_word: "속에 넣는 무를 제주말로 '놈삐'",
    source: null,
  },
];
