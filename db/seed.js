require("dotenv").config();

const connectDB = require("../config/db");
const Department = require("../models/Department");
const Material = require("../models/Material");
const Result = require("../models/Result");
const Student = require("../models/student");
const University = require("../models/University");
const User = require("../models/User");
const College = require("../models/College");
const Course = require("../models/Course");
const Subject = require("../models/Subject");
const Attendance = require("../models/Attendance");
const Notification = require("../models/Notification");
const AuditLog = require("../models/AuditLog");

const universities = [
  {
    name: "Jawaharlal Nehru Technological University Kakinada",
    code: "JNTUK",
    state: "Andhra Pradesh",
    curriculum: [
      {
        program: "B.Tech",
        regulation: "R23",
        years: [1, 2, 3, 4],
        subjects: [
          { year: 1, semester: 1, code: "MAT101", title: "Calculus and Algebra" },
          { year: 2, semester: 3, code: "CSE205", title: "Database Management Systems" },
          { year: 3, semester: 5, code: "CSE305", title: "Operating Systems" },
          { year: 4, semester: 7, code: "CSE405", title: "Cloud Computing" },
        ],
      },
    ],
  },
  {
    name: "Andhra University",
    code: "AU",
    state: "Andhra Pradesh",
    curriculum: [
      {
        program: "B.Tech",
        regulation: "AU23",
        years: [1, 2, 3, 4],
        subjects: [
          { year: 1, semester: 1, code: "PHY101", title: "Engineering Physics" },
          { year: 2, semester: 4, code: "ECE204", title: "Digital Logic Design" },
          { year: 3, semester: 6, code: "ECE306", title: "VLSI Design" },
          { year: 4, semester: 8, code: "ECE408", title: "Embedded Systems" },
        ],
      },
    ],
  },
];

const run = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    University.deleteMany({}),
    Department.deleteMany({}),
    Student.deleteMany({}),
    Material.deleteMany({}),
    Result.deleteMany({}),
    College.deleteMany({}),
    Course.deleteMany({}),
    Subject.deleteMany({}),
    Attendance.deleteMany({}),
    Notification.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  // Create Users for each role
  const superAdmin = await User.create({
    name: "Apex Super Admin",
    email: "superadmin@apssdc.edu",
    passwordHash: User.hashPassword("SuperAdmin@123"),
    role: "super_admin",
    referenceId: "SADMIN001",
  });

  const uniAdmin = await User.create({
    name: "JNTUK Univ Admin",
    email: "uniadmin@apssdc.edu",
    passwordHash: User.hashPassword("UniAdmin@123"),
    role: "university_admin",
    referenceId: "UADMIN001",
  });

  const collegeAdmin = await User.create({
    name: "APSSDC Engineering College Admin",
    email: "collegeadmin@apssdc.edu",
    passwordHash: User.hashPassword("CollegeAdmin@123"),
    role: "college_admin",
    referenceId: "CADMIN001",
  });

  const deptAdmin = await User.create({
    name: "CSE Dept Head",
    email: "deptadmin@apssdc.edu",
    passwordHash: User.hashPassword("DeptAdmin@123"),
    role: "department_admin",
    referenceId: "DADMIN001",
  });

  const faculty = await User.create({
    name: "Dr. Srinivas Rao",
    email: "faculty@apssdc.edu",
    passwordHash: User.hashPassword("Faculty@123"),
    role: "faculty",
    referenceId: "FAC002",
  });

  const parent = await User.create({
    name: "Reddy Senior (Parent)",
    email: "parent@apssdc.edu",
    passwordHash: User.hashPassword("Parent@123"),
    role: "parent",
    referenceId: "PARENT101",
  });

  // Backward compatible accounts
  const admin = await User.create({
    name: "Apex Admin",
    email: "admin@apssdc.edu",
    passwordHash: User.hashPassword("Admin@123"),
    role: "admin",
    referenceId: "ADMIN001",
  });

  const staff = await User.create({
    name: "Faculty User",
    email: "staff@apssdc.edu",
    passwordHash: User.hashPassword("Staff@123"),
    role: "staff",
    referenceId: "FAC001",
  });

  // Seed Universities
  const createdUniversities = await University.insertMany(universities);
  const jntuk = createdUniversities.find((item) => item.code === "JNTUK");
  const au = createdUniversities.find((item) => item.code === "AU");

  // Seed Colleges
  const apCollege = await College.create({
    name: "APSSDC College of Engineering",
    code: "APSSDC-COE",
    university: jntuk._id,
    state: "Andhra Pradesh",
  });

  // Seed Departments
  const departments = await Department.insertMany([
    { university: jntuk._id, name: "Computer Science and Engineering", code: "CSE", programs: ["B.Tech CSE", "B.Tech AI & ML"], yearsAvailable: [1, 2, 3, 4] },
    { university: jntuk._id, name: "Electronics and Communication Engineering", code: "ECE", programs: ["B.Tech ECE"], yearsAvailable: [1, 2, 3, 4] },
    { university: au._id, name: "Mechanical Engineering", code: "MEC", programs: ["B.Tech Mechanical"], yearsAvailable: [1, 2, 3, 4] },
  ]);

  const cse = departments.find((item) => item.code === "CSE");
  const ece = departments.find((item) => item.code === "ECE");

  // Seed Courses
  const cseCourse = await Course.create({
    name: "B.Tech Computer Science and Engineering",
    code: "BTECH-CSE",
    department: cse._id,
    credits: 160,
    semester: 5,
  });

  // Seed Subjects
  const dbmsSubject = await Subject.create({
    name: "Database Management Systems",
    code: "CSE205",
    course: cseCourse._id,
    credits: 4,
    type: "theory",
  });

  const osSubject = await Subject.create({
    name: "Operating Systems",
    code: "CSE305",
    course: cseCourse._id,
    credits: 4,
    type: "theory",
  });

  const cnSubject = await Subject.create({
    name: "Computer Networks",
    code: "CSE303",
    course: cseCourse._id,
    credits: 3,
    type: "theory",
  });

  // Seed Students
  const students = await Student.insertMany([
    { name: "Arjun Reddy", rollNo: "24CSE101", email: "24cse101@student.apssdc.edu", phone: "9876543210", university: jntuk._id, department: cse._id, program: "B.Tech CSE", year: 3, admissionYear: 2024, quota: "Merit" },
    { name: "Priya Sharma", rollNo: "24ECE205", email: "24ece205@student.apssdc.edu", phone: "9876543211", university: jntuk._id, department: ece._id, program: "B.Tech ECE", year: 4, admissionYear: 2023, quota: "Merit" },
  ]);

  // Create Student User auth account
  await User.create({
    name: students[0].name,
    email: students[0].email,
    passwordHash: User.hashPassword(students[0].rollNo),
    role: "student",
    referenceId: students[0].rollNo,
  });

  // Seed Attendance
  const dates = [
    "2026-07-20",
    "2026-07-21",
    "2026-07-22",
    "2026-07-23",
    "2026-07-24",
    "2026-07-25",
    "2026-07-26",
    "2026-07-27",
  ];
  const attendanceRecords = dates.map((dateStr, idx) => ({
    student: students[0]._id,
    subjectCode: "CSE205",
    date: new Date(dateStr),
    status: idx % 4 === 0 ? "absent" : "present",
    semester: 3,
  }));
  await Attendance.insertMany(attendanceRecords);

  // Seed Notifications
  await Notification.insertMany([
    { recipient: superAdmin._id, title: "Database Backup Completed", message: "Daily backup of MongoDB Atlas was successful.", type: "in-app" },
    { recipient: collegeAdmin._id, title: "Result Approval Pending", message: "CSE semester 3 drafts are submitted for approval.", type: "in-app" },
    { recipient: faculty._id, title: "Mark Submission Deadline", message: "Please submit internal marks for CN by tomorrow.", type: "in-app" },
  ]);

  // Seed Audit Logs
  await AuditLog.insertMany([
    { user: superAdmin._id, action: "SYSTEM_INITIALIZE", details: "Seeded the initial database models and permissions successfully.", ipAddress: "127.0.0.1" },
    { user: collegeAdmin._id, action: "APPROVE_RESULTS", details: "Approved results for CSE Semester 5 Batch.", ipAddress: "127.0.0.1" },
  ]);

  // Seed Study Materials
  await Material.insertMany([
    { title: "Database Management Systems Notes", type: "pdf", unit: "Unit 1", courseCode: "CSE205", university: jntuk._id, department: cse._id, year: 3, url: "https://example.com/dbms-notes.pdf", uploadedBy: faculty._id },
    { title: "Cloud Computing Lab Manual", type: "pdf", unit: "Labs", courseCode: "CSE405", university: jntuk._id, department: cse._id, year: 4, url: "https://example.com/cloud-lab.pdf", uploadedBy: admin._id },
  ]);

  // Seed Results
  await Result.insertMany([
    { student: students[0]._id, subjectCode: "CSE301", subjectName: "Data Structures", credits: 4, semester: 5, academicYear: "2025-2026", internal: 34, external: 50, total: 84, grade: "A", gradePoint: 9, passStatus: "pass", status: "published", publishedAt: new Date(), remarks: "Consistent performer", enteredBy: faculty._id, approvedBy: admin._id },
    { student: students[0]._id, subjectCode: "CSE305", subjectName: "Operating Systems", credits: 4, semester: 5, academicYear: "2025-2026", internal: 35, external: 52, total: 87, grade: "A+", gradePoint: 10, passStatus: "pass", status: "published", publishedAt: new Date(), remarks: "Strong practical performance", enteredBy: faculty._id, approvedBy: admin._id },
    { student: students[0]._id, subjectCode: "CSE303", subjectName: "Computer Networks", credits: 3, semester: 5, academicYear: "2025-2026", internal: 28, external: 34, total: 62, grade: "B", gradePoint: 7, passStatus: "pass", status: "draft", remarks: "Pending review", enteredBy: faculty._id },
    { student: students[1]._id, subjectCode: "ECE408", subjectName: "Embedded Systems", credits: 4, semester: 7, academicYear: "2025-2026", internal: 32, external: 49, total: 81, grade: "A", gradePoint: 9, passStatus: "pass", status: "published", publishedAt: new Date(), remarks: "Eligible for project viva", enteredBy: faculty._id, approvedBy: admin._id },
  ]);

  console.log("Seed complete");
  console.log("Super Admin: superadmin@apssdc.edu / SuperAdmin@123");
  console.log("University Admin: uniadmin@apssdc.edu / UniAdmin@123");
  console.log("College Admin: collegeadmin@apssdc.edu / CollegeAdmin@123");
  console.log("Dept Admin: deptadmin@apssdc.edu / DeptAdmin@123");
  console.log("Faculty: faculty@apssdc.edu / Faculty@123");
  console.log("Parent: parent@apssdc.edu / Parent@123");
  console.log("Student: 24cse101@student.apssdc.edu / 24CSE101");
  process.exit(0);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
