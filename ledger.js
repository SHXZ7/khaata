export const money = (value) => "₹" + value.toLocaleString("en-IN");
export function balance(book, name) {
  return book.entries.reduce(
    (total, e) =>
      total + (!e.voided && e.name === name ? e.credit - e.paid : 0),
    0,
  );
}
export function review(book, { name, credit = 0, paid = 0 }) {
  if (!book.people.includes(name)) throw Error("Choose a customer first.");
  if (
    ![credit, paid].every(
      (v) => Number.isSafeInteger(v) && v >= 0 && v <= 9999999,
    ) ||
    !(credit + paid)
  )
    throw Error("Enter a positive whole rupee amount up to ₹99,99,999.");
  const before = balance(book, name);
  const after = before + credit - paid;
  if (after < 0)
    throw Error(
      "Payment exceeds the amount due by " +
        money(-after) +
        ". Check the amount.",
    );
  return { name, credit, paid, before, after };
}
export function record(book, draft, now = Date.now()) {
  const { name, credit, paid, before } = review(book, draft);
  if (before !== draft.before)
    throw Error("Balance changed. Review the latest balance first.");
  return {
    ...book,
    entries: [{ name, credit, paid, time: now }, ...book.entries],
  };
}
export function reverse(book, index) {
  const item = book.entries[index];
  if (
    !item ||
    item.voided ||
    book.entries.slice(0, index).some((e) => e.name === item.name && !e.voided)
  )
    throw Error(
      "Only the latest active entry for this customer can be undone.",
    );
  return {
    ...book,
    entries: book.entries.map((e, i) =>
      i === index ? { ...e, voided: Date.now() } : e,
    ),
  };
}
export function sample() {
  const people = [
    "Rahul Sharma",
    "Priya Patel",
    "Amit Kumar",
    "Neha Gupta",
    "Vikram Singh",
    "Rahul Verma",
    "Sneha Shah",
    "Arjun Nair",
  ];
  const entries = [];
  const add = (id, amount, days, minutes) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setMinutes(d.getMinutes() - minutes);
    entries.push({
      name: people[id],
      credit: Math.max(amount, 0),
      paid: Math.max(-amount, 0),
      time: +d,
    });
  };
  [320, 1600, 800, 2350, 300, 1850, 970, 1300].forEach((v, i) =>
    add(i, v, 12 - i, 0),
  );
  [
    450, -200, 650, -350, 850, -500, 220, -300, 540, -250, 750, -400, 380, -600,
  ].forEach((v, i) =>
    add(1 + (i % 7), v, 7 - Math.floor(i / 2), i % 2 ? 30 : 90),
  );
  [
    [1, -500],
    [2, 850],
    [3, -1200],
    [4, 350],
    [5, 600],
    [6, -450],
    [7, 650],
    [2, 800],
  ].forEach(([id, v], i) =>
    add(id, v, 0, [2, 14, 32, 58, 86, 130, 155, 200][i]),
  );
  return { people, entries: entries.sort((a, b) => b.time - a.time) };
}
export function totals(book, date = new Date()) {
  const today = book.entries.filter(
    (e) => !e.voided && new Date(e.time).toDateString() === date.toDateString(),
  );
  return {
    outstanding: book.people.reduce((sum, n) => sum + balance(book, n), 0),
    credit: today.reduce((s, e) => s + e.credit, 0),
    paid: today.reduce((s, e) => s + e.paid, 0),
  };
}
