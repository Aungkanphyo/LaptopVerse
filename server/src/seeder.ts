import dotenv from 'dotenv';
import { connectDB, disconnectDB } from './config/db.config';
import User from './models/user.model';

dotenv.config();

const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{8,}$/;

const seedAdmin = async () => {
    const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    const adminFullName = process.env.SEED_ADMIN_FULL_NAME?.trim() || 'Super Admin';

    if (!adminEmail || !adminPassword) {
        console.error(
            'Missing required environment variables: SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set.'
        );
        process.exit(1);
    }

    if (!STRONG_PASSWORD_REGEX.test(adminPassword)) {
        console.error(
            'SEED_ADMIN_PASSWORD must be at least 8 characters and include uppercase, lowercase, number, and symbol.'
        );
        process.exit(1);
    }

    try {
        await connectDB();

        const existingAdmin = await User.findOne({ email: adminEmail });
        if (existingAdmin) {
            console.log('Admin account already exists. Skipping seed.');
            return;
        }

        await User.create({
            fullName: adminFullName,
            email: adminEmail,
            password: adminPassword,
            role: 'admin',
            isVerified: true,
        });

        console.log(`Admin account created successfully for ${adminEmail}.`);
    } catch (error) {
        console.error('Error seeding admin:', error);
        process.exitCode = 1;
    } finally {
        await disconnectDB();
    }
};

seedAdmin();
