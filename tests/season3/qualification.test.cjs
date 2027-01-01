const assert=require('node:assert/strict')
const fs=require('node:fs')
const playoffRace=require('node:vm').runInNewContext(fs.readFileSync(__dirname+'/../../public/season3/qualification.js','utf8')+'\nplayoffRace')
const md5=[20,3,-4,-11,-8,0].map((diff,i)=>({diff,wins:[4,2,2,1,1,2][i]}))
const games=[[0,3],[1,2],[4,5]]
const race=playoffRace(md5,games)
const check=md5.map(()=>({best:7,worst:0,unsafe:0,lossBest:7}))
const margins=Array.from({length:51},(_,i)=>i-25).filter(Boolean)
for(const x of margins)for(const y of margins)for(const z of margins){
  const m=[x,y,-y,-x,z,-z]
  const values=md5.map(({diff,wins},i)=>(wins+(m[i]>0))*100+diff+m[i])
  values.forEach((v,i)=>{
    const best=1+values.filter(n=>n>v).length,worst=values.filter(n=>n>=v).length
    const r=check[i]
    r.best=Math.min(r.best,best)
    r.worst=Math.max(r.worst,worst)
    if(m[i]<0)r.lossBest=Math.min(r.lossBest,best)
    if(worst>4)r.unsafe=Math.max(r.unsafe,m[i])
  })
}
check.forEach(({best,worst,unsafe,lossBest},i)=>{
  assert.equal(race[i].best,best)
  assert.equal(race[i].worst,worst)
  assert.equal(race[i].lossBest,lossBest)
  assert.equal(race[i].clinch,unsafe===25?null:unsafe+1)
})
assert.equal(race.map(r=>r.code).join(''),'QWW––W')
assert.equal(playoffRace([5,4,3,2,2,0].map(wins=>({wins,diff:0})),[]).map(r=>r.code).join(''),'QQQ––E')
console.log('125000 outcomes + tie at cut verified')
