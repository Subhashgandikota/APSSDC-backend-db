// Grade bands: [minTotalMarks, grade, gradePoint]
const GRADE_BANDS = [
  [90, "A+", 10],
  [80, "A", 9],
  [70, "B+", 8],
  [60, "B", 7],
  [50, "C", 6],
  [40, "D", 5],
  [0, "F", 0],
];

const PASS_MARK = 40;
const MAX_GRACE_MARKS = 5; // typical university-style grace cap
const MAX_GRACE_GAP = 5; // grace can only bridge up to this many marks below passing

function gradeFromTotal(total) {
  const band = GRADE_BANDS.find(([min]) => total >= min);
  return { grade: band[1], gradePoint: band[2] };
}

/**
 * Calculates grade, grade point, pass/fail and applies grace marks if the
 * student is within MAX_GRACE_GAP marks of the pass mark.
 * @param {number} internal
 * @param {number} external
 * @param {number} requestedGrace - grace marks requested/entered (capped at MAX_GRACE_MARKS)
 */
function calculateGrade(internal = 0, external = 0, requestedGrace = 0) {
  const rawTotal = Number(internal || 0) + Number(external || 0);
  let graceApplied = 0;
  let total = rawTotal;

  if (rawTotal < PASS_MARK && rawTotal >= PASS_MARK - MAX_GRACE_GAP) {
    graceApplied = Math.min(Number(requestedGrace || 0), MAX_GRACE_MARKS, PASS_MARK - rawTotal);
    total = rawTotal + graceApplied;
  } else if (rawTotal >= PASS_MARK && Number(requestedGrace || 0) > 0) {
    graceApplied = Math.min(Number(requestedGrace || 0), MAX_GRACE_MARKS);
    total = rawTotal + graceApplied;
  }

  const { grade, gradePoint } = gradeFromTotal(total);
  const passStatus = total >= PASS_MARK ? "pass" : "fail";

  return { rawTotal, total, graceApplied, grade, gradePoint, passStatus };
}

module.exports = calculateGrade;
module.exports.gradeFromTotal = gradeFromTotal;
module.exports.PASS_MARK = PASS_MARK;
