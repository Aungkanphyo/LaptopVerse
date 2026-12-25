import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '@/hooks/redux.hooks';

const CustomerOnlyRoute = () => {
    const { user, isAuthenticated } = useAppSelector((s) => s.auth);

    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />;
    }

    if (user.role === 'admin' || user.role === 'manager') {
        return <Navigate to="/admin/profile" replace />;
    }

    return <Outlet />;
};

export default CustomerOnlyRoute;
