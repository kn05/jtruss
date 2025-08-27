# 1. Node.js 공식 이미지를 기반으로 시작 (Alpine 버전은 가벼움)
FROM node:20-alpine

# 2. 작업 디렉토리 설정
WORKDIR /app

# 3. 의존성 파일 먼저 복사
COPY package.json .
COPY package-lock.json .

# 4. 의존성 설치
RUN npm install

# 5. 나머지 소스코드 복사
COPY . .

# 6. Vite 개발 서버가 사용할 포트 명시
EXPOSE 5173

# 7. 컨테이너 시작 시 개발 서버 실행
CMD ["npm", "run", "dev"]