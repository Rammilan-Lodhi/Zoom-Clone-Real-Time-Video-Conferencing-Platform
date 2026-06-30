import React from 'react';
import { Link } from 'react-router-dom';
import { Video } from 'lucide-react';

const AuthLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-dark-900 flex flex-col">
      {/* Header */}
      <header className="px-6 py-4">
        <Link to="/" className="flex items-center gap-2 w-fit">
          <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center">
            <Video size={18} className="text-white" />
          </div>
          <span className="text-white font-bold text-lg">ZoomClone</span>
        </Link>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 text-center text-gray-600 text-xs">
        © {new Date().getFullYear()} ZoomClone. All rights reserved.
      </footer>
    </div>
  );
};

export default AuthLayout;
