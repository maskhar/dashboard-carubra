import { useEffect, useState, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import type { Group } from '../types';
import { RefreshCw, Edit2, Check, X, Search, Filter, ArrowUpDown } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export const Groups = () => {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  
  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRoute, setEditRoute] = useState<string>('');

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [routeFilter, setRouteFilter] = useState<'all' | 'unassigned' | string>('all');
  
  // Sort state
  const [sortKey, setSortKey] = useState<keyof Group | 'routing'>('invited_at');
  const [sortDesc, setSortDesc] = useState(true);

  const routeOptions = [
    { value: 'dev_area', label: '⚠️ DEV AREA' },
    { value: 'ai_artikel', label: '🤖 AI AGENT - ARTIKEL' },
    { value: 'brand_konsultan', label: '🤖 Ai Agent - Branding Konsultan' },
    { value: 'carubra', label: 'CARUBRA' },
  ];

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('groups')
        .select('*')
        .order('invited_at', { ascending: false });

      if (error) throw error;
      setGroups(data || []);
    } catch (error: any) {
      toast.error('Gagal mengambil data grup');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleSync = async () => {
    // Implementasi pemanggilan API n8n nantinya
    setSyncing(true);
    toast.loading('Sinkronisasi list grup...', { id: 'sync' });
    try {
      const webhookUrl = import.meta.env.VITE_N8N_WEBHOOK_URL;
      if (!webhookUrl) throw new Error('URL Webhook N8N belum disetting di .env');
      
      await fetch(webhookUrl, { method: 'POST' });
      await fetchGroups();
      toast.success('Sinkronisasi selesai!', { id: 'sync' });
    } catch (error) {
      toast.error('Gagal sinkronisasi', { id: 'sync' });
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveRoute = async (groupId: string) => {
    try {
      const { error } = await supabase
        .from('groups')
        .update({ route_type: editRoute || null })
        .eq('id', groupId);

      if (error) throw error;
      
      toast.success('Rute berhasil diperbarui');
      setGroups(groups.map(g => g.id === groupId ? { ...g, route_type: editRoute } : g));
      setEditingId(null);
    } catch (error) {
      toast.error('Gagal memperbarui rute');
    }
  };

  const toggleStatus = async (groupId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('groups')
        .update({ is_active: !currentStatus })
        .eq('id', groupId);

      if (error) throw error;
      toast.success('Status berhasil diubah');
      setGroups(groups.map(g => g.id === groupId ? { ...g, is_active: !currentStatus } : g));
    } catch (error) {
      toast.error('Gagal mengubah status');
    }
  };

  const processedGroups = useMemo(() => {
    let result = [...groups];

    // Search
    if (searchQuery) {
      const lowerQ = searchQuery.toLowerCase();
      result = result.filter(g => 
        (g.group_name && g.group_name.toLowerCase().includes(lowerQ)) ||
        (g.group_id && g.group_id.toLowerCase().includes(lowerQ))
      );
    }

    // Status Filter
    if (statusFilter !== 'all') {
      const wantActive = statusFilter === 'active';
      result = result.filter(g => g.is_active === wantActive);
    }

    // Route Filter
    if (routeFilter !== 'all') {
      if (routeFilter === 'unassigned') {
        result = result.filter(g => !g.route_type);
      } else {
        result = result.filter(g => g.route_type === routeFilter);
      }
    }

    // Sort
    result.sort((a, b) => {
      let valA: any = a[sortKey as keyof Group];
      let valB: any = b[sortKey as keyof Group];
      
      if (sortKey === 'routing') {
        valA = a.route_type || '';
        valB = b.route_type || '';
      }

      if (valA === valB) return 0;
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;
      
      const comparison = valA < valB ? -1 : 1;
      return sortDesc ? -comparison : comparison;
    });

    return result;
  }, [groups, searchQuery, statusFilter, routeFilter, sortKey, sortDesc]);

  const handleSort = (key: keyof Group | 'routing') => {
    if (sortKey === key) {
      setSortDesc(!sortDesc);
    } else {
      setSortKey(key);
      setSortDesc(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-4 md:p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Daftar Grup WhatsApp</h2>
          <p className="text-sm text-gray-500">Kelola grup yang terhubung dengan bot Carubra beserta alurnya.</p>
        </div>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 font-medium transition-colors disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          Sinkronisasi Otomatis
        </button>
      </div>

      {/* Filters Bar */}
      <div className="p-4 border-b border-gray-100 bg-gray-50/50 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari ID atau nama grup..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div className="relative">
          <Filter className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            className="w-full pl-9 pr-4 py-2 text-sm border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 appearance-none bg-white"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>
        <div className="relative">
          <Filter className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <select
            value={routeFilter}
            onChange={e => setRouteFilter(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 appearance-none bg-white"
          >
            <option value="all">Semua Rute</option>
            <option value="unassigned">Belum Diatur</option>
            {routeOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-600">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-6 py-4 cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('group_name')}>
                <div className="flex items-center gap-1">Nama Grup / ID <ArrowUpDown className="w-3 h-3 text-gray-400"/></div>
              </th>
              <th className="px-6 py-4 cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('is_active')}>
                <div className="flex items-center gap-1">Status <ArrowUpDown className="w-3 h-3 text-gray-400"/></div>
              </th>
              <th className="px-6 py-4 cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('routing')}>
                <div className="flex items-center gap-1">Routing <ArrowUpDown className="w-3 h-3 text-gray-400"/></div>
              </th>
              <th className="px-6 py-4 cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('invited_at')}>
                <div className="flex items-center gap-1">Diundang Oleh <ArrowUpDown className="w-3 h-3 text-gray-400"/></div>
              </th>
              <th className="px-6 py-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                  Memuat data...
                </td>
              </tr>
            ) : groups.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500">Belum ada grup yang terdaftar.</td>
              </tr>
            ) : processedGroups.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500">Grup tidak ditemukan dengan filter tersebut.</td>
              </tr>
            ) : (
              processedGroups.map((group) => (
                <tr key={group.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-900">{group.group_name || 'Tanpa Nama'}</p>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">{group.group_id}</p>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => toggleStatus(group.id, group.is_active)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                        group.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {group.is_active ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    {editingId === group.id ? (
                      <div className="flex items-center gap-2">
                        <select
                          className="text-sm border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                          value={editRoute}
                          onChange={(e) => setEditRoute(e.target.value)}
                        >
                          <option value="">-- Pilih Rute --</option>
                          {routeOptions.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                        <button onClick={() => handleSaveRoute(group.id)} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded">
                          <Check className="w-4 h-4" />
                        </button>
                        <button onClick={() => setEditingId(null)} className="p-1 text-gray-400 hover:bg-gray-100 rounded">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 group/edit">
                        <span className="font-medium">
                          {routeOptions.find(r => r.value === group.route_type)?.label || <span className="text-gray-400 italic">Belum diatur</span>}
                        </span>
                        <button
                          onClick={() => {
                            setEditingId(group.id);
                            setEditRoute(group.route_type || '');
                          }}
                          className="opacity-0 group-hover/edit:opacity-100 p-1 text-gray-400 hover:text-indigo-600 transition-opacity"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-gray-900">{group.invited_by_name || '-'}</p>
                    {group.invited_at && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {format(new Date(group.invited_at), 'dd MMM yyyy HH:mm', { locale: id })}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {/* Placeholder for extra actions */}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Loader dummy
const Loader2 = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
);
