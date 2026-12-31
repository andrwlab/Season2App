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
  const current = day(key(cards.find(el=>el.classList.contains('livecard')) || cards[0]))
  const nav = document.createElement('div')
  nav.className='md-select'
  const footer=list.querySelector('footer')
  function select(n){
    for (const card of cards) card.hidden=day(key(card))!==n
    Array.from(nav.children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i+1===n)))
  }
  rounds.forEach((_,i)=>{
    const button=document.createElement('button')
    button.textContent='MD '+(i+1)
    button.onclick=()=>select(i+1)
    nav.append(button)
  })
  list.replaceChildren(nav,...cards,footer)
  select(current)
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
  const requested = new URLSearchParams(location.search).get("match")
  if (requested && day(requested)) document.getElementById(requested)?.click()
  if(document.querySelector('[data-next-matchday]')){
    setInterval(refresh,30000)
    document.addEventListener('visibilitychange',refresh)
  }
})()
