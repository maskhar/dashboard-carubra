import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, MessageSquareQuote, LogOut, Menu } from 'lucide-react';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';
import { clsx } from 'clsx';
import { toast } from 'react-hot-toast';

export const Layout = () => {
  const { user, isSidebarOpen, toggleSidebar } = useStore();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      useStore.getState().setUser(null);
      toast.success('Berhasil keluar');
    } catch (error) {
      toast.error('Gagal keluar');
    }
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Groups', path: '/groups', icon: Users },
    { name: 'Chat Logs', path: '/chat-logs', icon: MessageSquareQuote },
  ];

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden text-gray-900 w-full">
      {/* Sidebar */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 bg-white border-r border-gray-200 w-64 transition-transform duration-300 ease-in-out z-20 flex flex-col',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 md:w-20'
        )}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-200">
          <span className={clsx("font-bold text-xl text-indigo-600 truncate", !isSidebarOpen && "md:hidden")}>
            CARUBRA
          </span>
          <button onClick={toggleSidebar} className="p-2 rounded-md hover:bg-gray-100 md:hidden">
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2 rounded-md transition-colors',
                  isActive ? 'bg-indigo-50 text-indigo-600' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900',
                  !isSidebarOpen && 'md:justify-center'
                )}
                title={item.name}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className={clsx("font-medium", !isSidebarOpen && "md:hidden")}>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className={clsx(
              "flex items-center gap-3 w-full px-3 py-2 text-red-600 hover:bg-red-50 rounded-md transition-colors",
              !isSidebarOpen && "md:justify-center"
            )}
            title="Keluar"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            <span className={clsx("font-medium", !isSidebarOpen && "md:hidden")}>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={clsx("flex-1 flex flex-col transition-all duration-300 ease-in-out", isSidebarOpen ? "md:ml-64" : "md:ml-20")}>
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button onClick={toggleSidebar} className="p-2 rounded-md hover:bg-gray-100 hidden md:block">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-semibold capitalize">
               {location.pathname === '/' ? 'Dashboard' : location.pathname.replace('/', '').replace('-', ' ')}
            </h1>
          </div>
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                A
             </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-6 bg-gray-50">
           <Outlet />
        </div>
      </main>
    </div>
  );
};
