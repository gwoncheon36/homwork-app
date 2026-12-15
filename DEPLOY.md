# 클래스노트 (Homework App) 외부 호스팅 배포 가이드

이 문서는 **클래스노트(Homework App)** 프로젝트를 외부 호스팅 환경에 안전하게 배포하기 위한 **포트 설정**, **저장 구조 점검 결과**, **단계별 배포 절차**를 안내합니다.

---

## 1. 배포 구조 및 점검 요약

### 1.1 포트 및 단일 서버 구조
- **개발 모드 (`npm run dev`)**: Vite 개발 서버(`5173`)가 `/api`와 `/uploads` 요청을 Express 서버(`3001`)로 프록시합니다.
- **프로덕션 모드 (`npm run build` 후 `npm start`)**: Express 단일 서버(`server/index.js`)가 아래 3가지를 **하나의 포트(`PORT`)**에서 함께 처리합니다.
  1. 정적 프론트엔드 (`dist/`)
  2. REST API (`/api/*`)
  3. 업로드된 첨부 파일 (`/uploads/*`)
- **호스트/포트 바인딩 (`server/index.js`)**:
  - `PORT`: 외부 호스팅 플랫폼이 주입하는 `process.env.PORT`를 사용하며, 미지정 시 `3001`을 사용합니다.
  - `HOST`: 컨테이너 및 PaaS 헬스 체크가 정상 연결될 수 있도록 기본 `0.0.0.0`에 바인딩합니다.
- **프록시 및 라우팅 (`server/app.js`)**:
  - `app.set('trust proxy', 1)` 적용으로 리버스 프록시(HTTPS 종단) 환경의 헤더를 정상 인식합니다.
  - 존재하지 않는 `/api/*` 및 `/uploads/*` 경로는 SPA `index.html`로 빠지지 않고 `404 JSON` 응답을 반환합니다.
  - `GET /api/health` 엔드포인트로 서비스 상태 확인(Health Check)을 지원합니다.

### 1.2 저장 구조 및 영구 스토리지 주의사항
이 앱은 별도의 외부 DB 서버 없이 파일 기반 저장소를 사용합니다.
- **데이터 파일 (`db.json`)**: 선생님/학생 계정, 토큰 서명 키(`authSecret`), 과제, 제출물, 댓글/반응 저장
- **첨부 파일 (`uploads/`)**: 학생이 제출한 이미지 및 파일 저장 (최대 5개, 파일당 10MB)

> **중요 (외부 호스팅 필수 설정)**  
> Render, Railway, Fly.io, Docker 등 대부분의 외부 호스팅은 재배포 또는 컨테이너 재시작 시 기본 파일 시스템이 초기화됩니다.  
> 따라서 반드시 **영구 디스크(Persistent Disk / Volume)**를 마운트하고 `DATA_DIR` 환경 변수에 마운트 경로(예: `/var/data`)를 지정해야 합니다.

`DATA_DIR`을 설정하면 다음과 같이 저장 경로가 자동으로 통합 구성됩니다.
- 데이터 파일: `<DATA_DIR>/db.json`
- 첨부 파일 폴더: `<DATA_DIR>/uploads`

*(필요 시 `DATA_FILE_PATH`와 `UPLOAD_DIR`을 별도로 지정해 분리할 수도 있습니다.)*

---

## 2. 환경 변수 설정

프로젝트 루트의 [`.env.example`](./.env.example)을 참고해 호스팅 플랫폼의 **Environment Variables**에 설정하세요.

| 변수명 | 기본값 | 설명 |
| --- | --- | --- |
| `PORT` | `3001` | 서버 수신 포트 (대부분의 PaaS에서 자동 주입됨) |
| `HOST` | `0.0.0.0` | 서버 바인딩 주소 (외부 호스팅에서는 `0.0.0.0` 유지 권장) |
| `DATA_DIR` | *(미설정 시 `./data`, `./uploads`)* | 영구 볼륨 마운트 경로. 지정 시 `<DATA_DIR>/db.json` 및 `<DATA_DIR>/uploads` 사용 |
| `DATA_FILE_PATH` | *(선택)* | `db.json` 전체 경로를 직접 지정할 때 사용 (`DATA_DIR`보다 우선) |
| `UPLOAD_DIR` | *(선택)* | 업로드 폴더 경로를 직접 지정할 때 사용 (`DATA_DIR`보다 우선) |
| `TEACHER_PASSWORD` | `3447` | **선생님 로그인 4자리 비밀번호** (공백 없는 4자리, 실제 배포 시 반드시 변경 권장) |
| `CORS_ORIGIN` | `*` (전체 허용) | 프론트/백엔드 분리 배포 시 허용할 프론트 도메인(쉼표 구분). 단일 서버 배포 시 비워둠 |

> **보안 주의**: `TEACHER_PASSWORD`를 설정하지 않으면 기본값 `3447`이 사용됩니다. 공개 인터넷에 배포할 때는 반드시 추측하기 어려운 4자리 값으로 변경하세요. (선생님 로그인 화면 입력 칸은 4자리 기준입니다.)

---

## 3. 배포 전 사전 점검 (로컬)

배포 전 프로젝트 폴더(`homework-app`)에서 아래 명령이 모두 통과하는지 확인합니다.

```bash
# 1. 의존성 설치
npm ci

# 2. 프론트엔드 프로덕션 빌드 (dist/ 생성)
npm run build

# 3. API 및 저장 구조 통합 테스트
npm test
```

또한 Git 저장소에 올릴 때 로컬 데이터(`data/db.json`, `uploads/*`, `.env`)가 포함되지 않는지 `.gitignore` 상태를 확인합니다. (현재 `.gitignore`에 이미 제외되어 있습니다.)

---

## 4. 외부 호스팅별 배포 절차

### 방법 A. Render 배포 (단일 Web Service + Persistent Disk)

> 참고: Render의 영구 디스크(Persistent Disk)는 유료 플랜(Starter 이상)에서 제공됩니다. 무료(Free) 플랜에서는 재시작 시 데이터가 초기화될 수 있습니다.

1. 프로젝트를 GitHub/GitLab 저장소에 푸시합니다.
2. Render 대시보드에서 **New + → Web Service**를 선택하고 저장소를 연결합니다.
3. 기본 설정을 아래와 같이 입력합니다.
   - **Runtime**: `Node`
   - **Build Command**: `npm ci && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. **Disks (영구 스토리지)** 섹션에서 디스크를 추가합니다.
   - **Mount Path**: `/var/data`
   - **Size**: 필요 용량 (예: `1 GB` 이상)
5. **Environment** 탭에서 환경 변수를 추가합니다.
   - `NODE_ENV` = `production`
   - `DATA_DIR` = `/var/data`
   - `TEACHER_PASSWORD` = `원하는4자리` (예: `8294`)
   - *(Render는 `PORT`를 자동 주입하므로 별도 지정하지 않아도 됩니다.)*
6. **Deploy**를 클릭해 배포합니다.

---

### 방법 B. Railway 배포 (Service + Volume)

1. 프로젝트를 GitHub에 푸시합니다.
2. Railway에서 **New Project → Deploy from GitHub repo**로 저장소를 선택합니다.
3. 서비스 설정(**Settings → Build / Deploy**):
   - **Build Command**: `npm ci && npm run build` (또는 `Dockerfile` 자동 사용)
   - **Start Command**: `npm start`
   - **Healthcheck Path**: `/api/health`
4. 서비스에 **Volume**을 추가합니다.
   - **Mount Path**: `/var/data`
5. **Variables** 탭에 환경 변수를 추가합니다.
   - `DATA_DIR` = `/var/data`
   - `TEACHER_PASSWORD` = `원하는4자리`
6. **Settings → Networking → Generate Domain**으로 외부 접속 URL을 발급받습니다.

---

### 방법 C. Docker 기반 배포 (Cloudtype / Fly.io / 자체 Docker 호스트)

프로젝트 루트에 포함된 [`Dockerfile`](./Dockerfile)을 그대로 사용할 수 있습니다.

```bash
# 1. 이미지 빌드
docker build -t homework-app .

# 2. 영구 볼륨을 연결해 실행 (호스트 포트 3001 -> 컨테이너 포트 3001)
docker run -d \
  --name homework-app \
  -p 3001:3001 \
  -v homework_data:/var/data \
  -e TEACHER_PASSWORD=원하는4자리 \
  --restart unless-stopped \
  homework-app
```

- 컨테이너 내부에서는 `PORT=3001`, `HOST=0.0.0.0`, `DATA_DIR=/var/data`가 기본 설정되어 있습니다.
- 플랫폼에서 다른 포트를 요구하면 `-e PORT=8080 -p 8080:8080` 형태로 변경할 수 있습니다.
- **Cloudtype** 배포 시에는 Dockerfile 또는 Node.js 템플릿을 선택한 뒤, 스토리지 볼륨을 `/var/data`에 마운트하고 환경 변수 `DATA_DIR=/var/data`, `TEACHER_PASSWORD=<4자리>`를 입력하세요.

---

### 방법 D. Linux VPS 직접 배포 (Ubuntu + PM2 + Nginx)

자체 서버(AWS EC2, Lightsail, Naver Cloud 등)에 배포할 때의 절차입니다.

1. **Node.js 20+ 설치 및 코드 클론**
   ```bash
   git clone <저장소_URL> homework-app
   cd homework-app
   npm ci
   npm run build
   ```
2. **영구 저장 폴더 및 `.env` 준비**
   ```bash
   sudo mkdir -p /var/data/homework-app
   sudo chown -R $USER:$USER /var/data/homework-app
   cp .env.example .env
   ```
   `.env` 파일을 열어 `DATA_DIR=/var/data/homework-app`, `TEACHER_PASSWORD=<4자리>`로 수정합니다.
3. **PM2로 백그라운드 실행**
   ```bash
   npm install -g pm2
   set -a && source .env && set +a
   pm2 start server/index.js --name homework-app
   pm2 save
   pm2 startup
   ```
4. **Nginx 리버스 프록시 설정 (`/etc/nginx/sites-available/homework-app`)**
   - 첨부 파일 업로드(최대 5개 x 10MB)가 막히지 않도록 `client_max_body_size`를 넉넉히(예: `60M`) 설정합니다.
   ```nginx
   server {
       listen 80;
       server_name your-domain.example.com;

       client_max_body_size 60M;

       location / {
           proxy_pass http://127.0.0.1:3001;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
5. **HTTPS 인증서 적용 (Certbot)**
   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d your-domain.example.com
   ```

---

## 5. 배포 후 검증 체크리스트

배포가 완료되면 아래 순서로 동작을 확인하세요.

1. **헬스 체크 확인**: `https://<배포_도메인>/api/health` 접속 시 `{"ok":true,"timestamp":"..."}` 반환 확인
2. **초기 로그인 확인**:
   - 선생님 탭에서 설정한 `TEACHER_PASSWORD` 4자리로 로그인 후 선생님 이름 등록
   - 학생 탭에서 신규 학생 등록(4자리 비밀번호) 및 로그인 확인
3. **업로드 및 조회 확인**:
   - 이미지/파일을 첨부해 숙제 제출 후 피드에서 이미지 미리보기 및 파일 다운로드 확인
4. **영구 저장 검증 (매우 중요)**:
   - 호스팅 플랫폼에서 **서비스 재시작 또는 재배포**를 한 번 실행한 뒤, 방금 등록한 학생 계정·과제·첨부 파일이 그대로 남아있는지 확인
   - 만약 초기화되었다면 볼륨 마운트 경로와 `DATA_DIR` 환경 변수가 일치하는지 다시 확인하세요.

---

## 6. 데이터 백업 및 복구

- **백업**: `DATA_DIR` 내부의 **`db.json`과 `uploads/` 폴더를 반드시 함께** 백업하세요. (`db.json`만 백업하면 기존 첨부 파일 링크가 깨집니다.)
- **주의**: 파일 기반 JSON 저장 구조는 단일 인스턴스(인스턴스 수 `1`) 환경에 적합합니다. 오토스케일링으로 여러 서버 인스턴스를 동시에 띄우면 파일 잠금/데이터 불일치가 발생할 수 있으므로 **인스턴스 개수는 1개로 유지**하세요.
