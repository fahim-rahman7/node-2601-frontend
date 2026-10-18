import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import { useLogoutMutation } from '../features/auth/authApiSlice';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, User as UserIcon, Users, MessageSquare } from 'lucide-react';
import { apiSlice } from '../app/apiSlice';

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const [logoutApi] = useLogoutMutation();

  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      dispatch(logout());
      dispatch(apiSlice.util.resetApiState());
      navigate('/login');
    }
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 px-6 py-3 flex justify-between items-center">
      <div className="flex items-center space-x-6">
        <Link to="/dashboard" className="text-xl font-bold text-blue-600">
          SocialConnect
        </Link>
        <Link to="/friends" className="flex items-center text-gray-600 hover:text-blue-600 font-medium text-sm">
          <Users className="w-4 h-4 mr-1" /> Friends
        </Link>
        <Link to="/chat" className="flex items-center text-gray-600 hover:text-blue-600 font-medium text-sm">
          <MessageSquare className="w-4 h-4 mr-1" /> Chat
        </Link>
      </div>

      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          {user?.profilePicture?.url ? (
            <img src={user.profilePicture.url} alt="profile" className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
          )}
          <span className="text-sm font-semibold text-gray-700">{user?.name}</span>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center text-xs bg-red-50 text-red-600 px-3 py-1.5 rounded-md hover:bg-red-100 font-medium transition"
        >
          <LogOut className="w-3.5 h-3.5 mr-1" /> Logout
        </button>
      </div>
    </nav>
  );
}