import { Router } from 'express';
import { db } from '../models/database.js';

const router = Router();

// GET /api/employees
router.get('/', (req, res) => {
  try {
    const employees = db.prepare('SELECT * FROM Employees ORDER BY emp_id').all();
    res.json({ employees });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '직원 목록 조회 실패' });
  }
});

// GET /api/employees/:emp_id
router.get('/:emp_id', (req, res) => {
  try {
    const emp = db.prepare('SELECT * FROM Employees WHERE emp_id = ?').get(req.params.emp_id);
    if (!emp) return res.status(404).json({ error: '해당 직원을 찾을 수 없습니다.' });
    res.json({ employee: emp });
  } catch (err) {
    res.status(500).json({ error: '직원 조회 실패' });
  }
});

// POST /api/employees
router.post('/', (req, res) => {
  try {
    const data = req.body;
    if (!data.emp_id || !data.name) return res.status(400).json({ error: '사번과 성명은 필수 항목입니다.' });
    const existing = db.prepare('SELECT emp_id FROM Employees WHERE emp_id = ?').get(data.emp_id);
    if (existing) return res.status(409).json({ error: '이미 존재하는 사번입니다.' });

    db.prepare(`
      INSERT INTO Employees (
        emp_id, name, department, position, email, dependents_count, children_count, income_tax_rate,
        base_salary, position_allowance, bonus, welfare, education, meal_allowance, vehicle_allowance, other_nontaxable
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.emp_id, data.name, data.department||'', data.position||'', data.email||'', 
      data.dependents_count||1, data.children_count||0, data.income_tax_rate||1.0,
      data.base_salary||0, data.position_allowance||0, data.bonus||0, data.welfare||0, 
      data.education||0, data.meal_allowance||0, data.vehicle_allowance||0, data.other_nontaxable||0
    );
    res.status(201).json({ success: true, message: '직원이 추가되었습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '직원 추가 실패' });
  }
});

// PUT /api/employees/:emp_id
router.put('/:emp_id', (req, res) => {
  try {
    const data = req.body;
    const existing = db.prepare('SELECT emp_id FROM Employees WHERE emp_id = ?').get(req.params.emp_id);
    if (!existing) return res.status(404).json({ error: '해당 직원을 찾을 수 없습니다.' });

    db.prepare(`
      UPDATE Employees 
      SET name=?, department=?, position=?, email=?, dependents_count=?, children_count=?, income_tax_rate=?,
          base_salary=?, position_allowance=?, bonus=?, welfare=?, education=?, meal_allowance=?, vehicle_allowance=?, other_nontaxable=?
      WHERE emp_id = ?
    `).run(
      data.name, data.department||'', data.position||'', data.email||'', 
      data.dependents_count||1, data.children_count||0, data.income_tax_rate||1.0,
      data.base_salary||0, data.position_allowance||0, data.bonus||0, data.welfare||0, 
      data.education||0, data.meal_allowance||0, data.vehicle_allowance||0, data.other_nontaxable||0,
      req.params.emp_id
    );
    res.json({ success: true, message: '직원 정보가 수정되었습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '직원 수정 실패' });
  }
});

// DELETE /api/employees/:emp_id
router.delete('/:emp_id', (req, res) => {
  try {
    const existing = db.prepare('SELECT emp_id FROM Employees WHERE emp_id = ?').get(req.params.emp_id);
    if (!existing) return res.status(404).json({ error: '해당 직원을 찾을 수 없습니다.' });
    db.prepare('DELETE FROM Salary_Statements WHERE emp_id = ?').run(req.params.emp_id);
    db.prepare('DELETE FROM Attendance WHERE emp_id = ?').run(req.params.emp_id);
    db.prepare('DELETE FROM Employees WHERE emp_id = ?').run(req.params.emp_id);
    res.json({ success: true, message: '직원이 삭제되었습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '직원 삭제 실패' });
  }
});

export default router;
