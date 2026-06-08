import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Server, Cpu, HardDrive, RefreshCw, Activity, CheckCircle2, XCircle, Clock } from 'lucide-react';
import api from '@utils/api';
import { LoadingSpinner } from '@components/ui';
import toast from 'react-hot-toast';

const STATUS_ICON = {
  Running:   <CheckCircle2 className="text-green-400" size={14} />,
  Pending:   <Clock className="text-amber-400" size={14} />,
  Failed:    <XCircle className="text-red-400" size={14} />,
  Succeeded: <CheckCircle2 className="text-blue-400" size={14} />,
  Ready:     <CheckCircle2 className="text-green-400" size={14} />,
  NotReady:  <XCircle className="text-red-400" size={14} />,
};

function MiniBar({ value, max = 100, color = 'amber' }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const colors = { amber: 'bg-amber-500', green: 'bg-green-500', red: 'bg-red-500', blue: 'bg-blue-500' };
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-700 rounded-full h-1.5">
        <div className={`h-1.5 rounded-full transition-all ${pct > 80 ? 'bg-red-500' : pct > 60 ? 'bg-amber-500' : 'bg-green-500'}`}
          style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-300 w-8 text-right">{pct}%</span>
    </div>
  );
}

export default function SuperAdminMonitoringPage() {
  const [data, setData]       = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const timerRef = useRef(null);

  const fetchMonitoring = async () => {
    try {
      const [k8sRes, metricsRes] = await Promise.allSettled([
        api.get('/super-admin/monitoring/k8s'),
        api.get('/super-admin/monitoring/metrics'),
      ]);
      if (k8sRes.status === 'fulfilled')      setData(k8sRes.value.data.data);
      if (metricsRes.status === 'fulfilled')  setMetrics(metricsRes.value.data.data);
    } catch { /* silently fail on polling */ }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchMonitoring();
    if (autoRefresh) {
      timerRef.current = setInterval(fetchMonitoring, 15000);
    }
    return () => clearInterval(timerRef.current);
  }, [autoRefresh]);

  if (loading) return <div className="flex justify-center h-64 items-center"><LoadingSpinner size="lg" /></div>;

  const pods  = data?.pods  || [];
  const nodes = data?.nodes || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold font-playfair text-white">Monitoring</h1>
          <p className="text-gray-400 text-sm mt-0.5">Kubernetes pods, nodes & Prometheus metrics</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <div onClick={() => setAutoRefresh(!autoRefresh)}
              className={`w-10 h-6 rounded-full transition-colors ${autoRefresh ? 'bg-amber-500' : 'bg-gray-700'} relative`}>
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${autoRefresh ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm text-gray-300">Auto-refresh (15s)</span>
          </label>
          <button onClick={fetchMonitoring} className="flex items-center gap-2 px-3 py-2 bg-gray-800 border border-gray-700 rounded-xl text-sm text-gray-300 hover:text-white transition-colors">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Prometheus metrics */}
      {metrics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Req/sec',       value: metrics.requestsPerSec?.toFixed(1) || '0', icon: Activity, color: 'amber' },
            { label: 'Avg Latency',   value: `${metrics.avgLatencyMs?.toFixed(0) || 0}ms`, icon: Clock, color: 'blue' },
            { label: 'CPU Usage',     value: `${metrics.cpuUsage?.toFixed(1) || 0}%`, icon: Cpu, color: metrics.cpuUsage > 80 ? 'red' : 'green' },
            { label: 'Memory Usage',  value: `${metrics.memoryUsage?.toFixed(1) || 0}%`, icon: HardDrive, color: metrics.memoryUsage > 80 ? 'red' : 'green' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className={`bg-gray-800 rounded-2xl p-5 border ${color === 'red' ? 'border-red-700' : 'border-gray-700'}`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
                <Icon size={14} className={`text-${color}-400`} />
              </div>
              <p className={`text-2xl font-bold text-${color}-400`}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Nodes */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-700 flex items-center justify-between">
          <h2 className="font-semibold text-white flex items-center gap-2"><Server size={16} className="text-amber-400" /> Nodes ({nodes.length})</h2>
        </div>
        {nodes.length === 0 ? (
          <p className="px-5 py-8 text-center text-gray-500">No node data available (K8s not configured)</p>
        ) : (
          <div className="divide-y divide-gray-700/50">
            {nodes.map(node => (
              <div key={node.name} className="px-5 py-4 flex items-center gap-6 flex-wrap">
                <div className="flex items-center gap-2 min-w-32">
                  {STATUS_ICON[node.status] || <Activity size={14} className="text-gray-400" />}
                  <span className="font-medium text-white text-sm">{node.name}</span>
                </div>
                <div className="flex-1 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-400 mb-1">CPU</p>
                    <MiniBar value={node.cpuPct || 0} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Memory</p>
                    <MiniBar value={node.memPct || 0} />
                  </div>
                </div>
                <div className="text-xs text-gray-400 hidden lg:block">
                  <p>{node.os || 'linux'} / {node.arch || 'amd64'}</p>
                  <p>{node.kubeletVersion || 'v1.28'}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pods */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-700 flex items-center justify-between">
          <h2 className="font-semibold text-white flex items-center gap-2">
            <Activity size={16} className="text-amber-400" /> Pods ({pods.length})
          </h2>
          <div className="flex gap-2 text-xs">
            {['Running', 'Pending', 'Failed'].map(s => (
              <span key={s} className="flex items-center gap-1 text-gray-400">
                {STATUS_ICON[s]} {pods.filter(p => p.status === s).length} {s}
              </span>
            ))}
          </div>
        </div>
        {pods.length === 0 ? (
          <p className="px-5 py-8 text-center text-gray-500">No pod data available (K8s not configured)</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-700/50">
                <tr>
                  {['Pod', 'Namespace', 'Status', 'Restarts', 'Age', 'Node'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700/50">
                {pods.map(pod => (
                  <tr key={pod.name} className={`hover:bg-gray-700/30 transition-colors ${pod.status === 'Failed' ? 'bg-red-900/10' : ''}`}>
                    <td className="px-5 py-3 font-mono text-xs text-white">{pod.name}</td>
                    <td className="px-5 py-3 text-gray-400 text-xs">{pod.namespace || 'default'}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1.5">
                        {STATUS_ICON[pod.status] || <Activity size={14} className="text-gray-400" />}
                        <span className={`text-xs ${pod.status === 'Running' ? 'text-green-400' : pod.status === 'Failed' ? 'text-red-400' : 'text-amber-400'}`}>
                          {pod.status}
                        </span>
                      </div>
                    </td>
                    <td className={`px-5 py-3 text-xs ${(pod.restarts || 0) > 3 ? 'text-red-400 font-bold' : 'text-gray-300'}`}>
                      {pod.restarts || 0}
                    </td>
                    <td className="px-5 py-3 text-gray-400 text-xs">{pod.age || 'N/A'}</td>
                    <td className="px-5 py-3 text-gray-400 text-xs">{pod.nodeName || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
