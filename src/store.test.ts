import { describe, expect, it } from "vitest";
import type { Kid } from "./store";
import { firstTable, migrate, pickers, playersOf, tableReady } from "./store";

const maya: Kid = { id: "m1", name: "Maya", band: "5-8", avatar: "fern", seen: ["warmups-01"] };
const sam: Kid = { id: "s1", name: "Sam", band: "13+", avatar: "bramble", seen: [] };

describe("migrate", () => {
  it("starts a new family with a blank kid and a grown-up", () => {
    const s = migrate(null);
    expect(s.table).toEqual(firstTable());
    expect(tableReady(playersOf(s))).toBe(false);
  });

  it("turns a saved age band into a kid of that age and a grown-up", () => {
    const s = migrate({ band: "9-12", kids: [], activeKid: null, tipsRead: ["day"] });
    const players = playersOf(s);
    expect(players.map((p) => [p.kind, p.label, p.called, p.band])).toEqual([
      ["kid", "Kid", "the kid", "9-12"],
      ["grownup", "Grown-up", "the grown-up", null],
    ]);
    expect(s.tipsRead).toEqual(["day"]);
    expect(tableReady(players)).toBe(true);
  });

  it("seats the kid who was picking, with their cards still seen", () => {
    const s = migrate({ band: null, kids: [maya, sam], activeKid: "m1", tipsRead: [] });
    const players = playersOf(s);
    expect(players.map((p) => p.label)).toEqual(["Maya", "Grown-up"]);
    expect(players[0].kid?.seen).toEqual(["warmups-01"]);
  });

  it("drops a seat whose kid has gone", () => {
    const s = migrate({ kids: [maya], table: [{ id: "a", kind: "kid", kidId: "gone" }, { id: "b", kind: "kid", kidId: "m1" }, { id: "c", kind: "grownup", name: "" }], tipsRead: [] });
    expect(playersOf(s).map((p) => p.label)).toEqual(["Maya", "Grown-up"]);
  });
});

describe("playersOf", () => {
  it("gives the grown-up the badger, or the owl when a kid has the badger", () => {
    expect(playersOf({ kids: [maya], table: [{ id: "k", kind: "kid", kidId: "m1" }, { id: "g", kind: "grownup", name: "" }] })[1].avatar).toBe("bramble");
    expect(playersOf({ kids: [sam], table: [{ id: "k", kind: "kid", kidId: "s1" }, { id: "g", kind: "grownup", name: "" }] })[1].avatar).toBe("olwen");
  });

  it("gives everyone at a full table of six their own animal", () => {
    const rosa: Kid = { id: "r1", name: "Rosa", band: "9-12", avatar: "hazel", seen: [] };
    const sami: Kid = { ...sam, avatar: "pip" };
    const players = playersOf({
      kids: [maya, sami, rosa],
      table: [
        { id: "a", kind: "kid", kidId: "m1" },
        { id: "b", kind: "grownup", name: "" },
        { id: "c", kind: "kid", kidId: "s1" },
        { id: "d", kind: "grownup", name: "" },
        { id: "e", kind: "kid", kidId: "r1" },
        { id: "f", kind: "grownup", name: "" },
      ],
    });
    expect(new Set(players.map((p) => p.avatar)).size).toBe(6);
  });

  it("names grown-ups by nickname, or numbers the unnamed ones, in seat order", () => {
    const players = playersOf({
      kids: [maya, sam],
      table: [
        { id: "a", kind: "kid", kidId: "m1" },
        { id: "b", kind: "grownup", name: "" },
        { id: "c", kind: "kid", kidId: "s1" },
        { id: "d", kind: "grownup", name: "Dad" },
        { id: "e", kind: "grownup", name: " " },
      ],
    });
    expect(players.map((p) => p.label)).toEqual(["Maya", "Grown-up", "Sam", "Dad", "Grown-up 2"]);
    expect(players.map((p) => p.called)).toEqual(["Maya", "the grown-up", "Sam", "Dad", "grown-up 2"]);
    expect(pickers(players).map((p) => p.label)).toEqual(["Maya", "Sam"]);
  });

  it("isn't ready without a grown-up, or without a kid's age", () => {
    expect(tableReady(playersOf({ kids: [maya], table: [{ id: "k", kind: "kid", kidId: "m1" }] }))).toBe(false);
    expect(tableReady(playersOf({ kids: [], table: firstTable() }))).toBe(false);
  });
});
