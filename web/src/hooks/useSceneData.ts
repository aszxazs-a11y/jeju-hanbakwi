"use client";

// 이 파일이 하는 일: 특수선 · 장면을 서버(GET /vessels, /scenes)에서 받아 옵니다.
// 서버에 닿지 못하면 화면이 죽지 않도록 임시 데이터(sample-*.json)로 대신 보여 주고, 그 사실을 알려 줍니다.
import { useCallback } from "react";
import { getAllScenes, getVessels } from "@/lib/api";
import { SCENES, VESSELS } from "@/lib/scenes";
import type { Scene, Vessel } from "@/lib/types";
import { useAsync } from "./useAsync";

export type SceneData = {
  loading: boolean;
  vessels: Vessel[];
  scenes: Scene[];
  fromServer: boolean; // false 면 임시 데이터
  error: string | null; // 서버에 닿지 못한 까닭 (임시 데이터를 보여 줄 때)
};

export function useSceneData(): SceneData {
  const load = useCallback(() => Promise.all([getVessels(), getAllScenes()]), []);
  const { loading, data, error } = useAsync(load);

  if (data) return { loading: false, vessels: data[0], scenes: data[1], fromServer: true, error: null };
  return { loading, vessels: VESSELS, scenes: SCENES, fromServer: false, error };
}
