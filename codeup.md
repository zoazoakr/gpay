# codeup.md: 코드 리뷰 & 미반영 원인 분석

작성일: 2026-05-07  
대상: `gpay` 프로젝트 전체 코드베이스

---

## 🚨 핵심 원인 1: DB 스키마 마이그레이션 미적용

### 문제
`server/models/database.ts`에 `income_tax_rate`, `income_tax_threshold` 컬럼을 추가했지만, **이미 존재하는 `payroll.db` 파일은 이전 스키마로 생성되어 있다.**

`CREATE TABLE IF NOT EXISTS`는 테이블이 이미 있으면 아무것도 안 하고,  
`INSERT OR IGNORE INTO Payroll_Policies ...`는 `year=2026` 행이 이미 있어서 skip된다.

### 결과
- `policy.income_tax_rate` → `undefined`
- `policy.income_tax_threshold` → `undefined`
- `calculatePayroll()` 내부: `(taxable_total - undefined) * undefined` → **`NaN`**
- 소득세(income_tax)가 계산되지 않고, 공제합계도 영향받음

### 해결
**`payroll.db` 파일을 삭제하고 서버를 재시작**해야 새 스키마로 DB가 재생성된다.

```powershell
# 실행 순서:
# 1. 서버 중단 (Ctrl+C)
# 2. DB 삭제
Remove-Item payroll.db -Force
# 3. 서버 재시작
npm run dev
```

> ⚠️ 운영 환경에서는 삭제 대신 ALTER TABLE 마이그레이션 스크립트를 사용해야 한다.
> ```sql
> ALTER TABLE Payroll_Policies ADD COLUMN income_tax_rate REAL DEFAULT 0.05;
> ALTER TABLE Payroll_Policies ADD COLUMN income_tax_threshold REAL DEFAULT 2000000;
> UPDATE Payroll_Policies SET income_tax_rate=0.05, income_tax_threshold=2000000 WHERE year=2026;
> ```

---

## 🚨 핵심 원인 2: 급여 일괄 계산 재실행 필요

### 문제
DB를 리셋하더라도 `Salary_Statements` 테이블의 기존 데이터(이전 NaN 포함)가 남아있을 수 있다.  
급여 대장은 saved 스냅샷을 우선 조회하므로, 재계산 전까지 NaN 데이터가 그대로 표시된다.

### 해결
DB 리셋 + 서버 재시작 후:
1. **급여 대장** 메뉴로 이동
2. **"급여 일괄 계산"** 버튼 클릭 → 새 스키마의 소득세율이 적용된 데이터 생성

---

## 🔍 코드 상태 리뷰

### ✅ 정상 작동 중인 부분

| 파일 | 상태 | 비고 |
|---|---|---|
| `server/engine/payrollCalculator.ts` | ✅ 코드 정상 | `income_tax_rate`, `income_tax_threshold`를 PolicyData에서 받아 계산 |
| `server/routers/payroll.ts` (register GET) | ✅ 코드 정상 | saved 데이터에 `total_deductions`, `total_gross` 보정 추가됨 |
| `server/routers/employees.ts` | ✅ 코드 정상 | CRUD 전체 동작 확인 |
| `server/routers/settings.ts` | ✅ 코드 정상 | `income_tax_rate` 수정/저장 지원 |
| `src/components/Settings.tsx` | ✅ 코드 정상 | 소득세율/면세점 필드 추가됨 |
| `src/components/PaySlipSender.tsx` | ✅ 코드 정상 | 전체 발송 + 미리보기 iframe 구현됨 |
| `src/App.tsx` | ✅ 코드 정상 | 뷰 전환 라우팅 정상 |

### ⚠️ DB 리셋 전까지 미반영 상태인 부분

| 항목 | 원인 | 해결 |
|---|---|---|
| 소득세(income_tax) 계산 | DB에 컬럼 없음 → undefined | DB 삭제 후 재시작 |
| 공제합계 정확도 | 소득세 NaN 영향 | 위와 동일 |
| 설정 화면 소득세율 표시 | DB에 값 없음 | 위와 동일 |

---

## 📋 명세서 발송 화면 미작동 체크리스트

명세서 발송 화면이 보이지 않는 경우, 아래 순서로 확인한다:

1. **사이드바 "명세서 발송" 클릭** → `PaySlipSender` 컴포넌트 로드 확인
2. **"전체 발송" 클릭 전**: `POST /api/payroll/send-emails` 호출됨, 결과 테이블이 나타나야 함
3. **발송 후**: 서버 콘솔에 `[Agent 4] ✅ 명세서 발송 완료` 로그 확인
4. 결과 테이블에서 **"미리보기"** 클릭 → `GET /api/payroll/slip/:emp_id?month=...` 호출, iframe에 HTML 명세서 표시

> 현재 서버 로그에서 이미 명세서 발송 로그가 정상 출력됨을 확인:
> ```
> [Agent 4] ✅ 명세서 발송 완료: 이영희 대리(2021015) → dsayhong@hanmail.net
> ```
> → 백엔드는 정상. **발송 결과 테이블이 뜨지 않는다면** 브라우저 콘솔(F12) 에러를 확인할 것.

---

## 🛠 즉시 실행할 조치 (우선순위 순)

```
1. [필수] 서버 중단 → payroll.db 삭제 → npm run dev 재시작
2. [필수] 급여 대장 → "급여 일괄 계산" 클릭으로 새 데이터 생성
3. [확인] 급여 대장에서 소득세 컬럼 값 확인
4. [확인] 설정 화면에서 소득세율 5%, 면세점 2,000,000원 표시 확인
5. [확인] 명세서 발송 → "전체 발송" → 미리보기 동작 확인
```
