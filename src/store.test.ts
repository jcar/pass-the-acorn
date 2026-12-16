import { describe, expect, it } from "vitest";
import type { Kid } from "./store";
import { blankKid, firstSaved, firstTable, migrate, missing, pickers, playersOf, tableReady } from "./store";

const maya: Kid = { id: "m1", name: "Maya", band: "5-8", avatar: "fern", seen: ["warmups-01"] };
const sam: Kid = { id: "s1", name: "Sam", band: "13+", avatar: "bramble", seen: [] };

describe("migrate", () => {
  it("starts a new family with a blank kid and a grown-up", () => {
    const s = migrate(null);
    expect(s).toEqual(firstSaved());
    expect(s.kids).toEqual([blankKid("kid")]);
    expect(playersOf(s).map((p) => p.label)).toEqual(["Kid", "Grown-up"]);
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
    // The kid who was only an age is now a kid like any other, so their cards are remembered.
    expect(players[0].kid).toEqual({ ...blankKid("kid"), band: "9-12" });
  });

  it("turns the one kid who was only an age into a kid without a name, beside the others", () => {
    const s = migrate({
      kids: [maya],
      table: [
        { id: "a", kind: "kid", kidId: "m1" },
        { id: "g", kind: "grownup", name: "Dad" },
        { id: "b", kind: "kid", band: "13+" },
      ],
      tipsRead: [],
    });
    const players = playersOf(s);
    expect(players.map((p) => [p.label, p.called, p.band])).toEqual([
      ["Maya", "Maya", "5-8"],
      ["Dad", "Dad", null],
      ["Squirrel", "the squirrel", "13+"],
    ]);
    expect(s.kids).toHaveLength(2);
    expect(players[2].kid?.seen).toEqual([]);
  });

  it("keeps a kid row when the saved table had none, and forgets nameless kids who aren't seated", () => {
    const ghost = { ...blankKid("x1"), band: "5-8" as const };
    const s = migrate({ kids: [maya, ghost], table: [{ id: "g", kind: "grownup", name: "" }], tipsRead: [] });
    expect(s.table.map((x) => x.kind)).toEqual(["kid", "grownup"]);
    expect(s.kids.map((k) => k.name)).toEqual(["Maya", ""]);
    expect(s.kids.some((k) => k.id === "x1")).toBe(false);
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
    expect(tableReady(playersOf(firstSaved()))).toBe(false);
  });

  it("calls kids without a name by their animal once there's more than one kid", () => {
    const table = [
      { id: "a", kind: "kid" as const, kidId: "k1" },
      { id: "b", kind: "kid" as const, kidId: "k2" },
      { id: "c", kind: "kid" as const, kidId: "k3" },
      { id: "g", kind: "grownup" as const, name: "" },
    ];
    const kids: Kid[] = [{ ...blankKid("k1", "fern"), band: "5-8" }, { ...blankKid("k2", "fern"), band: "9-12" }, { ...blankKid("k3", "pip"), name: " Jo ", band: "5-8" }];
    const players = playersOf({ kids, table });
    expect(players.map((p) => p.label)).toEqual(["Fox", "Fox 2", "Jo", "Grown-up"]);
    expect(players.map((p) => p.called)).toEqual(["the fox", "the fox 2", "Jo", "the grown-up"]);
    // Each kid keeps their own age.
    expect(pickers(players).map((p) => p.band)).toEqual(["5-8", "9-12", "5-8"]);
  });

  it("lets a grown-up choose an animal, and keeps the others off it", () => {
    const players = playersOf({
      kids: [maya],
      table: [
        { id: "k", kind: "kid", kidId: "m1" },
        { id: "g1", kind: "grownup", name: "" },
        { id: "g2", kind: "grownup", name: "Gran", avatar: "bramble" },
      ],
    });
    expect(players.map((p) => p.avatar)).toEqual(["fern", "olwen", "bramble"]);
  });
});

describe("missing", () => {
  const grownup = { id: "g", kind: "grownup" as const, name: "" };
  it("asks for the kid's age on a new table, and nothing once it's picked", () => {
    expect(missing(playersOf(firstSaved()))).toBe("Pick the kid’s age to start.");
    expect(missing(playersOf({ kids: [{ ...blankKid("kid"), band: "5-8" }], table: firstTable() }))).toBeNull();
  });

  it("names the kid whose age is missing", () => {
    const kids: Kid[] = [maya, blankKid("k2", "pip"), { ...blankKid("k3"), name: "Sam" }];
    const table = [{ id: "a", kind: "kid" as const, kidId: "m1" }, { id: "b", kind: "kid" as const, kidId: "k2" }, { id: "c", kind: "kid" as const, kidId: "k3" }, grownup];
    expect(missing(playersOf({ kids, table }))).toBe("Pick an age for Mouse.");
    expect(missing(playersOf({ kids: [maya, kids[2]], table: [table[0], table[2], grownup] }))).toBe("Pick an age for Sam.");
  });

  it("asks for a grown-up when there isn't one", () => {
    expect(missing(playersOf({ kids: [maya], table: [{ id: "k", kind: "kid", kidId: "m1" }] }))).toBe("Add a grown-up to play.");
  });
});
