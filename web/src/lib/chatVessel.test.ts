import { describe, expect, it } from "vitest";
import { getChatVessel, setChatVessel, subscribeChatVessel } from "./chatVessel";

describe("챗봇이 '이 배' 로 알아들을 배", () => {
  it("쓰면 구독자에게 알리고, 같은 배를 다시 쓰면 알리지 않는다", () => {
    let calls = 0;
    const stop = subscribeChatVessel(() => calls++);
    setChatVessel({ slug: "wind_ctv", name: "해상풍력 인력이송선" });
    setChatVessel({ slug: "wind_ctv", name: "해상풍력 인력이송선" });
    expect(getChatVessel()?.slug).toBe("wind_ctv");
    expect(calls).toBe(1);
    stop();
    setChatVessel(null);
    expect(calls).toBe(1); // 구독을 끊으면 더 알리지 않음
    expect(getChatVessel()).toBeNull();
  });
});
