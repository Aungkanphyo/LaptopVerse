import passport from 'passport';
import { Strategy as GoogleStrategy, Profile, VerifyCallback } from 'passport-google-oauth20';
import User from '../models/user.model';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const PORT = process.env.PORT || '8080';
const GOOGLE_CALLBACK_URL =
    process.env.GOOGLE_CALLBACK_URL || `http://localhost:${PORT}/api/v1/auth/google/callback`;

const extractVerifiedGoogleEmail = (profile: Profile): string | null => {
    const emailEntry = profile.emails?.[0];
    const rawEmail = emailEntry?.value?.trim().toLowerCase();
    if (!rawEmail) return null;

    // Require Google to confirm email ownership before trusting/linking accounts
    const jsonEmailVerified = (profile._json as { email_verified?: boolean | string } | undefined)
        ?.email_verified;
    const isVerified =
        emailEntry?.verified === true ||
        jsonEmailVerified === true ||
        jsonEmailVerified === 'true';

    return isVerified ? rawEmail : null;
};

if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
    passport.use(
        new GoogleStrategy(
            {
                clientID: GOOGLE_CLIENT_ID,
                clientSecret: GOOGLE_CLIENT_SECRET,
                callbackURL: GOOGLE_CALLBACK_URL,
            },
            async (_accessToken: string, _refreshToken: string, profile: Profile, done: VerifyCallback) => {
                try {
                    const email = extractVerifiedGoogleEmail(profile);

                    if (!email) {
                        return done(
                            new Error('A verified email address is required from Google sign-in.'),
                            undefined
                        );
                    }

                    // 1. Lookup by existing Google ID
                    let user = await User.findOne({ googleId: profile.id });
                    if (user) {
                        return done(null, user);
                    }

                    // 2. Lookup by verified email
                    user = await User.findOne({ email }).select(
                        '+password +verificationOTP +otpExpires +resetPasswordToken +resetPasswordExpire'
                    );

                    if (user) {
                        // Prevent pre-hijacking: if a local account was never verified,
                        // clear attacker-set credentials/tokens before binding the Google identity.
                        if (!user.isVerified) {
                            user.password = undefined;
                            user.verificationOTP = undefined;
                            user.otpExpires = undefined;
                            user.resetPasswordToken = undefined;
                            user.resetPasswordExpire = undefined;
                            user.sessions = [];
                            user.tokenVersion = (user.tokenVersion ?? 0) + 1;
                            user.isVerified = true;
                        }

                        user.googleId = profile.id;
                        await user.save({ validateBeforeSave: false });
                        return done(null, user);
                    }

                    // 3. Create a brand-new user with Google identity
                    const displayName =
                        profile.displayName ||
                        `${profile.name?.givenName || ''} ${profile.name?.familyName || ''}`.trim() ||
                        email.split('@')[0];

                    user = await User.create({
                        fullName: displayName,
                        email,
                        googleId: profile.id,
                        isVerified: true,
                        role: 'user',
                    });

                    return done(null, user);
                } catch (error) {
                    return done(error as Error, undefined);
                }
            }
        )
    );
}

export default passport;
