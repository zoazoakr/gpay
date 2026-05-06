# 2026 급여관리 시스템 (Payroll Management System) - AI Coding Guidelines

이 문서는 `plan.md`를 바탕으로 작성된 AI 어시스턴트용 시스템 프롬프트(CLAUDE.md 형식)입니다. 차후 개발 및 유지보수 시 일관성을 유지하기 위한 코딩 설계 및 아키텍처 가이드라인을 정의합니다.

---

## 1. Project Overview & Rules
- **목적:** 30인 규모 중소기업을 위한 2026년 세법 및 근로기준법 맞춤형 급여계산, 명세서 자동 이메일 발송 시스템.
- **AI 행동 지침:**
  - 코드를 작성할 때 이 문서에 정의된 기술 스택, 디렉토리 구조, 코딩 컨벤션을 엄격하게 준수합니다.
  - 급여/세무 계산 로직은 하드코딩을 피하고 `Payroll_Policies`를 활용한 Rule-base 엔진을 설계합니다.
  - 보안과 관련된 요소(주민등록번호, 연봉 정보)는 노출되지 않도록 주의합니다.

---

## 2. Tech Stack (기술 스택)

AI Studio 환경 및 풀스택 구성을 위해 다음 스택을 표준으로 채택합니다.
- **Frontend (UI/UX):** React.js (Vite), TypeScript, Tailwind CSS
- **Backend (API & Business Logic):** Node.js (Express) 기반의 단일 서버
- **Database:** PostgreSQL (production) / SQLite (development)
- **Email/PDF Service:** Nodemailer, Puppeteer 또는 html-pdf-node
- **OCR (선택):** 백엔드에서 Python 마이크로서비스 호출 (EasyOCR/PaddleOCR) 또는 외부 API 연동

---

## 3. Project Structure (폴더 구조)
풀스택 모노레포(Monorepo) 형식의 구조를 채택하여 다음과 같이 구성합니다.

```text
/
├── .env.example            # 환경변수 템플릿 (DB_URL, SMTP_KEY, 패스워드 등)
├── vite.config.ts          # Vite 환경설정
├── /src                    # [Frontend]
│   ├── /components         # UI 컴포넌트 분리 (재사용/도메인)
│   │   ├── /ui             # 공통 UI 요소 (버튼, 모달, 테이블)
│   │   └── /payroll        # 급여, 명세서 관련 특별 컴포넌트
│   ├── /lib                # 유틸리티 (금액 포맷팅 등)
│   ├── /services           # 백엔드 API 통신 계층
│   ├── /types              # 프론트엔드 TypeScript 타입/인터페이스
│   ├── App.tsx             # 프론트엔드 라우팅 및 최상위 컴포넌트
│   └── main.tsx            # 프론트엔드 진입점
└── /server                 # [Backend]
    ├── server.ts           # Express 앱 진입점 및 Vite 미들웨어 설정
    ├── /controllers        # API 엔드포인트 핸들러
    ├── /routers            # API 라우트 정의 (e.g. /api/employees, /api/payroll)
    ├── /engine             # 2026 급여/세무 연산 Rule 핵심 모듈 분리
    ├── /services           # 이메일 발송, PDF 생성, OCR 연동 등
    └── /models             # DB 스키마 모델링 및 쿼리
```

---

## 4. Database Schema Design (DB 설계)
RDB(관계형 데이터베이스) 구조를 따르며, 무결성 제약조건을 철저히 설정합니다.

### 4.1. `Employees` (인사 마스터)
| Column Name | Type | Description |
| :--- | :--- | :--- |
| `emp_id` (PK) | VARCHAR | 사번 |
| `name` | VARCHAR | 성명 |
| `email` | VARCHAR | 명세서 수신용 이메일 |
| `base_salary` | NUMERIC | 기본급 |
| `fixed_allowance` | NUMERIC | 고정수당 |
| `dependents_count` | INT | 부양가족 수 |
| `child_under_6` | INT | 6세 이하 자녀 수 (자녀 1명당 20만원 비과세용) |
| `child_8_to_20` | INT | 8~20세 자녀 수 (간이세액표 공제용) |

### 4.2. `Attendance` (근태 내역)
| Column Name | Type | Description |
| :--- | :--- | :--- |
| `id` (PK) | INT | 고유 ID |
| `emp_id` (FK) | VARCHAR | 직원 사번 |
| `target_month` | VARCHAR | 귀속연월 (YYYY-MM) |
| `regular_hours` | NUMERIC | 소정근로시간 |
| `overtime_hours` | NUMERIC | 연장/야간/휴일 근로시간 |

### 4.3. `Payroll_Policies` (법정 요율 마스터)
| Column Name | Type | Description |
| :--- | :--- | :--- |
| `year` (PK) | INT | 적용 연도 (ex: 2026) |
| `min_wage_hourly` | NUMERIC | 시간당 최저임금 (10,320원) |
| `pension_rate` | NUMERIC | 국민연금 근로자 요율 (4.75%) |
| `health_rate`| NUMERIC | 건강보험 근로자 요율 (3.595%) |
| `longterm_rate` | NUMERIC | 장기요양보험 요율 |
| `emp_insurance_rate`| NUMERIC | 고용보험 요율 (0.9%) |

### 4.4. `Salary_Statements` (급여 대장/명세)
과세/비과세 및 보험료/소득세 등 계산된 결과값을 저장 (이력을 보존하기 위해 스냅샷 파생 데이터 저장).

---

## 5. Coding Standards & Guidelines

### 5.1. Backend (급여 연산 로직 & API)
1. **관심사의 분리:** 급여 계산 로직은 의존성 없이 단독 테스트가 가능하도록 `/server/engine/payrollCalculator.ts` 등에 순수 함수형태로 구현합니다.
2. **2026 과세/비과세 로직 원칙:**
   - 식대: 최대 20만 원 분리
   - 자녀 보육수당: `child_under_6 * 200,000` 분리
   - 잔여 금액이 과세 대상 금액이 됨.
3. **간이세액표 계산:** 과세 대상 급여액과 `dependents_count`, `child_8_to_20` 데이터를 조합하여 세금을 산출하는 모듈을 분리합니다.
4. **이메일 및 PDF 연동:** SMTP 전송 실패, PDF 렌더링 에러를 대비하여 적절한 에러 핸들링과 로깅(`console.error`)을 수행하고, 프론트엔드에 Error 응답을 반환합니다.

### 5.2. Frontend (React UI)
1. **상태 관리 및 데이터 페칭:** 복잡한 상태보다는 React Hooks(e.g., `useState`, `useEffect`)를 활용하며, 데이터 업데이트 시점을 명확히 합니다.
2. **UI 컨벤션:** 
   - Tailwind CSS를 활용해 일관된 레이아웃 및 폼 UI 구성.
   - 금액(₩) 표기 시 3자리 콤마 포맷 (`Intl.NumberFormat` 사용).
   - 에러나 경고는 알림(Toast/Alert)으로 즉각적으로 피드백.
3. **컴포넌트 분할:** 근태 입력 폼, 급여 대장 테이블, 급여 명세서 미리보기 등 책임별로 컴포넌트를 나눕니다.

---
## 6. Development Workflow (개발 프로세스)
- 코딩을 진행할 때 한 번에 모든 것을 구현하려 하지 않고, (1) DB 스키마 및 더미 데이터 세팅 -> (2) 백엔드 수식 엔진 구현 -> (3) 프론트엔드 UI 및 API 연동 -> (4) PDF/이메일 발송 기능의 4단계로 점진적 구현을 진행합니다.
