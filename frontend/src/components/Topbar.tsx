import { useState, useEffect, useRef } from 'react';
import { Bell, Menu, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { fetchApi } from '../api';

export default function Topbar() {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const { role, contextId } = useAuthStore();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationsEnabled = localStorage.getItem('notifications') !== 'false';

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const loadNotifications = async () => {
    try {
      const recipientId = role === 'Admin' ? 'Admin' : contextId || role;
      const data = await fetchApi(`/notifications/${recipientId}`);
      setNotifications(data);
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
            onClick={() => setShowNotifications(!showNotifications)}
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
          <div className="absolute top-12 right-0 w-80 max-h-96 overflow-y-auto bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-lg z-50">
            <div className="p-4 border-b border-outline-variant/30 sticky top-0 bg-surface-container-lowest/90 backdrop-blur-sm">
              <h3 className="font-semibold text-on-surface">Notifications</h3>
            </div>
            <div className="p-2">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-on-surface-variant">
                  No notifications yet.
                </div>
              ) : (
                notifications.map(n => (
                  <div 
                    key={n.id} 
                    onClick={() => markAsRead(n.id)}
                    className={`p-3 rounded-xl mb-1 cursor-pointer transition-colors ${n.is_read ? 'opacity-60 hover:bg-surface-container-low' : 'bg-primary/5 hover:bg-primary/10 border border-primary/10'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <p className={`text-sm ${n.is_read ? 'font-medium' : 'font-bold'} text-on-surface`}>{n.title}</p>
                      {n.is_read && <CheckCircle2 className="w-4 h-4 text-primary opacity-50" />}
                    </div>
                    <p className="text-xs text-on-surface-variant">{n.message}</p>
                    <p className="text-[10px] text-outline mt-2">
                      {new Date(n.created_at).toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'})}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
