import { createBrowserRouter, RouterProvider } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout";
import Login from "./features/auth/pages/Login";
import Register from "./features/auth/pages/Register";
import ForgotPassword from "./features/auth/pages/ForgotPassword";
import ResetPassword from "./features/auth/pages/ResetPassword";
import Home from "./pages/Home";
import ProductDetails from "./features/products/pages/ProductDetails";
import CartScreen from "./features/cart/CartScreen";
import { Toaster } from "sonner";
import PaymentScreen from "./features/cart/PaymentScreen";
import ManualPaymentSettings from "./pages/admin/ManualPaymentSettings";
import ProductList from "./pages/admin/ProductList";
import CreateProduct from "./pages/admin/CreateProduct";
import EditProduct from "./pages/admin/EditProduct";

import AdminLayout from "./components/layout/AdminLayout";
import VerifyOtp from "./features/auth/pages/VerifyOtp";
import BrandList from "./pages/admin/BrandList";
import CategoryList from "./pages/admin/CategoryList";
import Profile from "./features/auth/pages/Profile";
import TransactionVerification from "./pages/admin/TransactionVerification";
import BuyingGuides from "./pages/BuyingGuides";
import GuideManagement from "./pages/admin/GuideManagement";
import ContactSettingsPage from "./pages/admin/ContactSettingsPage";
import InquiryManagement from "./pages/admin/InquiryManagement";
import AdminProfile from "./pages/admin/AdminProfile";
import ShippingScreen from "./features/cart/ShippingScreen";
import ManageOrders from "./pages/admin/ManageOrders";
import TrackOrder from "./features/orders/pages/TrackOrder";
import CustomerSupportPage from "./pages/admin/CustomerSupportPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import ActivityLogs from "./pages/admin/ActivityLogs";
import AdminOnlyRoute from "./components/layout/AdminOnlyRoute";
import CustomerOnlyRoute from "./components/layout/CustomerOnlyRoute";

const router = createBrowserRouter([
    {
        path: "login",
        element: <Login />,
    },
    {
        path: "register",
        element: <Register />,
    },
    {
        path: "verify-email",
        element: <VerifyOtp />,
    },
    {
        path: "forgot-password",
        element: <ForgotPassword />,
    },
    {
        path: "reset-password/:token",
        element: <ResetPassword />,
    },
    {
        path: "/",
        element: <MainLayout />,
        children: [
            {
                index: true,
                element: <Home />,
            },
            {
                path: "products/:id",
                element: <ProductDetails />
            },
            {
                path: "cart",
                element: <CartScreen />
            },
            {
                path: "/shipping",
                element: <ShippingScreen />
            },
            {
                path: "/payment",
                element: <PaymentScreen />
            },
            {
                element: <CustomerOnlyRoute />,
                children: [
                    {
                        path: "profile",
                        element: <Profile />,
                    },
                ],
            },
            {
                path: "buying-guides",
                element: <BuyingGuides />,
            },
            {
                path: "track-order",
                element: <TrackOrder />,
            },
        ]
    },
    {
        path: "/admin",
        element: <AdminLayout />,
        children: [
            {
                index: true,
                element: <AdminDashboard />,
            },
            {
                path: "products",
                element: <ProductList />,
            },
            {
                path: "orders",
                element: <ManageOrders />,
            },
            {
                path: "inquiries",
                element: <InquiryManagement />,
            },
            {
                path: "products/new",
                element: <CreateProduct />,
            },
            {
                path: "products/:id/edit",
                element: <EditProduct />,
            },
            {
                path: "transactions",
                element: <TransactionVerification />,
            },
            {
                path: "brands",
                element: <BrandList />,
            },
            {
                path: "categories",
                element: <CategoryList />,
            },
            {
                path: "guides",
                element: <GuideManagement />,
            },
            {
                path: "profile",
                element: <AdminProfile />,
            },
            {
                path: "support",
                element: <CustomerSupportPage />,
            },
            {
                element: <AdminOnlyRoute />,
                children: [
                    {
                        path: "users",
                        element: <UserManagement />,
                    },
                    {
                        path: "activity-logs",
                        element: <ActivityLogs />,
                    },
                    {
                        path: "payment-settings",
                        element: <ManualPaymentSettings />,
                    },
                    {
                        path: "contact-settings",
                        element: <ContactSettingsPage />,
                    },
                ],
            },
        ]
    }
]);

function App() {
    return (
        <>
            <Toaster position="top-center" richColors closeButton />
            <RouterProvider router={router} />
        </>
    );
}

export default App;