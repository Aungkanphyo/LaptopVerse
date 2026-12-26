import { Router } from "express";
import * as productController from "../controllers/product.controller";
import { authorize, protect } from "../middlewares/auth.middleware";
import { upload } from "../middlewares/upload.middleware";
import { createProductSchema, productReviewSchema, updateProductSchema, validate, ValidationSource } from "../middlewares/validation";

const router = Router();

// Public Routes (Users can view products)
// GET /api/v1/products (A route that includes Filtering, Searching, and Pagination)
router.route('/').get(productController.getAllProducts);

router.route('/reviews').get(productController.getProductReviews);

// User Routes
router.route('/review').put(
    protect,
    validate(productReviewSchema, ValidationSource.BODY),
    productController.createProductReview
); // Only logged-in users can leave a review

// DELETE /api/v1/products/reviews
router.route('/reviews').delete(protect, productController.deleteReview);

// Admin/Manager Routes (Protected Routes for CRUD operations)
router
    .route('/admin/stats')
    .get(protect, authorize('admin', 'manager'), productController.getProductStats);

router
    .route('/admin')
    .get(protect, authorize('admin', 'manager'), productController.getAllProductsAdmin)
    .post(
        protect,
        authorize('admin', 'manager'),
        upload.array('images', 5),
        validate(createProductSchema, ValidationSource.BODY),
        productController.createNewProduct,
    );

// GET/POST /api/v1/products/admin (Admin Product List / Create)
// GET/PUT/DELETE /api/v1/products/admin/:id (Admin Single Product View / Update / Delete)
router
    .route('/admin/:id')
    .get(protect, authorize('admin', 'manager'), productController.getSingleProductAdmin)
    .put(
        protect,
        authorize('admin', 'manager'),
        upload.array('images', 5),
        validate(updateProductSchema, ValidationSource.BODY),
        productController.updateProduct
    )
    .delete(protect, authorize('admin'), productController.deleteProduct);

// GET /api/v1/products/:id (Single Product View)
router.route('/:id').get(productController.getSingleProduct);

export default router;