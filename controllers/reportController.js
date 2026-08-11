const PDFDocument = require("pdfkit");
const Result = require("../models/Result");
const Student = require("../models/student");
const calculateGrade = require("../utils/calculateGrade");
const computeSgpaCgpa = require("../utils/sgpaCgpa");
const parseResultFile = require("../utils/parseResultFile");
const sendEmail = require("../utils/sendEmail");

function buildGradedPayload(body) {
  const { total, graceApplied, grade, gradePoint, passStatus } = calculateGrade(
    body.internal,
    body.external,
    body.graceMarks
  );
  return { total, graceApplied, grade, gradePoint, passStatus };
}

// GET /api/reports  (supports filters + search)
exports.getResults = async (req, res) => {
  try {
    const query = {};
    if (req.query.student) query.student = req.query.student;
    if (req.query.semester) query.semester = Number(req.query.semester);
    if (req.query.academicYear) query.academicYear = req.query.academicYear;
    if (req.query.examType) query.examType = req.query.examType;
    if (req.query.passStatus) query.passStatus = req.query.passStatus;
    if (req.query.status) query.status = req.query.status;

    let results = await Result.find(query)
      .populate({ path: "student", populate: ["university", "department"] })
      .sort({ createdAt: -1 });

    // Students only ever see their own, and only published results
    if (req.user.role === "student") {
      results = results.filter(
        (r) => r.student?.rollNo === req.user.referenceId && r.status === "published"
      );
    }

    // Free-text search by roll number or name
    if (req.query.search) {
      const term = req.query.search.trim().toLowerCase();
      results = results.filter(
        (r) =>
          r.student?.rollNo?.toLowerCase().includes(term) ||
          r.student?.name?.toLowerCase().includes(term)
      );
    }

    // Department filter (post-populate, since it's on the student doc)
    if (req.query.department) {
      results = results.filter((r) => String(r.student?.department?._id) === req.query.department);
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /api/reports  (manual single entry)
exports.createResult = async (req, res) => {
  try {
    const graded = buildGradedPayload(req.body);
    const result = await Result.create({
      ...req.body,
      ...graded,
      status: "draft",
      enteredBy: req.user._id,
    });
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// PUT /api/reports/:id  (edit before/after approval, staff/admin only)
exports.updateResult = async (req, res) => {
  try {
    const existing = await Result.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: "Result not found" });

    const merged = { ...existing.toObject(), ...req.body };
    const graded = buildGradedPayload(merged);

    Object.assign(existing, req.body, graded);
    await existing.save();
    res.json(existing);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// DELETE /api/reports/:id  (admin only)
exports.deleteResult = async (req, res) => {
  try {
    const deleted = await Result.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Result not found" });
    res.json({ message: "Result deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /api/reports/bulk-upload  (multipart file: CSV or Excel)
exports.bulkUploadResults = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const rows = await parseResultFile(req.file.buffer, req.file.originalname);
    if (!rows.length) {
      return res.status(400).json({ error: "No valid rows found. Check column headers and try again." });
    }

    const rollNumbers = [...new Set(rows.map((r) => r.rollNo))];
    const students = await Student.find({ rollNo: { $in: rollNumbers } });
    const studentByRoll = new Map(students.map((s) => [s.rollNo, s]));

    const created = [];
    const failed = [];

    for (const [index, row] of rows.entries()) {
      const student = studentByRoll.get(row.rollNo);
      if (!student) {
        failed.push({ row: index + 2, rollNo: row.rollNo, reason: "Student not found" });
        continue;
      }
      try {
        const graded = buildGradedPayload(row);
        const doc = await Result.create({
          student: student._id,
          subjectCode: row.subjectCode,
          subjectName: row.subjectName || row.subjectCode,
          semester: Number(row.semester) || 1,
          academicYear: row.academicYear || "",
          examType: row.examType || "regular",
          credits: Number(row.credits) || 3,
          internal: Number(row.internal) || 0,
          external: Number(row.external) || 0,
          graceMarks: Number(row.graceMarks) || 0,
          remarks: row.remarks || "",
          ...graded,
          status: "draft",
          enteredBy: req.user._id,
        });
        created.push(doc);
      } catch (err) {
        failed.push({ row: index + 2, rollNo: row.rollNo, reason: err.message });
      }
    }

    res.status(201).json({
      message: `Imported ${created.length} of ${rows.length} rows`,
      createdCount: created.length,
      failed,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /api/reports/publish  { ids: [...] }  -> pending_approval -> published
exports.publishResults = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || !ids.length) {
      return res.status(400).json({ error: "Provide an array of result ids to publish" });
    }
    await Result.updateMany(
      { _id: { $in: ids } },
      { status: "published", publishedAt: new Date(), approvedBy: req.user._id }
    );

    // Notify affected students by email (best-effort, doesn't block the response)
    notifyStudentsOfPublish(ids).catch((err) =>
      console.error("Result notification batch failed:", err.message)
    );

    res.json({ message: `Published ${ids.length} result(s)` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Fetch the students behind these results and email each one once
async function notifyStudentsOfPublish(resultIds) {
  const results = await Result.find({ _id: { $in: resultIds } }).populate(
    "student",
    "name email"
  );
  const uniqueStudents = new Map();
  for (const r of results) {
    if (r.student?.email) uniqueStudents.set(r.student.email, r.student.name);
  }
  await Promise.all(
    [...uniqueStudents.entries()].map(([email, name]) =>
      sendEmail(
        email,
        "Your result has been published",
        `<p>Hi ${name || "Student"},</p><p>Your result has just been published on CLOUD GRADE. Log in to view your grade card.</p>`
      )
    )
  );
}

// POST /api/reports/unpublish  { ids: [...] }
exports.unpublishResults = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || !ids.length) {
      return res.status(400).json({ error: "Provide an array of result ids to unpublish" });
    }
    await Result.updateMany({ _id: { $in: ids } }, { status: "draft", publishedAt: null });
    res.json({ message: `Unpublished ${ids.length} result(s)` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /api/reports/submit-for-approval  { ids: [...] }  (staff pushes drafts to admin queue)
exports.submitForApproval = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || !ids.length) {
      return res.status(400).json({ error: "Provide an array of result ids" });
    }
    await Result.updateMany({ _id: { $in: ids } }, { status: "pending_approval" });
    res.json({ message: `Submitted ${ids.length} result(s) for approval` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/reports/summary/:rollNo  -> SGPA per semester + CGPA
exports.getStudentSummary = async (req, res) => {
  try {
    const student = await Student.findOne({ rollNo: req.params.rollNo }).populate("university department");
    if (!student) return res.status(404).json({ error: "Student not found" });

    if (req.user.role === "student" && req.user.referenceId !== student.rollNo) {
      return res.status(403).json({ error: "Students can only access their own data" });
    }

    const results = await Result.find({ student: student._id, status: "published" }).sort({
      semester: 1,
      subjectCode: 1,
    });

    const summary = computeSgpaCgpa(results);
    res.json({ student, ...summary });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/reports/:rollNo/pdf  -> streamed PDF result card
exports.downloadResultPDF = async (req, res) => {
  try {
    const student = await Student.findOne({ rollNo: req.params.rollNo }).populate("university department");
    if (!student) return res.status(404).json({ error: "Student not found" });

    if (req.user.role === "student" && req.user.referenceId !== student.rollNo) {
      return res.status(403).json({ error: "Students can only access their own data" });
    }

    const results = await Result.find({ student: student._id, status: "published" }).sort({
      semester: 1,
      subjectCode: 1,
    });
    const { semesters, cgpa } = computeSgpaCgpa(results);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${student.rollNo}-result.pdf"`);

    const doc = new PDFDocument({ margin: 40, size: "A4" });
    doc.pipe(res);

    doc.fontSize(18).font("Helvetica-Bold").text("CLOUD GRADE - Academic Result Card", { align: "center" });
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .font("Helvetica")
      .fillColor("#555")
      .text(student.university?.name || "", { align: "center" })
      .fillColor("black");
    doc.moveDown(1);

    doc.fontSize(11).font("Helvetica-Bold").text(`Name: `, { continued: true }).font("Helvetica").text(student.name);
    doc.font("Helvetica-Bold").text(`Roll No: `, { continued: true }).font("Helvetica").text(student.rollNo);
    doc
      .font("Helvetica-Bold")
      .text(`Department: `, { continued: true })
      .font("Helvetica")
      .text(student.department?.name || "-");
    doc
      .font("Helvetica-Bold")
      .text(`Program: `, { continued: true })
      .font("Helvetica")
      .text(student.program || "-");
    doc.moveDown(1);

    for (const sem of semesters) {
      doc.fontSize(12).font("Helvetica-Bold").text(`Semester ${sem.semester}  (SGPA: ${sem.sgpa})`);
      doc.moveDown(0.3);

      const startX = doc.x;
      let y = doc.y;
      const colWidths = [90, 190, 55, 60, 55, 45];
      const headers = ["Code", "Subject", "Internal", "External", "Total", "Grade"];

      doc.fontSize(9).font("Helvetica-Bold");
      headers.forEach((h, i) => {
        doc.text(h, startX + colWidths.slice(0, i).reduce((a, b) => a + b, 0), y, { width: colWidths[i] });
      });
      y += 15;
      doc.moveTo(startX, y).lineTo(startX + colWidths.reduce((a, b) => a + b, 0), y).stroke();
      y += 5;

      doc.font("Helvetica");
      for (const sub of sem.subjects) {
        const rowResult = results.find((r) => r.subjectCode === sub.subjectCode && r.semester === sem.semester);
        const rowVals = [
          sub.subjectCode,
          sub.subjectName,
          String(rowResult?.internal ?? "-"),
          String(rowResult?.external ?? "-"),
          String(sub.total),
          `${sub.grade} (${sub.passStatus})`,
        ];
        rowVals.forEach((val, i) => {
          doc.text(val, startX + colWidths.slice(0, i).reduce((a, b) => a + b, 0), y, { width: colWidths[i] });
        });
        y += 16;
      }
      doc.y = y + 10;
      doc.moveDown(0.5);
    }

    doc.moveDown(1);
    doc.fontSize(13).font("Helvetica-Bold").text(`Overall CGPA: ${cgpa}`);
    doc.moveDown(2);
    doc
      .fontSize(8)
      .font("Helvetica")
      .fillColor("#888")
      .text("This is a system-generated document from the CLOUD GRADE Result Management System.", {
        align: "center",
      });

    doc.end();
  } catch (error) {
    if (!res.headersSent) res.status(500).json({ error: error.message });
  }
};
