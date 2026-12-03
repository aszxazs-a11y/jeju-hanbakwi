// 메뉴(쇼룸 · 트윈쉽스 지금 · 점검 LAB) 중 지금 보고 있는 칸을 고릅니다. Header 가 씁니다.
// 앞의 둘은 홈("/") 안의 #섹션, 점검 LAB 은 따로 된 주소("/lab")라서 주소 경로와 # 을 함께 봅니다.

/**
 * @param pathname 지금 주소의 경로(예: "/", "/lab")
 * @param hash 지금 주소의 #(예: "#now", 없으면 "")
 * @param href 메뉴의 주소(예: "/#now", "/lab")
 * @param first 홈 메뉴 중 첫 칸인지(# 이 없을 때 홈에서는 첫 칸 = 쇼룸이 선택됨)
 */
export function isNavActive(pathname: string, hash: string, href: string, first: boolean) {
  const at = href.indexOf("#");
  const path = at >= 0 ? href.slice(0, at) || "/" : href;
  if (pathname !== path) return false;
  if (at < 0) return true;
  return hash ? hash === href.slice(at) : first;
}
