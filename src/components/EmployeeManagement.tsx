import { useState, useEffect } from 'react';

interface Employee {
  emp_id: string; name: string; department: string; position: string; email: string;
  dependents_count: number; children_count: number; income_tax_rate: number;
  base_salary: number; position_allowance: number; bonus: number; welfare: number;
  education: number; meal_allowance: number; vehicle_allowance: number; other_nontaxable: number;
}

const emptyForm: Employee = {
  emp_id: '', name: '', department: '', position: '', email: '',
  dependents_count: 1, children_count: 0, income_tax_rate: 1.0,
  base_salary: 0, position_allowance: 0, bonus: 0, welfare: 0,
  education: 0, meal_allowance: 200000, vehicle_allowance: 0, other_nontaxable: 0
};

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState<Employee>({ ...emptyForm });
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const fmt = (n: number) => new Intl.NumberFormat('ko-KR').format(n);
  const showToast = (msg: string, type: 'ok' | 'err') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const fetchEmployees = () => {
    setLoading(true);
    fetch('/api/employees').then(r => r.json()).then(j => { setEmployees(j.employees); setLoading(false); }).catch(() => setLoading(false));
  };
  useEffect(() => { fetchEmployees(); }, []);

  const handleSave = async () => {
    const url = editMode ? `/api/employees/${form.emp_id}` : '/api/employees';
    const method = editMode ? 'PUT' : 'POST';
    try {
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const j = await res.json();
      if (res.ok) { showToast(j.message, 'ok'); setShowForm(false); setForm({ ...emptyForm }); fetchEmployees(); }
      else showToast(j.error, 'err');
    } catch { showToast('서버 오류', 'err'); }
  };

  const handleEdit = (emp: Employee) => { setForm({ ...emp }); setEditMode(true); setShowForm(true); };
  const handleDelete = async (emp_id: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/employees/${emp_id}`, { method: 'DELETE' });
      const j = await res.json();
      if (res.ok) { showToast(j.message, 'ok'); fetchEmployees(); } else showToast(j.error, 'err');
    } catch { showToast('삭제 실패', 'err'); }
  };

  const handleNew = () => { setForm({ ...emptyForm }); setEditMode(false); setShowForm(true); };

  const inputCls = "w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all";
  const labelCls = "block text-xs font-semibold text-slate-500 uppercase mb-1.5 tracking-wider";

  return (
    <div className="flex flex-col h-full relative">
      {toast && <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg text-sm font-medium ${toast.type === 'ok' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>{toast.msg}</div>}

      <header className="flex justify-between items-center mb-6 shrink-0">
        <div><h1 className="text-2xl font-bold">직원 관리</h1><p className="text-sm text-slate-400 mt-1">인사 마스터 데이터 관리</p></div>
        <button onClick={handleNew} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">+ 신규 직원 추가</button>
      </header>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[800px] max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold mb-5 border-b pb-2">{editMode ? '직원 정보 수정' : '신규 직원 등록'}</h2>
            
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="col-span-3 font-bold text-[#009966] bg-green-50 p-2 rounded">기본 정보</div>
              <div><label className={labelCls}>사번</label><input className={inputCls} value={form.emp_id} disabled={editMode} onChange={e => setForm({ ...form, emp_id: e.target.value })} /></div>
              <div><label className={labelCls}>성명</label><input className={inputCls} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className={labelCls}>이메일</label><input className={inputCls} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              <div><label className={labelCls}>부서</label><input className={inputCls} value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} /></div>
              <div><label className={labelCls}>직책</label><input className={inputCls} value={form.position} onChange={e => setForm({ ...form, position: e.target.value })} /></div>
              <div><label className={labelCls}>소득세율 (예: 1.0, 0.8, 1.2)</label><input className={inputCls} type="number" step="0.1" value={form.income_tax_rate} onChange={e => setForm({ ...form, income_tax_rate: Number(e.target.value) })} /></div>
              <div><label className={labelCls}>부양가족 수</label><input className={inputCls} type="number" value={form.dependents_count} onChange={e => setForm({ ...form, dependents_count: Number(e.target.value) })} /></div>
              <div><label className={labelCls}>자녀 수</label><input className={inputCls} type="number" value={form.children_count} onChange={e => setForm({ ...form, children_count: Number(e.target.value) })} /></div>
              <div></div>

              <div className="col-span-3 font-bold text-blue-600 bg-blue-50 p-2 rounded mt-2">급여 설정 (과세/비과세)</div>
              <div><label className={labelCls}>기본급</label><input className={inputCls} type="number" value={form.base_salary} onChange={e => setForm({ ...form, base_salary: Number(e.target.value) })} /></div>
              <div><label className={labelCls}>직책수당</label><input className={inputCls} type="number" value={form.position_allowance} onChange={e => setForm({ ...form, position_allowance: Number(e.target.value) })} /></div>
              <div><label className={labelCls}>상여금</label><input className={inputCls} type="number" value={form.bonus} onChange={e => setForm({ ...form, bonus: Number(e.target.value) })} /></div>
              <div><label className={labelCls}>복리후생</label><input className={inputCls} type="number" value={form.welfare} onChange={e => setForm({ ...form, welfare: Number(e.target.value) })} /></div>
              <div><label className={labelCls}>교육지원</label><input className={inputCls} type="number" value={form.education} onChange={e => setForm({ ...form, education: Number(e.target.value) })} /></div>
              <div></div>
              
              <div><label className={labelCls}>식대 (비과세)</label><input className={inputCls} type="number" value={form.meal_allowance} onChange={e => setForm({ ...form, meal_allowance: Number(e.target.value) })} /></div>
              <div><label className={labelCls}>차량유지 (비과세)</label><input className={inputCls} type="number" value={form.vehicle_allowance} onChange={e => setForm({ ...form, vehicle_allowance: Number(e.target.value) })} /></div>
              <div><label className={labelCls}>기타 (비과세)</label><input className={inputCls} type="number" value={form.other_nontaxable} onChange={e => setForm({ ...form, other_nontaxable: Number(e.target.value) })} /></div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-100 hover:bg-slate-200">취소</button>
              <button onClick={handleSave} className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-[#009966] hover:bg-green-700">{editMode ? '저장' : '등록'}</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex-1 overflow-hidden flex flex-col">
        <div className="overflow-auto flex-1 p-0">
          {loading ? <div className="flex items-center justify-center h-40 text-slate-400">로딩 중...</div> : (
            <table className="w-full text-left border-collapse text-sm whitespace-nowrap min-w-max">
              <thead className="sticky top-0 bg-[#009966] text-white z-10">
                <tr>
                  {['사번', '성명', '부서', '직책', '기본급', '직책수당', '식대', '이메일', '관리'].map(h => (
                    <th key={h} className="px-3 py-2 border border-green-700 text-xs font-bold uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {employees.map((emp, idx) => (
                  <tr key={emp.emp_id} className={idx % 2 === 0 ? 'bg-white hover:bg-blue-50' : 'bg-gray-50 hover:bg-blue-50'}>
                    <td className="px-3 py-2 border border-gray-200 text-center font-mono">{emp.emp_id}</td>
                    <td className="px-3 py-2 border border-gray-200 text-center font-bold">{emp.name}</td>
                    <td className="px-3 py-2 border border-gray-200 text-center">{emp.department}</td>
                    <td className="px-3 py-2 border border-gray-200 text-center">{emp.position}</td>
                    <td className="px-3 py-2 border border-gray-200 text-right">{fmt(emp.base_salary)}</td>
                    <td className="px-3 py-2 border border-gray-200 text-right">{fmt(emp.position_allowance)}</td>
                    <td className="px-3 py-2 border border-gray-200 text-right">{fmt(emp.meal_allowance)}</td>
                    <td className="px-3 py-2 border border-gray-200 text-center text-blue-600">{emp.email}</td>
                    <td className="px-3 py-2 border border-gray-200 text-center">
                      <div className="flex gap-1 justify-center">
                        <button onClick={() => handleEdit(emp)} className="px-2 py-1 rounded bg-blue-50 text-blue-600 hover:bg-blue-100 font-semibold">수정</button>
                        <button onClick={() => handleDelete(emp.emp_id)} className="px-2 py-1 rounded bg-red-50 text-red-500 hover:bg-red-100 font-semibold">삭제</button>
                      </div>
                    </td>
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
