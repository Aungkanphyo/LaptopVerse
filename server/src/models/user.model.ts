import mongoose, { Schema, Model, Document } from "mongoose";
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export interface ISession {
    _id: mongoose.Types.ObjectId;
    userAgent: string;
    ip: string;
    lastActive: Date;
}
export interface IUser {
    fullName: string;
    email: string;
    password?: string; // Google Auth users might not have a password initially
    role: 'admin' | 'manager' | 'user';
    isVerified: boolean;
    status: 'active' | 'banned' | 'deactivated';
    googleId?: string;
    avatar?: {
        public_id: string;
        url: string;
    };
    twoFactorEnabled: boolean;
    twoFactorSecret?: string;
    lastUsed2FAToken?: string;
    twoFactorAttempts?: number;
    twoFactorLockUntil?: Date;
    tokenVersion: number;
    sessions: ISession[];
    verificationOTP?: string;
    otpExpires?: Date;
    otpAttempts?: number;
    otpLockUntil?: Date;
    resetPasswordToken?: string;
    resetPasswordExpire?: Date;
}

export interface IUserDocument extends IUser, Document {
    createdAt: Date;
    updatedAt: Date;
    comparePassword(candidatePassword: string): Promise<boolean>;
    getResetPasswordToken(): string;
    generateOTP(): string;
    createSession(userAgent: string, ip: string): string;
}

const MAX_ACTIVE_SESSIONS = 20;
export const UNVERIFIED_USER_TTL_SECONDS = 24 * 60 * 60; // 24 hours

const UserSchema = new Schema<IUserDocument>(
    {
        fullName: {
            type: String,
            required: [true, 'Please provide your full name'],
            trim: true
        },
        email: {
            type: String,
            required: [true, 'Please provide your email'],
            unique: true,
            trim: true,
            lowercase: true
        },
        password: {
            type: String,
            // Password required if googleId is not present
            required: function(this: IUserDocument) { return !this.googleId },
            minLength: 6,
            select: false // Default query တွေမှာ password ကို မပါလာစေရန် (Security)
        },
        avatar: {
            public_id: { type: String, default: "" },
            url: { type: String, default: "" }
        },
        role: {
            type: String,
            enum: ['admin', 'manager', 'user'],
            default: 'user'
        },
        isVerified: {
            type: Boolean,
            default: false
        },
        status: {
            type: String,
            enum: ['active', 'banned', 'deactivated'],
            default: 'active'
        },
        twoFactorEnabled: {
            type: Boolean,
            default: false
        },
        twoFactorSecret: {
            type: String,
            select: false
        },
        lastUsed2FAToken: {
            type: String,
            select: false
        },
        twoFactorAttempts: {
            type: Number,
            default: 0,
            select: false
        },
        twoFactorLockUntil: {
            type: Date,
            select: false
        },
        tokenVersion: {
            type: Number,
            default: 0
        },
        sessions: [
            {
                userAgent: { type: String, required: true },
                ip: { type: String, required: true },
                lastActive: { type: Date, default: Date.now }
            }
        ],
        googleId: {
            type: String,
            unique: true,
            sparse: true
        },
        verificationOTP: {
            type: String,
            select: false
        },
        otpExpires: {
            type: Date,
            select: false
        },
        otpAttempts: {
            type: Number,
            default: 0,
            select: false
        },
        otpLockUntil: {
            type: Date,
            select: false
        },
        resetPasswordToken: {
            type: String,
            select: false
        },
        resetPasswordExpire: {
            type: Date,
            select: false
        },
    },
    {
        timestamps: true,
    }
);

// Automatically delete unverified accounts after 24 hours of inactivity
UserSchema.index(
    { updatedAt: 1 },
    {
        expireAfterSeconds: UNVERIFIED_USER_TTL_SECONDS,
        partialFilterExpression: { isVerified: false },
    }
);

// Pre-save Hook (Hashing Password)
UserSchema.pre<IUserDocument>('save', async function (next) {
    // skip this unless you are setting or changing the password
    if(!this.isModified('password') || !this.password) {
        return;
    }

    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
    } catch (error) {
        console.error('Password hashing failed:', error);
        
        if (error instanceof Error) {
            throw error;
        }
        
        // Unhandled non-Error object တွေအတွက်
        throw new Error('Failed to hash user password.');
    }
});

UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
    // Current document's password (this.password) is accessed via `this`
    // Since we set `select: false`, we must ensure password is explicitly selected in query before calling this.
    if (!this.password) return false;
    return await bcrypt.compare(candidatePassword, this.password);
};

// Method to generate a cryptographically secure random 6-digit OTP and store its SHA-256 hash
UserSchema.methods.generateOTP = function(): string {
    const plainOTP = crypto.randomInt(100000, 1000000).toString();

    this.verificationOTP = crypto
        .createHash('sha256')
        .update(plainOTP)
        .digest('hex');

    this.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // Valid for 10 mins
    this.otpAttempts = 0;
    this.otpLockUntil = undefined;

    return plainOTP; // Plain OTP returned to send to email
};

// Appends a bounded session subdocument and returns its ID for binding into JWTs
UserSchema.methods.createSession = function(userAgent: string, ip: string): string {
    const sessionId = new mongoose.Types.ObjectId();
    this.sessions.push({
        _id: sessionId,
        userAgent: (userAgent || 'Unknown Device').slice(0, 500),
        ip: (ip || 'Unknown IP').slice(0, 100),
        lastActive: new Date(),
    } as ISession);

    if (this.sessions.length > MAX_ACTIVE_SESSIONS) {
        this.sessions.sort(
            (a: ISession, b: ISession) => b.lastActive.getTime() - a.lastActive.getTime()
        );
        this.sessions = this.sessions.slice(0, MAX_ACTIVE_SESSIONS);
    }

    return sessionId.toString();
};

export const RESET_PASSWORD_EXPIRE_MINUTES = 10;

UserSchema.methods.getResetPasswordToken = function(): string {
    // Generate cryptographically secure random token
    const resetToken = crypto.randomBytes(20).toString('hex');

    // Hash token before storing in DB so raw tokens are never persisted
    this.resetPasswordToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

    this.resetPasswordExpire = new Date(Date.now() + RESET_PASSWORD_EXPIRE_MINUTES * 60 * 1000);

    return resetToken;
};

const User: Model<IUserDocument> = mongoose.model<IUserDocument>('User', UserSchema);

export default User;