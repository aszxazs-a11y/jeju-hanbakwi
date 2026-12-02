"use client";

// 이 파일이 하는 일: 쇼룸에 띄울 배 목록을 서버(GET /vessels)에서 받아 옵니다.
// 서버에 닿지 못하면 화면이 죽지 않도록 임시 데이터(sample-vessels.json)로 대신 보여 주고, 그 사실을 알려 줍니다.
import { useCallback } from "react";
import { getVessels } from "@/lib/api";
import { VESSELS } from "@/lib/scenes";
import type { Vessel } from "@/lib/types";
import { useAsync } from "./useAsync";

export type VesselData = {
  loading: boolean;
  vessels: Vessel[];
  fromServer: boolean; // false 면 임시 데이터
  error: string | null; // 서버에 닿지 못한 까닭 (임시 데이터를 보여 줄 때)
};

export function useVessels(): VesselData {
  const load = useCallback(() => getVessels(), []);
  const { loading, data, error } = useAsync(load);

  if (data) return { loading: false, vessels: data, fromServer: true, error: null };
  return { loading, vessels: VESSELS, fromServer: false, error };
}
