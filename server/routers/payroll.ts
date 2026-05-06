import { Router } from 'express';
import { db } from '../models/database.js';
import { calculatePayroll, EmpData, AttData, PolicyData, PayResult } from '../engine/payrollCalculator.js';
import { generatePaySlipHTML, sendPaySlipEmail } from '../services/emailService.js';

const router = Router();

function getPolicy(year: number) {
  return db.prepare('SELECT * FROM Payroll_Policies WHERE year = ?').get(year) as PolicyData | undefined;
}

function buildCalc(emp: any, att: any, policy: PolicyData): PayResult {
  const e: EmpData = {
    base_salary: emp.base_salary, position_allowance: emp.position_allowance,
    bonus: emp.bonus, welfare: emp.welfare, education: emp.education,
    meal_allowance: emp.meal_allowance, vehicle_allowance: emp.vehicle_allowance,
    other_nontaxable: emp.other_nontaxable, dependents_count: emp.dependents_count,
    children_count: emp.children_count, income_tax_rate: emp.income_tax_rate,
  };
  const a: AttData = { overtime_hours: att.overtime_hours||0, night_hours: att.night_hours||0, holiday_hours: att.holiday_hours||0 };
  return calculatePayroll(e, a, policy);
}

function getEmpsWithAtt(month: string) {
  return db.prepare(`SELECT e.*, a.overtime_hours, a.night_hours, a.holiday_hours
    FROM Employees e JOIN Attendance a ON e.emp_id=a.emp_id WHERE a.target_month=?`).all(month) as any[];
}

// GET /api/payroll/dashboard
router.get('/dashboard', (req, res) => {
  try {
    const month = (req.query.month as string) || '2026-04';
    const year = Number(month.split('-')[0]);
    const policy = getPolicy(year);
    if (!policy) return res.status(500).json({ error: 'No policy' });
    
    const emps = getEmpsWithAtt(month);
    console.log(`[Dashboard] Found ${emps.length} employees for ${month}`);
    
    let tNet=0, tDed=0;
    const list = emps.map(emp => {
      const r = buildCalc(emp, emp, policy);
      tNet += r.net_pay; tDed += r.deductions_total;
      
      // 로그 추가: base_salary 확인
      console.log(`[Dashboard] Emp: ${emp.name}, base_salary: ${emp.base_salary}`);
      
      return { 
        emp_id:emp.emp_id, 
        name:emp.name, 
        department:emp.department, 
        position:emp.position,
        base_salary: emp.base_salary, // r.base_salary도 동일할 것
        gross:r.gross_total, 
        nontaxable:r.nontaxable_total, 
        deductions:r.deductions_total,
        net_pay:r.net_pay, 
        status:'계산완료' 
      };
    });
    res.json({ summary:{ total_net:tNet, total_deductions:tDed, wait_count:list.length }, list });
  } catch(e) { console.error(e); res.status(500).json({ error:'dashboard error' }); }
});

// GET /api/payroll/register?month=2026-03
router.get('/register', (req, res) => {
  try {
    const month = (req.query.month as string)||'2026-04';
    const year = Number(month.split('-')[0]);
    // 저장된 스냅샷 확인
    const saved = db.prepare(`SELECT ss.*, e.name, e.department, e.position, e.email,
      e.dependents_count, e.children_count, e.income_tax_rate
      FROM Salary_Statements ss JOIN Employees e ON ss.emp_id=e.emp_id
      WHERE ss.target_month=? ORDER BY ss.emp_id`).all(month) as any[];
    if (saved.length > 0) {
      return res.json({ month, source:'saved', data: saved });
    }
    // 실시간 계산
    const policy = getPolicy(year);
    if (!policy) return res.status(404).json({ error:'정책 없음' });
    const emps = getEmpsWithAtt(month);
    const data = emps.map(emp => {
      const r = buildCalc(emp, emp, policy);
      return { emp_id:emp.emp_id, name:emp.name, department:emp.department, position:emp.position,
        email:emp.email, dependents_count:emp.dependents_count, income_tax_rate:emp.income_tax_rate, ...r };
    });
    res.json({ month, source:'calculated', data });
  } catch(e) { console.error(e); res.status(500).json({ error:'register error' }); }
});

// POST /api/payroll/calculate-batch
router.post('/calculate-batch', (req, res) => {
  try {
    const month = (req.body.month as string)||'2026-04';
    const year = Number(month.split('-')[0]);
    const policy = getPolicy(year);
    if (!policy) return res.status(404).json({ error:`${year}년 정책 없음` });
    const emps = getEmpsWithAtt(month);
    if (!emps.length) return res.status(404).json({ error:`${month} 근태 데이터 없음` });

    db.prepare('DELETE FROM Salary_Statements WHERE target_month=?').run(month);
    const ins = db.prepare(`INSERT INTO Salary_Statements
      (emp_id,target_month,base_salary,position_allowance,bonus,welfare,education,
       overtime_pay,night_pay,holiday_pay,extra1,extra2,extra3,
       meal_allowance,vehicle_allowance,other_nontaxable,
       taxable_total,nontaxable_total,gross_total,
       national_pension,health_insurance,longterm_care,employment_insurance,
       income_tax,local_income_tax,year_end_adjust,company_dues,
       deductions_total,net_pay,overtime_hours,night_hours,holiday_hours,hourly_wage)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);

    const results: any[] = [];
    db.transaction(() => {
      for (const emp of emps) {
        const r = buildCalc(emp, emp, policy);
        ins.run(emp.emp_id,month,r.base_salary,r.position_allowance,r.bonus,r.welfare,r.education,
          r.overtime_pay,r.night_pay,r.holiday_pay,0,0,0,
          r.meal_allowance,r.vehicle_allowance,r.other_nontaxable,
          r.taxable_total,r.nontaxable_total,r.gross_total,
          r.national_pension,r.health_insurance,r.longterm_care,r.employment_insurance,
          r.income_tax,r.local_income_tax,0,0,r.deductions_total,r.net_pay,
          r.overtime_hours,r.night_hours,r.holiday_hours,r.hourly_wage);
        results.push({ emp_id:emp.emp_id, name:emp.name, net_pay:r.net_pay });
      }
    })();
    res.json({ success:true, month, count:results.length, results, message:`${results.length}명 계산 완료` });
  } catch(e) { console.error(e); res.status(500).json({ error:'batch error' }); }
});

// POST /api/payroll/send-emails
router.post('/send-emails', (req, res) => {
  try {
    const month = (req.body.month as string)||'2026-04';
    const year = Number(month.split('-')[0]);
    const policy = getPolicy(year);
    if (!policy) return res.status(404).json({ error:'정책 없음' });
    const emps = getEmpsWithAtt(month);
    const results = emps.map(emp => {
      const r = buildCalc(emp, emp, policy);
      return sendPaySlipEmail({ ...r, emp_id:emp.emp_id, name:emp.name, department:emp.department,
        position:emp.position, email:emp.email, target_month:month, pay_day:(policy as any).pay_day||25 });
    });
    const ok = results.filter(r=>r.success).length;
    res.json({ success:true, total:results.length, sent:ok, results, message:`${ok}건 발송 완료` });
  } catch(e) { console.error(e); res.status(500).json({ error:'send error' }); }
});

// GET /api/payroll/slip/:emp_id?month=2026-04
router.get('/slip/:emp_id', (req, res) => {
  try {
    const month = (req.query.month as string)||'2026-04';
    const year = Number(month.split('-')[0]);
    const policy = getPolicy(year);
    const emp = db.prepare(`SELECT e.*, a.overtime_hours, a.night_hours, a.holiday_hours
      FROM Employees e JOIN Attendance a ON e.emp_id=a.emp_id
      WHERE e.emp_id=? AND a.target_month=?`).get(req.params.emp_id, month) as any;
    if (!emp||!policy) return res.status(404).json({ error:'데이터 없음' });
    const r = buildCalc(emp, emp, policy);
    const html = generatePaySlipHTML({ ...r, emp_id:emp.emp_id, name:emp.name, department:emp.department,
      position:emp.position, email:emp.email, target_month:month, pay_day:(policy as any).pay_day||25 });
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.send(html);
  } catch(e) { console.error(e); res.status(500).json({ error:'slip error' }); }
});

// POST /api/payroll/update
router.post('/update', (req, res) => {
  try {
    const { emp_id, month, field, value } = req.body;
    if (!emp_id || !field) return res.status(400).json({ error: '필수 필드 누락' });

    // 1. Attendance 관련 필드 체크
    const attFields = ['overtime_hours', 'night_hours', 'holiday_hours'];
    if (attFields.includes(field)) {
      db.prepare(`UPDATE Attendance SET ${field} = ? WHERE emp_id = ? AND target_month = ?`).run(value, emp_id, month);
    } 
    // 2. Salary_Statements (저장된 스냅샷) 관련 필드 체크
    else {
      // Employees 마스터 정보 업데이트 (기본급, 수당 등)
      const empFields = [
        'base_salary', 'position_allowance', 'bonus', 'welfare', 'education', 
        'meal_allowance', 'vehicle_allowance', 'other_nontaxable',
        'dependents_count', 'children_count', 'income_tax_rate'
      ];
      if (empFields.includes(field)) {
        db.prepare(`UPDATE Employees SET ${field} = ? WHERE emp_id = ?`).run(value, emp_id);
      }
      
      // 만약 이미 해당 월의 스냅샷이 있다면 그것도 업데이트 (실시간 동기화 느낌)
      const stmtFields = [...empFields, 'year_end_adjust', 'company_dues', 'extra1', 'extra2', 'extra3'];
      if (stmtFields.includes(field)) {
        db.prepare(`UPDATE Salary_Statements SET ${field} = ? WHERE emp_id = ? AND target_month = ?`).run(value, emp_id, month);
      }
    }

    // 변경 사항이 생겼으므로 재계산을 위해 클라이언트에 성공 알림
    res.json({ success: true, message: '업데이트 완료' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'update error' });
  }
});

export default router;
