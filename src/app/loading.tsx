// 메인 밖의 화면(여행방, 내 정보, 새 여행 등)을 받는 동안의 표시.
// 화면마다 생김새가 달라 모양을 흉내 낸 상자를 그리지 않는다(들어올 때 덜컥 바뀌지 않게).
// 0.3초 안에 내용이 오면 보이지 않고(.loading-delayed), 늦을 때만 작은 문구가 부드럽게 나타난다.

export default function Loading() {
  return (
    <div className="loading-delayed flex min-h-40 items-center justify-center" aria-busy="true">
      <p role="status" className="text-sm leading-[1.6] text-(--f-sub)">불러오는 중이에요…</p>
    </div>
  );
}
