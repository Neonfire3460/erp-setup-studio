import { describe, expect, it } from "vitest";
import { sortSearchHits } from "@/lib/nmk/erpSearch";

describe("search across all brands", () => {
  it("shows items whose code matches before description matches", () => {
    const hits = [
      { itemCode: "ZZ-1", entityCode: "001", description: "rack shelf" },
      { itemCode: "RACK-20", entityCode: "007", description: "x" },
      { itemCode: "RACK-20", entityCode: "001", description: "x" },
      { itemCode: "AA-1", entityCode: "001", description: "Rack bolt" },
    ];
    expect(sortSearchHits(hits, " rack ").map((h) => `${h.itemCode}|${h.entityCode}`)).toEqual([
      "RACK-20|001",
      "RACK-20|007",
      "AA-1|001",
      "ZZ-1|001",
    ]);
  });
});
