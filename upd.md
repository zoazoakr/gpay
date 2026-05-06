# upd.md: 미구현 메뉴 생성 및 업데이트 작업 목록

이 문서는 `CLAUDE.md`의 행동 지침(Simplicity First, Surgical Changes, Goal-Driven Execution)에 따라, 현재 `gpay` 프로젝트(2026 급여관리 시스템)에서 아직 가동되지 않고 있는 메뉴들의 작업 내역을 Agent별로 나눈 작업 지시서입니다.

## 📌 현재 미구현 메뉴 목록 (App.tsx 기준)
- **직원 관리 (Employee Management)**
- **급여 대장 (Payroll Register)**
- **명세서 발송 (Pay Slips / Email Sending)** - *현재 대시보드의 단순 버튼으로만 존재하며 상세 관리 페이지 부재*
- **설정 (Settings / Payroll Policies)**

---

## 🛠 Agent별 작업 할당 목록

### Agent 1: Data & DB Architect (데이터 및 스키마 설계자)
**담당 업무:** 직원 관리 및 설정 메뉴를 위한 데이터 모델링 및 API 설계

*   **[직원 관리] DB 스키마 및 CRUD API 생성**
    *   **목표:** `Employees`, `Attendance` 테이블 구성 및 직원 정보를 조회/추가/수정할 수 있는 백엔드 라우터(e.g., `/api/employees`) 구현.
    *   **CLAUDE 지침:** 복잡한 권한 시스템(RBAC) 등 요구되지 않은 부가 기능을 스스로 추가하지 않고, 순수 데이터 관리 작업에만 집중합니다. (Simplicity First)
*   **[설정] 2026 법정 요율 마스터 테이블 및 API 구성**
    *   **목표:** `Payroll_Policies` 테이블 구성 및 기초 요율 데이터 연동 API 구현.
    *   **CLAUDE 지침:** 필요한 요율 정보만 최소한으로 담고, 기존 테이블 구조를 깨지 않도록 외과 수술적 수정을 가합니다. (Surgical Changes)

### Agent 2: Core Engine Developer (급여 연산 엔진 개발자)
**담당 업무:** 급여 대장 메뉴의 핵심 비즈니스 로직(급여/세무 계산) 구현

*   **[급여 대장] 2026년 급여/세무 계산 엔진 모듈화**
    *   **목표:** 직원의 기본급, 비과세(식대/자녀보육), 공제액, 실지급액을 계산하는 독립적인 순수 함수 모듈(`/server/engine/payrollCalculator.ts`) 구현.
    *   **CLAUDE 지침:** 코드를 작성하기 전에 TDD 방식으로 더미 Input/Output의 예상 결과를 먼저 정의하고, 테스트 통과를 반복적으로 확인합니다. (Goal-Driven Execution)
*   **[급여 대장] '급여 일괄 계산' 로직 통합**
    *   **목표:** 프론트엔드의 계산 요청을 받아 엔진 모듈을 거쳐 산출된 결과를 `Salary_Statements`에 스냅샷으로 저장하는 API 라우트 구현.

### Agent 3: Frontend & UI Engineer (UI/UX 구현자)
**담당 업무:** 미구현 메뉴들의 화면 컴포넌트 추가 및 사이드바 라우팅 연결

*   **[공통] 사이드바 메뉴 라우팅 구현**
    *   **목표:** 기존 단일 페이지 화면에서 React Router 또는 조건부 렌더링을 활용해 사이드바 메뉴 클릭 시 알맞은 화면이 보이도록 뷰(View) 전환 연결.
    *   **CLAUDE 지침:** Redux와 같은 무거운 상태 관리 라이브러리 없이 단순 React Hooks(`useState`)로만 처리하며, 기존의 훌륭한 디자인 폼을 훼손하지 않습니다. (Simplicity First, Surgical Changes)
*   **[직원 관리] 및 [설정] 화면 UI 구현**
    *   **목표:** 직원 리스트와 법정 요율을 확인할 수 있는 데이터 테이블 형태의 컴포넌트 작성 및 Agent 1의 API 데이터 연동.
*   **[급여 대장] 및 [명세서 발송] 관리 뷰(View) 추가**
    *   **목표:** 월별 전체 급여 대장 상세 내역과 발송 히스토리를 관리할 수 있는 전용 레이아웃 컴포넌트 추가.

### Agent 4: Integration & Output Specialist (출력 및 외부 연동 담당)
**담당 업무:** 명세서 발송 메뉴의 실제 이메일/PDF 전송 로직 연동

*   **[명세서 발송] PDF 렌더링 및 이메일(SMTP) 전송 서비스 구현**
    *   **목표:** 백엔드(`/server/services/`)에서 급여 데이터를 토대로 근로기준법 필수 기재사항이 담긴 PDF(또는 HTML)를 생성하고 실제 이메일로 전송.
    *   **CLAUDE 지침:** 환경적 한계로 PDF 라이브러리(Puppeteer 등)가 구동되지 않을 가능성을 사전에 인지하고, 안 될 경우 HTML 반환 등의 대안을 명시해야 합니다. (Think Before Coding)
    *   **CLAUDE 지침:** 복잡한 양식 구현보다 먼저 "계산된 결과가 지정된 이메일로 정상 발송되고 로그가 찍히는가"를 1차 테스트 목표로 삼습니다. (Goal-Driven Execution)

---

## 🚀 사용 예시 (프롬프트 호출법)
이 문서에 기재된 작업을 시작하려면, 각 Agent에게 목표 기반으로 지시를 내립니다.

> *"@Agent 3. Frontend & UI Engineer 님, `upd.md`의 [공통] 사이드바 메뉴 라우팅 구현 작업을 진행해주세요. `App.tsx`에서 React Hooks 조건부 렌더링을 사용해 '직원 관리', '급여 대장' 메뉴 클릭 시 화면이 넘어가도록 구현하고, 기존 디자인 코드는 그대로 유지해주세요."*
