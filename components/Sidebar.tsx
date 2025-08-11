import React from 'react';
import { NavLink } from 'react-router-dom';
import { navigationLinks } from '../constants';

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ sidebarOpen, setSidebarOpen }) => {
  const linkClasses = "flex items-center px-4 py-2.5 mt-2 text-gray-300 hover:bg-gray-700/50 hover:text-white rounded-lg transition-colors duration-200";
  const activeLinkClasses = "bg-primary text-white font-semibold shadow-lg";

  return (
    <>
      <div className={`fixed inset-0 bg-black bg-opacity-60 z-20 transition-opacity lg:hidden ${sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setSidebarOpen(false)}></div>
      <div className={`fixed inset-y-0 left-0 w-64 bg-dark-accent z-30 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:inset-0 transition-transform duration-200 ease-in-out flex flex-col`}>
        <div className="flex items-center justify-center mt-8 mb-4 px-4">
           <img src="https://cfbqnanfqzixbjqhoytz.supabase.co/storage/v1/object/sign/logo/logo_clubmais-removebg-preview.png?token=eyJraWQiOiJzdG9yYWdlLXVybC1zaWduaW5nLWtleV81ZDYzYTQ5Mi1kYWMzLTQ3OWQtODk2Yy1lYzI3ZTUwZTczZDQiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJsb2dvL2xvZ29fY2x1Ym1haXMtcmVtb3ZlYmctcHJldmlldy5wbmciLCJpYXQiOjE3NTQ2NjU0MjQsImV4cCI6NDkwODI2NTQyNH0.Ji73XYHcpS4ghppg1_QeyNeQPgozwZm-OBzWI_7MRgM" alt="Clube + Logo" className="h-16 w-auto" />
        </div>
        <nav className="flex-1 overflow-y-auto px-4 pb-4">
          {navigationLinks.map((link) => (
            <NavLink
              key={link.name}
              to={link.path}
              className={({ isActive }) => `${linkClasses} ${isActive ? activeLinkClasses : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              {link.icon}
              <span className="mx-4 font-semibold">{link.name}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <style>{`
        /* Custom scrollbar for webkit browsers */
        .overflow-y-auto::-webkit-scrollbar {
          width: 8px;
        }
        .overflow-y-auto::-webkit-scrollbar-track {
          background: transparent;
        }
        .overflow-y-auto::-webkit-scrollbar-thumb {
          background-color: #374151; /* gray-700 from theme */
          border-radius: 4px;
        }
        .overflow-y-auto::-webkit-scrollbar-thumb:hover {
          background-color: #4b5563; /* A bit lighter gray */
        }
        /* Custom scrollbar for Firefox */
        .overflow-y-auto {
          scrollbar-width: thin;
          scrollbar-color: #374151 transparent;
        }
      `}</style>
    </>
  );
};

export default Sidebar;