<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 토큰 절약 규칙 (모든 작업에 적용)
1. 화면 캡처, 브라우저 스크린샷, Figma 스크린샷으로 확인하지 마. 화면 확인은 개발자가 직접 한다. 개발자가 요청할 때만 캡처해.
2. lint와 build는 작업 묶음이 끝날 때 한 번만 돌려. 성공하면 "lint·build 통과" 한 줄만, 실패하면 오류 부분만 보고해.
3. 파일 전체를 읽지 말고, 검색해서 필요한 부분만 읽어.
4. git diff 전체를 출력하지 말고 git diff --stat으로만 확인해.
5. 보고는 5줄 이내: 바꾼 것, 개발자가 확인할 위치, 문제나 남은 것. 표·코드 전문·긴 설명은 개발자가 요청할 때만.
6. TASKS.md 갱신은 바뀐 항목만 한두 줄로.
7. 이전 지시와 이 규칙이 부딪히면 이 규칙을 따라.
8. 새 브랜치를 만들지 말고 main에서 작업한다. 커밋만 하고, 푸시는 개발자가 '올려'라고 할 때만 한다.
