import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Users, MessageSquareText, Activity } from 'lucide-react';

export const Dashboard = () => {
  const [stats, setStats] = useState({
    totalGroups: 0,
    totalMessages: 0,
    activeGroups: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const [groupsRes, messagesRes] = await Promise.all([
          supabase.from('groups').select('id, is_active', { count: 'exact' }),
          // Simplified metric: count total messages
          supabase.from('chat_logs').select('id', { count: 'exact' })
        ]);

        const totalGroups = groupsRes.count || 0;
        const activeGroups = groupsRes.data?.filter(g => g.is_active).length || 0;
        const totalMessages = messagesRes.count || 0;

        setStats({ totalGroups, activeGroups, totalMessages });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchStats();
  }, []);

  if (loading) {
    return <div className="animate-pulse space-y-4">
      <div className="h-8 bg-gray-200 rounded w-1/4"></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map(i => <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>)}
      </div>
    </div>;
  }

  const statCards = [
    { label: 'Total Grup', value: stats.totalGroups, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Grup Aktif', value: stats.activeGroups, icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-100' },
    { label: 'Total Pesan', value: stats.totalMessages, icon: MessageSquareText, color: 'text-purple-600', bg: 'bg-purple-100' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-center gap-4">
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color}`}>
                <Icon className="w-7 h-7" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                <h3 className="text-3xl font-bold text-gray-900">{stat.value}</h3>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
