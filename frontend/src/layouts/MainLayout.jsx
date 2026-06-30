import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Video, LogOut, User, ChevronDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { logout } from '../services/authService';
import toast from 'react-hot-toast';
import { getInitials } from '../utils/helpers';

const MainLayout = ({ children }) => {
  const { user, clearAuth } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      clearAuth();
      toast.success('Logout successful.');
      navigate('/login');
    } catch {
      clearAuth();
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 flex flex-col">
      {/* Navbar */}
      <header className="bg-dark-800 border-b border-white/5 px-6 py-3 flex items-center justify-between sticky top-0 z-40">
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-600 rounded-xl flex items-center justify-center">
            <Video size={16} className="text-white" />
          </div>
          <span className="text-white font-bold">ZoomClone</span>
        </Link>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-white/5 transition-colors"
          >
            <div className="w-8 h-8 bg-brand-700 rounded-full flex items-center justify-center text-sm font-bold text-white">
              {getInitials(user?.name)}
            </div>
            <span className="text-sm text-gray-300 hidden sm:block">{user?.name}</span>
            <ChevronDown size={14} className="text-gray-500" />
          </button>

          {dropdownOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-52 bg-dark-700 border border-white/10 rounded-xl shadow-2xl z-20 overflow-hidden animate-fade-in">
                <div className="px-4 py-3 border-b border-white/5">
                  <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 w-full px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut size={15} />
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <main className="flex-1 p-6">
        {children}
      </main>
    </div>
  );
};

export default MainLayout;
