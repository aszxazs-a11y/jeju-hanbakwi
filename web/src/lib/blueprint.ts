// 도면(3면도) 계산: 같은 3D 모형에서 모서리 선을 뽑아 측면도 · 평면도 · 정면도로 그립니다.
// 선체에는 곡면 생성기가 만든 단면선 · 수선(선도)을 옅게 겹칩니다. 안쪽 부품은 점선.
import * as THREE from "three";

export type Rect = { x: number; y: number; w: number; h: number };
export type ShipSize = { L: number; H: number; B: number };

/**
 * 도면 배치(화면 픽셀, 왼쪽 위 기준). 왼쪽 위 측면도, 그 아래 평면도, 오른쪽 위 정면도.
 * 세 그림이 같은 축척(scale = 1m 당 픽셀)이라 길이 · 폭 · 높이가 서로 맞습니다.
 */
export function blueprintLayout(width: number, height: number, size: ShipSize, pad = 16, title = 18) {
  const scale = Math.max(
    0.1,
    Math.min((width - 3 * pad) / (size.L + size.B), (height - 3 * pad - 2 * title) / (size.H + size.B)),
  );
  const used = (size.L + size.B) * scale + pad;
  const left = Math.max(pad, (width - used) / 2);
  // 세로도 가운데로(남는 공간이 위아래로 고르게)
  const usedH = (size.H + size.B) * scale + pad + 2 * title;
  const top = Math.max(pad + title, (height - usedH) / 2 + title);
  const profile: Rect = { x: left, y: top, w: size.L * scale, h: size.H * scale };
  const plan: Rect = { x: left, y: profile.y + profile.h + pad + title, w: size.L * scale, h: size.B * scale };
  const front: Rect = { x: left + profile.w + pad, y: top, w: size.B * scale, h: size.H * scale };
  return { scale, profile, plan, front };
}

/**
 * 늑골(프레임) 번호 위치: 선미 끝(x0)에서 spacing 간격. 큰 배는 1m, 작은 배는 0.5m 간격.
 * 돌려주는 값: [{ n, x }] — n 은 늑골 번호(선미 0번)
 */
export function frameStations(x0: number, x1: number) {
  const spacing = x1 - x0 >= 11 ? 1 : 0.5;
  const out: { n: number; x: number }[] = [];
  for (let n = 0; x0 + n * spacing <= x1 + 1e-6; n++) out.push({ n, x: x0 + n * spacing });
  return { spacing, frames: out };
}

/** 사람이 읽는 치수 글자. 소수 첫째 자리까지(.0 은 뺌) */
export function formatMeters(m: number) {
  const r = Math.round(m * 10) / 10;
  return `${Number.isInteger(r) ? r : r.toFixed(1)}m`;
}

export type BlueprintColors = { line: number; inner: number; accent: number };

/** 모형에서 도면 선을 뽑습니다. 돌려받은 그룹은 다 쓰면 disposeShip 으로 치워 주세요. */
export function blueprintLines(ship: THREE.Object3D, colors: BlueprintColors) {
  ship.updateMatrixWorld(true);
  const group = new THREE.Group();
  const edgeMat = new THREE.LineBasicMaterial({ color: colors.line });
  const innerMat = new THREE.LineDashedMaterial({ color: colors.inner, dashSize: 0.18, gapSize: 0.12 });
  const faintMat = new THREE.LineBasicMaterial({ color: colors.line, transparent: true, opacity: 0.32 });
  ship.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.userData.noDrawing) {
      const edges = new THREE.EdgesGeometry(o.geometry, 28);
      edges.applyMatrix4(o.matrixWorld);
      const line = new THREE.LineSegments(edges, o.userData.interior ? innerMat : edgeMat);
      if (o.userData.interior) line.computeLineDistances();
      group.add(line);
    }
    // 선도는 선체 물체(블렌더 모형은 조각들을 묶은 Group)에 붙어 있습니다
    const lines = o.userData.hullLines as { sections: THREE.Vector3[][]; waterlines: THREE.Vector3[][] } | undefined;
    if (lines) {
      for (const pts of [...lines.sections, ...lines.waterlines]) {
        const g = new THREE.BufferGeometry().setFromPoints(pts);
        g.applyMatrix4(o.matrixWorld);
        group.add(new THREE.Line(g, faintMat));
      }
    }
  });
  const box = new THREE.Box3().setFromObject(group);
  // 물높이(수선) 기준선: 측면도 · 정면도에 가로 점선
  const span = box.getSize(new THREE.Vector3()).length();
  const wl = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-span, 0, 0),
    new THREE.Vector3(span, 0, 0),
    new THREE.Vector3(0, 0, -span),
    new THREE.Vector3(0, 0, span),
  ]);
  const wlLine = new THREE.LineSegments(wl, new THREE.LineDashedMaterial({ color: colors.accent, dashSize: 0.3, gapSize: 0.2 }));
  wlLine.computeLineDistances();
  group.add(wlLine);
  return { group, box };
}

/** 세 방향 직교 카메라. box = 배를 감싼 상자(미터) */
export function blueprintCameras(box: THREE.Box3) {
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const far = 1000;
  const make = (w: number, h: number) => new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, far * 2);
  const profile = make(s.x, s.y);
  profile.position.set(c.x, c.y, c.z + far);
  profile.lookAt(c);
  const plan = make(s.x, s.z);
  plan.up.set(0, 0, -1);
  plan.position.set(c.x, c.y + far, c.z);
  plan.lookAt(c);
  const front = make(s.z, s.y);
  front.position.set(c.x + far, c.y, c.z);
  front.lookAt(c);
  return { profile, plan, front, size: { L: s.x, H: s.y, B: s.z } as ShipSize };
}
