# HarvestLink Legal

농업 인력 매칭 플랫폼 HarvestLink의 약관·정책 공식 공개 페이지.

**Live**:
- 메인: https://able821029-oss.github.io/harvestlink-legal/
- 개인정보 처리방침: https://able821029-oss.github.io/harvestlink-legal/privacy.html
- 이용약관: https://able821029-oss.github.io/harvestlink-legal/terms.html

## 용도

Google Play Console / Apple App Store 등록 시 **공개 URL** 필수 입력란에 위 주소를 그대로 등록.

## 빌드

```bash
node build.js
```

`privacy.md` / `terms.md` (HarvestLink 앱 본문과 동일) → 정적 HTML 변환.

## 동기화

본문은 `harvestlink-app/assets/legal/` 의 마크다운과 동일해야 함. 변경 시:

```bash
cp ../harvestlink-app/assets/legal/privacy.md .
cp ../harvestlink-app/assets/legal/terms.md .
node build.js
git add -A && git commit -m "sync legal" && git push
```
