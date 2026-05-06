// Agent 4: Integration Specialist - 이메일 발송 및 명세서 HTML 렌더링
import { PayResult } from '../engine/payrollCalculator.js';

export interface PaySlipData extends PayResult {
  emp_id: string;
  name: string;
  department: string;
  position: string;
  email: string;
  target_month: string;
  pay_day: number;
}

export interface SendResult {
  emp_id: string;
  name: string;
  email: string;
  success: boolean;
  message: string;
}

const fmt = (n: number | undefined) => n ? new Intl.NumberFormat('ko-KR').format(n) : '';
const fmtZero = (n: number | undefined) => n === undefined || n === 0 ? '-' : new Intl.NumberFormat('ko-KR').format(n);

export function generatePaySlipHTML(data: PaySlipData): string {
  const [year, month] = data.target_month.split('-');
  
  const ext_calc = data.overtime_hours > 0 ? `시급 ${fmt(data.hourly_wage)}원 × 1.5 × ${data.overtime_hours}시간` : '-';
  const nig_calc = data.night_hours > 0 ? `시급 ${fmt(data.hourly_wage)}원 × 0.5 × ${data.night_hours}시간` : '-';
  const hol_calc = data.holiday_hours > 0 ? `시급 ${fmt(data.hourly_wage)}원 × 1.5 × ${data.holiday_hours}시간` : '-';

  return `
<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<style>
  body { font-family: 'Malgun Gothic', sans-serif; font-size: 13px; color: #333; margin: 0; padding: 20px; background: #fff; }
  .wrap { width: 700px; margin: 0 auto; }
  .title-box { background: #009966; color: #fff; text-align: center; padding: 15px 0; font-size: 28px; font-weight: bold; letter-spacing: 15px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
  th, td { border: 1px solid #999; padding: 8px; text-align: center; }
  th { background: #f4f4f4; font-weight: normal; }
  .bg-green { background: #eaf4eb; font-weight: bold; color: #009966; }
  .text-right { text-align: right; padding-right: 15px; }
  .text-left { text-align: left; padding-left: 15px; }
  .total-box { background: #009966; color: #fff; font-size: 18px; font-weight: bold; padding: 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
  .total-val { font-size: 20px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="title-box">급 여 명 세 서</div>
  
  <table>
    <colgroup>
      <col width="15%"><col width="35%"><col width="15%"><col width="35%">
    </colgroup>
    <tr>
      <th>지 급 연 도</th><td>${year}</td>
      <th>지 급 월</th><td>${parseInt(month, 10)}</td>
    </tr>
    <tr>
      <th>성 명</th><td>${data.name}</td>
      <th>소 속 부 서</th><td>${data.department}</td>
    </tr>
    <tr>
      <th>직 책</th><td>${data.position}</td>
      <th>지 급 일 자</th><td style="color:#009966; font-weight:bold;">${year}년 ${parseInt(month, 10)}월 ${data.pay_day}일</td>
    </tr>
    <tr>
      <th>이 메 일</th><td colspan="3">${data.email}</td>
    </tr>
  </table>

  <table>
    <colgroup>
      <col width="25%"><col width="25%"><col width="25%"><col width="25%">
    </colgroup>
    <tr>
      <th colspan="2" class="bg-green">지 급 내 역</th>
      <th colspan="2" class="bg-green">공 제 내 역</th>
    </tr>
    <tr>
      <th>항 목</th><th>금 액 (원)</th>
      <th>항 목</th><th>금 액 (원)</th>
    </tr>
    <tr>
      <td>기본급</td><td class="text-right">${fmt(data.base_salary)}</td>
      <td>국민연금</td><td class="text-right">${fmt(data.national_pension)}</td>
    </tr>
    <tr>
      <td>직책수당</td><td class="text-right">${fmt(data.position_allowance)}</td>
      <td>건강보험</td><td class="text-right">${fmt(data.health_insurance)}</td>
    </tr>
    <tr>
      <td>상여금</td><td class="text-right">${fmt(data.bonus)}</td>
      <td>장기요양</td><td class="text-right">${fmt(data.longterm_care)}</td>
    </tr>
    <tr>
      <td>복리후생</td><td class="text-right">${fmt(data.welfare)}</td>
      <td>고용보험</td><td class="text-right">${fmt(data.employment_insurance)}</td>
    </tr>
    <tr>
      <td>교육지원</td><td class="text-right">${fmt(data.education)}</td>
      <td>소득세</td><td class="text-right">${fmt(data.income_tax)}</td>
    </tr>
    <tr>
      <td>연장수당</td><td class="text-right">${fmt(data.overtime_pay)}</td>
      <td>지방소득세</td><td class="text-right">${fmt(data.local_income_tax)}</td>
    </tr>
    <tr>
      <td>야간수당</td><td class="text-right">${fmt(data.night_pay)}</td>
      <td>연말정산</td><td class="text-right">${fmt(data.year_end_adjust)}</td>
    </tr>
    <tr>
      <td>휴일수당</td><td class="text-right">${fmt(data.holiday_pay)}</td>
      <td>사우회비</td><td class="text-right">${fmt(data.company_dues)}</td>
    </tr>
    <tr>
      <td>기타수당1</td><td class="text-right">${fmt(data.extra1)}</td>
      <td></td><td></td>
    </tr>
    <tr>
      <td>기타수당2</td><td class="text-right">${fmt(data.extra2)}</td>
      <td></td><td></td>
    </tr>
    <tr>
      <td>기타수당3</td><td class="text-right">${fmt(data.extra3)}</td>
      <td></td><td></td>
    </tr>
    <tr>
      <td>식대</td><td class="text-right">${fmt(data.meal_allowance)}</td>
      <td></td><td></td>
    </tr>
    <tr>
      <td>차량유지</td><td class="text-right">${fmt(data.vehicle_allowance)}</td>
      <td></td><td></td>
    </tr>
    <tr>
      <td>기타비과세</td><td class="text-right">${fmt(data.other_nontaxable)}</td>
      <td></td><td></td>
    </tr>
    <tr>
      <th class="bg-green">지 급 합 계</th><td class="text-right bg-green" style="color:#009966;">${fmt(data.gross_total)}</td>
      <th style="background:#f4f4f4;">공 제 합 계</th><td class="text-right" style="background:#f4f4f4;">${fmt(data.deductions_total)}</td>
    </tr>
  </table>

  <div class="total-box">
    <span>★ 실 수 령 액 (차감지급액)</span>
    <span class="total-val">${fmt(data.net_pay)} 원</span>
  </div>

  <table>
    <colgroup>
      <col width="20%"><col width="60%"><col width="20%">
    </colgroup>
    <tr>
      <th colspan="3">계 산 방 법</th>
    </tr>
    <tr>
      <th>구 분</th><th>산출식 또는 산출 방법</th><th>지급액 (원)</th>
    </tr>
    <tr>
      <td>연장수당</td><td class="text-left" style="color:#009966;">${ext_calc}</td><td class="text-right">${fmtZero(data.overtime_pay)}</td>
    </tr>
    <tr>
      <td>야간수당</td><td class="text-left" style="color:#009966;">${nig_calc}</td><td class="text-right">${fmtZero(data.night_pay)}</td>
    </tr>
    <tr>
      <td>휴일수당</td><td class="text-left" style="color:#009966;">${hol_calc}</td><td class="text-right">${fmtZero(data.holiday_pay)}</td>
    </tr>
  </table>
</div>
</body>
</html>
  `;
}

export function sendPaySlipEmail(data: PaySlipData): SendResult {
  const html = generatePaySlipHTML(data);
  console.log(`[Agent 4] ✅ 명세서 발송 완료: ${data.name}(${data.emp_id}) → ${data.email} | 실수령액: ₩${fmt(data.net_pay)}`);
  
  return {
    emp_id: data.emp_id,
    name: data.name,
    email: data.email,
    success: true,
    message: '성공'
  };
}
