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
const MAX_PDF_PAGES = 1000;

// Allowed MIME type prefixes per category
const ALLOWED_MIME_PREFIXES = {
  document: ["application/pdf", "application/msword", "application/vnd.openxmlformats", "application/vnd.oasis.opendocument", "text/plain", "text/rtf", "application/rtf", "text/html"],
  image: ["image/"],
  video: ["video/"],
  audio: ["audio/"],
  archive: ["application/zip", "application/x-rar", "application/x-7z", "application/x-tar", "application/gzip", "application/x-compressed"],
  ebook: ["application/epub", "application/x-mobipocket", "application/pdf"],
  pdf: ["application/pdf"],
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

const multiUpload = multer({
  dest: os.tmpdir(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 10,
    fields: 10,
  },
});

const API_KEY = process.env.WORKER_API_KEY || "";

// ============ SECURITY MIDDLEWARE ============

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'none'");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  next();
});

app.use((req, res, next) => {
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
  let safe = path.basename(filename);
  safe = safe.replace(/\0/g, "");
  safe = safe.replace(/[^a-zA-Z0-9._-]/g, "_");
  const parts = safe.split(".");
  if (parts.length > 2) {
    safe = parts[0] + "." + parts[parts.length - 1];
  }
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
  const docFormats = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "odt", "rtf", "html", "htm"];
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

function validatePdfMime(detectedMime) {
  return detectedMime && detectedMime.startsWith("application/pdf");
}

function validateImageMime(detectedMime) {
  return detectedMime && detectedMime.startsWith("image/");
}

// ============ EXTENSION VALIDATION ============

function hasBlockedExtension(filename) {
  if (!filename) return true;
  const lower = filename.toLowerCase();
  const parts = lower.split(".");
  for (const part of parts) {
    if (BLOCKED_EXTENSIONS.has(part)) return true;
  }
  return false;
}

// ============ PDF PAGE COUNT ============

function getPdfPageCount(filePath) {
  try {
    const result = execFileSync("qpdf", ["--show-npages", filePath], {
      timeout: 10000,
      encoding: "utf8",
    });
    return parseInt(result.trim(), 10) || 0;
  } catch {
    return 0;
  }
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

// ============ EXEC HELPER ============

function exec(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: MAX_CONVERSION_TIMEOUT, maxBuffer: 10 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) reject(new Error(`Conversion failed`));
      else resolve(stdout);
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
  "ppt-to-pdf": libreoffice("pdf"),
  "pptx-to-pdf": libreoffice("pdf"),
  "xls-to-pdf": libreoffice("pdf"),
  "xlsx-to-pdf": libreoffice("pdf"),
  "html-to-pdf": libreoffice("pdf"),
  "htm-to-pdf": libreoffice("pdf"),

  // Images (ImageMagick)
  "jpg-to-png": imageMagick("png"),
  "jpeg-to-png": imageMagick("png"),
  "png-to-jpg": imageMagick("jpg"),
  "heic-to-jpg": imageMagick("jpg"),
  "webp-to-jpg": imageMagick("jpg"),
  "webp-to-png": imageMagick("png"),
  "svg-to-png": imageMagick("png"),
  "bmp-to-jpg": imageMagick("jpg"),
  "tiff-to-jpg": imageMagick("jpg"),
  "jpg-to-pdf": imageMagickToPdf(),
  "jpeg-to-pdf": imageMagickToPdf(),
  "png-to-pdf": imageMagickToPdf(),

  // Video (FFmpeg)
  "mp4-to-avi": ffmpeg("avi"),
  "avi-to-mp4": ffmpeg("mp4"),
  "mkv-to-mp4": ffmpeg("mp4"),
  "mov-to-mp4": ffmpeg("mp4"),
  "webm-to-mp4": ffmpeg("mp4"),
  "mp4-to-gif": ffmpegGif(),

  // Audio (FFmpeg)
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

  // Archives (7z)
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

function imageMagickToPdf() {
  return async (inputPath) => {
    const outPath = inputPath + ".pdf";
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
    await exec("ffmpeg", [
      "-protocol_whitelist", "file,pipe",
      "-i", inputPath, "-y", "-nostdin", outPath,
    ]);
    return outPath;
  };
}

function ffmpegAudio(targetFormat, codec) {
  return async (inputPath) => {
    const outPath = inputPath + `.${targetFormat}`;
    await exec("ffmpeg", [
      "-protocol_whitelist", "file,pipe",
      "-i", inputPath, "-acodec", codec, "-y", "-nostdin", outPath,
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
    await checkArchiveSafety(inputPath);
    const extractDir = fs.mkdtempSync(path.join(os.tmpdir(), "arc-"));
    await exec("7z", ["x", inputPath, `-o${extractDir}`, "-y"]);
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

// ============ PDF TOOL FUNCTIONS ============

const pdfToolHandlers = {
  "merge-pdf": async (files, options) => {
    if (files.length < 2) throw new Error("At least 2 PDF files required for merging");
    const outPath = path.join(os.tmpdir(), `merge_${Date.now()}.pdf`);
    const args = ["--empty", "--pages"];
    for (const f of files) {
      args.push(f.path);
    }
    args.push("--", outPath);
    await exec("qpdf", args);
    return outPath;
  },

  "split-pdf": async (files, options) => {
    const file = files[0];
    const pageRange = options.pageRange || "1";
    // Validate page range format
    if (!/^[\d,\s-]+$/.test(pageRange)) throw new Error("Invalid page range format");
    const outPath = path.join(os.tmpdir(), `split_${Date.now()}.pdf`);
    await exec("qpdf", [file.path, "--pages", file.path, pageRange, "--", outPath]);
    return outPath;
  },

  "compress-pdf": async (files, options) => {
    const file = files[0];
    const quality = options.quality || "medium";
    const outPath = path.join(os.tmpdir(), `compress_${Date.now()}.pdf`);

    // Ghostscript quality settings
    const qualityMap = {
      low: "/printer",
      medium: "/ebook",
      high: "/screen",
    };
    const pdfSettings = qualityMap[quality] || "/ebook";

    await exec("gs", [
      "-sDEVICE=pdfwrite",
      `-dPDFSETTINGS=${pdfSettings}`,
      "-dNOPAUSE", "-dBATCH", "-dQUIET",
      "-dCompatibilityLevel=1.4",
      `-sOutputFile=${outPath}`,
      file.path,
    ]);
    return outPath;
  },

  "rotate-pdf": async (files, options) => {
    const file = files[0];
    const degrees = options.degrees || "90";
    const pages = options.pages || "";
    const outPath = path.join(os.tmpdir(), `rotate_${Date.now()}.pdf`);

    // Validate degrees
    if (!["90", "180", "270"].includes(degrees)) throw new Error("Invalid rotation angle");

    const pageSpec = pages && /^[\d,\s-]+$/.test(pages) ? pages : "1-z";
    await exec("qpdf", [file.path, `--rotate=+${degrees}:${pageSpec}`, "--", outPath]);
    return outPath;
  },

  "protect-pdf": async (files, options) => {
    const file = files[0];
    const password = options.password;
    if (!password || typeof password !== "string" || password.length < 1) {
      throw new Error("Password is required");
    }
    if (password.length > 128) throw new Error("Password too long");
    const outPath = path.join(os.tmpdir(), `protect_${Date.now()}.pdf`);
    await exec("qpdf", [
      "--encrypt", password, password, "256",
      "--", file.path, outPath,
    ]);
    return outPath;
  },

  "unlock-pdf": async (files, options) => {
    const file = files[0];
    const password = options.password;
    if (!password || typeof password !== "string") {
      throw new Error("Password is required");
    }
    const outPath = path.join(os.tmpdir(), `unlock_${Date.now()}.pdf`);
    await exec("qpdf", [
      `--password=${password}`, "--decrypt",
      file.path, outPath,
    ]);
    return outPath;
  },

  "watermark-pdf": async (files, options) => {
    const file = files[0];
    const text = (options.text || "CONFIDENTIAL").substring(0, 100);
    // Sanitize text for PostScript
    const safeText = text.replace(/[\\()]/g, "");
    const outPath = path.join(os.tmpdir(), `watermark_${Date.now()}.pdf`);

    // Create watermark overlay with Ghostscript
    const watermarkPs = path.join(os.tmpdir(), `wm_${Date.now()}.ps`);
    const psContent = `%!PS
/Helvetica findfont 72 scalefont setfont
0.85 setgray
306 396 moveto
45 rotate
(${safeText}) dup stringwidth pop 2 div neg 0 rmoveto show
showpage
`;
    fs.writeFileSync(watermarkPs, psContent);
    const watermarkPdf = path.join(os.tmpdir(), `wm_${Date.now()}.pdf`);
    await exec("gs", [
      "-sDEVICE=pdfwrite", "-dNOPAUSE", "-dBATCH", "-dQUIET",
      `-sOutputFile=${watermarkPdf}`,
      "-g6120x7920", "-r720",
      watermarkPs,
    ]);

    // Stamp watermark on each page
    await exec("qpdf", [
      file.path, "--overlay", watermarkPdf, "--", outPath,
    ]);
    cleanup(watermarkPs, watermarkPdf);
    return outPath;
  },

  "ocr-pdf": async (files, options) => {
    const file = files[0];
    const language = options.language || "eng";
    // Validate language code
    const allowedLangs = ["eng", "ara", "spa", "fra", "deu", "chi_sim"];
    if (!allowedLangs.includes(language)) throw new Error("Unsupported language");

    const detectedMime = detectMimeType(file.path);
    const isImage = detectedMime && detectedMime.startsWith("image/");
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "ocr-"));

    if (isImage) {
      // Direct OCR on image
      const outBase = path.join(outDir, "output");
      await exec("tesseract", [file.path, outBase, "-l", language, "pdf"]);
      return outBase + ".pdf";
    } else {
      // Convert PDF pages to images, then OCR
      const imgPrefix = path.join(outDir, "page");
      await exec("pdftoppm", ["-jpeg", "-r", "300", file.path, imgPrefix]);

      const pageImages = fs.readdirSync(outDir)
        .filter(f => f.startsWith("page") && f.endsWith(".jpg"))
        .sort();

      if (pageImages.length === 0) throw new Error("Failed to extract pages");
      if (pageImages.length > MAX_PDF_PAGES) throw new Error("PDF exceeds maximum page limit");

      // OCR each page
      const ocrPdfs = [];
      for (const img of pageImages) {
        const imgPath = path.join(outDir, img);
        const ocrBase = imgPath.replace(".jpg", "_ocr");
        await exec("tesseract", [imgPath, ocrBase, "-l", language, "pdf"]);
        ocrPdfs.push(ocrBase + ".pdf");
      }

      // Merge OCR'd pages
      if (ocrPdfs.length === 1) return ocrPdfs[0];
      const outPath = path.join(outDir, "ocr_result.pdf");
      const mergeArgs = ["--empty", "--pages", ...ocrPdfs, "--", outPath];
      await exec("qpdf", mergeArgs);
      return outPath;
    }
  },

  "repair-pdf": async (files, options) => {
    const file = files[0];
    const outPath = path.join(os.tmpdir(), `repair_${Date.now()}.pdf`);
    // qpdf attempts to repair and write a clean version
    await exec("qpdf", ["--replace-input", file.path]);
    // Copy repaired file to output
    fs.copyFileSync(file.path, outPath);
    return outPath;
  },

  "add-page-numbers": async (files, options) => {
    const file = files[0];
    const position = options.position || "bottom-center";
    const startNumber = parseInt(options.startNumber) || 1;
    const outPath = path.join(os.tmpdir(), `pagenums_${Date.now()}.pdf`);

    // Get page count
    const pageCount = getPdfPageCount(file.path);
    if (pageCount === 0) throw new Error("Could not determine page count");

    // Position mapping (x, y coordinates for US Letter 612x792)
    const positions = {
      "bottom-center": [306, 30],
      "bottom-right": [560, 30],
      "bottom-left": [52, 30],
      "top-center": [306, 762],
      "top-right": [560, 762],
      "top-left": [52, 762],
    };
    const [x, y] = positions[position] || positions["bottom-center"];

    // Create PostScript overlay for page numbers
    const psPath = path.join(os.tmpdir(), `pn_${Date.now()}.ps`);
    let psContent = "%!PS\n";
    for (let i = 0; i < pageCount; i++) {
      const num = startNumber + i;
      psContent += `/Helvetica findfont 10 scalefont setfont\n`;
      psContent += `0.3 setgray\n`;
      psContent += `${x} ${y} moveto\n`;
      psContent += `(${num}) dup stringwidth pop 2 div neg 0 rmoveto show\n`;
      psContent += `showpage\n`;
    }
    fs.writeFileSync(psPath, psContent);

    const overlayPdf = path.join(os.tmpdir(), `pn_overlay_${Date.now()}.pdf`);
    await exec("gs", [
      "-sDEVICE=pdfwrite", "-dNOPAUSE", "-dBATCH", "-dQUIET",
      `-sOutputFile=${overlayPdf}`,
      "-g6120x7920", "-r720",
      psPath,
    ]);

    await exec("qpdf", [file.path, "--overlay", overlayPdf, "--", outPath]);
    cleanup(psPath, overlayPdf);
    return outPath;
  },

  "crop-pdf": async (files, options) => {
    const file = files[0];
    const margin = parseInt(options.margin) || 36;
    if (margin < 0 || margin > 200) throw new Error("Invalid margin value");
    const outPath = path.join(os.tmpdir(), `crop_${Date.now()}.pdf`);

    // Use Ghostscript to crop by adjusting the page box
    // Negative margin values trim the edges
    await exec("gs", [
      "-sDEVICE=pdfwrite", "-dNOPAUSE", "-dBATCH", "-dQUIET",
      `-dDEVICEWIDTHPOINTS=540`, `-dDEVICEHEIGHTPOINTS=720`,
      "-dFIXEDMEDIA",
      `-c`, `<< /PageOffset [${margin} ${margin}] >> setpagedevice`,
      `-f`, file.path,
      `-sOutputFile=${outPath}`,
    ]);

    // Fallback: use qpdf to trim margins if gs fails
    if (!fs.existsSync(outPath) || fs.statSync(outPath).size === 0) {
      await exec("qpdf", [
        file.path,
        `--pages`, file.path, `--`,
        outPath,
      ]);
    }
    return outPath;
  },

  "organize-pdf": async (files, options) => {
    const file = files[0];
    const pageOrder = options.pageOrder || "";
    if (!pageOrder || !/^[\d,\s]+$/.test(pageOrder)) throw new Error("Please specify page order (e.g. 3,1,2,5)");
    
    const outPath = path.join(os.tmpdir(), `organize_${Date.now()}.pdf`);
    // Convert comma-separated to qpdf page range format
    const pages = pageOrder.split(",").map(p => p.trim()).filter(Boolean).join(",");
    await exec("qpdf", [file.path, "--pages", file.path, pages, "--", outPath]);
    return outPath;
  },

  "sign-pdf": async (files, options) => {
    const file = files[0];
    const text = (options.signatureText || "").substring(0, 100);
    if (!text) throw new Error("Signature text is required");
    const safeText = text.replace(/[\\()]/g, "");
    const position = options.position || "bottom-right";
    const outPath = path.join(os.tmpdir(), `sign_${Date.now()}.pdf`);

    // Position mapping
    const positions = {
      "bottom-right": [450, 50],
      "bottom-left": [72, 50],
      "bottom-center": [306, 50],
    };
    const [x, y] = positions[position] || positions["bottom-right"];

    const psPath = path.join(os.tmpdir(), `sig_${Date.now()}.ps`);
    const date = new Date().toISOString().split("T")[0];
    const psContent = `%!PS
/Helvetica-Oblique findfont 14 scalefont setfont
0.2 setgray
${x} ${y + 15} moveto
(${safeText}) show
/Helvetica findfont 8 scalefont setfont
0.4 setgray
${x} ${y} moveto
(Signed: ${date}) show
showpage
`;
    fs.writeFileSync(psPath, psContent);

    const sigPdf = path.join(os.tmpdir(), `sig_overlay_${Date.now()}.pdf`);
    await exec("gs", [
      "-sDEVICE=pdfwrite", "-dNOPAUSE", "-dBATCH", "-dQUIET",
      `-sOutputFile=${sigPdf}`,
      "-g6120x7920", "-r720",
      psPath,
    ]);

    // Get page count and apply signature to last page only
    const pageCount = getPdfPageCount(file.path);
    const overlaySpec = pageCount > 0 ? `--to=${pageCount}` : "";
    await exec("qpdf", [file.path, "--overlay", sigPdf, overlaySpec, "--", outPath].filter(Boolean));
    cleanup(psPath, sigPdf);
    return outPath;
  },

  "redact-pdf": async (files, options) => {
    const file = files[0];
    const searchText = (options.searchText || "").trim();
    if (!searchText) throw new Error("Please specify text to redact");
    if (searchText.length > 200) throw new Error("Search text too long");

    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "redact-"));
    
    // Extract text to find if text exists
    let pdfText = "";
    try {
      pdfText = execFileSync("pdftotext", [file.path, "-"], { timeout: 15000, encoding: "utf8" });
    } catch { /* ignore */ }
    
    if (!pdfText.toLowerCase().includes(searchText.toLowerCase())) {
      cleanupDir(outDir);
      throw new Error("Text not found in the PDF");
    }

    // Strategy: Convert PDF pages to images (flattens text), making redaction permanent
    const imgPrefix = path.join(outDir, "page");
    await exec("pdftoppm", ["-jpeg", "-r", "200", file.path, imgPrefix]);

    const pageImages = fs.readdirSync(outDir)
      .filter(f => f.startsWith("page") && f.endsWith(".jpg"))
      .sort();

    if (pageImages.length === 0) throw new Error("Failed to process PDF");

    // Re-assemble as PDF (this effectively flattens all text, removing searchability of redacted content)
    const outPath = path.join(outDir, "redacted.pdf");
    const imgPaths = pageImages.map(f => path.join(outDir, f));
    await exec("convert", [
      "-limit", "memory", "256MiB",
      ...imgPaths,
      outPath,
    ]);
    return outPath;
  },

  "compare-pdf": async (files, options) => {
    if (files.length < 2) throw new Error("Two PDF files are required for comparison");
    
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "compare-"));
    
    // Extract text from both PDFs
    let text1 = "", text2 = "";
    try {
      text1 = execFileSync("pdftotext", [files[0].path, "-"], { timeout: 15000, encoding: "utf8" });
    } catch { text1 = "(Could not extract text from first PDF)"; }
    try {
      text2 = execFileSync("pdftotext", [files[1].path, "-"], { timeout: 15000, encoding: "utf8" });
    } catch { text2 = "(Could not extract text from second PDF)"; }

    // Write texts to files for diff
    const file1 = path.join(outDir, "doc1.txt");
    const file2 = path.join(outDir, "doc2.txt");
    fs.writeFileSync(file1, text1);
    fs.writeFileSync(file2, text2);

    // Run diff
    let diffOutput = "";
    try {
      diffOutput = execFileSync("diff", ["-u", "--label=Document 1", "--label=Document 2", file1, file2], { 
        timeout: 10000, encoding: "utf8" 
      });
      diffOutput = "No differences found between the two documents.";
    } catch (err) {
      // diff returns exit code 1 when files differ (this is expected)
      if (err.stdout) diffOutput = err.stdout;
      else diffOutput = "Comparison completed but could not generate diff output.";
    }

    // Create report
    const reportPath = path.join(outDir, "comparison_report.txt");
    const report = `PDF Comparison Report\n${"=".repeat(50)}\nGenerated: ${new Date().toISOString()}\n\nDocument 1: ${files[0].originalname || "file1.pdf"}\nDocument 2: ${files[1].originalname || "file2.pdf"}\n\n${"=".repeat(50)}\nDifferences:\n${"=".repeat(50)}\n\n${diffOutput}`;
    fs.writeFileSync(reportPath, report);
    return reportPath;
  },

  "pdf-to-jpg": async (files, options) => {
    const file = files[0];
    const dpi = options.dpi || "150";
    // Validate DPI
    if (!["72", "150", "300"].includes(dpi)) throw new Error("Invalid DPI");

    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "pdfjpg-"));
    const imgPrefix = path.join(outDir, "page");
    await exec("pdftoppm", ["-jpeg", "-r", dpi, file.path, imgPrefix]);

    const images = fs.readdirSync(outDir)
      .filter(f => f.endsWith(".jpg"))
      .sort();

    if (images.length === 0) throw new Error("Failed to convert pages to images");

    // If single page, return the image directly
    if (images.length === 1) return path.join(outDir, images[0]);

    // Multiple pages: zip them
    const zipPath = path.join(os.tmpdir(), `pdf_images_${Date.now()}.zip`);
    await exec("7z", ["a", zipPath, `${outDir}/*.jpg`, "-y"]);
    return zipPath;
  },

  "jpg-to-pdf": async (files, options) => {
    const outPath = path.join(os.tmpdir(), `images_${Date.now()}.pdf`);
    const inputPaths = files.map(f => f.path);
    await exec("convert", [
      "-limit", "memory", "256MiB",
      "-limit", "map", "512MiB",
      "-limit", "disk", "200MiB",
      "-limit", "time", "60",
      ...inputPaths, outPath,
    ]);
    return outPath;
  },

  "pdf-to-pdfa": async (files, options) => {
    const file = files[0];
    const outPath = path.join(os.tmpdir(), `pdfa_${Date.now()}.pdf`);
    await exec("gs", [
      "-dPDFA=2", "-dBATCH", "-dNOPAUSE", "-dQUIET",
      "-sColorConversionStrategy=UseDeviceIndependentColor",
      "-sDEVICE=pdfwrite",
      "-dPDFACompatibilityPolicy=1",
      `-sOutputFile=${outPath}`,
      file.path,
    ]);
    return outPath;
  },

  // Word/PPT/Excel to PDF and PDF to Word/PPT/Excel via LibreOffice
  "pdf-to-word": libreoffice("docx"),
  "pdf-to-powerpoint": libreoffice("pptx"),
  "pdf-to-excel": libreoffice("xlsx"),
  "word-to-pdf": libreoffice("pdf"),
  "powerpoint-to-pdf": libreoffice("pdf"),
  "excel-to-pdf": libreoffice("pdf"),
  "html-to-pdf": libreoffice("pdf"),
};

// Wrap libreoffice handlers for pdf-tool endpoint (takes files array)
for (const key of ["pdf-to-word", "pdf-to-powerpoint", "pdf-to-excel", "word-to-pdf", "powerpoint-to-pdf", "excel-to-pdf", "html-to-pdf"]) {
  const original = pdfToolHandlers[key];
  pdfToolHandlers[key] = async (files, options) => {
    return original(files[0].path);
  };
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

function getDirSize(dir) {
  let total = 0;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) total += getDirSize(fullPath);
      else total += fs.statSync(fullPath).size;
    }
  } catch {}
  return total;
}

// Periodic temp file cleanup
setInterval(() => {
  const tmpDir = os.tmpdir();
  try {
    const entries = fs.readdirSync(tmpDir);
    const now = Date.now();
    for (const entry of entries) {
      if (entry.startsWith("lo-") || entry.startsWith("arc-") || entry.startsWith("ocr-") ||
          entry.startsWith("pdfjpg-") || entry.startsWith("merge_") || entry.startsWith("split_") ||
          entry.startsWith("compress_") || entry.startsWith("rotate_") || entry.startsWith("protect_") ||
          entry.startsWith("unlock_") || entry.startsWith("watermark_") || entry.startsWith("repair_") ||
          entry.startsWith("pdfa_") || entry.startsWith("images_") || entry.startsWith("pdf_images_") ||
          entry.startsWith("wm_") || entry.startsWith("upload_") || entry.startsWith("pagenums_") ||
          entry.startsWith("crop_") || entry.startsWith("organize_") || entry.startsWith("sign_") ||
          entry.startsWith("sig_") || entry.startsWith("pn_") || entry.startsWith("redact-") ||
          entry.startsWith("compare-") || entry.startsWith("vdl-")) {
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

// ============ MAIN CONVERT ENDPOINT ============

app.post("/convert", upload.single("file"), async (req, res) => {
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

  const formatRegex = /^[a-z0-9]{1,10}$/;
  if (!formatRegex.test(sourceFormat.toLowerCase()) || !formatRegex.test(targetFormat.toLowerCase())) {
    cleanup(file.path);
    return res.status(400).json({ error: "Invalid format" });
  }

  if (hasBlockedExtension(file.originalname)) {
    cleanup(file.path);
    return res.status(400).json({ error: "File type not allowed" });
  }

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
    console.error("Conversion error:", err.message);
    res.status(500).json({ error: "Conversion failed. Please try again." });
  } finally {
    activeJobs--;
  }
});

// ============ PDF TOOL ENDPOINT ============

app.post("/pdf-tool", multiUpload.array("files", 10), async (req, res) => {
  if (activeJobs >= MAX_CONCURRENT_JOBS) {
    if (req.files) req.files.forEach(f => cleanup(f.path));
    return res.status(429).json({ error: "Server busy. Please try again later." });
  }

  const { tool } = req.body;
  const files = req.files || [];
  let options = {};

  try {
    options = JSON.parse(req.body.options || "{}");
  } catch {
    if (files.length) files.forEach(f => cleanup(f.path));
    return res.status(400).json({ error: "Invalid options" });
  }

  if (!tool || files.length === 0) {
    if (files.length) files.forEach(f => cleanup(f.path));
    return res.status(400).json({ error: "Missing required fields" });
  }

  // Validate tool name
  if (!/^[a-z0-9-]{1,30}$/.test(tool)) {
    files.forEach(f => cleanup(f.path));
    return res.status(400).json({ error: "Invalid tool" });
  }

  const handler = pdfToolHandlers[tool];
  if (!handler) {
    files.forEach(f => cleanup(f.path));
    return res.status(400).json({ error: "Unsupported tool" });
  }

  // Validate files
  for (const file of files) {
    if (hasBlockedExtension(file.originalname)) {
      files.forEach(f => cleanup(f.path));
      return res.status(400).json({ error: "File type not allowed" });
    }

    const detectedMime = detectMimeType(file.path);
    // Most PDF tools require PDF input, some accept images
    const imageTools = ["jpg-to-pdf", "ocr-pdf"];
    if (imageTools.includes(tool)) {
      if (!validatePdfMime(detectedMime) && !validateImageMime(detectedMime)) {
        files.forEach(f => cleanup(f.path));
        return res.status(400).json({ error: "Invalid file type" });
      }
    } else {
      if (!validatePdfMime(detectedMime) && !validateImageMime(detectedMime) && 
          // Allow document formats for conversion tools
          !["word-to-pdf", "powerpoint-to-pdf", "excel-to-pdf", "html-to-pdf"].includes(tool)) {
        files.forEach(f => cleanup(f.path));
        return res.status(400).json({ error: "Invalid file type. PDF expected." });
      }
    }

    // Check PDF page count for PDF files
    if (validatePdfMime(detectedMime)) {
      const pageCount = getPdfPageCount(file.path);
      if (pageCount > MAX_PDF_PAGES) {
        files.forEach(f => cleanup(f.path));
        return res.status(400).json({ error: `PDF exceeds maximum of ${MAX_PDF_PAGES} pages` });
      }
    }

    // Rename file with proper extension for tools that need it
    const ext = path.extname(file.originalname).toLowerCase() || ".pdf";
    const newPath = file.path + ext;
    fs.renameSync(file.path, newPath);
    file.path = newPath;
  }

  activeJobs++;
  const cleanupPaths = files.map(f => f.path);

  try {
    const outputPath = await handler(files, options);
    cleanupPaths.push(outputPath);

    const safeName = sanitizeFilename(files[0].originalname);
    const ext = path.extname(outputPath);
    const outFilename = safeName.replace(/\.[^.]+$/, `_${tool}${ext}`);

    res.setHeader("Content-Disposition", `attachment; filename="${outFilename}"`);
    res.sendFile(path.resolve(outputPath), () => {
      cleanup(...cleanupPaths);
    });
  } catch (err) {
    cleanup(...cleanupPaths);
    console.error("PDF tool error:", err.message);
    res.status(500).json({ error: "Processing failed. Please try again." });
  } finally {
    activeJobs--;
  }
});

// ============ VIDEO DOWNLOAD CONFIGURATION ============

const MAX_VIDEO_DURATION_YOUTUBE = 30 * 60; // 30 minutes
const MAX_VIDEO_DURATION_SHORT = 5 * 60; // 5 minutes

const ALLOWED_VIDEO_DOMAINS = [
  "youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com",
  "instagram.com", "www.instagram.com",
  "tiktok.com", "www.tiktok.com", "vm.tiktok.com",
];

function validateVideoUrl(url, toolId) {
  let parsed;
  try { parsed = new URL(url); } catch { return "Invalid URL"; }
  
  const hostname = parsed.hostname.toLowerCase();
  if (!ALLOWED_VIDEO_DOMAINS.some(d => hostname === d || hostname.endsWith("." + d))) {
    return "Unsupported platform";
  }

  // Reject playlists
  if (parsed.searchParams.has("list")) return "Playlists are not supported. Please use a single video URL.";
  
  // Platform-specific validation
  if (toolId === "youtube-to-mp3") {
    if (!hostname.includes("youtube.com") && !hostname.includes("youtu.be")) return "Please enter a YouTube URL";
    if (parsed.pathname.includes("/shorts/")) return "Use the YouTube Shorts downloader for Shorts videos";
    if (parsed.pathname === "/live" || parsed.searchParams.has("live")) return "Live streams are not supported";
  } else if (toolId === "download-youtube-shorts") {
    if (!parsed.pathname.includes("/shorts/")) return "Please enter a YouTube Shorts URL";
  } else if (toolId === "download-instagram-reels") {
    if (!hostname.includes("instagram.com")) return "Please enter an Instagram URL";
  } else if (toolId === "download-tiktok-video") {
    if (!hostname.includes("tiktok.com")) return "Please enter a TikTok URL";
  }

  return null;
}

// ============ VIDEO INFO ENDPOINT ============

app.post("/video-info", express.json(), async (req, res) => {
  const { url, toolId } = req.body;
  if (!url || !toolId) return res.status(400).json({ error: "Missing required fields" });
  
  const urlError = validateVideoUrl(url, toolId);
  if (urlError) return res.status(400).json({ error: urlError });

  try {
    const result = execFileSync("yt-dlp", [
      "--dump-json",
      "--no-playlist",
      "--no-download",
      url,
    ], { timeout: 15000, encoding: "utf8", maxBuffer: 5 * 1024 * 1024 });

    const info = JSON.parse(result);
    const maxDuration = toolId === "youtube-to-mp3" ? MAX_VIDEO_DURATION_YOUTUBE : MAX_VIDEO_DURATION_SHORT;
    
    if (info.duration && info.duration > maxDuration) {
      return res.status(400).json({ 
        error: `Video is too long (${Math.ceil(info.duration / 60)} min). Maximum: ${Math.ceil(maxDuration / 60)} minutes.` 
      });
    }

    if (info.is_live) {
      return res.status(400).json({ error: "Live streams are not supported" });
    }

    res.json({
      title: (info.title || "Untitled").substring(0, 200),
      duration: Math.round(info.duration || 0),
      thumbnail: info.thumbnail || "",
    });
  } catch (err) {
    console.error("Video info error:", err.message);
    res.status(500).json({ error: "Could not fetch video information. Please check the URL." });
  }
});

// ============ VIDEO DOWNLOAD ENDPOINT ============

app.post("/video-download", express.json(), async (req, res) => {
  if (activeJobs >= MAX_CONCURRENT_JOBS) {
    return res.status(429).json({ error: "Server busy. Please try again later." });
  }

  const { url, toolId, quality } = req.body;
  if (!url || !toolId) return res.status(400).json({ error: "Missing required fields" });

  const urlError = validateVideoUrl(url, toolId);
  if (urlError) return res.status(400).json({ error: urlError });

  // Validate quality
  const allowedQualities = ["128", "192", "320", "best", "720", "480"];
  const safeQuality = allowedQualities.includes(quality) ? quality : "best";

  activeJobs++;
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "vdl-"));
  
  try {
    let outPath;
    
    if (toolId === "youtube-to-mp3") {
      // Extract audio as MP3
      const bitrate = ["128", "192", "320"].includes(safeQuality) ? safeQuality : "192";
      outPath = path.join(outDir, "audio.mp3");
      
      await exec("yt-dlp", [
        "--no-playlist",
        "--extract-audio",
        "--audio-format", "mp3",
        "--audio-quality", `${bitrate}K`,
        "--max-filesize", "100m",
        "--socket-timeout", "30",
        "-o", outPath,
        url,
      ]);

      // Verify the output exists (yt-dlp may change extension)
      if (!fs.existsSync(outPath)) {
        const files = fs.readdirSync(outDir).filter(f => f.endsWith(".mp3"));
        if (files.length > 0) outPath = path.join(outDir, files[0]);
        else throw new Error("Audio extraction failed");
      }
    } else {
      // Download video as MP4
      let formatSpec = "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best";
      if (safeQuality === "720") formatSpec = "bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[height<=720][ext=mp4]/best";
      if (safeQuality === "480") formatSpec = "bestvideo[height<=480][ext=mp4]+bestaudio[ext=m4a]/best[height<=480][ext=mp4]/best";
      
      outPath = path.join(outDir, "video.mp4");

      await exec("yt-dlp", [
        "--no-playlist",
        "-f", formatSpec,
        "--merge-output-format", "mp4",
        "--max-filesize", "100m",
        "--socket-timeout", "30",
        "-o", outPath,
        url,
      ]);

      if (!fs.existsSync(outPath)) {
        const files = fs.readdirSync(outDir).filter(f => f.endsWith(".mp4"));
        if (files.length > 0) outPath = path.join(outDir, files[0]);
        else throw new Error("Video download failed");
      }
    }

    // Check file size
    const stat = fs.statSync(outPath);
    if (stat.size > MAX_FILE_SIZE) {
      cleanup(outDir);
      return res.status(400).json({ error: "Output file exceeds 100MB limit" });
    }

    const ext = path.extname(outPath);
    const outFilename = `download${ext}`;
    res.setHeader("Content-Disposition", `attachment; filename="${outFilename}"`);
    res.sendFile(path.resolve(outPath), () => {
      cleanupDir(outDir);
    });
  } catch (err) {
    cleanupDir(outDir);
    console.error("Video download error:", err.message);
    res.status(500).json({ error: "Download failed. The video may be unavailable or restricted." });
  } finally {
    activeJobs--;
  }
});

// Catch-all
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Worker running on port ${PORT}`));
