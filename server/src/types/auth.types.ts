import z from "zod";
import {
    forgotPasswordSchema,
    loginSchema,
    registerSchema,
    resendOtpSchema,
    resetPasswordSchema,
    verifyOtpSchema,
} from "../middlewares/validation";

// Extracting Types from Zod Schemas
export type IRegisterInput = z.infer<typeof registerSchema>;
export type ILoginInput = z.infer<typeof loginSchema>;
export type IVerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type IResendOtpInput = z.infer<typeof resendOtpSchema>;
export type IForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type IResetPasswordInput = z.infer<typeof resetPasswordSchema>;