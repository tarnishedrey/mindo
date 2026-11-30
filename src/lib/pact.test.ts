import { describe, expect, it } from "vitest";
import { bestSlot, suggestPact, type PactPerson } from "./pact";

const quietSoloPlanner = [5, 5, 5, 1, 1, 1, 1, 1, 5, 5];
const talkTogetherFlow = [1, 1, 1, 5, 5, 5, 5, 5, 1, 1];
const neutral = Array(10).fill(3);

const rey: PactPerson = { name: "Reyhan Wafii", answers: quietSoloPlanner, mood: null };
const nadia: PactPerson = { name: "Nadia Putri", answers: talkTogetherFlow, mood: null };
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

describe("study pact", () => {
  it("writes rules for where two partners differ, at most four", () => {
    const pact = suggestPact(rey, nadia, ["mon-malam"]);
    expect(pact.length).toBeLessThanOrEqual(4);
    expect(ids(pact)).toEqual(expect.arrayContaining(["sandwich", "soloFirst", "planner"]));
    expect(pact.find((r) => r.id === "sandwich")!.reason).toBe("Reyhan suka tenang, Nadia suka diskusi");
  });
  it("names the planner", () => {
    const planner = suggestPact(nadia, rey, []).find((r) => r.id === "planner")!;
    expect(planner.title).toBe("Reyhan pegang 3 target");
    expect(planner.detail).toMatch(/^Reyhan menentukan 3 target, Nadia memilih urutannya/);
  });
  it("uses today's mood", () => {
    const calm = suggestPact({ ...rey, mood: "fokus" }, { ...nadia, mood: "fokus" }, []);
    expect(ids(calm)).toContain("quietBlocks");
    expect(ids(calm)).not.toContain("sandwich");
    const help = suggestPact(rey, { ...nadia, mood: "bantu" }, []);
    expect(help.find((r) => r.id === "explainFirst")!.detail).toMatch(/^Nadia/);
  });
  it("falls back to a simple time box when habits already match", () => {
    expect(ids(suggestPact({ ...rey, answers: neutral }, { ...nadia, answers: neutral }, []))).toEqual(["timebox"]);
  });
  it("keeps rules that helped before", () => {
    const pact = suggestPact(rey, nadia, ["mon-malam", "sat-pagi"], ["slot"]);
    expect(pact[0].id).toBe("slot");
    expect(pact[0].reason).toMatch(/membantu di sesi sebelumnya/);
  });
  it("picks the shared slot closest to both preferred times", () => {
    expect(bestSlot(["sat-pagi", "mon-malam", "wed-siang"], 1, 0.5)).toBe("mon-malam");
    expect(bestSlot(["sat-pagi", "mon-malam", "wed-siang"], -1, -0.5)).toBe("sat-pagi");
    expect(bestSlot(["sat-pagi", "mon-malam", "wed-siang"], -1, 1)).toBe("wed-siang");
    expect(bestSlot([], 0, 0)).toBeNull();
  });
});
