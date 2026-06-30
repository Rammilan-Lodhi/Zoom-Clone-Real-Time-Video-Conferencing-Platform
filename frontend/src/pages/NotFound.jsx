import React from 'react';
import { Link } from 'react-router-dom';
import { Video, ArrowLeft } from 'lucide-react';

const NotFound = () => (
  <div className="min-h-screen bg-dark-900 flex flex-col items-center justify-center text-center px-4">
    <div className="w-20 h-20 bg-dark-700 rounded-full flex items-center justify-center mb-6">
      <Video size={36} className="text-gray-600" />
    </div>
    <h1 className="text-6xl font-bold text-white mb-4">404</h1>
    <p className="text-xl text-gray-400 mb-2">Page not found</p>
    <p className="text-gray-600 mb-8">The page you're looking for doesn't exist or has been moved.</p>
    <Link to="/dashboard" className="btn-primary inline-flex items-center gap-2">
      <ArrowLeft size={16} />
      Go to Dashboard
    </Link>
  </div>
);

export default NotFound;
