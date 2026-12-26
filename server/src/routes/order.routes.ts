import { Router } from "express";
import { authorize, optionalAuth, protect } from "../middlewares/auth.middleware";
import { getAllOrders, getSingleOrder, myOrders, newOrder, trackOrder, updateOrder, verifyPayment } from "../controllers/order.controller";
import { upload } from "../middlewares/upload.middleware";
import { orderCreateLimiter, trackOrderLimiter } from "../middlewares/rateLimiter.middleware";

const router = Router();

// User Routes
router.route('/new').post(orderCreateLimiter, optionalAuth, upload.single('slipFile'), newOrder); // Allow both login users and guest users to create an order
router.route('/track').post(trackOrderLimiter, trackOrder); // Public Order Tracking Endpoint
router.route('/my/orders').get(protect, myOrders); // GET /api/v1/orders/my/orders

// Admin / Manager Routes
router.route('/admin/all').get(protect, authorize('admin', 'manager'), getAllOrders); // GET /api/v1/orders/admin/all

// Payment verification route (Admin / Manager)
router.route('/admin/:id/verify-payment').put(protect, authorize('admin', 'manager'), verifyPayment);

router
    .route('/admin/:id')
    .put(protect, authorize('admin', 'manager'), updateOrder);   // PUT /api/v1/orders/admin/:id (Update Status)

router.route('/:id').get(protect, getSingleOrder); // GET /api/v1/orders/:id
export default router;
