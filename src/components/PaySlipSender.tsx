import { useState, useEffect } from 'react';

export default function PaySlipSender() {
  const [month, setMonth] = useState('2026-03');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [previewEmpId, setPreviewEmpId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const showToast = (msg: string, type: 'ok' | 'err') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const fetchHistory = (m: string) => {
    setLoading(true);
    fetch(`/api/payroll/register?month=${m}`)
      .then(r => r.json()).then(j => { setData(j.data || []); setLoading(false); })
      .catch(() => { setData([]); setLoading(false); });
  };
  useEffect(() => { fetchHistory(month); }, [month]);

  const handleSendEmails = async () => {
    setSending(true);
    try {
      const res = await fetch('/api/payroll/send-emails', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ month }) });
      const j = await res.json();
      if (res.ok) { showToast(j.message, 'ok'); fetchHistory(month); } else showToast(j.error, 'err');
    } catch { showToast('발송 실패', 'err'); }
    setSending(false);
  };

  return (
    <div className="flex flex-col h-full relative">
      {toast && <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg text-sm font-medium ${toast.type === 'ok' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>{toast.msg}</div>}
      
      <header className="flex justify-between items-center mb-6 shrink-0">
        <div><h1 className="text-2xl font-bold">명세서 발송</h1><p className="text-sm text-slate-400 mt-1">이메일 급여 명세서 발송 및 미리보기</p></div>
        <div className="flex items-center gap-3">
          <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm" />
          <button onClick={handleSendEmails} disabled={sending || data.length === 0} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
            {sending ? '발송 중...' : '전체 발송'}
          </button>
        </div>
      </header>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex-1 overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center shrink-0">
          <h2 className="text-sm font-bold">발송 대상자 목록</h2><span className="text-xs text-slate-400">{month} · {data.length}명</span>
        </div>
        <div className="overflow-auto flex-1">
          {loading ? <div className="flex items-center justify-center h-40 text-slate-400 text-sm">로딩 중...</div> : data.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-slate-400 text-sm"><span className="text-3xl mb-2">📭</span>급여 대장에서 먼저 일괄 계산을 수행하세요.</div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead className="sticky top-0 bg-white shadow-sm z-10"><tr>
                {['사번', '성명', '이메일', '실수령액', '미리보기'].map(h => (
                  <th key={h} className="text-xs font-bold uppercase text-slate-400 px-4 py-3 border-b border-slate-100 tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody>{data.map(r => (
                <tr key={r.emp_id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 border-b border-slate-50 text-sm font-mono">{r.emp_id}</td>
                  <td className="px-4 py-3 border-b border-slate-50 text-sm font-medium">{r.name}</td>
                  <td className="px-4 py-3 border-b border-slate-50 text-sm">{r.email}</td>
                  <td className="px-4 py-3 border-b border-slate-50 text-sm font-bold">₩{new Intl.NumberFormat('ko-KR').format(r.net_pay)}</td>
                  <td className="px-4 py-3 border-b border-slate-50 text-sm">
                    <button onClick={() => setPreviewEmpId(r.emp_id)} className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-xs font-medium">미리보기</button>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>
      </div>

      {previewEmpId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-6" onClick={() => setPreviewEmpId(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold">명세서 미리보기 (HTML)</h3>
              <button onClick={() => setPreviewEmpId(null)} className="text-slate-400 hover:text-slate-600 font-bold text-xl">×</button>
            </div>
            <div className="flex-1 bg-slate-100 p-6 overflow-auto flex justify-center">
              <div className="bg-white shadow-lg w-[740px] border border-gray-200 shrink-0">
                <iframe src={`/api/payroll/slip/${previewEmpId}?month=${month}`} className="w-full h-[1200px]" title="preview" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
