import multer from "multer";
import path from "path";
import { AppError } from "../utils/error.utils";

// Using Memory Storage (Temporarily storing the file in RAM instead of disk before uploading directly to Cloudinary)
const storage = multer.memoryStorage();

const ALLOWED_IMAGE_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set([
    '.jpg',
    '.jpeg',
    '.png',
    '.webp',
    '.gif',
]);

/**
 * Verifies raster image magic bytes to defend against spoofed Content-Type headers.
 */
export const isValidImageBuffer = (buffer: Buffer): boolean => {
    if (!buffer || buffer.length < 12) return false;

    // JPEG: FF D8 FF
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    const isPng =
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a;
    // GIF: GIF87a or GIF89a
    const gifHeader = buffer.subarray(0, 6).toString('ascii');
    const isGif = gifHeader === 'GIF87a' || gifHeader === 'GIF89a';
    // WebP: RIFF....WEBP
    const isWebp =
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';

    return isJpeg || isPng || isGif || isWebp;
};

const fileFilter = (_req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const mime = (file.mimetype || '').toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();

    if (ALLOWED_IMAGE_MIME_TYPES.has(mime) && (!ext || ALLOWED_IMAGE_EXTENSIONS.has(ext))) {
        cb(null, true);
    } else {
        cb(new AppError('Only JPEG, PNG, WebP, or GIF image files are allowed!', 400));
    }
};

export const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }, // Max 5MB per file
});