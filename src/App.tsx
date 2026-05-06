/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import EmployeeManagement from './components/EmployeeManagement.tsx';
import PayrollRegister from './components/PayrollRegister.tsx';
import PaySlipSender from './components/PaySlipSender.tsx';
import Settings from './components/Settings.tsx';

type View = 'dashboard' | 'employees' | 'register' | 'sender' | 'settings';

const NAV_ITEMS: { key: View; icon: string; label: string }[] = [
  { key: 'dashboard', icon: '📊', label: '대시보드' },
  { key: 'employees', icon: '👥', label: '직원 관리' },
  { key: 'register', icon: '📑', label: '급여 대장' },
  { key: 'sender', icon: '✉️', label: '명세서 발송' },
  { key: 'settings', icon: '⚙️', label: '설정' },
];

export default function App() {
  const [view, setView] = useState<View>('dashboard');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/payroll/dashboard')
      .then(res => res.json())
      .then(json => { setData(json); setLoading(false); })
      .catch(err => { console.error(err); setLoading(false); });
  }, []);

  const formatCurrency = (num: number | undefined) => {
    if (num === undefined || num === null || isNaN(num)) return '₩0';
    return '₩' + new Intl.NumberFormat('ko-KR').format(num);
  };

  // 대시보드 뷰 (기존 코드 유지)
  const DashboardView = () => {
    if (loading || !data) return <div className="flex items-center justify-center h-full text-slate-400">로딩 중...</div>;
    return (
      <>
        <header className="flex justify-between items-center mb-6 shrink-0">
          <h1 className="text-2xl font-bold">2026년 4월 급여 관리</h1>
          <div className="flex space-x-3">
            <button onClick={() => setView('register')} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium shadow-sm hover:bg-slate-800 transition-colors cursor-pointer">
              급여 일괄 계산
            </button>
            <button onClick={() => setView('sender')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium shadow-sm hover:bg-blue-500 transition-colors cursor-pointer">
              명세서 이메일 발송
            </button>
          </div>
        </header>

        <section className="grid grid-cols-3 gap-5 mb-6 shrink-0">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="text-xs font-bold text-slate-400 uppercase mb-2">총 실지급액 (Net)</div>
            <div className="text-2xl font-bold">{formatCurrency(data.summary.total_net)}</div>
            <div className="text-xs text-green-600 mt-2 font-semibold">↑ 전월 대비 1.2% 상승</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="text-xs font-bold text-slate-400 uppercase mb-2">총 공제액 합계</div>
            <div className="text-2xl font-bold">{formatCurrency(data.summary.total_deductions)}</div>
            <div className="text-xs text-slate-400 mt-2">2026년 4대보험 요율 적용</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="text-xs font-bold text-slate-400 uppercase mb-2">발송 대기 명세서</div>
            <div className="text-2xl font-bold">
              {data.summary.wait_count} <span className="text-lg font-normal text-slate-300">건</span>
            </div>
            <div className="text-xs text-blue-600 mt-2 font-semibold">보육수당 비과세 포함</div>
          </div>
        </section>

        <div className="flex gap-6 flex-1 min-h-0">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex-1 overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center shrink-0">
              <h2 className="text-sm font-bold">직원별 급여 요약</h2>
              <span className="text-xs text-slate-400">총 {data.list.length}명 중 {data.list.length}명 계산 완료</span>
            </div>
            <div className="overflow-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-white shadow-sm z-10">
                  <tr>
                    {['사번', '성명', '기본급', '비과세(식대/자녀)', '공제합계', '실지급액', '상태'].map(h => (
                      <th key={h} className="text-xs font-bold uppercase text-slate-400 px-4 py-3 border-b border-slate-100 tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.list.map((emp: any) => (
                    <tr key={emp.emp_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 border-b border-slate-50 text-sm font-mono text-slate-500">{emp.emp_id}</td>
                      <td className="px-4 py-3 border-b border-slate-50 text-sm font-bold text-slate-700">{emp.name}</td>
                      <td className="px-4 py-3 border-b border-slate-50 text-sm text-slate-600">{formatCurrency(emp.base_salary)}</td>
                      <td className="px-4 py-3 border-b border-slate-50 text-sm text-slate-600">{formatCurrency(emp.nontaxable)}</td>
                      <td className="px-4 py-3 border-b border-slate-50 text-sm text-slate-600">{formatCurrency(emp.deductions)}</td>
                      <td className="px-4 py-3 border-b border-slate-50 text-sm font-bold text-slate-900">{formatCurrency(emp.net_pay)}</td>
                      <td className="px-4 py-3 border-b border-slate-50 text-sm">
                        <span className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded-md text-[10px] font-bold uppercase tracking-tight">{emp.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <aside className="w-[280px] shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm p-5 overflow-y-auto">
            <h3 className="text-sm font-bold mb-4 flex items-center">
              <span className="mr-2">⚖️</span>
              2026년 급여 엔진 Rule
            </h3>
            <div className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase">최저임금</div>
                <div className="text-sm font-bold mt-1">시급 10,320원</div>
                <div className="text-[11px] text-slate-500 mt-0.5">월 2,156,880원 (209h)</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">4대보험 요율 (근로자)</div>
                <div className="flex justify-between text-xs"><span className="text-slate-600">국민연금</span><span className="font-medium">4.75%</span></div>
                <div className="flex justify-between text-xs"><span className="text-slate-600">건강보험</span><span className="font-medium">3.595%</span></div>
                <div className="flex justify-between text-xs"><span className="text-slate-600">고용보험</span><span className="font-medium">0.9%</span></div>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-700 mb-2">주요 비과세 항목</div>
                <div className="p-3 bg-blue-50 text-blue-700 rounded-lg text-xs leading-relaxed border border-blue-100">
                  - 식대: 월 20만원<br />- 자녀보육: 자녀당 20만원
                </div>
              </div>
              <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-lg">
                <div className="text-[11px] text-amber-800 font-bold mb-1">시스템 알림</div>
                <div className="text-[10px] text-amber-700 leading-normal">기본 소득세 계산식: (과세금액 - 면세점) * 소득세율<br/>※ 자녀 세액공제는 별도로 차감됩니다.</div>
              </div>
            </div>
          </aside>
        </div>
      </>
    );
  };

  const renderView = () => {
    switch (view) {
      case 'employees': return <EmployeeManagement />;
      case 'register': return <PayrollRegister />;
      case 'sender': return <PaySlipSender />;
      case 'settings': return <Settings />;
      default: return <DashboardView />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#f8fafc] text-[#0f172a] font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-[240px] bg-[#1e293b] text-[#f8fafc] flex flex-col shrink-0">
        <div className="p-6">
          <div className="text-xl font-bold tracking-tight mb-8 text-white">
            PAYROLL <span className="text-blue-400">2026</span>
          </div>
          <nav className="space-y-4">
            {NAV_ITEMS.map(item => (
              <div key={item.key} onClick={() => setView(item.key)}
                className={`flex items-center space-x-3 transition-colors cursor-pointer ${view === item.key ? 'text-blue-400 font-medium' : 'text-slate-400 hover:text-white'}`}>
                <div className="w-5 h-5 opacity-80">{item.icon}</div>
                <span>{item.label}</span>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-auto p-6 border-t border-slate-700/50">
          <div className="text-xs text-slate-500 mb-1">관리자 계정</div>
          <div className="text-sm font-medium">인사팀 김도현 과장</div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-6 min-w-0">
        {renderView()}
      </main>
    </div>
  );
}
