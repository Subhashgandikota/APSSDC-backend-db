const multer = require("multer");

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = [
    "text/csv",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ];
  const isCsvByName = /\.csv$/i.test(file.originalname);
  const isXlsxByName = /\.(xlsx|xls)$/i.test(file.originalname);
  if (allowed.includes(file.mimetype) || isCsvByName || isXlsxByName) {
    return cb(null, true);
  }
  cb(new Error("Only CSV or Excel (.xlsx/.xls) files are allowed"));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

module.exports = upload;
