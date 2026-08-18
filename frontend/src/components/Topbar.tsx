import { useState, useEffect, useRef } from 'react';
import { Bell, Menu, CheckCircle2, Trash2, CheckCheck } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { fetchApi } from '../api';
import { useNavigate } from 'react-router-dom';

export default function Topbar() {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const { role, contextId, contextName, logout } = useAuthStore();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationsEnabled = localStorage.getItem('notifications') !== 'false';

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const loadNotifications = async () => {
    try {
      const recipientId = role === 'Admin' ? 'Admin' : contextId || role;
      const data = await fetchApi(`/notifications/${recipientId}`);
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load notifications", err);
    }
  };

  useEffect(() => {
    loadNotifications();
    // Poll for notifications every 30 seconds
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, [role, contextId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
        setShowProfile(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await fetchApi(`/notifications/${id}/read`, { method: 'POST' });
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetchApi('/notifications/read-all', { method: 'POST' });
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const deleteNotification = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await fetchApi(`/notifications/${id}`, { method: 'DELETE' });
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const clearAllNotifications = async () => {
    try {
      const recipientId = role === 'Admin' ? 'Admin' : contextId || role || 'All';
      await fetchApi(`/notifications/clear/${recipientId}`, { method: 'DELETE' });
      setNotifications([]);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="h-16 bg-surface-container-lowest/80 backdrop-blur-md border-b border-outline-variant/30 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-10 transition-all duration-300">
      <div className="flex items-center gap-4 flex-1">
        <button className="p-2 -ml-2 text-on-surface-variant hover:bg-surface-container rounded-lg lg:hidden transition-colors">
          <Menu className="w-5 h-5" />
        </button>
      </div>
      
      <div className="flex items-center gap-3 relative" ref={dropdownRef}>
        {notificationsEnabled && (
          <button 
            onClick={() => { setShowNotifications(!showNotifications); setShowProfile(false); }}
            className="p-2 text-on-surface-variant hover:bg-surface-container rounded-full relative transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-error rounded-full ring-2 ring-surface-container-lowest"></span>
            )}
          </button>
        )}
        
        {/* Notifications Dropdown */}
        {showNotifications && (
          <div className="absolute top-12 right-0 w-80 sm:w-96 max-h-[480px] overflow-hidden flex flex-col bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-4 border-b border-outline-variant/30 bg-surface-container-lowest/95 backdrop-blur-sm flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-on-surface">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-black bg-primary text-on-primary rounded-full tracking-wide">
                    {unreadCount} NEW
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {notifications.length > 0 && (
                  <>
                    <button 
                      onClick={markAllAsRead} 
                      className="px-2 py-1 text-xs text-primary hover:bg-primary/10 rounded-lg font-semibold flex items-center gap-1 transition-colors"
                      title="Mark all as read"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Read all
                    </button>
                    <button 
                      onClick={clearAllNotifications} 
                      className="px-2 py-1 text-xs text-error hover:bg-error-container/20 rounded-lg font-semibold flex items-center gap-1 transition-colors"
                      title="Clear all notifications"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Notifications List */}
            <div className="p-3 overflow-y-auto divide-y divide-outline-variant/10 space-y-1">
              {notifications.length === 0 ? (
                <div className="py-12 px-4 text-center flex flex-col items-center justify-center text-on-surface-variant">
                  <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center mb-3 text-outline">
                    <Bell className="w-6 h-6" />
                  </div>
                  <p className="font-bold text-sm text-on-surface">All caught up!</p>
                  <p className="text-xs text-on-surface-variant mt-1">No new announcements or schedule alerts.</p>
                </div>
              ) : (
                notifications.map(n => (
                  <div 
                    key={n.id} 
                    onClick={() => markAsRead(n.id)}
                    className={`p-3.5 rounded-xl transition-all relative group cursor-pointer ${
                      n.is_read 
                        ? 'opacity-70 hover:opacity-100 hover:bg-surface-container-low' 
                        : 'bg-primary/5 hover:bg-primary/10 border border-primary/20 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 pr-6">
                      <div className="flex items-center gap-2">
                        {!n.is_read && (
                          <span className="w-2 h-2 rounded-full bg-primary shrink-0 animate-pulse"></span>
                        )}
                        <p className={`text-xs ${n.is_read ? 'font-semibold' : 'font-black'} text-on-surface`}>
                          {n.title}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed pl-4">
                      {n.message}
                    </p>
                    <div className="flex justify-between items-center mt-2.5 pl-4">
                      <p className="text-[10px] text-outline font-medium">
                        {n.created_at ? new Date(n.created_at).toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'}) : 'Just now'}
                      </p>
                      {n.is_read && (
                        <span className="flex items-center gap-1 text-[10px] text-primary/70 font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Read
                        </span>
                      )}
                    </div>

                    {/* Quick Delete Single Notification Button */}
                    <button
                      onClick={(e) => deleteNotification(n.id, e)}
                      className="absolute top-3 right-3 p-1.5 text-outline hover:text-error hover:bg-error-container/30 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      title="Delete notification"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Profile Dropdown Toggle */}
        <button 
          onClick={() => { setShowProfile(!showProfile); setShowNotifications(false); }}
          className="flex items-center gap-2 p-1.5 pl-3 rounded-full hover:bg-surface-container transition-colors ml-2 border border-outline-variant/20"
        >
          <div className="flex flex-col items-end">
            <span className="text-sm font-bold text-on-surface leading-tight">{contextName || "User"}</span>
            <span className="text-[10px] font-medium text-primary uppercase tracking-wider">{role}</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-sm">
            {(contextName || "U")[0].toUpperCase()}
          </div>
        </button>

        {/* Profile Dropdown Menu */}
        {showProfile && (
          <div className="absolute top-14 right-0 w-48 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-lg z-50 overflow-hidden">
            <div className="p-2">
              <button 
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-error hover:bg-error/10 rounded-xl transition-colors"
              >
                Log out
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
