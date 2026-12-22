import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '@/hooks/redux.hooks';

const AdminOnlyRoute = () => {
    const user = useAppSelector((s) => s.auth.user);

    if (!user || user.role !== 'admin') {
        return <Navigate to="/admin" replace />;
    }

    return <Outlet />;
};

export default AdminOnlyRoute;
