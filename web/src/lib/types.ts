// 관광지 한 곳의 모양. docs/api.md 의 "자료 모양"에서 첫 화면 카드에 필요한 칸만 옮겼습니다.
// D2~D3 에 서버(/spots)에서 받아 오게 되면 같은 이름의 칸을 그대로 씁니다.
export type Spot = {
  id: number;
  title: string;
  category: string;
  area: string;
  one_liner: string;
  theme_tags: string[];
  indoor: boolean;
  image_url: string | null; // 사진이 없으면 null → 대체 그림
  image_credit: string | null; // 사진 저작자 · 라이선스. 사진을 쓰면 반드시 함께 보여 줍니다
  image_source_url: string | null; // 사진 원본 설명 쪽 주소
};
