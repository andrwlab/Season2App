// Only historical results and the name fields of archived public profiles.
import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const fixtures=JSON.parse(readFileSync(new URL('./archive.json',import.meta.url)))
const root='projects/webtorneitoapp/databases/(default)/documents'
const ids=fixtures.filter(f=>f[0]).map(f=>f[0])
const fields=['seasonId','scores.home','scores.away','scoreA','scoreB','setScores','homeTeamId','awayTeamId']
async function scores(){
  const response=await fetch('https://firestore.googleapis.com/v1/'+root+':batchGet',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({documents:ids.map(id=>root+'/matches/'+id),mask:{fieldPaths:fields}}),
    signal:AbortSignal.timeout(12000)
  })
  if(!response.ok) throw Error('HTTP '+response.status)
  const rows=await response.json()
  const map=new Map(rows.filter(r=>r.found).map(({found})=>[found.name.split('/').pop(),found.fields]))
  assert(map.size===19,'Missing result')
  return fixtures.map(([id,teams,original,sets,stage])=>{
    if(!id) return [id,teams,original,sets,stage]
    const f=map.get(id)
    assert(f?.seasonId?.stringValue==='s2','Unexpected season')
    const number=v=>Number(v?.integerValue??v?.doubleValue)
    const pair=v=>[number(v.home),number(v.away)]
    const points=f.scores?.mapValue?pair(f.scores.mapValue.fields):[number(f.scoreA),number(f.scoreB)]
    const valid=p=>p.every(n=>Number.isSafeInteger(n)&&n>=0&&n<100)&&p[0]!==p[1]
    assert(valid(points),'Invalid score')
    const teamIds=teams.map(t=>t.toLowerCase().replaceAll(' ','-'))
    const actual=[f.homeTeamId?.stringValue,f.awayTeamId?.stringValue]
    assert(actual.every((v,i)=>v===teamIds[i])||points.every((v,i)=>v===original[i]),'Review team mapping')
    const winner=Number(points[1]>points[0])
    assert(winner===Number(original[1]>original[0]),'Winner changed, review awards')
    const parts=stage==='round_1'?[points]:f.setScores?.arrayValue?.values?.map(v=>pair(v.mapValue.fields))??sets
    assert(parts.every(valid),'Invalid set')
    if(stage!=='round_1') assert(points[winner]===2&&points.every((n,i)=>parts.filter(p=>p[i]>p[1-i]).length===n),'Set mismatch')
    return [id,teams,points,parts,stage]
  })
}
function render(html,games){
  const table=new Map()
  for(const [,teams,score,sets,stage] of games){
    teams.forEach((team,i)=>{
      const t=table.get(team)??{Wins:0,run:0,'Winning streak':0,'Set margin':0}
      const win=score[i]>score[1-i]
      t.Wins+=Number(win)
      t.run=win?t.run+1:0
      t['Winning streak']=Math.max(t.run,t['Winning streak'])
      for(const p of sets??[]) t['Set margin']=Math.max(t['Set margin'],p[i]-p[1-i])
      table.set(team,t)
    })
  }
  const start=html.indexOf('<div class="view team">')
  assert(start>0,'Team view missing')
  let section=html.slice(start)
  for(const key of ['Wins','Winning streak','Set margin']){
    const sorted=[...table].sort(([a,x],[b,y])=>y[key]-x[key]||a.localeCompare(b))
    const rows=sorted.map(([name,t])=>{
      const rank=1+sorted.findIndex(([,v])=>v[key]===t[key])
      return rank>3?'':'<div class="place r'+rank+'"><i>#'+rank+'</i><div><div style="padding:3px 0">'+name+'</div></div><b>'+t[key]+'</b></div>'
    }).filter(Boolean)
    const header='<header>'+key+'<em>Top 3</em></header>'
    const pos=section.indexOf(header),end=section.indexOf('</details>',pos)
    assert(pos>=0&&end>pos,'Record markup changed')
    section=section.slice(0,pos)+header+rows.shift()+'</summary>'+rows.join('')+section.slice(end)
  }
  const [,,result,sets]=games.at(-1)
  const line='Final   '+result[1]+' – '+result[0]+'   vs White Sharks</p><small>'+sets.map(([a,b])=>b+'–'+a).join('   ·   ')
  assert(section.includes('Dragons</h1><p>Final'),'Honors missing')
  return (html.slice(0,start)+section.replace(/(Dragons<\/h1><p>)Final[^<]+<\/p><small>[^<]+/,'$1'+line))
    .replace('<head>','<head><meta name="archive-scores" content="firestore-s2">')
}
const file='dist/season3/index.html'
try{
  const data=await scores()
  const html=render(readFileSync(file,'utf8'),data)
  writeFileSync(file,html)
  console.log('Archive sync: 19 Firestore results validated and applied')
}catch(error){
  console.warn('Archive fallback:',error.message)
  if(process.env.REQUIRE_ARCHIVE==='1')process.exitCode=1
}

// The original aliases were numbered by name length. Keep that mapping frozen.
const identities=JSON.parse(readFileSync(new URL('./identities.json',import.meta.url)))
const profiles=Object.values(identities).filter(([id])=>id)
async function readNames(){
  const response=await fetch('https://firestore.googleapis.com/v1/'+root+':batchGet',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({documents:profiles.map(([id])=>root+'/players/'+id),mask:{fieldPaths:['fullName','name']}}),
    signal:AbortSignal.timeout(12000)
  })
  if(!response.ok) throw Error('HTTP '+response.status)
  const rows=await response.json()
  return new Map(rows.filter(r=>r.found).map(({found})=>[
    found.name.split('/').pop(),[found.fields?.fullName,found.fields?.name].map(v=>v?.stringValue?.trim()).filter(Boolean)
  ]))
}
const names=await readNames().catch(()=>new Map())
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim()
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let matched=0,legacy=0
const labels=new Map()
for(const [alias,[id,archived]] of Object.entries(identities)){
  const current=names.get(id)?.find(v=>normalize(v)===normalize(archived))
  let display=archived
  if(!id) legacy++
  else if(current){
    matched++
    display=current.normalize('NFC')
  }
  labels.set(alias,escapeText(display))
}
const source=readFileSync(file,'utf8')
const output=source.replace(/>(?:Player|Coach) \d{2}<\/a>/g,token=>{
  const alias=token.slice(1,-4)
  assert(labels.has(alias),'Unknown player alias')
  return '>'+labels.get(alias)+'</a>'
})
assert(!/(?:Player|Coach) \d{2}/.test(output),'Unresolved archive alias')
writeFileSync(file,output)
console.log('Archive sync: profiles matched',matched,'documents',names.size,'with names',[...names.values()].filter(v=>v.length).length,'legacy',legacy,'archive fallback',profiles.length-matched)
