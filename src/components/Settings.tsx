// Agent 3: 설정 화면
import { useState, useEffect } from 'react';

interface Policy { year: number; min_wage_hourly: number; pension_rate: number; health_rate: number; longterm_rate: number; emp_insurance_rate: number; income_tax_rate: number; income_tax_threshold: number; }

export default function Settings() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [editYear, setEditYear] = useState<number | null>(null);
  const [form, setForm] = useState<Policy>({ year: 2026, min_wage_hourly: 0, pension_rate: 0, health_rate: 0, longterm_rate: 0, emp_insurance_rate: 0, income_tax_rate: 0, income_tax_threshold: 0 });
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);
  const showToast = (msg: string, type: 'ok' | 'err') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const fetchPolicies = () => {
    setLoading(true);
    fetch('/api/settings/policies').then(r => r.json()).then(j => { setPolicies(j.policies || []); setLoading(false); }).catch(() => setLoading(false));
  };
  useEffect(() => { fetchPolicies(); }, []);

  const handleEdit = (p: Policy) => { setForm({ ...p }); setEditYear(p.year); };
  const handleSave = async () => {
    try {
      const res = await fetch(`/api/settings/policies/${form.year}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const j = await res.json();
      if (res.ok) { showToast(j.message, 'ok'); setEditYear(null); fetchPolicies(); } else showToast(j.error, 'err');
    } catch { showToast('저장 실패', 'err'); }
  };

  const inputCls = "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all";

  return (
    <div className="flex flex-col h-full">
      {toast && <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg text-sm font-medium ${toast.type === 'ok' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>{toast.msg}</div>}
      <header className="mb-6 shrink-0">
        <h1 className="text-2xl font-bold">설정</h1>
        <p className="text-sm text-slate-400 mt-1">법정 요율 및 시스템 정책 관리</p>
      </header>

      <div className="grid grid-cols-2 gap-6 flex-1 min-h-0">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 shrink-0"><h2 className="text-sm font-bold">연도별 법정 요율 마스터</h2></div>
          <div className="overflow-auto flex-1">
            {loading ? <div className="flex items-center justify-center h-40 text-slate-400 text-sm">로딩 중...</div> : (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-white shadow-sm z-10"><tr>
                  {['연도', '최저시급', '4대보험 및 소득세', ''].map(h => <th key={h} className="text-xs font-bold uppercase text-slate-400 px-4 py-3 border-b border-slate-100 tracking-wider whitespace-nowrap">{h}</th>)}
                </tr></thead>
                <tbody>{policies.map(p => (
                  <tr key={p.year} className="hover:bg-slate-50">
                    <td className="px-4 py-3 border-b border-slate-50 text-sm font-bold">{p.year}</td>
                    <td className="px-4 py-3 border-b border-slate-50 text-sm">₩{new Intl.NumberFormat('ko-KR').format(p.min_wage_hourly)}</td>
                    <td className="px-4 py-3 border-b border-slate-50 text-xs text-slate-400">2026년 법정 기준 엔진 자동 적용</td>
                    <td className="px-4 py-3 border-b border-slate-50 text-sm text-right">
                      <button onClick={() => handleEdit(p)} className="px-3 py-1 rounded-md text-xs font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors cursor-pointer">수정</button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {editYear !== null ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="text-sm font-bold mb-4">⚙️ {form.year}년 정책 수정</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">최저 시급 (원)</label>
                  <input className={inputCls} type="number" value={form.min_wage_hourly} onChange={e => setForm({ ...form, min_wage_hourly: Number(e.target.value) })} />
                </div>
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                  <div className="text-xs font-bold text-blue-800 mb-1">안내</div>
                  <div className="text-[11px] text-blue-600 leading-relaxed">
                    국민연금(4.75%), 건강보험(3.595%), 고용보험(0.9%) 및 2026년 근로소득 간이세액표 기반 소득세는 엔진에 고정되어 자동 계산됩니다.
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => setEditYear(null)} className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer">취소</button>
                <button onClick={handleSave} className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 transition-colors shadow-sm cursor-pointer">저장</button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="text-sm font-bold mb-4">ℹ️ 시스템 정보</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">시스템 버전</span><span className="font-medium">PAYROLL 2026 v1.0</span></div>
                <div className="flex justify-between"><span className="text-slate-500">DB 엔진</span><span className="font-medium">SQLite (better-sqlite3)</span></div>
                <div className="flex justify-between"><span className="text-slate-500">프론트엔드</span><span className="font-medium">React + Tailwind CSS v4</span></div>
                <div className="flex justify-between"><span className="text-slate-500">백엔드</span><span className="font-medium">Express.js (Node)</span></div>
              </div>
              <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-lg">
                <div className="text-[11px] text-amber-800 font-bold mb-1">참고</div>
                <div className="text-[10px] text-amber-700 leading-normal">좌측 테이블에서 연도별 요율 '수정' 버튼을 누르면 이 영역에 편집 폼이 표시됩니다.</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
