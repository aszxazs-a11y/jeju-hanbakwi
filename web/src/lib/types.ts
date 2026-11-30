// 제주 메뉴 사전의 한 줄. 나중에 서버(api)의 메뉴 사전 표와 같은 모양으로 맞춥니다.
export type MenuEntry = {
  id: number;
  name_ko: string;
  name_en: string; // 구글맵에 올릴 영어 이름 (뜻으로 옮기지 않고 소리 + 괄호 설명)
  description_en: string;
  jeju_word: string | null; // 제주말 풀이. 메뉴 이름에 제주말이 없으면 null
  source: string | null; // 설명을 확인한 출처. 확인 전이면 null → 화면에 "출처 확인 전"
};
