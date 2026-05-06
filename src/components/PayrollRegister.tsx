import { useState, useEffect } from 'react';

export default function PayrollRegister() {
  const [data, setData] = useState<any[]>([]);
  const [month, setMonth] = useState('2026-04');
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const fmt = (n: number | undefined) => n ? new Intl.NumberFormat('ko-KR').format(n) : '0';
  const showToast = (msg: string, type: 'ok' | 'err') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const fetchRegister = (m: string) => {
    setLoading(true);
    fetch(`/api/payroll/register?month=${m}`)
      .then(r => r.json()).then(j => { setData(j.data || []); setLoading(false); })
      .catch(() => { setData([]); setLoading(false); });
  };
  useEffect(() => { fetchRegister(month); }, [month]);

  const handleBatchCalc = async () => {
    setCalculating(true);
    try {
      const res = await fetch('/api/payroll/calculate-batch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ month }) });
      const j = await res.json();
      if (res.ok) { showToast(j.message, 'ok'); fetchRegister(month); } else showToast(j.error, 'err');
    } catch { showToast('일괄 계산 실패', 'err'); }
    setCalculating(false);
  };

  const handleUpdate = async (emp_id: string, field: string, value: any) => {
    try {
      const res = await fetch('/api/payroll/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emp_id, month, field, value: Number(value) })
      });
      if (res.ok) {
        // 성공 시 로컬 데이터 즉시 업데이트 (재계산은 안 되지만 입력값은 보여줌)
        // 실제로는 서버에서 재계산 로직을 태우거나 다시 fetch하는 게 좋음
        // 여기서는 다시 fetch하여 정확한 계산 결과를 보여줌
        fetchRegister(month);
      }
    } catch { showToast('업데이트 실패', 'err'); }
  };

  const getCalc = (h: number, rate: number, wage: number) => h > 0 ? `시급 ${fmt(wage)}원 × ${rate} × ${h}시간` : '-';

  const EditableCell = ({ val, emp_id, field, align = 'right' }: any) => {
    const [temp, setTemp] = useState(val);
    useEffect(() => setTemp(val), [val]);

    return (
      <td className={`px-3 py-1.5 border border-slate-100 text-${align}`}>
        <input 
          type="number"
          value={temp}
          onChange={e => setTemp(e.target.value)}
          onBlur={() => temp !== val && handleUpdate(emp_id, field, temp)}
          onKeyDown={e => e.key === 'Enter' && temp !== val && handleUpdate(emp_id, field, temp)}
          className={`w-full bg-transparent border-none focus:ring-1 focus:ring-blue-400 focus:bg-white rounded px-1 transition-all text-sm ${align === 'right' ? 'text-right' : 'text-center'}`}
        />
      </td>
    );
  };

  const headers = [
    { label: '연도', key: 'year' }, { label: '월', key: 'month' }, { label: '사번', key: 'emp_id' },
    { label: '성명', key: 'name' }, { label: '부서', key: 'dept' }, { label: '직책', key: 'pos' },
    { label: '부양가족', key: 'dependents_count', edit: true }, { label: '자녀', key: 'children_count', edit: true },
    { label: '이메일', key: 'email' },
    { label: '기본급', key: 'base_salary', edit: true }, { label: '직책수당', key: 'position_allowance', edit: true },
    { label: '상여금', key: 'bonus', edit: true }, { label: '복리후생', key: 'welfare', edit: true },
    { label: '교육지원', key: 'education', edit: true }, { label: '연장수당', key: 'overtime_pay' },
    { label: '야간수당', key: 'night_pay' }, { label: '휴일수당', key: 'holiday_pay' },
    { label: '식대', key: 'meal_allowance', edit: true }, { label: '차량유지', key: 'vehicle_allowance', edit: true },
    { label: '기타비과세', key: 'other_nontaxable', edit: true },
    { label: '과세합계', key: 'taxable_total', bold: true }, { label: '비과세합계', key: 'nontaxable_total' },
    { label: '국민연금', key: 'national_pension' }, { label: '건강보험', key: 'health_insurance' },
    { label: '장기요양', key: 'longterm_care' }, { label: '고용보험', key: 'employment_insurance' },
    { label: '소득세', key: 'income_tax' }, { label: '지방소득세', key: 'local_income_tax' },
    { label: '연말정산', key: 'year_end_adjust', edit: true }, { label: '사우회비', key: 'company_dues', edit: true },
    { label: '공제합계', key: 'deductions_total', bold: true },
    { label: '실수령액', key: 'net_pay', bold: true, color: 'emerald' },
    { label: '연장(H)', key: 'overtime_hours', edit: true }, { label: '야간(H)', key: 'night_hours', edit: true }, { label: '휴일(H)', key: 'holiday_hours', edit: true }
  ];

  return (
    <div className="flex flex-col h-full">
      {toast && <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg text-sm font-medium ${toast.type === 'ok' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>{toast.msg}</div>}
      <header className="flex justify-between items-center mb-6 shrink-0">
        <div><h1 className="text-2xl font-bold">급여 대장</h1><p className="text-sm text-slate-400 mt-1">기초 정보 수정 및 실시간 계산 반영</p></div>
        <div className="flex items-center gap-3">
          <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="bg-white border border-slate-200 rounded-lg px-4 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
          <button onClick={handleBatchCalc} disabled={calculating} className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-bold shadow-md hover:bg-slate-800 disabled:opacity-50 transition-all cursor-pointer">
            {calculating ? '처리 중...' : '급여 일괄 저장'}
          </button>
        </div>
      </header>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex-1 overflow-hidden flex flex-col">
        <div className="overflow-auto flex-1">
          {loading ? <div className="flex items-center justify-center h-40 text-slate-400 text-sm">로딩 중...</div> : data.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-slate-400 text-sm"><span className="text-3xl mb-2">📭</span>데이터가 없습니다.</div>
          ) : (
            <table className="text-sm whitespace-nowrap border-collapse min-w-max w-full">
              <thead className="sticky top-0 z-20 bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  {headers.map(h => (
                    <th key={h.label} className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-center border-r border-slate-100 last:border-0">{h.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.map((r) => (
                  <tr key={r.emp_id} className="hover:bg-blue-50/30 transition-colors group">
                    <td className="px-3 py-2 text-center text-slate-400 font-mono text-xs">{month.split('-')[0]}</td>
                    <td className="px-3 py-2 text-center text-slate-400 font-mono text-xs">{parseInt(month.split('-')[1])}</td>
                    <td className="px-3 py-2 text-center text-slate-500 font-mono text-xs">{r.emp_id}</td>
                    <td className="px-3 py-2 text-center font-bold text-slate-700">{r.name}</td>
                    <td className="px-3 py-2 text-center text-slate-500 text-xs">{r.department}</td>
                    <td className="px-3 py-2 text-center text-slate-500 text-xs">{r.position}</td>
                    
                    <EditableCell val={r.dependents_count} emp_id={r.emp_id} field="dependents_count" align="center" />
                    <EditableCell val={r.children_count} emp_id={r.emp_id} field="children_count" align="center" />
                    
                    <td className="px-3 py-2 text-center text-slate-400 text-xs">{r.email}</td>
                    
                    <EditableCell val={r.base_salary} emp_id={r.emp_id} field="base_salary" />
                    <EditableCell val={r.position_allowance} emp_id={r.emp_id} field="position_allowance" />
                    <EditableCell val={r.bonus} emp_id={r.emp_id} field="bonus" />
                    <EditableCell val={r.welfare} emp_id={r.emp_id} field="welfare" />
                    <EditableCell val={r.education} emp_id={r.emp_id} field="education" />
                    
                    <td className="px-3 py-2 text-right text-slate-600 font-medium">{fmt(r.overtime_pay)}</td>
                    <td className="px-3 py-2 text-right text-slate-600 font-medium">{fmt(r.night_pay)}</td>
                    <td className="px-3 py-2 text-right text-slate-600 font-medium">{fmt(r.holiday_pay)}</td>
                    
                    <EditableCell val={r.meal_allowance} emp_id={r.emp_id} field="meal_allowance" />
                    <EditableCell val={r.vehicle_allowance} emp_id={r.emp_id} field="vehicle_allowance" />
                    <EditableCell val={r.other_nontaxable} emp_id={r.emp_id} field="other_nontaxable" />
                    
                    <td className="px-3 py-2 text-right bg-blue-50/30 font-bold text-blue-700">{fmt(r.taxable_total)}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{fmt(r.nontaxable_total)}</td>
                    
                    <td className="px-3 py-2 text-right text-slate-600">{fmt(r.national_pension)}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{fmt(r.health_insurance)}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{fmt(r.longterm_care)}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{fmt(r.employment_insurance)}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{fmt(r.income_tax)}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{fmt(r.local_income_tax)}</td>
                    
                    <EditableCell val={r.year_end_adjust} emp_id={r.emp_id} field="year_end_adjust" />
                    <EditableCell val={r.company_dues} emp_id={r.emp_id} field="company_dues" />
                    
                    <td className="px-3 py-2 text-right bg-red-50/30 font-bold text-red-600">{fmt(r.deductions_total)}</td>
                    <td className="px-3 py-2 text-right bg-emerald-50/40 font-bold text-emerald-600 text-base">{fmt(r.net_pay)}</td>
                    
                    <EditableCell val={r.overtime_hours} emp_id={r.emp_id} field="overtime_hours" align="center" />
                    <EditableCell val={r.night_hours} emp_id={r.emp_id} field="night_hours" align="center" />
                    <EditableCell val={r.holiday_hours} emp_id={r.emp_id} field="holiday_hours" align="center" />
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
