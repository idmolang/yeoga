// 로그인 후 화면(여행방, 내 정보, 새 여행, 처음 설정)을 받는 동안의 표시. 각 화면의 loading.tsx 가 쓴다.
// 앱 최상위에는 loading.tsx 를 두지 않는다: 로그인 전 화면(랜딩 → 로그인)으로 갈 때 중간 화면이 끼지 않고 앞 화면이 그대로 있다가 바뀌게.
// 화면마다 생김새가 달라 모양을 흉내 낸 상자를 그리지 않는다. 0.3초 안에 내용이 오면 보이지 않고(.loading-delayed), 늦을 때만 작은 문구가 나타난다.

export default function PageLoading() {
  return (
    <div className="desk loading-delayed flex min-h-40 items-center justify-center bg-transparent" aria-busy="true">
      <p role="status" className="text-sm leading-[1.6] text-(--f-sub)">불러오는 중이에요…</p>
    </div>
  );
}
