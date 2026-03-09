const express = require("express");
const multer = require("multer");
const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");

const app = express();
const upload = multer({ dest: os.tmpdir(), limits: { fileSize: 100 * 1024 * 1024 } });

const API_KEY = process.env.WORKER_API_KEY || "";

// Auth middleware
app.use((req, res, next) => {
  if (API_KEY && req.headers["x-api-key"] !== API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
});

app.get("/health", (_, res) => res.json({ status: "ok" }));

// Conversion config: maps "source-to-target" to a conversion function
const converters = {
  // === DOCUMENTS (LibreOffice) ===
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

  // === IMAGES (ImageMagick) ===
  "jpg-to-png": imageMagick("png"),
  "jpeg-to-png": imageMagick("png"),
  "png-to-jpg": imageMagick("jpg"),
  "heic-to-jpg": imageMagick("jpg"),
  "webp-to-jpg": imageMagick("jpg"),
  "webp-to-png": imageMagick("png"),
  "svg-to-png": imageMagick("png"),
  "bmp-to-jpg": imageMagick("jpg"),
  "tiff-to-jpg": imageMagick("jpg"),

  // === VIDEO (FFmpeg) ===
  "mp4-to-avi": ffmpeg("avi"),
  "avi-to-mp4": ffmpeg("mp4"),
  "mkv-to-mp4": ffmpeg("mp4"),
  "mov-to-mp4": ffmpeg("mp4"),
  "webm-to-mp4": ffmpeg("mp4"),
  "mp4-to-gif": ffmpegGif(),

  // === AUDIO (FFmpeg) ===
  "mp3-to-wav": ffmpeg("wav"),
  "wav-to-mp3": ffmpegAudio("mp3", "libmp3lame"),
  "m4a-to-mp3": ffmpegAudio("mp3", "libmp3lame"),
  "flac-to-mp3": ffmpegAudio("mp3", "libmp3lame"),
  "aac-to-mp3": ffmpegAudio("mp3", "libmp3lame"),
  "wav-to-aac": ffmpegAudio("aac", "aac"),

  // === EBOOKS (Calibre) ===
  "epub-to-pdf": calibre("pdf"),
  "epub-to-mobi": calibre("mobi"),
  "epub-to-docx": calibre("docx"),
  "mobi-to-epub": calibre("epub"),
  "mobi-to-pdf": calibre("pdf"),
  "pdf-to-epub": calibre("epub"),

  // === ARCHIVES (7z) ===
  "rar-to-zip": archiveConvert("zip"),
  "zip-to-7z": archiveConvert("7z"),
  "7z-to-zip": archiveConvert("zip"),
  "tar-to-zip": archiveConvert("zip"),
};

// === Conversion Functions ===

function libreoffice(targetFormat) {
  return async (inputPath) => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "lo-"));
    await exec("libreoffice", [
      "--headless", "--convert-to", targetFormat, "--outdir", outDir, inputPath,
    ]);
    const files = fs.readdirSync(outDir);
    const outFile = files.find((f) => f.endsWith(`.${targetFormat}`));
    if (!outFile) throw new Error("LibreOffice conversion produced no output");
    return path.join(outDir, outFile);
  };
}

function imageMagick(targetFormat) {
  return async (inputPath) => {
    const outPath = inputPath + `.${targetFormat}`;
    await exec("convert", [inputPath, outPath]);
    return outPath;
  };
}

function ffmpeg(targetFormat) {
  return async (inputPath) => {
    const outPath = inputPath + `.${targetFormat}`;
    await exec("ffmpeg", ["-i", inputPath, "-y", outPath]);
    return outPath;
  };
}

function ffmpegAudio(targetFormat, codec) {
  return async (inputPath) => {
    const outPath = inputPath + `.${targetFormat}`;
    await exec("ffmpeg", ["-i", inputPath, "-acodec", codec, "-y", outPath]);
    return outPath;
  };
}

function ffmpegGif() {
  return async (inputPath) => {
    const outPath = inputPath + ".gif";
    await exec("ffmpeg", [
      "-i", inputPath, "-vf",
      "fps=10,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse",
      "-loop", "0", "-y", outPath,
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
    const extractDir = fs.mkdtempSync(path.join(os.tmpdir(), "arc-"));
    // Extract
    await exec("7z", ["x", inputPath, `-o${extractDir}`, "-y"]);
    // Repack
    const outPath = inputPath + `.${targetFormat}`;
    await exec("7z", ["a", outPath, `${extractDir}/*`, "-y"]);
    return outPath;
  };
}

function exec(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: 120000 }, (error, stdout, stderr) => {
      if (error) reject(new Error(`${cmd} failed: ${stderr || error.message}`));
      else resolve(stdout);
    });
  });
}

// === Main endpoint ===

app.post("/convert", upload.single("file"), async (req, res) => {
  const { sourceFormat, targetFormat } = req.body;
  const file = req.file;

  if (!file || !sourceFormat || !targetFormat) {
    return res.status(400).json({ error: "Missing file, sourceFormat, or targetFormat" });
  }

  const key = `${sourceFormat.toLowerCase()}-to-${targetFormat.toLowerCase()}`;
  const converter = converters[key];

  if (!converter) {
    cleanup(file.path);
    return res.status(400).json({ error: `Unsupported conversion: ${key}` });
  }

  try {
    // Rename input to have correct extension
    const inputPath = file.path + `.${sourceFormat.toLowerCase()}`;
    fs.renameSync(file.path, inputPath);

    const outputPath = await converter(inputPath);

    const outFilename = file.originalname.replace(/\.[^.]+$/, `.${targetFormat.toLowerCase()}`);
    res.setHeader("Content-Disposition", `attachment; filename="${outFilename}"`);
    res.sendFile(outputPath, () => {
      cleanup(inputPath, outputPath);
    });
  } catch (err) {
    cleanup(file.path);
    console.error("Conversion error:", err);
    res.status(500).json({ error: "Conversion failed", details: err.message });
  }
});

function cleanup(...paths) {
  for (const p of paths) {
    try { fs.unlinkSync(p); } catch {}
  }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Converter worker running on port ${PORT}`));
