const express = require("express");
const multer = require("multer");
const { execFile, execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");

// ============ SECURITY CONFIGURATION ============

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const MAX_CONVERSION_TIMEOUT = 60000; // 60 seconds
const MAX_CONCURRENT_JOBS = 5;
const MAX_ARCHIVE_FILES = 500;
const MAX_ARCHIVE_EXTRACTED_SIZE = 500 * 1024 * 1024; // 500MB
const TEMP_FILE_MAX_AGE_MS = 60 * 60 * 1000; // 1 hour

// Allowed MIME type prefixes per category
const ALLOWED_MIME_PREFIXES = {
  document: ["application/pdf", "application/msword", "application/vnd.openxmlformats", "application/vnd.oasis.opendocument", "text/plain", "text/rtf", "application/rtf"],
  image: ["image/"],
  video: ["video/"],
  audio: ["audio/"],
  archive: ["application/zip", "application/x-rar", "application/x-7z", "application/x-tar", "application/gzip", "application/x-compressed"],
  ebook: ["application/epub", "application/x-mobipocket", "application/pdf"],
};

// Blocked extensions
const BLOCKED_EXTENSIONS = new Set([
  "exe", "bat", "sh", "cmd", "com", "msi", "scr", "pif", "vbs", "vbe",
  "js", "jse", "wsf", "wsh", "ps1", "psm1", "psd1", "reg", "inf",
  "lnk", "dll", "sys", "drv", "cpl", "hta", "app", "action",
]);

// ============ APP SETUP ============

const app = express();
let activeJobs = 0;

const upload = multer({
  dest: os.tmpdir(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 5,
  },
});

const API_KEY = process.env.WORKER_API_KEY || "";

// ============ SECURITY MIDDLEWARE ============

// Security headers on all responses
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'none'");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  next();
});

// Auth middleware
app.use((req, res, next) => {
  // Allow health check without auth
  if (req.path === "/health") return next();
  if (!API_KEY) {
    console.warn("WARNING: WORKER_API_KEY not set. All requests accepted.");
    return next();
  }
  if (req.headers["x-api-key"] !== API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
});

app.get("/health", (_, res) => res.json({ status: "ok" }));

// ============ FILENAME SANITIZATION ============

function sanitizeFilename(filename) {
  if (!filename || typeof filename !== "string") return "file";
  // Remove path traversal
  let safe = path.basename(filename);
  // Remove null bytes
  safe = safe.replace(/\0/g, "");
  // Allow only alphanumeric, dash, underscore, dot
  safe = safe.replace(/[^a-zA-Z0-9._-]/g, "_");
  // Prevent double extensions (keep only last)
  const parts = safe.split(".");
  if (parts.length > 2) {
    safe = parts[0] + "." + parts[parts.length - 1];
  }
  // Limit length
  if (safe.length > 200) safe = safe.substring(0, 200);
  return safe || "file";
}

// ============ MIME TYPE DETECTION ============

function detectMimeType(filePath) {
  try {
    const result = execFileSync("file", ["--mime-type", "-b", filePath], {
      timeout: 5000,
      encoding: "utf8",
    });
    return result.trim();
  } catch {
    return null;
  }
}

function getFormatCategory(format) {
  const docFormats = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "odt", "rtf"];
  const imgFormats = ["jpg", "jpeg", "png", "webp", "svg", "bmp", "tiff", "heic"];
  const vidFormats = ["mp4", "avi", "mkv", "mov", "webm", "gif"];
  const audFormats = ["mp3", "wav", "m4a", "flac", "aac"];
  const arcFormats = ["zip", "rar", "7z", "tar"];
  const ebookFormats = ["epub", "mobi"];

  if (docFormats.includes(format)) return "document";
  if (imgFormats.includes(format)) return "image";
  if (vidFormats.includes(format)) return "video";
  if (audFormats.includes(format)) return "audio";
  if (arcFormats.includes(format)) return "archive";
  if (ebookFormats.includes(format)) return "ebook";
  return null;
}

function validateMimeType(detectedMime, sourceFormat) {
  if (!detectedMime) return false;
  const category = getFormatCategory(sourceFormat);
  if (!category) return false;
  const allowedPrefixes = ALLOWED_MIME_PREFIXES[category];
  if (!allowedPrefixes) return false;
  return allowedPrefixes.some((prefix) => detectedMime.startsWith(prefix));
}

// ============ EXTENSION VALIDATION ============

function hasBlockedExtension(filename) {
  if (!filename) return true;
  const lower = filename.toLowerCase();
  // Check for double extensions
  const parts = lower.split(".");
  for (const part of parts) {
    if (BLOCKED_EXTENSIONS.has(part)) return true;
  }
  return false;
}

// ============ ARCHIVE BOMB DETECTION ============

async function checkArchiveSafety(filePath) {
  return new Promise((resolve, reject) => {
    execFile("7z", ["l", filePath], { timeout: 10000 }, (error, stdout) => {
      if (error) return reject(new Error("Cannot inspect archive"));
      const lines = stdout.split("\n");
      let totalSize = 0;
      let fileCount = 0;
      for (const line of lines) {
        const match = line.match(/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}\s+\S+\s+(\d+)/);
        if (match) {
          totalSize += parseInt(match[1], 10);
          fileCount++;
        }
      }
      if (fileCount > MAX_ARCHIVE_FILES) {
        return reject(new Error(`Archive contains too many files (${fileCount}). Maximum: ${MAX_ARCHIVE_FILES}`));
      }
      if (totalSize > MAX_ARCHIVE_EXTRACTED_SIZE) {
        return reject(new Error(`Archive expands to ${Math.round(totalSize / 1024 / 1024)}MB. Maximum: ${Math.round(MAX_ARCHIVE_EXTRACTED_SIZE / 1024 / 1024)}MB`));
      }
      resolve({ fileCount, totalSize });
    });
  });
}

// ============ CONVERSION FUNCTIONS ============

const converters = {
  // Documents (LibreOffice)
  "pdf-to-doc": libreoffice("doc"),
  "pdf-to-docx": libreoffice("docx"),
  "doc-to-pdf": libreoffice("pdf"),
  "docx-to-pdf": libreoffice("pdf"),
  "pdf-to-xls": libreoffice("xls"),
  "pdf-to-xlsx": libreoffice("xlsx"),
  "pdf-to-ppt": libreoffice("ppt"),
  "pdf-to-pptx": libreoffice("pptx"),
  "docx-to-txt": libreoffice("txt"),
  "txt-to-pdf": libreoffice("pdf"),
  "odt-to-docx": libreoffice("docx"),
  "rtf-to-docx": libreoffice("docx"),

  // Images (ImageMagick) - with security flags
  "jpg-to-png": imageMagick("png"),
  "jpeg-to-png": imageMagick("png"),
  "png-to-jpg": imageMagick("jpg"),
  "heic-to-jpg": imageMagick("jpg"),
  "webp-to-jpg": imageMagick("jpg"),
  "webp-to-png": imageMagick("png"),
  "svg-to-png": imageMagick("png"),
  "bmp-to-jpg": imageMagick("jpg"),
  "tiff-to-jpg": imageMagick("jpg"),

  // Video (FFmpeg) - with protocol restrictions
  "mp4-to-avi": ffmpeg("avi"),
  "avi-to-mp4": ffmpeg("mp4"),
  "mkv-to-mp4": ffmpeg("mp4"),
  "mov-to-mp4": ffmpeg("mp4"),
  "webm-to-mp4": ffmpeg("mp4"),
  "mp4-to-gif": ffmpegGif(),

  // Audio (FFmpeg) - with protocol restrictions
  "mp3-to-wav": ffmpeg("wav"),
  "wav-to-mp3": ffmpegAudio("mp3", "libmp3lame"),
  "m4a-to-mp3": ffmpegAudio("mp3", "libmp3lame"),
  "flac-to-mp3": ffmpegAudio("mp3", "libmp3lame"),
  "aac-to-mp3": ffmpegAudio("mp3", "libmp3lame"),
  "wav-to-aac": ffmpegAudio("aac", "aac"),

  // Ebooks (Calibre)
  "epub-to-pdf": calibre("pdf"),
  "epub-to-mobi": calibre("mobi"),
  "epub-to-docx": calibre("docx"),
  "mobi-to-epub": calibre("epub"),
  "mobi-to-pdf": calibre("pdf"),
  "pdf-to-epub": calibre("epub"),

  // Archives (7z) - with bomb detection
  "rar-to-zip": archiveConvert("zip"),
  "zip-to-7z": archiveConvert("7z"),
  "7z-to-zip": archiveConvert("zip"),
  "tar-to-zip": archiveConvert("zip"),
};

function libreoffice(targetFormat) {
  return async (inputPath) => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "lo-"));
    await exec("libreoffice", [
      "--headless", "--norestore", "--nologo", "--nofirststartwizard",
      "--convert-to", targetFormat, "--outdir", outDir, inputPath,
    ]);
    const files = fs.readdirSync(outDir);
    const outFile = files.find((f) => f.endsWith(`.${targetFormat}`));
    if (!outFile) throw new Error("Conversion produced no output");
    return path.join(outDir, outFile);
  };
}

function imageMagick(targetFormat) {
  return async (inputPath) => {
    const outPath = inputPath + `.${targetFormat}`;
    // Security: limit resources via command-line flags
    await exec("convert", [
      "-limit", "memory", "256MiB",
      "-limit", "map", "512MiB",
      "-limit", "disk", "200MiB",
      "-limit", "time", "60",
      inputPath, outPath,
    ]);
    return outPath;
  };
}

function ffmpeg(targetFormat) {
  return async (inputPath) => {
    const outPath = inputPath + `.${targetFormat}`;
    // Security: restrict to file protocol only
    await exec("ffmpeg", [
      "-protocol_whitelist", "file,pipe",
      "-i", inputPath,
      "-y",
      "-nostdin",
      outPath,
    ]);
    return outPath;
  };
}

function ffmpegAudio(targetFormat, codec) {
  return async (inputPath) => {
    const outPath = inputPath + `.${targetFormat}`;
    await exec("ffmpeg", [
      "-protocol_whitelist", "file,pipe",
      "-i", inputPath,
      "-acodec", codec,
      "-y",
      "-nostdin",
      outPath,
    ]);
    return outPath;
  };
}

function ffmpegGif() {
  return async (inputPath) => {
    const outPath = inputPath + ".gif";
    await exec("ffmpeg", [
      "-protocol_whitelist", "file,pipe",
      "-i", inputPath, "-vf",
      "fps=10,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse",
      "-loop", "0", "-y", "-nostdin", outPath,
    ]);
    return outPath;
  };
}

function calibre(targetFormat) {
  return async (inputPath) => {
    const outPath = inputPath.replace(/\.[^.]+$/, `.${targetFormat}`);
    await exec("ebook-convert", [inputPath, outPath]);
    return outPath;
  };
}

function archiveConvert(targetFormat) {
  return async (inputPath) => {
    // Check for archive bombs BEFORE extraction
    await checkArchiveSafety(inputPath);

    const extractDir = fs.mkdtempSync(path.join(os.tmpdir(), "arc-"));
    await exec("7z", ["x", inputPath, `-o${extractDir}`, "-y"]);

    // Verify extracted size
    const extractedSize = getDirSize(extractDir);
    if (extractedSize > MAX_ARCHIVE_EXTRACTED_SIZE) {
      cleanupDir(extractDir);
      throw new Error("Extracted archive exceeds size limit");
    }

    const outPath = inputPath + `.${targetFormat}`;
    await exec("7z", ["a", outPath, `${extractDir}/*`, "-y"]);
    cleanupDir(extractDir);
    return outPath;
  };
}

function getDirSize(dir) {
  let total = 0;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        total += getDirSize(fullPath);
      } else {
        total += fs.statSync(fullPath).size;
      }
    }
  } catch {}
  return total;
}

function exec(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: MAX_CONVERSION_TIMEOUT, maxBuffer: 10 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) reject(new Error(`Conversion failed`)); // Don't expose internal details
      else resolve(stdout);
    });
  });
}

// ============ TEMP FILE CLEANUP ============

function cleanupDir(dir) {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
}

function cleanup(...paths) {
  for (const p of paths) {
    try {
      if (fs.existsSync(p)) {
        const stat = fs.statSync(p);
        if (stat.isDirectory()) cleanupDir(p);
        else fs.unlinkSync(p);
      }
    } catch {}
  }
}

// Periodic temp file cleanup (every 30 minutes)
setInterval(() => {
  const tmpDir = os.tmpdir();
  try {
    const entries = fs.readdirSync(tmpDir);
    const now = Date.now();
    for (const entry of entries) {
      if (entry.startsWith("lo-") || entry.startsWith("arc-") || entry.startsWith("upload_")) {
        const fullPath = path.join(tmpDir, entry);
        try {
          const stat = fs.statSync(fullPath);
          if (now - stat.mtimeMs > TEMP_FILE_MAX_AGE_MS) {
            if (stat.isDirectory()) cleanupDir(fullPath);
            else fs.unlinkSync(fullPath);
          }
        } catch {}
      }
    }
  } catch {}
}, 30 * 60 * 1000);

// ============ MAIN ENDPOINT ============

app.post("/convert", upload.single("file"), async (req, res) => {
  // Concurrency check
  if (activeJobs >= MAX_CONCURRENT_JOBS) {
    if (req.file) cleanup(req.file.path);
    return res.status(429).json({ error: "Server busy. Please try again later." });
  }

  const { sourceFormat, targetFormat } = req.body;
  const file = req.file;

  if (!file || !sourceFormat || !targetFormat) {
    if (file) cleanup(file.path);
    return res.status(400).json({ error: "Missing required fields" });
  }

  // Validate format strings (alphanumeric only)
  const formatRegex = /^[a-z0-9]{1,10}$/;
  if (!formatRegex.test(sourceFormat.toLowerCase()) || !formatRegex.test(targetFormat.toLowerCase())) {
    cleanup(file.path);
    return res.status(400).json({ error: "Invalid format" });
  }

  // Check blocked extensions
  if (hasBlockedExtension(file.originalname)) {
    cleanup(file.path);
    return res.status(400).json({ error: "File type not allowed" });
  }

  // MIME type validation via magic bytes
  const detectedMime = detectMimeType(file.path);
  if (!detectedMime || !validateMimeType(detectedMime, sourceFormat.toLowerCase())) {
    cleanup(file.path);
    return res.status(400).json({ error: "File content does not match declared format" });
  }

  const key = `${sourceFormat.toLowerCase()}-to-${targetFormat.toLowerCase()}`;
  const converter = converters[key];

  if (!converter) {
    cleanup(file.path);
    return res.status(400).json({ error: "Unsupported conversion" });
  }

  activeJobs++;
  const cleanupPaths = [];

  try {
    // Sanitize and rename input
    const safeName = sanitizeFilename(file.originalname);
    const inputPath = file.path + `.${sourceFormat.toLowerCase()}`;
    fs.renameSync(file.path, inputPath);
    cleanupPaths.push(inputPath);

    const outputPath = await converter(inputPath);
    cleanupPaths.push(outputPath);

    const outFilename = safeName.replace(/\.[^.]+$/, `.${targetFormat.toLowerCase()}`);
    res.setHeader("Content-Disposition", `attachment; filename="${outFilename}"`);
    res.sendFile(path.resolve(outputPath), () => {
      cleanup(...cleanupPaths);
    });
  } catch (err) {
    cleanup(file.path, ...cleanupPaths);
    // Never expose internal error details
    console.error("Conversion error:", err.message);
    res.status(500).json({ error: "Conversion failed. Please try again." });
  } finally {
    activeJobs--;
  }
});

// Catch-all for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Global error handler - never expose internals
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Worker running on port ${PORT}`));
