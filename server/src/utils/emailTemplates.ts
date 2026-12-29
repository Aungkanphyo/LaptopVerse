export const escapeHtml = (value: unknown): string =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

export const getResetPasswordTemplate = (
    userName: string,
    resetUrl: string,
    expiresInMinutes: number
) => {
    const safeName = escapeHtml(userName);
    const safeUrl = escapeHtml(resetUrl);

    return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 25px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #2563eb; text-align: center;">Reset Your Password 🔐</h2>
        <p>Hi <b>${safeName}</b>,</p>
        <p>We received a request to reset the password for your <strong>LaptopVerse</strong> account. Click the button below to choose a new password:</p>

        <div style="text-align: center; margin: 30px 0;">
            <a href="${safeUrl}"
               style="display: inline-block; background-color: #2563eb; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">
                Reset Password
            </a>
        </div>

        <p style="font-size: 0.9em; color: #555;">This link will expire in <strong>${expiresInMinutes} minutes</strong> and can only be used once.</p>
        <p style="font-size: 0.85em; color: #666; word-break: break-all;">
            If the button doesn&apos;t work, copy and paste this link into your browser:<br />
            <a href="${safeUrl}" style="color: #2563eb;">${safeUrl}</a>
        </p>

        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 0.85em; color: #666;">If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.</p>
        <p style="text-align: center; font-size: 0.8em; color: #888;">&copy; ${new Date().getFullYear()} LaptopVerse Inc. All rights reserved.</p>
    </div>
`;
};

export const getGoogleAccountResetNoticeTemplate = (
    userName: string,
    loginUrl: string
) => {
    const safeName = escapeHtml(userName);
    const safeUrl = escapeHtml(loginUrl);

    return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 25px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #2563eb; text-align: center;">Sign In With Google</h2>
        <p>Hi <b>${safeName}</b>,</p>
        <p>We received a password reset request for your <strong>LaptopVerse</strong> account, but this account is linked to <strong>Google Sign-In</strong> and does not use a separate password.</p>

        <div style="text-align: center; margin: 30px 0;">
            <a href="${safeUrl}"
               style="display: inline-block; background-color: #2563eb; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">
                Go to Sign In
            </a>
        </div>

        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 0.85em; color: #666;">If you did not make this request, you can safely ignore this email.</p>
        <p style="text-align: center; font-size: 0.8em; color: #888;">&copy; ${new Date().getFullYear()} LaptopVerse Inc. All rights reserved.</p>
    </div>
`;
};

export const getOTPVerificationTemplate = (userName: string, otpCode: string) => {
    const safeName = escapeHtml(userName);
    const safeOtp = escapeHtml(otpCode);

    return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 25px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #2563eb; text-align: center;">Verify Your Email Address ✉️</h2>
        <p>Hi <b>${safeName}</b>,</p>
        <p>Thank you for signing up with <strong>LaptopVerse</strong>! Please use the following 6-digit Verification Code to complete your registration:</p>
        
        <div style="text-align: center; margin: 30px 0;">
            <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #2563eb; background: #eff6ff; padding: 12px 24px; border-radius: 8px; border: 1px dashed #2563eb;">
                ${safeOtp}
            </span>
        </div>

        <p style="font-size: 0.9em; color: #666;">This OTP code will expire in <strong>10 minutes</strong>. If you did not request this code, please ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="text-align: center; font-size: 0.8em; color: #888;">&copy; ${new Date().getFullYear()} LaptopVerse Inc. All rights reserved.</p>
    </div>
`;
};

// Payment Status Email Templates
export const getPaymentApprovedTemplate = (
    userName: string,
    orderId: string,
    amount: number,
    isCod: boolean = false
) => {
    const safeName = escapeHtml(userName);
    const safeOrderId = escapeHtml(orderId);
    const safeAmount = escapeHtml(amount.toLocaleString());

    return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 25px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #16a34a; text-align: center;">
            ${isCod ? 'Order Confirmed! 🎉' : 'Payment Verified & Order Confirmed! 🎉'}
        </h2>
        <p>Hi <b>${safeName}</b>,</p>
        ${isCod
        ? `<p>Your Cash on Delivery (COD) order <b>#${safeOrderId}</b> totaling <strong>${safeAmount} MMK</strong> has been confirmed.</p>
               <p>Please prepare the exact amount upon delivery. Your order is now being processed and will be shipped soon.</p>`
        : `<p>We have successfully verified your manual transfer of <strong>${safeAmount} MMK</strong> for Order <b>#${safeOrderId}</b>.</p>
               <p>Your order is now being processed and will be shipped soon.</p>`
    }
        <div style="text-align: center; margin: 25px 0;">
            <span style="display: inline-block; line-height: 1.4; font-size: 14px; color: #15803d; background: #f0fdf4; padding: 10px 20px; border-radius: 6px; border: 1px solid #bbf7d0;">
                ${isCod ? 'Status: Order Confirmed (Cash on Delivery)' : 'Status: Payment Confirmed (Paid)'}
            </span>
        </div>
        <p style="font-size: 0.9em; color: #666;">Thank you for shopping with LaptopVerse!</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="text-align: center; font-size: 0.8em; color: #888;">&copy; ${new Date().getFullYear()} LaptopVerse Inc. All rights reserved.</p>
    </div>
`;
};

export const getPaymentRejectedTemplate = (
    userName: string,
    orderId: string,
    reason?: string,
    isCod: boolean = false
) => {
    const safeName = escapeHtml(userName);
    const safeOrderId = escapeHtml(orderId);
    const safeReason = reason ? escapeHtml(reason) : '';

    return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 25px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #dc2626; text-align: center;">
            ${isCod ? 'Order Cancelled ⚠️' : 'Payment Verification Rejected ⚠️'}
        </h2>
        <p>Hi <b>${safeName}</b>,</p>
        ${isCod
        ? `<p>We regret to inform you that your Cash on Delivery (COD) order <b>#${safeOrderId}</b> could not be confirmed and has been cancelled.</p>`
        : `<p>We reviewed your payment submission for Order <b>#${safeOrderId}</b>, but we were unable to confirm the transaction. Your order has been cancelled.</p>`
    }
        ${safeReason ? `
        <blockquote style="background: #fef2f2; padding: 12px; border-left: 4px solid #dc2626; color: #991b1b; margin: 15px 0;">
            <b>Reason:</b> ${safeReason}
        </blockquote>` : ''}
        <p>
            ${isCod
        ? 'If you believe this was a mistake or would like to place a new order, please contact our support team.'
        : 'Please check your Transaction ID or contact our support team if you need assistance placing a new order.'
    }
        </p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="text-align: center; font-size: 0.8em; color: #888;">&copy; ${new Date().getFullYear()} LaptopVerse Inc. All rights reserved.</p>
    </div>
`;
};
