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
  // Isolated, score-only snapshot. A reload without scenario restores the live demo.
  const closed=new URLSearchParams(location.search).get('scenario')==='md5'
  const fixture=id=>cards.find(card=>key(card)===id)
  const simulated=new Map([['match24',[25,21]],['pre35',[22,25]]])
  if(closed){
    for(const [id,score] of simulated){
      const card=fixture(id)
      card.classList.remove('livecard')
      card.querySelector('.middle').innerHTML='<small>Final</small><strong>'+score.join(' – ')+'</strong><small>1 set</small>'
      const pad=document.querySelector('.'+id+'.matchView .pad')
      const hero=document.createElement('div')
      hero.className='faceoff'
      const detail=card.cloneNode(true)
      detail.querySelector('.middle').removeAttribute('for')
      hero.append(detail)
      const summary=document.createElement('div')
      summary.className='brief simulated-summary'
      summary.innerHTML=(id==='match24'?'<b>Vipers move into the top four</b>Green Vipers improve to 2–2. White Hawks fall to 1–3 and face Black Mambas next.':'<b>Mambas take third</b>Black Mambas finish Matchday 4 at 2–2, ahead of Green Vipers on point difference (0 vs −4). Pink Panthers drop to 1–3.')
      const link=document.createElement('label')
      link.className='allLink'
      link.htmlFor='standings'
      link.textContent='Standings ›'
      summary.append(document.createElement('br'),link)
      pad.replaceChildren(pad.querySelector('.returnbar'),hero,summary)
      pad.insertAdjacentHTML('beforeend','<footer>Simulated final · No player stats recorded</footer>')
    }
    const home=document.querySelector('.dashboard .pad')
    home.classList.add('last-round')
    const title=home.querySelector('h2')
    title.innerHTML='Matchday 5<small>Final round · Demo</small>'
    const results=home.querySelectorAll('h2')[1]
    const copy=id=>fixture(id).cloneNode(true)
    home.querySelectorAll(':scope > .faceoff,:scope > .matchCard').forEach(c=>c.remove())
    results.before(...rounds[4].map(copy))
    results.firstChild.textContent='Matchday 4'
    const previous=home.querySelector('.cardlist')
    previous.replaceChildren(...rounds[3].map(copy))
  }
  const finished=card=>/^final$/i.test(card.querySelector('.middle small')?.textContent.trim())
  const liveCard=cards.find(el=>el.classList.contains('livecard') || el.querySelector('.middle .live'))
  const nextRound=rounds.findIndex(ids=>ids.some(id=>!finished(fixture(id))))+1
  const current=liveCard ? day(key(liveCard)) : nextRound || rounds.length
  const nav = document.createElement('div')
  nav.className='md-select'
  const stages=[...rounds.map((_,i)=>'MD '+(i+1)),'Semifinals','3rd Place','Final']
  const playoffs=document.createElement('div')
  playoffs.className='knockout'
  const pairs=[
    [['1st','4th','Semifinal 1'],['2nd','3rd','Semifinal 2']],
    [['SF 1 loser','SF 2 loser','Third place']],
    [['SF 1 winner','SF 2 winner','Final']]
  ]
  function applyArt(side,i,state){
      const url='url("./assets/matches/'+teams[i]+'/'+state+'.webp")'
      side.style.setProperty(state==='preview'?'--texture':'--animal',url)
      side.style.setProperty('--shade',i<2?'radial-gradient(circle at 40% 46%,#06070afd 15%,transparent 56%)':'linear-gradient(transparent,transparent)')
    }
  // These pairings illustrate each stage independently. They are never seeded as results.
  const demoParams=new URLSearchParams(location.search)
  const artworkDemo=demoParams.get('scenario')==='playoffs'
  const samples=[
    [['sf1',0,2,'3:00 PM'],['sf2',1,5,'3:30 PM']],
    [['bronze',2,5,'3:00 PM']],
    [['final',0,1,'4:00 PM']]
  ]
  const playoffViews=new Map()
  // Display only. The organiser has not set scoring targets for this season.
  const sampleSets={
    sf1:[[15,10],[15,9]],
    sf2:[[15,8],[11,15],[12,10]],
    bronze:[[15,8],[11,15],[10,12]],
    final:[[25,27],[25,15],[15,12]]
  }
  function bestOfThree(id){
    const result=sampleSets[id]
    const completed=demoParams.get('result')===id || demoParams.get('result')==='all'
    const playing=!completed && demoParams.get('live')===id
    const number=[1,2,3].includes(+demoParams.get('set'))?+demoParams.get('set'):2
    const prior=number===3&&result.length===2?[[15,10],[12,15]]:result
    const sets=completed?result:playing?prior.slice(0,number-1):[]
    const wins=[0,0]
    for(const [left,right] of sets)wins[left>right?0:1]++
    const ended=wins.includes(2)
    const points=playing&&!ended?[8,6]:null
    return {sets,wins,ended,points}
  }
  function setBoard([a,b],{sets,wins,points},compact){
    const block=document.createElement('div')
    block.className='set-board'+(compact?' compact':'')
    const names=[a,b].map(i=>teams[i].replaceAll('-',' '))
    const shown=points?[...sets,points]:sets
    const colNames=shown.map((_,i)=>'Set '+(i+1))
    const table=document.createElement('table')
    table.setAttribute('aria-label','Set scores · Best of three')
    table.innerHTML='<thead><tr><th scope="col">Best of 3</th>'+colNames.map((s,j)=>'<th scope="col" class="'+(j===sets.length?'ongoing':'')+'">'+s+'</th>').join('')+'<th scope="col">Sets</th></tr></thead>'
    const body=table.createTBody()
    names.forEach((name,i)=>{
      const tr=body.insertRow()
      tr.innerHTML='<th scope="row">'+name+'</th>'+shown.map((pair,j)=>{
        const state=j===sets.length?'ongoing':pair[i]>pair[1-i]?'won':''
        return '<td class="'+state+'">'+pair[i]+'</td>'
      }).join('')+'<td>'+wins[i]+'</td>'
    })
    block.append(table)
    return block
  }
  function playoffSample([id,a,b,time],title,n){
    const score=bestOfThree(id)
    const {sets,wins,ended,points}=score
    const live=!!points
    const started=live||ended
    const winner=wins[0]>wins[1]?a:b
    const card=document.createElement('div')
    card.className='matchCard fixture '+(ended?'battle':live?'battle livecard':'pending')
    function side(i){
      const node=fixture(rounds[4].find(k=>k.slice(-2).includes(String(i)))).querySelector('.side[for="team'+i+'"]').cloneNode(true)
      applyArt(node,i,ended?(i===winner?'win':'loss'):live?'live':'preview')
      return node
    }
    const mid=document.createElement('div')
    mid.className='middle'
    if(ended)mid.innerHTML='<small>Final</small><strong>'+wins.join(' – ')+'</strong><small>Sets</small>'
    else if(live)mid.innerHTML='<small><span class="live">Live</span></small><strong>'+points.join(' – ')+'</strong><small>Set '+(sets.length+1)+'</small>'
    else mid.innerHTML='<small>Preview ›</small><strong>'+time+'</strong>'
    card.append(side(a),mid,side(b))
    const target='playoff-'+id
    const radio=document.createElement('input')
    radio.type='radio'
    radio.name='view'
    radio.id=target
    document.getElementById('matches').after(radio)
    const page=document.createElement('div')
    page.className='screen matchView '+target
    page.innerHTML='<div class="pad"><div class="returnbar"><label for="matches">‹ Matches</label><small>'+title+' · Demo</small></div><div class="faceoff"></div><h2>'+(ended?'Result':live?'Match situation':'What’s at stake')+'</h2><div class="brief"></div><footer>Playoff design demo · Illustrative matchup</footer></div>'
    const hero=card.cloneNode(true)
    if(!started)hero.querySelector('small').textContent='Preview'
    page.querySelector('.faceoff').append(hero)
    const stakes=n===6?'The winner advances to the final. The other team plays for bronze.':n===7?'The winner takes the bronze medal.':'The winner takes the Season 3 championship.'
    const name=i=>teams[i].replaceAll('-',' ')
    const finish=n===6?'advances to the final':n===7?'takes third place':'wins the championship'
    const situation=sets.length===2?'One set each. The winner of this set wins the match.':
      sets.length===1?name(winner)+' leads 1–0 and needs one more set to win.':'First team to win two sets wins the match.'
    page.querySelector('.brief').textContent=ended?name(winner)+' wins '+Math.max(...wins)+'–'+Math.min(...wins)+' and '+finish+'.':live?situation:'Best of three. '+stakes
    if(started)page.querySelector('.faceoff').after(setBoard([a,b],score,false))
    page.querySelector('footer').textContent='Demo · Illustrative matchups and scores'
    list.closest('.screen').after(page)
    card.querySelectorAll('.side').forEach(s=>{
      s.removeAttribute('for')
      s.removeAttribute('role')
      s.removeAttribute('tabindex')
    })
    const tile=document.createElement('div')
    tile.className='series-tile'
    tile.append(card)
    if(started)tile.append(setBoard([a,b],score,true))
    tile.setAttribute('role','button')
    tile.tabIndex=0
    tile.onclick=()=>radio.click()
    tile.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();radio.click()}}
    const head=document.createElement('h2')
    head.textContent=title
    playoffViews.set(target,n)
    return [head,tile]
  }
  const mockStages=artworkDemo?samples.map((stage,i)=>stage.flatMap((match,j)=>playoffSample(match,pairs[i][j][2],6+i))):[]
  const stageTitle=document.querySelector('.matches .intro small')
  nav.setAttribute('aria-label','Matchdays and playoffs')
  let selectedDay
  function reveal(){
    if(!nav.clientWidth)return
    const item=nav.children[selectedDay-1]
    nav.scrollLeft=item.offsetLeft-(nav.clientWidth-item.offsetWidth)/2
    edges()
  }
  function edges(){
    nav.classList.toggle('left-fade',nav.scrollLeft>2)
    nav.classList.toggle('right-fade',nav.scrollWidth-nav.clientWidth-nav.scrollLeft>2)
  }
  nav.addEventListener('scroll',edges,{passive:true})
  new ResizeObserver(reveal).observe(nav)
  function select(n){
    if(!stages[n-1])return
    selectedDay=n
    for(const card of cards)card.hidden=day(key(card))!==n
    Array.from(nav.children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i+1===n)))
    const bracket=pairs[n-rounds.length-1]
    stageTitle.textContent=bracket?'Playoffs':'Round 1'
    playoffs.hidden=!bracket
    if(bracket && artworkDemo){
      const note=document.createElement('p')
      note.textContent='Demo · Best of three · Illustrative fixtures'
      playoffs.replaceChildren(...mockStages[n-6],note)
    }else if(bracket){
      playoffs.innerHTML=bracket.map(([a,b,title])=>`<section><small>${title}</small><div><strong>${a}</strong><span>VS</span><strong>${b}</strong></div></section>`).join('')+
        '<p>'+(n===6?'The top four teams qualify after Matchday 5.':'Teams will be confirmed after both semifinals.')+'</p>'
    }
    reveal()
  }
  function changeStage(n){
    if(!stages[n-1])return
    select(n)
    entry.round=n
    history.replaceState(entry,'',address(entry.id))
  }
  stages.forEach((stage,i)=>{
    const button=document.createElement('button')
    button.textContent=stage
    button.onclick=()=>changeStage(i+1)
    nav.append(button)
  })
  list.replaceChildren(nav,...cards,playoffs)
  let start
  list.addEventListener('touchstart',e=>{
    const t=e.touches[0]
    start=e.touches.length===1 && t.clientX>26 && t.clientX<innerWidth-26 ? [t.clientX,t.clientY] : null
  },{passive:true})
  list.addEventListener('touchcancel',()=>start=null)
  list.addEventListener('touchend',e=>{
    if(!start)return
    const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1]
    start=null
    if(Math.abs(dx)<42 || Math.abs(dx)<Math.abs(dy)*1.5)return
    if(e.cancelable)e.preventDefault()
    changeStage(selectedDay-Math.sign(dx))
  },{passive:false})
  nav.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    changeStage(selectedDay+(e.key==='ArrowRight'?1:-1))
    nav.children[selectedDay-1].focus({preventScroll:true})
  })
  select(current)
  // Build the standings from the same fixtures as Matches, excluding live scores.
  const table=document.querySelector('.standings .pad')
  const rows=[...table.querySelectorAll('.leagueRow:not(.tablehead)')].map(row=>({
    row,panel:row.nextElementSibling,id:Number(row.querySelector('.mini').htmlFor.slice(4)),
    played:0,wins:0,diff:0,
  }))
  const byId=new Map(rows.map(r=>[r.id,r]))
  for(const card of cards){
    if(card===liveCard || !finished(card))continue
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
  const remaining=rounds.flat().filter(id=>!finished(fixture(id))).map(id=>id.slice(-2).split('').map(Number))
  const race=playoffRace(teams.map((_,i)=>byId.get(i)),remaining)
  const statusNames={Q:'Qualified',W:'Win and qualify',E:'Eliminated','–':'In contention'}
  function outlook(id){
    const r=race[id]
    if(r.worst===1)return 'First place secured.'
    if(r.code==='Q')return 'Semifinal spot secured.'
    if(r.code==='E')return 'Out of playoff contention.'
    if(r.next<0)return 'Awaiting other results or a tie-break.'
    if(r.code==='W')return 'A win secures a semifinal spot.'
    if(r.lossBest>4 && r.clinch)return 'Must win. A win by '+r.clinch+' or more guarantees a spot. A narrower win may be enough.'
    if(r.lossBest>4)return 'Must win to stay in contention.'
    return 'Qualification depends on the remaining results.'
  }
  for(const team of rows){
    const badge=document.createElement('span')
    badge.className='race-tag'
    badge.dataset.code=badge.textContent=race[team.id].code
    badge.setAttribute('aria-label',statusNames[badge.textContent])
    badge.title=statusNames[badge.textContent]
    team.row.querySelector('.mini').after(badge)
  }
  const column=document.createElement('span')
  column.textContent='SF'
  column.title='Semifinal status'
  heading.children[1].after(column)
  const guide=document.createElement('div')
  guide.className='race-key'
  for(const code of ['Q','W','–','E']){
    const label=document.createElement('span')
    label.innerHTML='<b class="race-tag" data-code="'+code+'">'+code+'</b>'+statusNames[code]
    guide.append(label)
  }
  anchor.after(guide)
  const capNote='Single-set regular season · Demo rule · First to 25, win by two. At 26–26, the next point wins.'
  rules.insertAdjacentHTML('beforeend','<p>'+capNote+'</p>')
  for(const id of rounds.flat().filter(id=>id.startsWith('pre')&&!finished(fixture(id)))){
    const pad=document.querySelector('.'+id+' .pad')
    const info=pad.querySelector('div.brief')
    const ids=id.slice(-2).split('').map(Number)
    const immediate=ids.every(i=>race[i].next===remaining.findIndex(g=>g[0]===ids[0]&&g[1]===ids[1]))
    if(immediate){
      info.replaceChildren()
      for(const i of ids){
        const item=document.createElement('div')
        item.className='race-line'
        const name=document.createElement('strong')
        name.textContent=teams[i].replaceAll('-',' ')
        item.append(name,outlook(i))
        info.append(item)
      }
      if(ids.some(i=>race[i].code==='–'&&race[i].clinch))info.insertAdjacentHTML('beforeend','<div class="race-note">'+capNote+'</div>')
    }
    for(const label of pad.querySelectorAll('label.brief[for^="team"]')){
      const team=byId.get(Number(label.htmlFor.slice(4)))
      label.querySelector('b').textContent=team.wins+' W · '+(team.played-team.wins)+' L'
      label.querySelector('small').textContent='#'+team.row.firstElementChild.textContent+' in standings'
    }
  }
  if(closed){
    for(const id of rounds[4]){
      const pad=document.querySelector('.'+id+' .pad')
      for(const h of pad.querySelectorAll('h3')){
        const team=teams.indexOf(h.textContent.trim().replaceAll(' ','-'))
        const recent=rounds[3].find(k=>k.endsWith(String(team))||k.at(-2)===String(team))
        if(simulated.has(recent)){
          const latest=fixture(recent).cloneNode(true)
          latest.hidden=false
          h.after(latest)
        }
      }
    }
    for(const team of rows){
      const content=document.querySelector('.clubpage'+team.id+' .panel0 .content')
      const rank=Number(team.row.firstElementChild.textContent)
      const nums=[rank+(['th','st','nd','rd'][rank]||'th'),team.played,team.wins,team.played-team.wins,(team.diff>0?'+':'')+team.diff]
      content.querySelector('.grid').querySelectorAll('b').forEach((el,i)=>el.textContent=nums[i])
      const live=content.querySelector('.livecard')
      if(live){live.previousElementSibling.remove();live.remove()}
      for(const [id,score] of simulated){
        const pair=id.slice(-2).split('').map(Number)
        const i=pair.indexOf(team.id)
        if(i<0)continue
        const opp=pair[1-i]
        const first=content.querySelector('.result')
        const result=first.cloneNode(true)
        result.querySelector('.mini').replaceWith(byId.get(opp).row.querySelector('.mini').cloneNode(true))
        const won=score[i]>score[1-i]
        result.querySelector('i').className=won?'win':'loss'
        result.querySelector('i').textContent=won?'W':'L'
        result.querySelector('.score').htmlFor=id
        result.querySelector('.score').textContent=score[i]+' – '+score[1-i]
        first.before(result)
        content.querySelector('.upcoming [for="team'+opp+'"]')?.remove()
      }
    }
    document.querySelector('header .tournament-brand')?.parentElement.setAttribute('title','Matchday 5 simulation')
    const note=document.createElement('small')
    note.style.cssText='display:block;color:#bbb;font-size:12px;margin:12px 0'
    note.textContent='Simulated results · Player stats exclude the two simulated matches.'
    document.querySelector('.dashboard .cardlist').after(note)
  }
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
    if(closed && day(id)===4 && card.closest('.dashboard'))card.classList.add('latest')
    const pending=id.startsWith('pre') && !finished(card)
    const live=card.classList.contains('livecard')||!!mid.querySelector('.live')
    card.style.removeProperty('background')
    card.classList.add('fixture')
    const art=(side,state)=>applyArt(side,teamIndices.get(side),state)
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
        const show=next ? panama.format(new Date())<next : day(id)>=(closed?4:current)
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
  const requestedDay=playoffViews.get(entry.id)||Number(params.get('md'))
  if(playoffViews.has(entry.id))entry.round=requestedDay
  if(entry.id==='matches' && stages[requestedDay-1])entry.round=requestedDay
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
