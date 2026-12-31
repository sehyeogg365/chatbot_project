import { useState } from 'react'
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import s from './Preview.module.css'

export function Login() {
  const [join, setJoin] = useState(false)
  const [notice, setNotice] = useState('')
  const demo = method => setNotice(method + ' 체험이 완료됐습니다. 정보는 저장되지 않습니다.')
  return <div className={s.scroll}>
    <section className={s.center}>
      <div className={s.card}>
        <span className={s.tag}>미리보기</span>
        <h1>{join ? '회원가입' : '온누리 로그인'}</h1>
        <p>대화를 이어가고 매주 인기 가맹점 소식을 받아보세요.</p>
        <button className={s.kakao} onClick={() => demo('카카오')}>
          <svg width="19" height="19" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2C-1 2-2 13 5 15L4 19L9 16C22 17 23 2 10 2"/></svg>
          카카오로 계속하기</button>
        <button onClick={() => demo('Google')}><strong>G</strong>Google로 계속하기</button>
        <div className={s.or}>또는 이메일로</div>
        <form onSubmit={e => { e.preventDefault(); demo(join ? '회원가입' : '이메일 로그인') }}>
          <label>이메일<input type="email" readOnly value="demo@example.com"/></label>
          <label>비밀번호<input readOnly value="••••••••" /></label>
          {join && <label><input type="checkbox"/> 주간 인기 가맹점 메일 받기 (선택)</label>}
          <button className={s.primary}>{join ? '가입하기' : '로그인'}</button>
        </form>
        <button className={s.link} onClick={() => { setJoin(!join); setNotice('') }}>
          {join ? '로그인으로 돌아가기' : '처음이신가요? 회원가입'}</button>
        <small role="status">{notice || '예시 계정입니다. 실제 로그인이나 메일 발송은 진행되지 않습니다.'}</small>
      </div>
    </section>
  </div>
}

// 가상 매장, 지역, 업종, 순위 변화, 지역 동종 매장 수, 시도 평균, 일별 검색 수
const shops = [
  ['소담한과', '서울', '한과', 2, 84, 60, [144,172,156,203,187,221,265]],
  ['해운대 바다어묵', '부산', '어묵', -2, 126, 72, [180,165,198,143,154,164,182]],
  ['달빛제과', '대전', '제과', 5, 168, 210, [85,125,142,190,177,210,206]],
  ['골목방앗간', '경기', '떡', 0, 270, 150, [123,142,158,134,146,155,163]],
  ['동문귤집', '제주', '과일', 1, 96, 120, [81,110,94,142,152,178,167]],
  ['다온국수', '대구', '국수', -3, 136, 85, [120,95,103,133,148,126,129]],
  ['한옥다방', '전북', '카페', 3, 350, 500, [78,89,116,104,120,155,142]],
  ['정든정육점', '인천', '정육', -3, 176, 160, [108,114,97,111,88,132,103]],
  ['남도찬방', '광주', '반찬', -1, 90, 75, [76,82,95,88,106,112,121]],
  ['숲길꽃집', '강원', '꽃집', -1, 54, 90, [62,59,81,94,89,98,116]],
].map(([name, region, type, change, count, average, days]) => ({
  name, region, type, change, count, average, days,
  total: days.reduce((sum, n) => sum + n, 0),
})).sort((a, b) => b.total - a.total)

export function Weekly() {
  const [rank, setRank] = useState(0)
  const shop = shops[rank]
  const peak = Math.max(...shop.days)
  return <div className={s.scroll}>
    <section className={s.week}>
      <span className={s.tag}>예시 데이터</span>
      <h1>주간 인기 검색 가맹점</h1>
      <p>2026.12.25 – 12.31 · 전국 사용자 검색 기준 · 전주 대비 순위 변화</p>
      <div className={s.grid}>
        <div className={s.list}>
          <h2>인기 가맹점 TOP 10</h2>
          {shops.map(({name, region, change, total}, i) =>
            <button key={name} aria-pressed={rank === i} onClick={() => {
              setRank(i)
              if (window.matchMedia('(max-width: 960px)').matches) {
                document.getElementById('detail').scrollIntoView()
              }
            }}>
              <b>{i+1}</b><span>{name} <small>{region}</small></span>
              <span>{total.toLocaleString()}회</span>
              <small className={change > 0 ? s.up : s.down}>{change ? (change > 0 ? '▲ ' : '▼ ') + Math.abs(change) : '—'}</small>
            </button>)}
        </div>
        <article id="detail" className={s.detail} aria-live="polite">
          <span className={s.tag}>{rank+1}위 · {shop.region} · {shop.type}</span>
          <h2>{shop.name}</h2>
          <div className={s.metrics}>
            <span>주간 검색<b>{shop.total.toLocaleString()}회</b></span>
            <span>지역 동종 매장<b>{shop.count}곳</b></span>
            <span>업종 포화도<b>{(shop.count/shop.average).toFixed(2)}배</b></span>
          </div>
          <h3>일별 검색 추이</h3>
          <ResponsiveContainer width="100%" height={185}>
            <AreaChart data={shop.days.map((n,i) => ({date: (25+i)+'일', 검색: n}))} margin={{left:16,right:16,top:12}}>
              <CartesianGrid vertical={false} strokeDasharray="4 4"/>
              <XAxis dataKey="date" axisLine={false} tickLine={false} fontSize={12}/>
              <Tooltip/>
              <Area dataKey="검색" unit="회" stroke="#2563eb" strokeWidth={3} fill="#bfdbfe" dot isAnimationActive={false}/>
            </AreaChart>
          </ResponsiveContainer>
          <div className={s.summary}>
            <b>✦ AI 요약 예시</b>
            <p>12월 {25+shop.days.indexOf(peak)}일에 {peak}회로 가장 많이 검색됐어요.
              {' '}{shop.region}의 {shop.type} 가맹점은 전국 시·도 평균 {shop.average}곳보다 {Math.abs(shop.count-shop.average)}곳 {shop.count > shop.average ? '많아요.' : '적어요.'}</p>
          </div>
          <small>포화도는 지역 동종 매장 수를 시·도 평균으로 나눈 값입니다. 검색량은 실제 방문이나 매출과 다를 수 있습니다.</small>
        </article>
      </div>
    </section>
  </div>
}
