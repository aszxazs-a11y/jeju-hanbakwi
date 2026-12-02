"use client";

// 위에서 본 평면(들)을 WebGL 로 그리는 투명 캔버스. 시트의 SVG(제목 · 번호) 위에 얹습니다.
// cut 을 주면 그 높이에서 수평으로 잘라 그 아래만 그립니다 — 실제 갑판 평면도는 갑판 위 1m 쯤에서 자른 단면입니다.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { blueprintCameras, type BlueprintColors, type Rect } from "@/lib/blueprint";
import { loadShipScene, type ShipScene } from "@/lib/shipScene";
import type { Vessel } from "@/lib/types";

const hex = (token: string, fallback: string) =>
  new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(token).trim() || fallback).getHex();

/** 도면 선 색(globals.css 토큰) */
export const blueprintColors = (): BlueprintColors => ({
  line: hex("--color-blueprint-line", "#e6f0ff"),
  inner: hex("--color-blueprint-inner", "#7dd3fc"),
  accent: hex("--color-blueprint-accent", "#ff9b5e"),
});

export type PlanView = { rect: Rect; cut?: number };

export function PlanCanvas({ scene, w, h, views, fade = 1 }: { scene: ShipScene; w: number; h: number; views: PlanView[]; fade?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<THREE.WebGLRenderer | null>(null);
  const key = JSON.stringify(views);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    try {
      renderer.current = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true });
    } catch {
      return; // 그래픽 가속이 없으면 SVG(제목 · 번호)만 보입니다
    }
    renderer.current.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.current.setClearColor(0x000000, 0);
    return () => {
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);

  useEffect(() => {
    const r = renderer.current;
    if (!r) return;
    r.setSize(w, h);
    const world = new THREE.Scene();
    world.add(scene.lines); // 같은 선 묶음을 여러 시트가 번갈아 씀 → 그릴 때마다 이 장면에 붙임
    const cam = blueprintCameras(scene.box).plan;
    r.setScissorTest(true);
    r.clear();
    for (const v of JSON.parse(key) as PlanView[]) {
      const y = h - (v.rect.y + v.rect.h);
      r.setViewport(v.rect.x, y, v.rect.w, v.rect.h);
      r.setScissor(v.rect.x, y, v.rect.w, v.rect.h);
      r.clippingPlanes = v.cut === undefined ? [] : [new THREE.Plane(new THREE.Vector3(0, -1, 0), v.cut)];
      r.render(world, cam);
    }
    r.setScissorTest(false);
    r.clippingPlanes = [];
    world.remove(scene.lines);
  }, [scene, w, h, key]);

  return <canvas ref={canvas} className="pointer-events-none absolute inset-0" style={{ opacity: fade }} aria-hidden="true" />;
}

/** 배 도면 재료(모형 선 · 부품 상자 · 갑판 높이)를 불러오는 훅: 불러오는 중 null, 실패하면 "failed" */
export function useShipScene(vessel: Vessel) {
  const [scene, setScene] = useState<ShipScene | "failed" | null>(null);
  useEffect(() => {
    let alive = true;
    loadShipScene(vessel, blueprintColors())
      .then((s) => alive && setScene(s))
      .catch(() => alive && setScene("failed"));
    return () => {
      alive = false;
    };
  }, [vessel]);
  return scene;
}
