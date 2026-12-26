import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError } from '../utils/error.utils';

export const errorHandler = (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
) => {
    let statusCode = 500;
    let message = 'Internal Server Error';
    let errors: Array<{ field: string; message: string }> | undefined = undefined;

    if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
    } else if (err instanceof multer.MulterError) {
        statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        message =
            err.code === 'LIMIT_FILE_SIZE'
                ? 'Uploaded file exceeds the 5MB size limit.'
                : `File upload error: ${err.message}`;
    } else if (err instanceof SyntaxError && 'body' in err) {
        statusCode = 400;
        message = 'Invalid JSON payload.';
    } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Invalid or expired authentication token.';
    } else if (err.name === 'CastError') {
        statusCode = 400;
        message = `Invalid ID format for path: ${(err as { path?: string }).path || 'id'}`;
    } else if (err.name === 'ValidationError' && 'errors' in err && err.errors && typeof err.errors === 'object') {
        statusCode = 400;
        const fieldErrors = err.errors as Record<string, { path: string; message: string }>;
        const validationErrors = Object.values(fieldErrors).map((e) => ({
            field: e.path,
            message: e.message,
        }));
        message = validationErrors.map((e) => e.message).join(', ') || 'Validation Error';
        errors = validationErrors;
    } else if (err.name === 'MongoServerError' && (err as { code?: number }).code === 11000) {
        statusCode = 409;
        const keyValue = (err as { keyValue?: Record<string, unknown> }).keyValue;
        const field = keyValue ? Object.keys(keyValue)[0] : 'field';
        message = `Duplicate value for '${field}'. Please use another value.`;
    }

    const isDevelopment = process.env.NODE_ENV === 'development';

    res.status(statusCode).json({
        success: false,
        message,
        errors,
        stack: isDevelopment ? err.stack : undefined,
    });
};
