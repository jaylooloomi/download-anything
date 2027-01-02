# Download Anything

<p align="center">
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="license: MIT"></a>
  <a href="../CHANGELOG.md"><img src="https://img.shields.io/badge/version-2.16.0-informational" alt="version: 2.16.0"></a>
  <img src="https://img.shields.io/badge/platform-Chrome%20137%2B%20desktop-lightgrey" alt="platform: Chrome 137+ desktop">
  <img src="https://img.shields.io/badge/JavaScript-Manifest%20V3-F7DF1E" alt="JavaScript: Manifest V3">
  <a href="../README.md"><img src="https://img.shields.io/badge/lang-English-green" alt="lang: English"></a>
  <a href="README.zh-TW.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-green" alt="lang: 繁體中文"></a>
  <a href="README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-green" alt="lang: 日本語"></a>
</p>

<img src="images/hero.webp" width="100%" alt="검은 고양이가 지켜보는 가운데 사진, 동영상, 음악이 브라우저 창에서 폴더로 날아갑니다">

## 보이면, 저장할 수 있습니다.

간직하고 싶은 이미지, 동영상, 음악을 찾았다면 **오른쪽 클릭하고 "다운로드"를 선택하세요.** 원본 링크를 찾거나 다른 사이트에 주소를 붙여 넣을 필요가 없습니다.

**[ZIP 다운로드](https://github.com/jaylooloomi/download-anything/archive/refs/heads/main.zip)** · [설치](#설치) · [오른쪽 클릭으로 저장](#오른쪽-클릭으로-저장) · [모든 탭의 동영상](#모든-탭의-동영상) · [YouTube 화질](#youtube-화질) · [다운로드 센터](#다운로드-센터) · [고양이](#고양이)

[![검은 고양이가 Download Anything 사용법을 안내하는 애니메이션. 오른쪽 클릭, 모든 탭, 화질 선택, 다운로드 센터](demo/tour-en.gif)](demo/tour-en.mp4)

애니메이션을 클릭하면 [46초 고화질 버전](demo/tour-en.mp4)(영어)을 볼 수 있습니다.

## 주요 특징

- **오른쪽 클릭으로 저장.** 일반 웹페이지의 이미지, 동영상, 음악을 저장합니다.
- **모든 탭을 한 패널에.** 어느 탭에서 무엇이 재생 중인지 보고, 여러 개를 한 번에 저장할 수 있습니다.
- **화질은 직접 선택.** 영상과 음성을 Chrome 안에서 MP4 하나로 합칩니다.
- **자동 분류.** 저장한 파일이 동영상, 이미지, 음악, 기타로 나뉘어 긴 목록을 뒤질 필요가 없습니다.
- **파일 벽에서 한눈에.** "파일"로 바꾸면 저장한 것이 미리보기로 화면을 가득 채웁니다. 필요한 자료가 바로 눈에 들어옵니다.
- **추가 설치 없음.** 도우미 앱도, Python도, FFmpeg도 필요 없고 변환 사이트에 올리지도 않습니다.

[![이미지 8장과 동영상 4개를 한꺼번에 저장하고 파일 벽에서 한눈에 보는 애니메이션](demo/batch-en.gif)](demo/batch-en.mp4)

페이지의 모든 이미지와 모든 탭의 동영상을 한 번에 저장하고, 파일 벽에서 함께 봅니다. 사진: NASA (애니메이션은 영어).

PC용 Chrome 137 이상에서 작동합니다. 다운로드를 제한하는 사이트도 있습니다. 사용할 권리가 있는 콘텐츠만 저장하세요.

## 설치

1. [ZIP 파일](https://github.com/jaylooloomi/download-anything/archive/refs/heads/main.zip)을 **내려받아 압축을 풀고**, `download-anything-main` 폴더를 계속 둘 수 있는 곳으로 옮깁니다.
2. **확장 프로그램 페이지를 엽니다.** 주소창에 `chrome://extensions/`를 입력하고 Enter를 누릅니다.
3. **Download Anything을 불러옵니다.** 오른쪽 위의 "개발자 모드"를 켜고 "압축해제된 확장 프로그램을 로드합니다"를 누른 뒤 `manifest.json`이 있는 폴더를 선택합니다.
4. **카드를 확인합니다.** Download Anything이 보이고 스위치가 켜져 있으면 끝입니다.

   ![Download Anything이 켜진 Chrome 확장 프로그램 페이지](images/chrome-install.png)

5. **고정하고 새로고침합니다.** 도구 모음의 퍼즐 아이콘에서 Download Anything을 고정한 다음, 열려 있던 페이지를 새로고침합니다.

> **manifest.json이 보이지 않나요?** 먼저 압축을 풀고 한 단계 더 안쪽 폴더를 열어 보세요. Chrome이 이 폴더에서 불러오므로 설치 후에도 그대로 두세요.

<details>
<summary>업데이트하려면?</summary>

새 파일을 불러온 폴더에 덮어쓰고 `chrome://extensions/`에서 Download Anything 카드의 둥근 화살표를 누른 다음 페이지를 새로고침합니다. 새 폴더를 불러온다면 이전 버전을 먼저 끄세요.

</details>

## 오른쪽 클릭으로 저장

이미지를 오른쪽 클릭하고 **"다운로드(.jpg)"** 를 선택합니다. 동영상과 오디오도 같습니다. 형식을 알 수 있으면 버튼에 확장자가 표시됩니다.

![NASA 사진을 오른쪽 클릭하면 Download Anything 버튼이 나타남](images/right-click.png)

- **버튼이 나오지 않나요?** `Alt + Shift + S`를 누르거나 패널의 "선택 도구"를 누르세요. 대상에 마우스를 올리고 초록색 테두리가 보이면 클릭합니다.
- **Chrome 기본 메뉴를 쓰려면?** Shift를 누른 채 오른쪽 클릭하세요. Esc를 누르면 Download Anything 메뉴가 닫힙니다.

## 모든 탭의 동영상

도구 모음의 **Download Anything**을 누르고 미리보기와 제목으로 동영상을 찾은 다음 오른쪽 버튼으로 저장합니다. 미리보기를 누르면 해당 탭으로 이동합니다.

![동영상과 재생 버튼, 저장 버튼이 표시된 Download Anything 패널](images/popup.png)

15초 이하의 동영상은 광고나 예고편인 경우가 많아 "**광고일 수 있음**"에 접혀 있습니다. 동영상이 보이지 않으면 몇 초 재생한 뒤 패널을 다시 여세요. 절전 중인 탭, 제한된 페이지, 일부 삽입 플레이어는 표시되지 않을 수 있습니다.

### 여러 개를 한 번에

1. 오른쪽 아래의 "**선택**"을 누르고 동영상을 체크하거나 "**모두 선택**"을 누릅니다.
2. YouTube나 스트리밍 동영상이 있으면 "**최대 화질**"을 정하고 "**다운로드**"를 누릅니다.
3. 작업하는 동안 다운로드 센터를 열어 두세요. 끝나지 않은 항목은 다시 시도할 수 있습니다.

한 번 받을 때마다 "다운로드" 안의 새 폴더에 저장됩니다. 다른 확장 프로그램이 저장 위치를 관리하면 "다운로드"에 바로 저장되고 Download Anything이 알려 줍니다.

### 음악

곡을 재생한 뒤 패널을 열어 저장합니다. 스트리밍 음악은 M4A로, 원래 MP3인 파일은 MP3 그대로 저장됩니다. 암호화되거나 DRM으로 보호된 음악은 지원하지 않습니다.

## YouTube 화질

1. 동영상이나 Shorts를 열고 패널 또는 오른쪽 클릭으로 저장합니다.
2. 제목을 확인하고 화질을 고른 다음 "**MP4 다운로드**"를 누릅니다.

   ![1080p를 선택한 화면. 오른쪽에 예상 크기가 표시됨](images/b-quality.png)

3. "MP4 저장됨"이 나올 때까지 그 탭을 열어 두세요. 다른 탭은 사용해도 됩니다.

<details>
<summary>제한과 세부 정보</summary>

- 1080p까지는 H.264를 우선하고 더 높은 화질은 AV1을 씁니다. Chrome이나 VLC에서 재생할 수 있습니다. 다시 인코딩하지 않습니다.
- 저장하는 동안 파일 크기의 약 두 배만큼 디스크 공간이 필요합니다.
- 첫 조회가 실패하면 내장된 yt-dlp로 다시 조회하며 약 10초가 걸립니다.
- 로그인 필요, 연령 제한, 아동용, 실시간, 암호화된 동영상은 저장하지 못할 수 있습니다.

</details>

## 다운로드 센터

패널에서 "**다운로드 센터**"를 열면 진행 상황을 보고 일시중지, 다시 시작, 취소할 수 있습니다. 연결이 끊겨도 서버가 지원하면 "**다시 시작**"으로 이어서 받습니다.

![미리보기, 이름, 크기, 형식, 출처가 표시된 다운로드 센터](images/center-2.9.0.png)

### 파일 빨리 찾기

- **유형별 분류.** 왼쪽 메뉴에서 전체, 동영상, 이미지, 음악, 기타를 고릅니다.
- **파일 벽.** 오른쪽 위의 "**파일**"을 누르면 미리보기가 화면을 채웁니다. 슬라이더로 작게 만들면 한 번에 더 많이 보입니다.
- **검색.** 위쪽에 파일 이름의 일부를 입력합니다.

![미리보기가 화면을 채운 파일 보기](images/wall.png)

### 파일 작업

파일마다 열기, 폴더 열기, 원본 페이지 열기, 삭제 버튼이 있습니다. **삭제하면 되돌릴 수 없습니다.** 휴지통을 거치지 않고 PC에서 바로 지워집니다. "**모두 삭제**"는 현재 필터와 검색 결과에 있는 파일을 모두 삭제합니다.

목록에는 Chrome의 최근 다운로드 200개 중 Download Anything으로 저장한 파일이 나옵니다. 옮기거나 삭제한 파일은 표시되지 않습니다.

## 고양이

작은 검은 고양이가 웹 서핑을 함께합니다. 다운로드 센터에 살면서 웹페이지 아래쪽도 산책합니다.

![걷고, 밧줄을 타고, 생선을 먹고, 조는 고양이](images/cat.png)

- **마음대로 지냅니다.** 걷고, 앉고, 졸고, 화면 양쪽의 밧줄을 타고 올라갔다가 미끄러져 내려옵니다.
- **생선을 줄 수 있습니다.** 고양이를 클릭하면 생선이 떨어지고, 걸어가서 먹습니다.
- **방해하지 않습니다.** 스크린샷과 녹화 중에는 숨습니다. 시스템에서 동작 줄이기를 켜면 가만히 앉아 있습니다.

다운로드 센터 왼쪽 아래에 스위치가 두 개 있습니다.

| 아이콘 | 스위치 | 기능 |
|---|---|---|
| 발바닥 | 펫 | 고양이를 표시하거나 숨김 |
| 지구본 | 모든 페이지에 펫 | 끄면 다운로드 센터에만 나타남 |

## 그 밖의 도구

`Alt + Shift + S`를 누르거나 패널의 "**선택 도구**"를 누릅니다.

| 하고 싶은 일 | 방법 |
|---|---|
| 페이지의 이미지를 모두 저장 | "**이미지 일괄 저장**" 누르기 |
| 스트리밍 동영상 저장 | 재생한 뒤 오른쪽 클릭, **"다운로드(.mp4)"**  선택, 화질 고르기 |
| 화면 일부 캡처 | 영역을 드래그하고 **"다운로드(.png)"**  누르기 |
| 앞으로 나올 장면 녹화 | "**녹화**"를 누르고 영역을 고른 뒤 **현재 탭** 공유. Esc로 WebM 저장 |

<details>
<summary>스트리밍, Blob, 녹화의 제한</summary>

- **예고편.** 동영상 사이트의 미리보기는 몇 초짜리 영상일 수 있습니다. 먼저 동영상 페이지로 들어가세요.
- **스트리밍(HLS).** 암호화되지 않은 동영상은 다시 인코딩하지 않고 MP4로 저장하며 총 1 GiB까지입니다. 실시간, 암호화, DRM 스트림은 지원하지 않습니다. 일부 형식은 TS로 남으며 VLC에서 재생됩니다.
- **Blob.** 큰 파일은 준비에 몇 초가 걸리므로 페이지를 열어 두세요. 광고 중에는 더 긴 본편을 찾습니다.
- **녹화.** 시작한 뒤의 내용만 탭 전체의 소리와 함께 담깁니다. 탭이 보이게 두세요. 짧은 영상에 알맞습니다.

</details>

## 지원 사이트

| 사이트 | 상태 | 설명 |
|---|---|---|
| YouTube | ✅ | 화질 선택 가능 |
| X | ✅ | 화질 선택 가능 |
| Facebook, Instagram | ✅ | 공개 동영상, 테스트에서는 720p |
| Threads, TikTok | ✅ | 공개 동영상 |
| Twitch 클립 | ✅ | MP4로 저장 |
| XVideos, XNXX, xHamster | ✅ | 화질 선택 가능 |
| Pornhub | ✅ | 플레이어의 현재 화질로 저장 |
| Vimeo | 🟡 | 암호화되지 않은 동영상만 |
| 니코니코 | 🔴 | 테스트한 동영상이 암호화되어 있었음 |

테스트한 동영상의 결과이며 사이트가 바뀌면 달라질 수 있습니다. [사이트 호환성 보고서](site-compatibility.md)와 최신 [테스트 보고서](verification-2.14.0.md)(중국어)를 참고하세요.

## 언어

English, 繁體中文, 简体中文, 日本語, 한국어를 지원합니다. Chrome의 언어를 따르며 그 밖의 언어에서는 영어로 표시됩니다.

## 개인정보

모든 처리는 내 PC에서 이루어집니다. Download Anything에는 서버가 없고 아무것도 업로드하지 않습니다.

<details>
<summary>권한의 용도</summary>

- **사이트 접근**: 다운로드 메뉴 표시와 미디어 찾기. 탭은 패널이 열려 있을 때만 확인합니다.
- **다운로드**: 파일 저장, 일시중지, 다시 시작, 열기, 삭제.
- **Offscreen**: 웹페이지 안에만 있는 파일 저장.
- **네트워크 규칙**: Download Anything이 보내는 요청만 조정합니다. 예를 들어 스트림이 속한 사이트를 알려 줍니다.
- **저장 공간**: 최대 200개의 작은 미리보기, 출처 사이트, 페이지 주소를 PC에 보관합니다. 시크릿 창의 페이지 주소는 남기지 않습니다.

</details>

## AI 에이전트에서 사용

PC에서 실행되는 에이전트도 같은 다운로드 기능을 쓸 수 있습니다. Claude Code에서는 다음 두 줄로 설치한 뒤, 저장하고 싶은 것을 말로 요청하면 됩니다.

```
/plugin marketplace add jaylooloomi/download-anything
/plugin install download-anything@download-anything
```

다른 에이전트에는 [SKILL.md](../skills/download-anything/SKILL.md)를 읽게 하세요. 명령을 직접 실행할 수도 있습니다.

```
node skills/download-anything/scripts/download-anything.mjs list "https://www.nasa.gov/"
node skills/download-anything/scripts/download-anything.mjs save "https://www.nasa.gov/" --quality 1080
node skills/download-anything/scripts/download-anything.mjs images "https://www.nasa.gov/"
```

`list`는 페이지의 동영상, 음악, 이미지를 보여 주고, `save`는 하나를 저장한 뒤 위치를 알려 주며, `images`는 페이지의 모든 이미지를 새 폴더에 저장합니다. 세 명령 모두 주소를 여러 개 받을 수 있습니다. Node.js 20 이상이 필요하며 로그인하지 않은 별도의 Chrome을 엽니다. X 같은 일부 사이트에서는 `--show`도 필요합니다.

## 개발자 정보

| 위치 | 내용 |
|---|---|
| `manifest.json`, `_locales/` | 설정과 다섯 가지 언어 |
| `src/background/` | 서비스 워커와 Blob 저장 |
| `src/content/` | 오른쪽 클릭 메뉴, 선택 도구, 고양이 |
| `src/popup/`, `src/center/`, `src/youtube/` | 패널, 다운로드 센터, YouTube 페이지 |
| `src/shared/` | 공용 코드와 스타일 |
| `skills/download-anything/` | AI 에이전트용 스킬과 명령 |
| `tests/`, `tools/`, `docs/` | 테스트, 빌드와 애니메이션 스크립트, 문서 |

폴더를 그대로 불러올 수 있습니다. 고정된 버전의 패키지로 ZIP을 만들려면 Python 3.11 이상과 Node.js 20 이상에서 `python tools/build.py`를 실행하세요. 테스트는 `node tests/<이름>.cjs`와 `python tests/offline.py`이며 FFmpeg가 필요하고, 후자는 Playwright도 필요합니다. 서드파티 라이선스는 [NOTICE.md](../NOTICE.md), 변경 내역은 [CHANGELOG.md](../CHANGELOG.md)(중국어)에 있습니다.

## 라이선스

Download Anything 자체 코드는 [MIT 라이선스](../LICENSE)입니다. 작성자 이름과 이 프로젝트 링크만 남기면 자유롭게 사용, 수정, 상업적으로 이용할 수 있습니다.

MIT는 Download Anything 자체 코드에만 적용됩니다. 함께 들어 있는 yt-dlp, Mediabunny, Pyodide와 CPython, 글꼴, NASA 이미지는 각자의 라이선스와 조건을 따릅니다. [NOTICE.md](../NOTICE.md)와 [licenses](../licenses)를 참고하세요.
