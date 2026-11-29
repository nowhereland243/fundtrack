import test from "node:test";
import assert from "node:assert/strict";
import { escapeCsvCell, buildCsv } from "../src/data/csvExport.js";

test("escapeCsvCell neutralizes formula injection prefixes", () => {
  assert.equal(escapeCsvCell('=HYPERLINK("http://evil.com","click")'), '"\'=HYPERLINK(""http://evil.com"",""click"")"');
  assert.equal(escapeCsvCell("+1+1"), "\"'+1+1\"");
  assert.equal(escapeCsvCell("@SUM(A1:A2)"), "\"'@SUM(A1:A2)\"");
  assert.equal(escapeCsvCell("-cmd|'/C calc'!A0"), "\"'-cmd|'/C calc'!A0\"");
  assert.equal(escapeCsvCell("\t=1+1"), "\"'\t=1+1\"");
});

test("escapeCsvCell preserves negative plain numbers unchanged", () => {
  assert.equal(escapeCsvCell("-12.50"), "-12.50");
  assert.equal(escapeCsvCell(-42), "-42");
  assert.equal(escapeCsvCell("100.00"), "100.00");
});

test("escapeCsvCell escapes quotes, commas, and newlines", () => {
  assert.equal(escapeCsvCell('Joe "The Boss", LLC'), '"Joe ""The Boss"", LLC"');
  assert.equal(escapeCsvCell("Line 1\nLine 2"), '"Line 1\nLine 2"');
});

test("buildCsv formats header and rows", () => {
  const csv = buildCsv(["ID", "Payee", "Amount"], [["1", "=1+1", -12.5]]);
  assert.equal(csv, "ID,Payee,Amount\n1,\"'=1+1\",-12.5");
});
