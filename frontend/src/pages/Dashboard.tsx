import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ShieldCheck, DollarSign, ListFilter, X, AlertCircle, LogOut } from 'lucide-react';

interface SimulationRun {
  runId: string;
  totalTransactionsProcessed: number;
  totalAtRiskValue: number;
  totalRecoveredValue: number;
  recoveryRate: number;
  actionsBreakdown: Record<string, number>;
  stoppedCases: number;
}

interface Case {
  caseId: string;
  transactionId: string;
  transactionAmount: number;
  status: 'open' | 'recovered' | 'stopped';
  currentStep: string;
  createdAt: string;
}

interface Log {
  _id: string;
  step: string;
  reasoning: string;
  output: { action?: string, mocked?: boolean, reason?: string, shouldStop?: boolean };
  timestamp: string;
}

const API_URL = 'http://localhost:3001/api';

export default function Dashboard() {
  const [stats, setStats] = useState<SimulationRun | null>(null);
  const [cases, setCases] = useState<Case[]>([]);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const navigate = useNavigate();

  const token = localStorage.getItem('recoveryos_token');

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    const headers = { 'Authorization': `Bearer ${token}` };

    fetch(`${API_URL}/simulation/latest`, { headers })
      .then(res => {
        if (res.status === 401) throw new Error('Unauthorized');
        return res.json();
      })
      .then(data => setStats(data))
      .catch((err) => {
        console.error(err);
        handleLogout();
      });

    fetch(`${API_URL}/cases`, { headers })
      .then(res => {
        if (res.status === 401) throw new Error('Unauthorized');
        return res.json();
      })
      .then(data => setCases(data))
      .catch(console.error);
  }, [token, navigate]);

  const handleLogout = () => {
    localStorage.removeItem('recoveryos_token');
    navigate('/login');
  };

  const openCase = async (c: Case) => {
    setSelectedCase(c);
    try {
      const res = await fetch(`${API_URL}/cases/${c.caseId}/logs`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401) return handleLogout();
      const data = await res.json();
      setLogs(data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen p-8 max-w-7xl mx-auto flex flex-col gap-8">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/20 text-primary rounded-xl">
            <Activity size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">RecoveryOS</h1>
            <p className="text-textMuted text-sm font-medium">Detect. Decide. Recover.</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-xs px-3 py-1.5 rounded-full bg-success/10 border border-success/20 font-mono text-success flex items-center gap-1.5">
            <ShieldCheck size={14} /> Secure Session
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 text-textMuted hover:text-white hover:bg-white/10 rounded-full transition-colors"
            title="Logout"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Metrics Row */}
      {stats ? (
        <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatCard 
            title="At-Risk Value" 
            value={`₹${stats.totalAtRiskValue.toLocaleString()}`} 
            icon={<AlertCircle className="text-danger" size={24} />} 
          />
          <StatCard 
            title="Recovered Value" 
            value={`₹${stats.totalRecoveredValue.toLocaleString()}`} 
            icon={<DollarSign className="text-success" size={24} />} 
            highlight
          />
          <StatCard 
            title="Recovery Rate" 
            value={`${stats.recoveryRate.toFixed(1)}%`} 
            icon={<Activity className="text-primary" size={24} />} 
          />
          <StatCard 
            title="Policy Stopped" 
            value={`${stats.stoppedCases}`} 
            icon={<ShieldCheck className="text-warning" size={24} />} 
          />
        </section>
      ) : (
        <div className="h-32 glass-panel flex items-center justify-center text-textMuted animate-pulse">
          Loading metrics...
        </div>
      )}

      {/* Case List */}
      <section className="glass-panel overflow-hidden flex flex-col flex-1">
        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-surfaceHighlight/50">
          <h2 className="text-lg font-semibold">Recent Recovery Cases</h2>
          <ListFilter size={18} className="text-textMuted" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-textMuted text-sm border-b border-white/5 bg-surfaceHighlight/20">
                <th className="p-4 font-medium">Case ID</th>
                <th className="p-4 font-medium">Transaction</th>
                <th className="p-4 font-medium">Amount</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {cases.map(c => (
                <tr 
                  key={c.caseId} 
                  onClick={() => openCase(c)}
                  className="border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors"
                >
                  <td className="p-4 font-mono text-sm text-textMuted">{c.caseId.slice(0,14)}...</td>
                  <td className="p-4 font-mono text-sm">{c.transactionId}</td>
                  <td className="p-4">₹{c.transactionAmount}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                      c.status === 'recovered' ? 'bg-success/10 text-success border-success/20' : 
                      c.status === 'stopped' ? 'bg-warning/10 text-warning border-warning/20' : 
                      'bg-white/10 text-textMuted border-white/10'
                    }`}>
                      {c.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-textMuted">{new Date(c.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit Trail Modal */}
      {selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-2xl flex flex-col max-h-[85vh] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-surfaceHighlight">
              <div>
                <h2 className="text-lg font-semibold flex items-center gap-2">Audit Trail <ShieldCheck size={16} className="text-success" /></h2>
                <p className="text-sm font-mono text-textMuted mt-1">{selectedCase.caseId}</p>
              </div>
              <button onClick={() => setSelectedCase(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex flex-col gap-6">
              {logs.map((log, i) => (
                <div key={log._id} className="flex gap-4 relative">
                  {i !== logs.length -1 && <div className="absolute left-4 top-8 bottom-[-24px] w-px bg-white/10" />}
                  <div className="w-8 h-8 rounded-full bg-surfaceHighlight border border-white/10 flex items-center justify-center shrink-0 z-10 text-xs font-bold text-primary">
                    {i+1}
                  </div>
                  <div className="flex-1 pb-2">
                    <div className="flex justify-between items-baseline mb-1">
                      <h4 className="font-medium text-white">{log.step.replace('_', ' ').toUpperCase()}</h4>
                      <span className="text-xs text-textMuted font-mono">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <div className="p-4 bg-black/40 rounded-lg border border-white/5 mt-2">
                      <p className="text-sm text-textMuted mb-3 leading-relaxed border-l-2 border-primary/50 pl-3">
                        {log.reasoning}
                      </p>
                      
                      {/* Show Action Mock tag if applicable */}
                      {log.output?.action && (
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/5">
                          <span className="text-xs font-mono px-2 py-1 bg-primary/20 text-primary rounded">ACTION: {log.output.action}</span>
                          {log.output.mocked && <span className="text-xs font-medium px-2 py-1 bg-warning/20 text-warning rounded-full border border-warning/20 flex items-center gap-1"><AlertCircle size={12}/> MOCKED</span>}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {logs.length === 0 && <p className="text-textMuted text-center py-8">Loading secure logs...</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, highlight = false }: { title: string, value: string, icon: React.ReactNode, highlight?: boolean }) {
  return (
    <div className={`glass-panel p-6 flex flex-col gap-4 relative overflow-hidden group ${highlight ? 'border-primary/30' : ''}`}>
      {highlight && <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-primary/20 transition-colors" />}
      <div className="flex justify-between items-start">
        <h3 className="text-sm font-medium text-textMuted">{title}</h3>
        {icon}
      </div>
      <p className="text-3xl font-bold tracking-tight">{value}</p>
    </div>
  );
}
