# ffmpeg.huny.dev

설치 없이, 서버 업로드 없이 브라우저 안에서 100% 로컬로 실행하는 **FFmpeg.wasm 올인원 미디어 스튜디오**입니다.

- Live: https://ffmpeg.huny.dev
- Deploy: Cloudflare Workers + Static Assets (`Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` 멀티스레드 지원)
- Engine: `@ffmpeg/ffmpeg` + `@ffmpeg/core-mt` / `@ffmpeg/core` (멀티스레드 자동 감지 + 싱글스레드 폴백 + 브라우저 Cache API 영구 캐싱)

## 주요 기능 (14개 통합 도구)

### 변환 & 압축
1. **만능 포맷 변환기**: 영상(MP4, WebM, MOV, MKV, AVI, FLV, TS) · 오디오(MP3, WAV, M4A, FLAC, OGG, Opus) · 이미지(PNG, JPG, WebP, BMP) 일괄 변환
2. **스마트 용량 압축**: 카카오톡(8MB)·디스코드(25MB)·웹 균형 원클릭 프리셋 및 목표 용량(MB) 자동 비트레이트 역산
3. **고화질 GIF · WebP 움짤**: 2-Pass 팔레트 최적화(`palettegen` + `paletteuse`) 및 애니메이션 WebP

### 영상 편집
4. **영상·오디오 자르기**: 듀얼 타임라인 구간 선택, 초고속 무손실 커팅(`-c copy`) 및 프레임 정밀 커팅
5. **크기 · SNS 비율 · 회전**: 유튜브(16:9), 쇼츠·릴스(9:16), 인스타(1:1), 4:5 피드, 감성 블러 배경/크롭/레터박스, 90°/180°/270° 회전, 좌우/상하 반전, 수동 크롭
6. **배속 · 슬로우 · 역재생**: 0.25x ~ 4.0x 배속(`atempo` 자동 체이닝), 역재생, 부메랑 효과
7. **색감 · 필터 · 워터마크**: 8종 감성 색감 프리셋, 밝기·대비·채도·블러·샤픈·노이즈제거·페이드, **한글 텍스트(Canvas PNG 오버레이)** 및 PNG 로고 워터마크 9분할 배치
8. **영상 · 오디오 합치기**: 자동 규격 통일 안전 병합 및 무손실 고속 병합
9. **자막 합치기 · 추출**: `.srt`/`.vtt` 소프트 자막 트랙 삽입, 내장 자막 추출, 한글 배너 캡션 하드섭

### 오디오 스튜디오
10. **오디오 추출 · 음소거 · BGM**: 영상 음원 추출, 무손실 음소거, 오디오 교체 및 원음+BGM 볼륨 믹싱
11. **오디오 마스터링 스튜디오**: 유튜브 표준 라우드니스 정규화(`loudnorm` -14 LUFS), 음량 dB, Bass/Treble EQ, 페이드, 에코, 배속, 역재생, 채널·샘플레이트

### 추출 · 분석 · 전문가
12. **프레임 추출 & 슬라이드쇼**: 특정 시점 스냅샷, N초 간격 일괄 프레임 추출(ZIP), 여러 이미지+BGM 슬라이드쇼 MP4 제작
13. **미디어 분석 & 메타데이터**: FFmpeg 코덱·스트림·비트레이트 정밀 분석 및 개인정보 메타데이터 삭제/태그 편집
14. **전문가 커스텀 CLI**: GUI 도구에서 생성된 명령어를 바로 편집하거나 자유로운 FFmpeg 명령 실행

## 개발 및 배포

```bash
npm install
npm run test
npm run build
npm run deploy
```
