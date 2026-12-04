# MANNA v2

독립적인 모바일 웹 앱. 기존 v1 코드는 저장소의 `manna-web/`에 있다.

## Ubuntu에서 실행

```sh
sudo apt-get update
sudo apt-get install tesseract-ocr tesseract-ocr-kor tesseract-ocr-eng
cd v2
node server.mjs
```

Node.js 22 이상이 필요하다. 기본 주소는 http://127.0.0.1:3000 이다.
`PORT`와 `HOST` 환경 변수로 바꿀 수 있다. 휴대폰에서는 HTTPS로 연결된 주소를 사용한다.

## 메뉴판 스캔

JPEG 또는 PNG 사진을 6 MB까지 받는다. 서버에서 Tesseract로 한국어와 영어를 읽고, 같은 줄 또는 가까운 위치에 있는 원화 가격을 메뉴명과 연결한다. 사진은 디스크에 저장하지 않는다.
내장 음식 사전과 일치하는 항목에는 영어 이름, 설명, 일반적인 맵기를 표시한다. 나머지는 읽은 메뉴명과 가격을 표시한다. 영문 설명은 사전에 등록된 음식에 한정되고 실제 조리법은 식당마다 다르다.
`Text read from the photo`에서 OCR 원문을 확인할 수 있다.

[Figma 메뉴판 결과 화면](https://www.figma.com/design/JnK4Er9vVMh4XrjytkXpnY/Mobile-Apps-%E2%80%93-Prototyping-Kit--Community-?node-id=1237-6976)

## 모바일 앱

기본 주소에서 홈, 카드뉴스, 스캔, 챌린지, 프로필을 이용할 수 있다. 식습관, 최근 스캔 30건, 카드 저장과 감상은 같은 브라우저에 보관한다. 사용자가 직접 공유한 별명과 챌린지 점수는 서버 계정의 ~/.local/share/manna/scores.json 에 저장된다. MANNA_DATA_DIR로 변경할 수 있다. 메뉴판 OCR은 VM에서 실행된다.

음식 사진 분석은 선택적으로 OpenAI 호환 비전 서비스의 chat completions URL을 MANNA_VISION_URL에, 이미지 입력을 지원하는 모델명을 MANNA_VISION_MODEL에 설정한다. 인증이 필요하면 MANNA_VISION_KEY를 서버 환경 변수로 설정한다. 해당 모드에서 사용자가 선택한 음식 사진은 설정한 서버로 전송된다. 연결 전에도 음식 이름과 영어 이름으로 사전을 검색할 수 있다.
