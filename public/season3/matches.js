(() => {
  // Demo data. A live match marks the start of MD4 in the static preview.
  const rounds = [
    ['match04','match13','match25'],['match05','match14','match23'],
    ['match02','match15','match34'],['match01','match24','pre35'],['pre03','pre12','pre45']
  ]
  const teams = ['Red-Flame-Dragons','Blue-Raptors','Green-Vipers','Pink-Panthers','White-Hawks','Black-Mambas']
  const panama = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Panama',year:'numeric',month:'2-digit',day:'2-digit'})
  const list = document.querySelector('.screen.matches .pad')
  const cards = [...list.querySelectorAll('.matchCard')]
  const key = el => el.dataset.matchId || el.querySelector('.middle').htmlFor
  const day = id => rounds.findIndex(r => r.includes(id))+1
  const liveCard=cards.find(el=>el.classList.contains('livecard') || el.querySelector('.middle .live'))
  const nextRound=rounds.findIndex(ids=>ids.some(id=>id.startsWith('pre')))+1
  const current=liveCard ? day(key(liveCard)) : nextRound || rounds.length
  const nav = document.createElement('div')
  nav.className='md-select'
  let selectedDay
  function select(n){
    selectedDay=n
    for (const card of cards) card.hidden=day(key(card))!==n
    Array.from(nav.children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i+1===n)))
  }
  rounds.forEach((_,i)=>{
    const button=document.createElement('button')
    button.textContent='MD '+(i+1)
    button.onclick=()=>{
      select(i+1)
      entry.round=i+1
      history.replaceState(entry,'',address(entry.id))
    }
    nav.append(button)
  })
  list.replaceChildren(nav,...cards)
  select(current)
  // Build the standings from the same fixtures as Matches, excluding live scores.
  const table=document.querySelector('.standings .pad')
  const rows=[...table.querySelectorAll('.leagueRow:not(.tablehead)')].map(row=>({
    row,panel:row.nextElementSibling,id:Number(row.querySelector('.mini').htmlFor.slice(4)),
    played:0,wins:0,diff:0,
  }))
  const byId=new Map(rows.map(r=>[r.id,r]))
  for(const card of cards){
    if(card===liveCard || !card.querySelector('.middle small')?.textContent.trim().match(/^final$/i))continue
    const [a,b]=[...card.querySelectorAll('.side')].map(el=>byId.get(Number(el.htmlFor.slice(4))))
    const [x,y]=card.querySelector('strong').textContent.match(/\d+/g).map(Number)
    for(const [team,pf,pa] of [[a,x,y],[b,y,x]]){
      team.played++
      team.diff+=pf-pa
      if(pf>pa)team.wins++
    }
  }
  rows.sort((a,b)=>b.wins-a.wins || b.diff-a.diff)
  const sameRecord=(a,b)=>a && b && a.wins===b.wins && a.diff===b.diff
  const cutTied=sameRecord(rows[3],rows[4])
  let rank=0
  const heading=table.querySelector('.tablehead')
  let anchor=heading
  rows.forEach(({row,panel,played,wins,diff},i)=>{
    anchor.after(row,panel)
    anchor=panel
    if(!sameRecord(rows[i-1],rows[i]))rank=i+1
    row.firstElementChild.textContent=rank
    row.classList.toggle('in-zone',i<4 && !(cutTied && sameRecord(rows[i],rows[3])))
    row.querySelectorAll('b').forEach((el,j)=>el.textContent=[played,wins,played-wins,diff>0?'+'+diff:diff][j])
  })
  // Reuse the live fixture before match-card handlers are bound.
  const footer=table.querySelector('footer')
  table.querySelectorAll('h2,.matchCard').forEach(el=>el.remove())
  if(liveCard){
    const title=document.createElement('h2')
    title.textContent='Live now'
    const copy=liveCard.cloneNode(true)
    copy.hidden=false
    footer.before(title,copy)
  }
  const zone=document.createElement('div')
  zone.className='playoff-zone'
  zone.innerHTML='<div><strong>Playoff picture</strong><small>Current top 4</small></div>'
  if(cutTied)zone.querySelector('small').textContent='Fourth place is tied'
  for(const team of rows.slice(0,4).filter(t=>!cutTied || !sameRecord(t,rows[3]))){
    const logo=team.row.querySelector('.icon').cloneNode(true)
    logo.title=team.row.querySelector('.mini').textContent
    const link=document.createElement('label')
    link.htmlFor=team.row.querySelector('.mini').htmlFor
    link.setAttribute('aria-label',logo.title)
    link.setAttribute('role','button')
    link.tabIndex=0
    link.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();link.click()}}
    link.append(logo)
    zone.append(link)
  }
  heading.before(zone)
  const rules=document.createElement('div')
  rules.className='ranking-rules'
  rules.innerHTML='<strong>Ranking & tie-breaks</strong><p>Teams are ranked by wins, then by point difference (+/−) across all completed matches.</p><p>Point difference = points scored − points conceded. Teams still tied share the same rank for now.</p><p>The top four advance to the semifinals. 1st vs 4th and 2nd vs 3rd.</p>'
  footer.before(rules)
  const finals=[]
  document.querySelectorAll('.screen .matchCard').forEach(card=>{
    const mid=card.querySelector('.middle')
    const id=mid.htmlFor || [...card.closest('.screen').classList].find(v=>day(v))
    if(!day(id))return
    const sides=[...card.querySelectorAll('.side')]
    const teamIndices=new Map(sides.map(side=>[side,Number(side.htmlFor.slice(4))]))
    // A fixture in a list has a single destination. Keep team links in match details.
    if(mid.htmlFor){
      card.dataset.matchId=id
      card.tabIndex=0
      card.setAttribute('role','button')
      card.style.cursor='pointer'
      card.onclick=()=>document.getElementById(id).click()
      card.onkeydown=e=>{
        if(e.key==='Enter'||e.key===' '){
          e.preventDefault()
          card.click()
        }
      }
      for(const part of [...sides,mid]){
        part.removeAttribute('for')
        part.removeAttribute('role')
        part.removeAttribute('tabindex')
        part.onkeydown=null
      }
    }
    const pending=id.startsWith('pre')
    const live=card.classList.contains('livecard')||!!mid.querySelector('.live')
    card.style.removeProperty('background')
    card.classList.add('fixture')
    const art=(side,state)=>{
      const i=teamIndices.get(side)
      const url='url("./assets/matches/'+teams[i]+'/'+state+'.webp")'
      side.style.setProperty(state==='preview'?'--texture':'--animal',url)
      side.style.setProperty('--shade',i<2?'radial-gradient(circle at 40% 46%,#06070afd 15%,transparent 56%)':'linear-gradient(transparent,transparent)')
    }
    const secondary=!card.closest('.dashboard,.matches,.faceoff')
    if(secondary && !live){
      card.classList.add('secondary')
      mid.querySelector('small:last-child')?.remove()
    }else if(pending){
      card.classList.add('pending')
      sides.forEach(s=>art(s,'preview'))
      const slot=rounds[day(id)-1].indexOf(id)
      mid.innerHTML='<small>Preview'+(mid.htmlFor || card.dataset.matchId?' ›':'')+'</small><strong>'+['3:00 PM','3:30 PM','4:00 PM'][slot]+'</strong>'
    }else if(live){
      card.classList.add('battle')
      sides.forEach(s=>art(s,'live'))
      mid.lastElementChild.textContent='Set 1'
    }else{
      mid.querySelector('small:last-child')?.remove()
      const [a,b]=mid.querySelector('strong').textContent.match(/\d+/g).map(Number)
      finals.push(()=>{
        // Optional YYYY-MM-DD next matchday from the tournament schedule.
        const next=card.dataset.nextMatchday
        const show=next ? panama.format(new Date())<next : day(id)>=current
        card.classList.toggle('battle',show)
        if(show) sides.forEach((s,i)=>art(s,(i===0)===(a>b)?'win':'loss'))
      })
    }
  })
  // The disclosure belongs to the row above it, independent of sort order.
  document.querySelectorAll('.standings .expand,.teamstats .expand').forEach(panel=>{
    const row=panel.previousElementSibling
    const team=row.querySelector('.mini')
    if(!team)return
    const summary=panel.querySelector('summary')
    summary.setAttribute('aria-label',team.textContent+' · Team leaders')
    summary.textContent=''
    const group=document.createElement('div')
    group.className='leader-map theme'+team.htmlFor.slice(4)
    const badge=team.querySelector('.icon').cloneNode(true)
    const crest=document.createElement('div')
    crest.className='leader-crest'
    const logoClass=[...badge.classList].find(c=>c.startsWith('logo'))
    const title=document.querySelector('.crest:has(.'+logoClass+') .star')
    if(title) crest.append(title.cloneNode(true))
    crest.append(badge)
    group.append(crest)
    const categories=new Map()
    for(const label of panel.querySelectorAll('.leader')){
      const metric=label.querySelector('small')
      const value=label.querySelector('b')
      const key=metric.textContent
      let cell=categories.get(key)
      if(!cell){
        cell=document.createElement('section')
        cell.className='leader'
        categories.set(key,cell)
        cell.append(value,metric)
        group.append(cell)
      }
      label.className='leader-name'
      label.replaceChildren(label.querySelector('span'))
      cell.append(label)
    }
    panel.append(group)
    panel.classList.add('leader-panel')
  })

  // Group related blocks once. CSS takes care of rotation and Split View
  // without duplicating controls or resetting open disclosures.
  function groupFrom(start, end, name) {
    if (!start || start === end) return
    const group = document.createElement('div')
    group.className = name
    start.before(group)
    while (group.nextElementSibling && group.nextElementSibling !== end) {
      group.append(group.nextElementSibling)
    }
  }
  for (const content of document.querySelectorAll('.clubpage .panel0 .content')) {
    const totals = content.querySelectorAll(':scope > .grid')[1]?.previousElementSibling
    if (!totals) continue
    groupFrom(content.firstElementChild, totals, 'team-results')
    groupFrom(totals, content.querySelector('footer'), 'team-numbers')
  }
  for (const pad of document.querySelectorAll('.matchView .pad:has(> .faceoff .pending)')) {
    const [watch, form] = pad.querySelectorAll(':scope > h2')
    const [left, right] = pad.querySelectorAll(':scope > h3')
    if (!watch || !form || !left || !right) continue
    pad.classList.add('preview-layout')
    groupFrom(pad.querySelector('.faceoff').nextElementSibling, watch, 'briefing')
    groupFrom(watch, form, 'watch-list')
    groupFrom(left, right, 'recent')
    groupFrom(right, null, 'recent')
  }
  for (const recap of document.querySelectorAll('.duel .recap')) {
    const [stats, leaders] = recap.querySelectorAll(':scope > h2')
    if (stats && leaders) groupFrom(stats, leaders, 'comparison-stats')
  }
  for (const overview of document.querySelectorAll('.livewrap .overview')) {
    const leaders = overview.querySelectorAll(':scope > h2')[1]
    if (!leaders) continue
    groupFrom(overview.firstElementChild, leaders, 'live-stats')
    groupFrom(leaders, null, 'live-leaders')
  }
  for (const box of document.querySelectorAll('.livewrap .box')) {
    const [a,b] = box.querySelectorAll(':scope > h2')
    if (!a || !b) continue
    groupFrom(a, b, 'team-box')
    groupFrom(b, box.querySelector('p'), 'team-box')
  }
  const refresh=()=>finals.forEach(fn=>fn())
  refresh()
  // Each actual screen gets a browser entry. A filter belongs to its screen.
  const app=document.getElementById('app')
  const back=document.getElementById('back')
  const find=document.getElementById('find')
  const active=()=>app.querySelector('input[name=view]:checked').id
  const scroller=()=>{
    const screen=[...app.querySelectorAll('.screen')].find(el=>el.clientHeight)
    return screen?.querySelector(':scope > .profile-scroll') || screen
  }
  const section=id=>id.startsWith('dir-')?'directory':id.replace(/^(person-c\d+p\d+).*/, '$1')
  const address=id=>{
    const url=new URL(location.href)
    url.hash=''
    url.searchParams.delete('match')
    url.searchParams.delete('view')
    url.searchParams.delete('md')
    if(id==='matches' && entry.round)url.searchParams.set('md',entry.round)
    if(id!=='dash')url.searchParams.set(day(id)?'match':'view',id)
    return url
  }
  const valid=id=>id && document.getElementById(id)?.name==='view'
  const params=new URLSearchParams(location.search)
  const requested=params.get('match')||params.get('view')
  let entry=history.state?.journey && valid(history.state.id)?history.state:
    {journey:true,id:valid(requested)?requested:active(),depth:0,y:0}
  function save(){
    if(!history.state?.journey)return
    entry={...entry,y:scroller()?.scrollTop||0,query:find.value,
      round:selectedDay}
    history.replaceState(entry,'')
  }
  function show(){
    back.hidden=!entry.depth && entry.id==='dash'
    const el=scroller()
    if(!el)return
    el.scrollTop=entry.y
    const rail=[...el.querySelectorAll('.season-strip')].find(r=>r.clientWidth)
    if(rail){
      const label=rail.querySelector('.active')
      rail.scrollLeft=label===rail.lastElementChild?rail.scrollWidth:0
      fade(rail)
    }
  }
  function restore(){
    document.getElementById(entry.id).checked=true
    if(find.value!==(entry.query||'')){
      find.value=entry.query||''
      find.dispatchEvent(new Event('input'))
    }
    if(entry.round)select(Number(entry.round))
    show()
  }
  const requestedDay=Number(params.get('md'))
  if(entry.id==='matches' && rounds[requestedDay-1])entry.round=requestedDay
  function fade(rail){
    rail.classList.toggle('more-left',rail.scrollLeft>2)
    rail.classList.toggle('more-right',rail.scrollWidth-rail.clientWidth-rail.scrollLeft>2)
  }
  const observer=new ResizeObserver(items=>items.forEach(({target})=>fade(target)))
  for(const rail of app.querySelectorAll('.directory .pane > nav,.personRail nav')){
    rail.classList.add('season-strip')
    rail.setAttribute('aria-label','Seasons')
    if(rail.children.length<3)continue
    rail.classList.add('scrollable')
    rail.addEventListener('scroll',()=>fade(rail),{passive:true})
    rail.addEventListener('focusin',e=>{
      if(e.target.matches(':focus-visible'))rail.scrollLeft=e.target===rail.lastElementChild?rail.scrollWidth:0
    })
    observer.observe(rail)
  }
  for(const rail of document.querySelectorAll('#legacy .rail')){
    rail.addEventListener('scroll',()=>fade(rail),{passive:true})
    observer.observe(rail)
  }
  history.replaceState(entry,'')
  restore()
  app.addEventListener('click',e=>{
    if(e.target.closest('label,.matchCard,a[href^="#"]'))save()
  },true)
  app.addEventListener('change',e=>{
    if(e.target.name!=='view')return
    const id=active()
    const same=section(id)===section(entry.id)
    entry={journey:true,id,depth:entry.depth+Number(!same),y:0,query:find.value,round:id==='matches'?selectedDay:undefined}
    history[same?'replaceState':'pushState'](entry,'',address(id))
    show()
  })
  window.addEventListener('popstate',e=>{
    if(!e.state?.journey)return
    entry=e.state
    restore()
    requestAnimationFrame(restore)
  })
  back.onclick=()=>{
    if(entry.depth){save();history.back()}
    else{
      entry={journey:true,id:'dash',depth:0,y:0}
      history.replaceState(entry,'',address('dash'))
      restore()
    }
  }
  if(document.querySelector('[data-next-matchday]')){
    setInterval(refresh,30000)
    document.addEventListener('visibilitychange',refresh)
  }
})()
