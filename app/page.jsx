"use client";
import { useEffect, useState, useRef } from "react";
import {
  Mic,
  Square,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Store,
  Search,
  X,
  CalendarDays,
  AudioLines,
  Undo2,
  MessageCircle,
  BookOpen,
  Users,
  LayoutDashboard,
  History,
  Check,
} from "lucide-react";
import {
  balance,
  review,
  record,
  reverse,
  sample,
  totals,
  money,
} from "../ledger";
import { assistant } from "../assistant";
import { voice } from "../voice";
const key = "khaata-v1";
const pages = ["Overview", "Customers", "Transactions"];
const icons = [LayoutDashboard, Users, History];
function Wave() {
  return (
    <svg
      className="wave"
      viewBox="0 0 800 200"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="w">
          <stop stopColor="#63ffba" stopOpacity="0" />
          <stop offset=".4" stopColor="#60f7b7" />
          <stop offset=".8" stopColor="#a5ff99" />
          <stop offset="1" stopColor="#4de6b5" />
        </linearGradient>
      </defs>
      {Array.from({ length: 46 }, (_, i) => (
        <path
          key={i}
          fill="none"
          stroke="url(#w)"
          strokeWidth=".95"
          opacity=".49"
          d={`M0 ${104 + i * 0.55} C150 ${188 - i * 3},190 ${-90 + i * 6},330 ${100 + i * 0.75} S510 ${-10 + i * 3},620 100 S730 ${185 - i * 4},820 ${50 + i * 2}`}
        />
      ))}
    </svg>
  );
}
function Stat({ label, value, Icon, color, data }) {
  const points = data.map((n, i) => [
    i * 17,
    44 - (39 * n) / (Math.max(...data) || 1),
  ]);
  const path = points
    .map(([x, y], i) =>
      i ? `C${x - 9} ${points[i - 1][1]} ${x - 8} ${y} ${x} ${y}` : `M0 ${y}`,
    )
    .join(" ");
  return (
    <section className={"stat " + color}>
      <div className="row">
        <span className="tile">
          <Icon size={19} />
        </span>
        {label}
      </div>
      <strong>{money(value)}</strong>
      <svg
        className="spark"
        viewBox="0 0 102 50"
        role="img"
        aria-label={label + " last seven days " + data.join(", ")}
      >
        <defs>
          <linearGradient id={color} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".24" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={path + " V50 H0Z"} fill={"url(#" + color + ")"} />
        <path d={path} fill="none" stroke="currentColor" strokeWidth="2.2" />
      </svg>
    </section>
  );
}
function Avatar({ name, i }) {
  return (
    <span className={"avatar a" + (i % 5)}>
      {name
        .split(" ")
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
function Preview({ d }) {
  return (
    <div className="preview">
      <b>{d.name}</b> · {money(d.before)} due
      <div>
        Credit +{money(d.credit)} · Paid −{money(d.paid)}
      </div>
      <b>New balance {money(d.after)}</b>
    </div>
  );
}
export default function Home() {
  const [book, setBook] = useState(),
    ref = useRef(),
    stop = useRef(),
    [live, setLive] = useState({}),
    [devices, setDevices] = useState([]),
    [device, setDevice] = useState(""),
    [pending, setPending] = useState(),
    [page, setPage] = useState(0),
    [query, setQuery] = useState(""),
    [modal, setModal] = useState(""),
    [name, setName] = useState(""),
    [draft, setDraft] = useState(),
    [issue, setIssue] = useState(""),
    [notice, setNotice] = useState(""),
    [entry, setEntry] = useState(),
    timer = useRef(),
    dialog = useRef();
  const [amounts, setAmounts] = useState({ credit: "", paid: "" });
  function load(b) {
    setBook(b);
    ref.current = b;
  }
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      const b = raw ? JSON.parse(raw) : sample();
      if (!raw) localStorage.setItem(key, JSON.stringify(b));
      load(b);
    } catch {
      setIssue("Could not open this ledger. Allow browser storage and reload.");
    }
    return () => stop.current?.();
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
  }, [modal]);
  function write(b, text) {
    if (localStorage.getItem(key) !== JSON.stringify(ref.current))
      throw Error("Ledger changed in another tab. Reload before saving.");
    localStorage.setItem(key, JSON.stringify(b));
    load(b);
    setNotice(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 3500);
  }
  function save(d) {
    write(
      record(ref.current, d),
      d.name + " · Saved · " + money(d.after) + " due",
    );
  }
  function open(m, n = "") {
    stop.current?.();
    setLive({});
    if (m !== "New customer" && modal !== "New customer")
      setAmounts({ credit: "", paid: "" });
    setModal(m);
    setName(n);
    setIssue("");
    setDraft(null);
  }
  function go(i) {
    open("");
    setPage(i);
    setQuery("");
    window.scrollTo(0, 0);
  }
  function talk() {
    if (live.status) return stop.current();
    setLive({ status: "Connecting…" });
    stop.current = voice(
      assistant(() => ref.current, save, setPending),
      (state) => {
        if (!state.status) stop.current = null;
        setLive(state);
      },
      device,
      setDevices,
    );
  }
  function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    try {
      if (modal === "New customer") {
        const n = values.customer.trim().replace(/\s+/g, " ");
        if (!n || book.people.some((p) => p.toLowerCase() === n.toLowerCase()))
          throw Error("Enter a unique customer name.");
        write({ ...book, people: [...book.people, n] }, "Customer added");
        return open("New entry", n);
      }
      if (modal === "Undo entry") {
        write(reverse(book, entry), "Entry reversed");
        return open("");
      }
      if (!draft) {
        setDraft(
          review(book, {
            name,
            credit: Number(values.credit),
            paid: Number(values.paid),
          }),
        );
        setIssue("");
        return;
      }
      save(draft);
      open("");
    } catch (err) {
      setIssue(err.message);
    }
  }
  if (!book) return <main>{issue || "Opening Khaata…"}</main>;
  const matches = (n) => n.toLowerCase().includes(query.trim().toLowerCase());
  const customers = book.people
    .filter(matches)
    .sort((a, b) => balance(book, b) - balance(book, a));
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i - 6);
    return totals(
      {
        ...book,
        entries: book.entries.filter(
          (e) => e.time <= date.setHours(23, 59, 59, 999),
        ),
      },
      date,
    );
  });
  const summary = days[6];
  function rows(person) {
    const list = book.entries
      .map((e, i) => ({ ...e, i }))
      .filter((e) => (person ? e.name === person : matches(e.name)));
    return (
      <>
        {list
          .slice(0, page || person ? undefined : 5)
          .map(({ i, name: n, credit, paid, time, voided }) => {
            const d = new Date(time),
              income = paid > credit;
            return (
              <button
                className={"line " + (voided ? "muted" : "")}
                key={i}
                onClick={() => {
                  setEntry(i);
                  open("Entry details", n);
                }}
              >
                <Avatar name={n} i={book.people.indexOf(n)} />
                <div className="grow">
                  {n}
                  <small>
                    {d.toDateString() === today.toDateString()
                      ? "Today"
                      : d.toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}{" "}
                    ·{" "}
                    {d.toLocaleTimeString("en-IN", {
                      hour: "numeric",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </small>
                </div>
                <span className={"badge " + (income ? "green" : "orange")}>
                  {voided
                    ? "Undone"
                    : credit && paid
                      ? "Mixed"
                      : income
                        ? "Payment"
                        : "Credit"}
                </span>
                <b className={"amount " + (income ? "green" : "")}>
                  {income ? "−" : "+"}
                  {money(Math.abs(credit - paid))}
                </b>
                <ChevronRight size={15} />
              </button>
            );
          })}
        {!list.length && <p>No transactions found</p>}
      </>
    );
  }
  function panel(i, title, content) {
    return (
      <section className="panel">
        <div className="row heading">
          <h2>{title}</h2>
          {!page && (
            <button className="link" onClick={() => go(i)}>
              View all <ArrowRight size={16} />
            </button>
          )}
        </div>
        {content}
      </section>
    );
  }
  const selected = book.entries[entry];
  const due = balance(book, name);
  const projected = due + Number(amounts.credit) - Number(amounts.paid);
  const warning = Object.values(amounts).some(
    (v) => !/^\d*$/.test(v) || Number(v) > 9999999,
  )
    ? "Use whole rupees from 0 to ₹99,99,999."
    : name && projected < 0
      ? "Payment exceeds the amount due by " + money(-projected) + "."
      : "";
  return (
    <>
      <header>
        <div className="wrap row">
          <button className="logo" onClick={() => go(0)}>
            <span>
              <BookOpen size={24} />
            </span>
            Khaata
          </button>
          <nav>
            {pages.map((p, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={p}
                  className={page === i ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <Icon size={17} />
                  {p}
                </button>
              );
            })}
          </nav>
          <button className="shop" onClick={() => open("My shop")}>
            <Store size={18} />
            Sharma Stores
            <ChevronDown size={15} />
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="row title">
          <div>
            <h1>{pages[page]}</h1>
            <small>
              <CalendarDays size={15} />
              {today.toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </small>
          </div>
          <button
            className="primary"
            onClick={() => open(page === 1 ? "New customer" : "New entry")}
          >
            <Plus size={19} /> {page === 1 ? "New customer" : "New entry"}
          </button>
        </div>
        {!page ? (
          <>
            <div className={"hero " + (live.status ? "running" : "")}>
              <Wave />
              <div className="copy">
                <div className="eyebrow">
                  <AudioLines size={19} /> KHAATA VOICE
                </div>
                <h2>{live.status || "Tap the mic to speak"}</h2>
                <div aria-live="polite">
                  {live.error ||
                    live.hint ||
                    live.caption ||
                    (live.status
                      ? "Speak in Hindi, English or Hinglish"
                      : "Try “Rahul ko 175 rupaye udhaar likh do”")}
                </div>
              </div>
              <button
                className="mic"
                aria-label={
                  live.status ? "End conversation" : "Start conversation"
                }
                onClick={talk}
              >
                {live.status ? (
                  <Square fill="currentColor" />
                ) : (
                  <Mic size={37} strokeWidth={2.3} />
                )}
              </button>
            </div>
            {devices.length > 0 && (
              <div className="micSettings">
                <Mic size={16} />
                <select
                  aria-label="Microphone"
                  value={device}
                  onChange={(e) => {
                    stop.current?.();
                    setDevice(e.target.value);
                    setLive({
                      error: "Microphone changed. Tap the mic to start again.",
                    });
                  }}
                >
                  <option value="">System default microphone</option>
                  {devices
                    .filter((d) => d.deviceId && d.deviceId !== "default")
                    .map((d, i) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || "Input " + (i + 1)}
                      </option>
                    ))}
                </select>
                {live.status && (
                  <meter
                    aria-label="Microphone level"
                    min={0}
                    max={1}
                    value={live.level || 0}
                  />
                )}
              </div>
            )}
            {pending && <Preview d={pending} />}
            <div className="stats">
              {[
                ["outstanding", "Total outstanding", Wallet, "purple"],
                ["credit", "Credit given today", ArrowUpRight, "orange"],
                ["paid", "Collected today", ArrowDownLeft, "green"],
              ].map(([field, label, Icon, color]) => (
                <Stat
                  key={field}
                  {...{ label, Icon, color }}
                  value={summary[field]}
                  data={days.map((day) => day[field])}
                />
              ))}
            </div>
          </>
        ) : (
          <label className="search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search by customer name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
        <div className={page ? "" : "columns"}>
          {page !== 1 &&
            panel(2, page ? "All transactions" : "Recent transactions", rows())}
          {page !== 2 &&
            panel(
              1,
              page ? "All customers" : "Top outstanding",
              <>
                {customers.slice(0, page ? undefined : 5).map((n) => (
                  <button
                    key={n}
                    className="line"
                    onClick={() => open("Customer details", n)}
                  >
                    <Avatar name={n} i={book.people.indexOf(n)} />
                    <span className="grow">{n}</span>
                    <b>{money(balance(book, n))}</b>
                    <ChevronRight size={15} />
                  </button>
                ))}
                {!customers.length && <p>No customers found</p>}
              </>,
            )}
        </div>
        <footer>
          Demo ledger · Saved in this browser · Voice sends audio and requested
          ledger details to Gemini
        </footer>
      </main>
      {notice && (
        <div className="toast" role="status">
          <Check size={18} />
          {notice}
        </div>
      )}
      {modal && (
        <dialog
          aria-labelledby="dialog-title"
          className={modal === "New entry" ? "entry" : ""}
          ref={dialog}
          onCancel={() => open("")}
        >
          <div className="row heading">
            <h2 id="dialog-title">
              {modal === "New entry" && (
                <span>
                  <BookOpen size={20} />
                </span>
              )}
              {draft ? "Review entry" : modal}
            </h2>
            <button aria-label="Close" onClick={() => open("")}>
              <X size={20} />
            </button>
          </div>
          {modal === "My shop" ? (
            <>
              <h3>Sharma Stores</h3>
              <p>Sample shop · {book.people.length} customers</p>
              <p>
                Entries stay in this browser. Clearing browser data erases them.
                Use fictional details when trying voice.
              </p>
              <button className="primary" onClick={() => open("New customer")}>
                New customer
              </button>
            </>
          ) : modal === "Customer details" ? (
            <>
              <h3>
                {name} · {money(due)} due
              </h3>
              <div className="row">
                <button
                  className="primary"
                  onClick={() => open("New entry", name)}
                >
                  New entry
                </button>
                {due > 0 && (
                  <a
                    className="link"
                    href={
                      "https://wa.me/?text=" +
                      encodeURIComponent(
                        "Hi " +
                          name +
                          ", a reminder that " +
                          money(due) +
                          " is due at Sharma Stores. Thank you!",
                      )
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle size={17} /> WhatsApp reminder
                  </a>
                )}
              </div>
              {rows(name)}
            </>
          ) : modal === "Entry details" ? (
            <>
              <h3>{name}</h3>
              <p>{new Date(selected.time).toLocaleString("en-IN")}</p>
              <p>
                Credit {money(selected.credit)} · Payment {money(selected.paid)}
              </p>
              {selected.voided ? (
                <p>Undone {new Date(selected.voided).toLocaleString()}</p>
              ) : book.entries.findIndex(
                  (e) => e.name === name && !e.voided,
                ) === entry ? (
                <button
                  className="link"
                  onClick={() => open("Undo entry", name)}
                >
                  <Undo2 size={16} />
                  Undo entry
                </button>
              ) : (
                <p>Only the latest entry for each customer can be undone.</p>
              )}
            </>
          ) : (
            <form onSubmit={submit}>
              {modal === "Undo entry" ? (
                <p>
                  Reverse this entry for {name}? The balance will change from{" "}
                  {money(due)} to {money(due - selected.credit + selected.paid)}
                  .
                </p>
              ) : modal === "New customer" ? (
                <label>
                  Full name
                  <input name="customer" maxLength={50} required />
                </label>
              ) : (
                <>
                  <div hidden={!!draft}>
                    <div className="customer-label">
                      <label htmlFor="person">Customer</label>
                      <button
                        type="button"
                        className="link"
                        onClick={() => open("New customer")}
                      >
                        <Plus size={15} />
                        New customer
                      </button>
                    </div>
                    <div className="person">
                      {name ? (
                        <Avatar name={name} i={book.people.indexOf(name)} />
                      ) : (
                        <Users size={18} />
                      )}
                      <select
                        id="person"
                        required
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setIssue("");
                        }}
                      >
                        <option value="">Select customer</option>
                        {book.people.map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                      <ChevronDown size={17} />
                    </div>
                    <div className="amounts">
                      {[
                        ["credit", "Credit given", ArrowUpRight, "orange"],
                        ["paid", "Payment received", ArrowDownLeft, "green"],
                      ].map(([field, label, Icon, color]) => (
                        <label key={field}>
                          <span>
                            <Icon className={color} size={18} />
                            {label}
                          </span>
                          <span className="currency">
                            ₹
                            <input
                              type="text"
                              inputMode="numeric"
                              aria-label={label}
                              autoComplete="off"
                              placeholder="0"
                              name={field}
                              value={amounts[field]}
                              onChange={(e) => {
                                setAmounts({
                                  ...amounts,
                                  [field]: e.target.value,
                                });
                                setIssue("");
                              }}
                            />
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                  {draft && (
                    <div className="summary">
                      <b>{name}</b>
                      <div>
                        Credit given <strong>+{money(draft.credit)}</strong>
                      </div>
                      <div>
                        Payment received <strong>−{money(draft.paid)}</strong>
                      </div>
                    </div>
                  )}
                  <div className="projection" aria-live="polite">
                    <div>
                      Current due<strong>{name ? money(due) : "—"}</strong>
                    </div>
                    <ArrowRight size={20} />
                    <div>
                      New balance
                      <strong>
                        {name && !warning ? money(projected) : "—"}
                      </strong>
                    </div>
                  </div>
                  {warning && <p role="alert">{warning}</p>}
                  {draft && (
                    <button
                      type="button"
                      className="link"
                      onClick={() => setDraft(null)}
                    >
                      Edit amounts
                    </button>
                  )}
                </>
              )}
              {issue && <p role="alert">{issue}</p>}
              <button
                className="primary"
                disabled={
                  modal === "New entry" &&
                  (!name ||
                    !!warning ||
                    !(Number(amounts.credit) + Number(amounts.paid)))
                }
              >
                {modal === "Undo entry"
                  ? "Confirm undo"
                  : modal === "New customer"
                    ? "Add customer"
                    : draft
                      ? "Confirm entry"
                      : "Review entry"}
                {modal === "New entry" &&
                  (draft ? <Check size={18} /> : <ArrowRight size={18} />)}
              </button>
            </form>
          )}
        </dialog>
      )}
    </>
  );
}
