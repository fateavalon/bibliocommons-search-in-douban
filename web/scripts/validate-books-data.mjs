import fs from "node:fs";
import vm from "node:vm";

function loadGlobals(path) {
  const context = {};
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path, "utf8"), context, { filename: path });
  return context;
}

function fail(message) {
  throw new Error(message);
}

const { BOOKS: books, BOOKS_META: meta } = loadGlobals("public/books_data.js");
const { BOOK_INTROS: intros } = loadGlobals("public/books_intro.js");

if (!Array.isArray(books) || books.length === 0) fail("BOOKS is empty");
if (!meta?.updatedAt || !meta?.previousUpdatedAt) fail("BOOKS_META is incomplete");
const updatedAt = Date.parse(meta.updatedAt);
const previousUpdatedAt = Date.parse(meta.previousUpdatedAt);
if (!Number.isFinite(updatedAt)) fail("updatedAt must be an ISO date or timestamp");
if (!Number.isFinite(previousUpdatedAt)) {
  fail("previousUpdatedAt must be an ISO date or timestamp");
}
if (previousUpdatedAt >= updatedAt) fail("update dates are not increasing");

const seen = new Set();
let addedCount = 0;
for (const [index, book] of books.entries()) {
  if (!book.isbn) fail(`book ${index} has no ISBN`);
  if (seen.has(book.isbn)) fail(`duplicate ISBN: ${book.isbn}`);
  seen.add(book.isbn);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(book.ad || "")) {
    fail(`book ${book.isbn} has invalid admission date`);
  }
  if ((book.tags || "").split(" / ").some((tag) => tag.trim().toLowerCase() === "new")) {
    fail(`book ${book.isbn} still contains the new tag`);
  }
  if (Object.hasOwn(book, "intro")) fail(`book ${book.isbn} embeds its introduction`);
  const admittedAt = Date.parse(book.ad);
  if (admittedAt > previousUpdatedAt && admittedAt <= updatedAt) addedCount += 1;
}

if (addedCount !== meta.addedCount) {
  fail(`addedCount mismatch: metadata=${meta.addedCount}, calculated=${addedCount}`);
}
if (!intros || typeof intros !== "object") fail("BOOK_INTROS is missing");

console.log(JSON.stringify({
  books: books.length,
  intros: Object.keys(intros).length,
  updatedAt: meta.updatedAt,
  previousUpdatedAt: meta.previousUpdatedAt,
  addedCount,
}, null, 2));
