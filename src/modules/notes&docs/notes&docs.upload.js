import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";

export const UPLOAD_DIR = path.resolve("uploads/notes");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB per file
const ALLOWED_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/markdown",
  "image/png",
  "image/jpeg",
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) =>
      cb(
        null,
        crypto.randomUUID() + path.extname(file.originalname).toLowerCase(),
      ),
  }),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) =>
    ALLOWED_TYPES.has(file.mimetype)
      ? cb(null, true)
      : cb(
          new Error(
            "Unsupported file type. Allowed: PDF, Word, PowerPoint, TXT, MD, PNG, JPG.",
          ),
        ),
});

export const uploadFile = (req, res, next) =>
  upload.single("file")(req, res, (err) => {
    if (!err) return next();

    return res.status(400).json({
      success: false,
      message:
        err.code === "LIMIT_FILE_SIZE" ? "File too large (max 25 MB)." : err.message,
    });
  });