import test from "node:test";
import assert from "node:assert/strict";
import { sample, review, record, balance, reverse } from "./ledger.js";
import { assistant } from "./assistant.js";
const name = "Rahul Sharma";
test("ambiguity, item pricing, correction and exactly one save", () => {
  let book = sample();
  const agent = assistant(
    () => book,
    (d) => (book = record(book, d)),
    () => {},
  );
  const run = (name, args) => agent.call({ name, args });
  assert.equal(run("lookup", { query: "Rahul" }).customers.length, 2);
  assert.ok(run("preview", { name: "Rahul", credit: 175 }).error);
  const items = [
    { quantity: 2, price: 60 },
    { quantity: 1, price: 55 },
  ];
  const first = run("preview", { name, items });
  assert.equal(first.after, 495);
  agent.nextTurn();
  const draft = run("preview", { name, items, paid: 100 });
  assert.equal(draft.after, 395);
  assert.ok(run("confirm", draft).error);
  agent.nextTurn();
  assert.ok(run("confirm", first).error);
  assert.equal(run("confirm", draft).saved, true);
  assert.ok(run("confirm", draft).error);
  assert.equal(balance(book, name), 395);
  assert.equal(balance(reverse(book, 0), name), 320);
});
test("reject invalid and stale entries", () => {
  let book = sample();
  for (const paid of [-1, 0, 321, 1.5, "20"])
    assert.throws(() => review(book, { name, paid }));
  const d = review(book, { name, paid: 25 });
  book = record(book, d);
  assert.throws(() => record(book, d));
});
