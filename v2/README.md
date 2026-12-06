# MANNA v2

독립적인 모바일 웹 앱. 기존 v1 코드는 저장소의 `manna-web/`에 있다.

## Ubuntu에서 실행

```sh
sudo apt-get update
sudo apt-get install imagemagick poppler-utils tesseract-ocr tesseract-ocr-kor tesseract-ocr-eng
cd v2
node server.mjs
```

Node.js 22 이상이 필요하다. 기본 주소는 http://127.0.0.1:3000 이다.
`PORT`와 `HOST` 환경 변수로 바꿀 수 있다. 휴대폰에서는 HTTPS로 연결된 주소를 사용한다.

## 메뉴판 스캔

JPG, PNG, WebP, GIF, BMP, TIFF, HEIC/HEIF, AVIF 이미지와 PDF를 15 MB까지 받는다. 서버에서 첫 프레임 또는 첫 페이지를 최대 2400픽셀 JPEG로 변환한다. HEIC·AVIF는 설치된 ImageMagick의 코덱 지원이 필요하다.

메뉴판과 음식 사진은 같은 비전 API 설정을 사용한다. Gemini는 서버 환경 변수 `GEMINI_API_KEY`로 연결하고 모델은 `gemini-3.8-flash`를 사용한다. Ubuntu 서비스에서는 저장소 루트에서 `bash v2/connect-gemini.sh`를 실행해 키를 등록한다. Groq 무료 키를 추가하려면 VM에서 `bash v2/connect-groq.sh`를 실행한다. `GROQ_API_KEY`가 있으면 메뉴판·음식 사진은 Groq의 `qwen/qwen3.8-27b`로 처리하고, 맛 분석과 카드뉴스는 기존 텍스트 API 설정을 사용한다. Groq 키가 없으면 이전 이미지 설정을 사용한다. OpenAI는 서버 환경 변수 `OPENAI_API_KEY`로 연결한다. OpenAI 기본 모델은 `gpt-4o-mini`이며 `MANNA_VISION_MODEL`로 바꿀 수 있다. 다른 호환 API는 아래의 URL·모델·키 설정을 사용한다. 메뉴판은 메뉴명·영문명·분류·표시 가격을 추출하며 불확실한 가격은 비워 둔다. API 설정이 없으면 메뉴판은 서버의 Tesseract OCR으로 읽는다.

[Figma 메뉴판 결과 화면](https://www.figma.com/design/JnK4Er9vVMh4XrjytkXpnY/Mobile-Apps-%E2%80%93-Prototyping-Kit--Community-?node-id=1237-6976)

## 모바일 앱

기본 주소에서 홈, 카드뉴스, 스캔, 챌린지, 프로필을 이용할 수 있다. 식습관, 최근 스캔 30건, 카드 저장과 감상은 같은 브라우저에 보관한다. 사용자가 직접 공유한 별명과 챌린지 점수는 서버 계정의 ~/.local/share/manna/scores.json 에 저장된다. MANNA_DATA_DIR로 변경할 수 있다.

음식 사진 분석은 선택적으로 OpenAI 호환 비전 서비스의 chat completions URL을 MANNA_VISION_URL에, 이미지 입력을 지원하는 모델명을 MANNA_VISION_MODEL에 설정한다. 인증이 필요하면 MANNA_VISION_KEY를 서버 환경 변수로 설정한다. 해당 모드에서 사용자가 선택한 음식 사진은 설정한 서버로 전송된다. 연결 전에도 음식 이름과 영어 이름으로 사전을 검색할 수 있다.
