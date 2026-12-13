import { describe, expect, it } from "vitest";
import { checkLibrary } from "./check.mjs";
import { read } from "./lib.mjs";

const good = { id: "warmups-01", age: "5-8", depth: 1, prompt: "What would you name a pet dragon?", followUps: ["Where would it sleep?", "What would it eat?"] };
const lib = (cards, place = {}) => ({ categories: [{ id: "warmups", cards, ...place }] });

describe("checkLibrary", () => {
  it("passes the real library", () => {
    expect(checkLibrary(read())).toEqual([]);
  });

  it("passes a good card", () => {
    expect(checkLibrary(lib([good]))).toEqual([]);
  });

  it.each([
    ["a duplicate id", [good, good], "duplicate id"],
    ["an id from the wrong place", [{ ...good, id: "feelings-01" }], "should look like warmups-NN"],
    ["an unknown age band", [{ ...good, age: "3-5" }], "unknown age band"],
    ["a depth of 4", [{ ...good, depth: 4 }], "depth should be"],
    ["an unknown kind", [{ ...good, kind: "quiz" }], "unknown kind"],
    ["a long prompt", [{ ...good, prompt: "word ".repeat(17).trim() }], "prompt is 17 words"],
    ["one follow-up", [{ ...good, followUps: ["Why?"] }], "at least two follow-ups"],
    ["only yes-or-no follow-ups", [{ ...good, followUps: ["Is it big?", "Do you like it?"] }], "can't be answered yes or no"],
    ["an empty swap", [{ ...good, swap: " " }], "swap is empty"],
    ["a swap that repeats the prompt", [{ ...good, swap: good.prompt }], 'use "same"'],
    ["a boss card that swaps", [{ ...good, kind: "boss" }], "set swap to"],
  ])("catches %s", (_, cards, message) => {
    expect(checkLibrary(lib(cards)).join("\n")).toContain(message);
  });

  it("asks for a swap on every card where the kid asks", () => {
    expect(checkLibrary(lib([good], { asker: "kid" })).join("\n")).toContain("need a swap");
    expect(checkLibrary(lib([{ ...good, swap: "same" }], { asker: "kid" }))).toEqual([]);
  });
});
