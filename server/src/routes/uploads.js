import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { badRequest } from '../utils/http.js';

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** Path form of an uploaded image, as stored on products: /uploads/<32 hex>.<ext> */
export const UPLOADED_IMAGE = /^\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/;

/** Checks the file's first bytes, so a renamed script or HTML file can't pose as an image. */
function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdir(env.uploadDir, { recursive: true }, (err) => cb(err, env.uploadDir));
    },
    // random name: never trust the uploaded file name
    filename: (_req, file, cb) => cb(null, `${randomBytes(16).toString('hex')}.${TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 2 },
  fileFilter: (_req, file, cb) => {
    if (TYPES[file.mimetype]) cb(null, true);
    else cb(badRequest('Please upload a JPG, PNG or WebP image'));
  },
});

const router = Router();

/** POST /api/admin/uploads (multipart, field "image") → { url: "/uploads/<name>" }. Mounted behind requireAdmin. */
router.post('/', (req, res, next) => {
  upload.single('image')(req, res, async (err) => {
    try {
      if (err instanceof multer.MulterError) {
        throw badRequest(err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 2 MB or smaller' : 'Upload one image in the "image" field');
      }
      if (err) throw err;
      if (!req.file) throw badRequest('Choose an image to upload');

      const handle = await fsp.open(req.file.path, 'r');
      const head = Buffer.alloc(12);
      await handle.read(head, 0, 12, 0);
      await handle.close();
      const real = sniff(head);
      if (!real || real !== req.file.mimetype) {
        await fsp.unlink(req.file.path).catch(() => {});
        throw badRequest('That file is not a valid JPG, PNG or WebP image');
      }
      res.status(201).json({ url: `/uploads/${path.basename(req.file.path)}`, size: req.file.size, type: real });
    } catch (e) {
      if (req.file && !e.status) await fsp.unlink(req.file.path).catch(() => {});
      next(e);
    }
  });
});

export default router;
