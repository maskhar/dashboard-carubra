import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { ChatLog } from '../types';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { Database } from 'lucide-react';

export const ChatLogs = () => {
  const [logs, setLogs] = useState<ChatLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        // Supabase query to get logs and join with groups table to get group name
        const { data, error } = await supabase
          .from('chat_logs')
          .select(`
            *,
            groups:group_id (group_name)
          `)
          .order('timestamp', { ascending: false })
          .limit(100);

        if (error) throw error;
        setLogs(data as any || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();

    // Subscribe to realtime changes (Opsional, tapi diminta "data realtime" oleh user)
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_logs',
        },
        () => {
          // Add new log to the top
          // Harus fetch ulang untuk me-resolve relasi group_name secara mudah,
          // atau kita bisa mem-push data secara manual jika cukup
          fetchLogs(); 
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-[calc(100vh-8rem)]">
      <div className="p-4 md:p-6 border-b border-gray-100 flex items-center gap-3">
        <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
          <Database className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Live Chat Logs</h2>
          <p className="text-sm text-gray-500">Melihat pesan terbaru masuk dari semua grup (Max 100 terakhir)</p>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 md:p-6 bg-gray-50/50">
        <div className="space-y-4 max-w-4xl mx-auto">
          {loading && logs.length === 0 ? (
            <div className="text-center py-10 text-gray-500">Memuat log percakapan...</div>
          ) : logs.length === 0 ? (
            <div className="text-center py-10 text-gray-500">Belum ada pesan yang tercatat.</div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                <div className="flex justify-between items-start mb-2 border-b border-gray-50 pb-2">
                  <div>
                    <span className="font-semibold text-gray-900 text-sm">{log.sender_name || 'Tanpa Nama'}</span>
                    <span className="text-gray-400 text-xs ml-2 font-mono">{log.sender_id}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-indigo-600 font-medium bg-indigo-50 px-2 py-1 rounded-md">
                      {/* @ts-ignore */}
                      {log.groups?.group_name || 'Grup Tidak Dikenal'}
                    </span>
                    <p className="text-[11px] text-gray-400 mt-1">
                      {format(new Date(log.timestamp), 'dd MMM yyyy HH:mm', { locale: id })}
                    </p>
                  </div>
                </div>
                <p className="text-gray-700 whitespace-pre-wrap text-sm">{log.message_body}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
