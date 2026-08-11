/**
 * Given an array of Result docs (already filtered to the results you want
 * counted, e.g. published + best attempt per subject), groups by semester
 * and computes credit-weighted SGPA per semester plus overall CGPA.
 */
function computeSgpaCgpa(results) {
  const bySemester = {};

  for (const r of results) {
    const sem = r.semester || 1;
    if (!bySemester[sem]) bySemester[sem] = { totalCredits: 0, totalPoints: 0, subjects: [] };
    const credits = Number(r.credits || 0);
    const gradePoint = Number(r.gradePoint || 0);
    bySemester[sem].totalCredits += credits;
    bySemester[sem].totalPoints += credits * gradePoint;
    bySemester[sem].subjects.push({
      subjectCode: r.subjectCode,
      subjectName: r.subjectName,
      credits,
      grade: r.grade,
      gradePoint,
      total: r.total,
      passStatus: r.passStatus,
    });
  }

  const semesters = Object.keys(bySemester)
    .map(Number)
    .sort((a, b) => a - b)
    .map((sem) => {
      const data = bySemester[sem];
      const sgpa = data.totalCredits > 0 ? Number((data.totalPoints / data.totalCredits).toFixed(2)) : 0;
      return { semester: sem, sgpa, totalCredits: data.totalCredits, subjects: data.subjects };
    });

  const overallCredits = semesters.reduce((sum, s) => sum + s.totalCredits, 0);
  const overallPoints = semesters.reduce(
    (sum, s) => sum + s.subjects.reduce((acc, sub) => acc + sub.credits * sub.gradePoint, 0),
    0
  );
  const cgpa = overallCredits > 0 ? Number((overallPoints / overallCredits).toFixed(2)) : 0;

  return { semesters, cgpa, overallCredits };
}

module.exports = computeSgpaCgpa;
