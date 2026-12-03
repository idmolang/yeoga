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

## 작업 시작 전 확인 (모든 세션의 첫 작업)
1. git fetch 후, 지금 브랜치가 main인지, 컴퓨터 main이 origin/main보다 뒤처졌는지 확인해.
2. 뒤처졌으면 작업하기 전에 git pull로 맞추고 "깃허브에서 N개 받아 옴" 한 줄로 알려 줘. 충돌이 나면 작업하지 말고 멈춰.
3. 브랜치가 main이 아니면 작업하지 말고 알려 줘.
4. TASKS.md의 "진행 중"과 마지막 기록을 읽고 시작해.
5. 작업이 끝나면 어떤 도구(Claude Code/코덱스)가 무엇을 했는지 TASKS.md에 한 줄 남겨.
