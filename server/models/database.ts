import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'payroll.db');
export const db = new Database(dbPath, { verbose: null });

export function initDb() {
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS Employees (
      emp_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      department TEXT DEFAULT '',
      position TEXT DEFAULT '',
      email TEXT DEFAULT '',
      dependents_count INTEGER DEFAULT 1,
      children_count INTEGER DEFAULT 0,
      income_tax_rate REAL DEFAULT 1.0,
      base_salary REAL DEFAULT 0,
      position_allowance REAL DEFAULT 0,
      bonus REAL DEFAULT 0,
      welfare REAL DEFAULT 0,
      education REAL DEFAULT 0,
      meal_allowance REAL DEFAULT 200000,
      vehicle_allowance REAL DEFAULT 0,
      other_nontaxable REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS Attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emp_id TEXT NOT NULL,
      target_month TEXT NOT NULL,
      overtime_hours REAL DEFAULT 0,
      night_hours REAL DEFAULT 0,
      holiday_hours REAL DEFAULT 0,
      FOREIGN KEY(emp_id) REFERENCES Employees(emp_id)
    );

    CREATE TABLE IF NOT EXISTS Payroll_Policies (
      year INTEGER PRIMARY KEY,
      min_wage_hourly REAL,
      pension_rate REAL,
      pension_floor REAL DEFAULT 370000,
      pension_ceiling REAL DEFAULT 5900000,
      health_rate REAL,
      longterm_rate REAL,
      emp_insurance_rate REAL,
      pay_day INTEGER DEFAULT 25
    );

    CREATE TABLE IF NOT EXISTS Salary_Statements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emp_id TEXT NOT NULL,
      target_month TEXT NOT NULL,
      base_salary REAL, position_allowance REAL, bonus REAL, welfare REAL, education REAL,
      overtime_pay REAL, night_pay REAL, holiday_pay REAL,
      extra1 REAL DEFAULT 0, extra2 REAL DEFAULT 0, extra3 REAL DEFAULT 0,
      meal_allowance REAL, vehicle_allowance REAL, other_nontaxable REAL,
      taxable_total REAL, nontaxable_total REAL, gross_total REAL,
      national_pension REAL, health_insurance REAL, longterm_care REAL,
      employment_insurance REAL, income_tax REAL, local_income_tax REAL,
      year_end_adjust REAL DEFAULT 0, company_dues REAL DEFAULT 0,
      deductions_total REAL, net_pay REAL,
      overtime_hours REAL, night_hours REAL, holiday_hours REAL,
      hourly_wage REAL,
      FOREIGN KEY(emp_id) REFERENCES Employees(emp_id)
    );
  `);

  // 2026 정책
  db.prepare(`INSERT OR IGNORE INTO Payroll_Policies
    (year, min_wage_hourly, pension_rate, pension_floor, pension_ceiling, health_rate, longterm_rate, emp_insurance_rate, pay_day)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(2026, 10320, 0.0475, 370000, 5900000, 0.03595, 0.1314, 0.009, 25);

  // 샘플 직원 시드
  const cnt = (db.prepare('SELECT COUNT(*) as c FROM Employees').get() as any).c;
  if (cnt === 0) {
    const ins = db.prepare(`INSERT INTO Employees
      (emp_id,name,department,position,email,dependents_count,children_count,income_tax_rate,
       base_salary,position_allowance,bonus,welfare,education,meal_allowance,vehicle_allowance,other_nontaxable)
      VALUES (?,?,?,?,?,?,?,?, ?,?,?,?,?,?,?,?)`);
    ins.run('29001','홍두환','사업부','사원','dsayhong@naver.com', 3,2,1.0, 3500000,300000,100000,200000,200000,200000,200000,0);
    ins.run('29002','홍길동','개발부','대리','dsayhong@naver.com', 2,1,1.0, 3000000,200000,0,200000,200000,200000,200000,0);
    ins.run('29003','김영희','인사부','사원','cs.kim@jamesb.com', 2,1,1.0, 2800000,0,0,200000,160000,200000,0,0);
    ins.run('29004','이정환','기획부','과장','jh.lee@jamesb.com', 2,1,1.0, 4250000,400000,0,200000,200000,200000,200000,50000);
    ins.run('29005','박민수','총무부','사원','ms.park@jamesb.com', 1,0,1.0, 2750000,0,0,200000,0,200000,0,0);

    const att = db.prepare(`INSERT INTO Attendance (emp_id,target_month,overtime_hours,night_hours,holiday_hours) VALUES (?,?,?,?,?)`);
    for (const m of ['2026-03','2026-04','2026-05']) {
      att.run('29001',m, m==='2026-03'?16:m==='2026-04'?16:16, 0, m==='2026-04'?4:0);
      att.run('29002',m, 0,0,0);
      att.run('29003',m, 0,0,0);
      att.run('29004',m, m==='2026-03'?0:5, 0, m==='2026-04'?8:0);
      att.run('29005',m, 0,0,0);
    }
  }
}
