import { Router } from "express";
import { getAllUsersList, getDashboardOverview, updateUserRole, updateUserStatus } from "../controllers/admin.controller";
import { authorize, protect } from "../middlewares/auth.middleware";
import { auditLogger } from "../middlewares/auditLogger.middleware";
import * as analyticsController from "../controllers/analytics.controller";
import * as activityLogController from "../controllers/activityLog.controller";
import { exportLimiter } from '../middlewares/rateLimiter.middleware';
import * as categoryController from "../controllers/category.controller";
import * as brandController from "../controllers/brand.controller";
import {
    createCategorySchema,
    manualPaymentSettingsSchema,
    updateCategorySchema,
    updateUserRoleSchema,
    updateUserStatusSchema,
    validate,
    ValidationSource,
} from "../middlewares/validation";
import { getManualPaymentSettingsAdmin, updateManualPaymentSettingsAdmin } from "../controllers/manualPaymentSettings.controller";
import * as guideController from "../controllers/guide.controller";
import * as contactSettingsController from "../controllers/contactSettings.controller";
import { upload } from "../middlewares/upload.middleware";

const router = Router();

// Global middlewares for all admin routes
router.use(protect, authorize('admin', 'manager'), auditLogger); // Apply middlewares to all admin routes

// GET /api/v1/admin/dashboard-stats
router.get('/dashboard-stats', getDashboardOverview);

// GET /api/v1/admin/users
router.get('/users', authorize('admin'), getAllUsersList);

// User Management Routes (Admin Only)
router.put(
    '/users/:id/role',
    authorize('admin'),
    validate(updateUserRoleSchema, ValidationSource.BODY),
    updateUserRole
);
router.put(
    '/users/:id/status',
    authorize('admin'),
    validate(updateUserStatusSchema, ValidationSource.BODY),
    updateUserStatus
);

// Analytics & Reporting
router.get('/analytics/dashboard', analyticsController.getDashboardOverview);

// Excel Export Route
router.get('/analytics/export-orders', exportLimiter, analyticsController.exportOrderReport);

// Activity Logs (Audit Trail - Admin Only)
router.get('/activity-logs', authorize('admin'), activityLogController.getActivityLogs); // Get activity logs with filtering and pagination

// Manual Payment Settings (KPay / AYA Pay / Wave / etc. - Admin Only)
router.get('/manual-payment', authorize('admin'), getManualPaymentSettingsAdmin);
router.put(
    '/manual-payment',
    authorize('admin'),
    validate(manualPaymentSettingsSchema),
    updateManualPaymentSettingsAdmin
);

// Category Routes
router.get('/categories', categoryController.getAllCategoriesAdmin);
router.post('/categories', validate(createCategorySchema, ValidationSource.BODY),categoryController.createCategory);
router.put('/categories/:id', validate(updateCategorySchema, ValidationSource.BODY), categoryController.updateCategory);
router.patch('/categories/:id/toggle-status', categoryController.toggleCategoryStatus);

// Brand Routes
router.get('/brands', brandController.getAllBrandsAdmin);
router.post('/brands', brandController.createBrand);
router.put('/brands/:id', brandController.updateBrand);
router.patch('/brands/:id/toggle-status', brandController.toggleBrandStatus);

// Guide Routes
router.get("/guides", guideController.getAllGuidesAdmin);
router.get("/guides/:id", guideController.getGuideByIdAdmin);
router.post("/guides", upload.single("image"), guideController.createGuide);
router.put("/guides/:id", upload.single("image"), guideController.updateGuide);
router.delete("/guides/:id", authorize('admin'), guideController.deleteGuide);

// Contact Settings Route (Admin Only)
router.get("/contact-settings", authorize('admin'), contactSettingsController.getContactSettings);
router.put("/contact-settings", authorize('admin'), contactSettingsController.updateContactSettingsAdmin);

export default router;