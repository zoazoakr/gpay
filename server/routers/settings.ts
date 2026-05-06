// Agent 1: Data & DB Architect
// 설정 (Payroll Policies) API Router

import { Router } from 'express';
import { db } from '../models/database.js';

const router = Router();

// GET /api/settings/policies - 현재 적용 중인 법정 요율 조회
router.get('/policies', (req, res) => {
  try {
    const policies = db.prepare('SELECT * FROM Payroll_Policies ORDER BY year DESC').all();
    res.json({ policies });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '정책 조회 실패' });
  }
});

// GET /api/settings/policies/:year - 특정 연도 요율 조회
router.get('/policies/:year', (req, res) => {
  try {
    const policy = db.prepare('SELECT * FROM Payroll_Policies WHERE year = ?').get(Number(req.params.year));
    if (!policy) return res.status(404).json({ error: '해당 연도 정책을 찾을 수 없습니다.' });
    res.json({ policy });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '정책 조회 실패' });
  }
});

// PUT /api/settings/policies/:year - 요율 수정
router.put('/policies/:year', (req, res) => {
  try {
    const { min_wage_hourly, pension_rate, health_rate, longterm_rate, emp_insurance_rate, income_tax_rate, income_tax_threshold } = req.body;
    const existing = db.prepare('SELECT year FROM Payroll_Policies WHERE year = ?').get(Number(req.params.year));
    if (!existing) {
      // 해당 연도가 없으면 새로 INSERT
      db.prepare(`
        INSERT INTO Payroll_Policies (year, min_wage_hourly, pension_rate, health_rate, longterm_rate, emp_insurance_rate, income_tax_rate, income_tax_threshold)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(Number(req.params.year), min_wage_hourly, pension_rate, health_rate, longterm_rate, emp_insurance_rate, income_tax_rate, income_tax_threshold);
    } else {
      db.prepare(`
        UPDATE Payroll_Policies
        SET min_wage_hourly = ?, pension_rate = ?, health_rate = ?, longterm_rate = ?, emp_insurance_rate = ?, income_tax_rate = ?, income_tax_threshold = ?
        WHERE year = ?
      `).run(min_wage_hourly, pension_rate, health_rate, longterm_rate, emp_insurance_rate, income_tax_rate, income_tax_threshold, Number(req.params.year));
    }
    res.json({ success: true, message: `${req.params.year}년 정책이 업데이트되었습니다.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '정책 수정 실패' });
  }
});

export default router;
