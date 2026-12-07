// 3D 이름표가 서로 겹칠 때 아래로 밀어 떼어 놓는 계산(화면 없이 테스트).
// 이름표는 부품 위치를 따라다니므로, 카메라 각도에 따라 두 이름표가 같은 자리에 포개질 수 있습니다.

export type Box = { x: number; y: number; w: number; h: number };

const overlaps = (a: Box, b: Box, gap: number) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/**
 * 위에 있는 이름표부터 자리를 잡고, 겹치는 이름표는 막고 있는 것 바로 아래로 내립니다.
 * 돌려주는 값: 이름표마다 아래로 밀 거리(px). 안 겹치면 0.
 */
export function spreadLabels(boxes: Box[], gap = 4): number[] {
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[a].y - boxes[b].y || a - b);
  const dy = boxes.map(() => 0);
  const placed: Box[] = [];
  for (const i of order) {
    const b = { ...boxes[i] };
    // 내려간 자리에서 또 다른 이름표와 겹칠 수 있으므로, 자리 잡은 수만큼까지 되풀이
    for (let n = 0; n <= placed.length; n++) {
      const hit = placed.find((p) => overlaps(b, p, gap));
      if (!hit) break;
      b.y = hit.y + hit.h + gap;
    }
    dy[i] = b.y - boxes[i].y;
    placed.push(b);
  }
  return dy;
}
