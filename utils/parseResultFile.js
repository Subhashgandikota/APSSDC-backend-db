const { parse } = require("csv-parse/sync");
const ExcelJS = require("exceljs");

// Accepted column headers (case-insensitive, spaces/underscores ignored)
const COLUMN_ALIASES = {
  rollno: "rollNo",
  rollnumber: "rollNo",
  hallticket: "rollNo",
  hallticketno: "rollNo",
  subjectcode: "subjectCode",
  subjectname: "subjectName",
  semester: "semester",
  academicyear: "academicYear",
  examtype: "examType",
  credits: "credits",
  internal: "internal",
  external: "external",
  gracemarks: "graceMarks",
  remarks: "remarks",
};

function normalizeKey(key) {
  return String(key || "").trim().toLowerCase().replace(/[\s_-]/g, "");
}

function normalizeRow(rawRow) {
  const row = {};
  for (const [key, value] of Object.entries(rawRow)) {
    const normalizedKey = COLUMN_ALIASES[normalizeKey(key)];
    if (normalizedKey) row[normalizedKey] = typeof value === "string" ? value.trim() : value;
  }
  return row;
}

async function parseResultFile(buffer, originalName) {
  const isCsv = /\.csv$/i.test(originalName || "");
  const rows = [];

  if (isCsv) {
    const records = parse(buffer, { columns: true, skip_empty_lines: true, trim: true });
    for (const record of records) rows.push(normalizeRow(record));
  } else {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) return [];

    const headerRow = sheet.getRow(1);
    const headers = [];
    headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      headers[colNumber] = cell.value;
    });

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const rawRow = {};
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const header = headers[colNumber];
        if (header) rawRow[header] = cell.value;
      });
      if (Object.keys(rawRow).length) rows.push(normalizeRow(rawRow));
    });
  }

  return rows.filter((row) => row.rollNo && row.subjectCode);
}

module.exports = parseResultFile;
