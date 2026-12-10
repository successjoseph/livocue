import test from "node:test";
import assert from "node:assert/strict";
import { blankSlide, canDelete, canMove, deleteSlide, insertSlide, moveSlide } from "../src/lib/deck.ts";

const s = (id, layout, kind = "main") => ({ id, kind, layout, variant: "left", heading: id });
const deck = () => [s("t", "title"), s("a", "statement"), s("q", "quote", "aux"), s("b", "list"), s("c", "section"), s("z", "closing")];
const ids = (slides) => slides.map((x) => x.id).join(",");

test("main slides swap with their neighbour; auxiliary slides stay put", () => {
  assert.equal(ids(moveSlide(deck(), "b", -1)), "t,b,q,a,c,z");
  assert.equal(ids(moveSlide(deck(), "b", 1)), "t,a,q,c,b,z");
});

test("title and closing slides are pinned", () => {
  assert.equal(canMove(deck(), "a", -1), false);
  assert.equal(canMove(deck(), "c", 1), false);
  assert.equal(canMove(deck(), "t", 1), false);
  assert.equal(ids(moveSlide(deck(), "a", -1)), ids(deck()));
  assert.equal(canDelete(deck(), "t"), false);
  assert.equal(canDelete(deck(), "z"), false);
});

test("delete keeps at least one content slide", () => {
  let d = deleteSlide(deck(), "a");
  d = deleteSlide(d, "b");
  assert.equal(ids(d), "t,q,c,z");
  assert.equal(canDelete(d, "c"), false);
  assert.equal(ids(deleteSlide(d, "q")), "t,c,z");
});

test("new main slides go after the selected slide, or before the closing slide", () => {
  assert.equal(ids(insertSlide(deck(), blankSlide("main", "n"), "a")), "t,a,n,q,b,c,z");
  assert.equal(ids(insertSlide(deck(), blankSlide("main", "n"), "z")), "t,a,q,b,c,n,z");
  assert.equal(ids(insertSlide(deck(), blankSlide("main", "n"))), "t,a,q,b,c,n,z");
  assert.equal(ids(insertSlide(deck(), blankSlide("aux", "n"), "a")), "t,a,q,b,c,z,n");
});
