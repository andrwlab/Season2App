// Regular season, single set to 25 with a provisional cap at 27. Tied teams straddling the cut remain unresolved.
function playoffRace(teams, games, minMargin=1, maxMargin=25) {
  const wins=teams.map(t=>t.wins), diff=teams.map(t=>t.diff)
  const race=teams.map((_,id)=>({
    next:games.findIndex(g=>g.includes(id)), best:Infinity, worst:0,
    winWorst:0, lossBest:Infinity, clinch:null
  }))
  // For each winner combination, optimise the target's rank. Its own results
  // move monotonically. Only a game between two rivals level on wins can
  // require trying intermediate margins, since their differentials move oppositely.
  function rank(id, worst, fixed) {
    const tied=wins.map((w,i)=>i!==id && w===wins[id])
    const base=1+wins.filter(w=>w>wins[id]).length
    if(!tied.includes(true))return base
    const d=diff.slice(), conflicts=[]
    games.forEach(([a,b],i)=>{
      if(!tied[a]&&!tied[b]&&a!==id&&b!==id)return
      if(tied[a]&&tied[b]){conflicts.push([a,b]);return}
      const preferLarge=(a===id || (b!==id && tied[b]))!==worst
      const m=fixed!==undefined && (id===a||id===b)?fixed:preferLarge?maxMargin:minMargin
      d[a]+=m
      d[b]-=m
    })
    function search(i){
      if(i===conflicts.length){
        let r=base
        for(let j=0;j<d.length;j++)if(tied[j]&&(worst?d[j]>=d[id]:d[j]>d[id]))r++
        return r
      }
      const [a,b]=conflicts[i]
      let r=worst?0:Infinity
      for(let m=minMargin;m<=maxMargin;m++){
        d[a]+=m;d[b]-=m
        const v=search(i+1)
        r=worst?Math.max(r,v):Math.min(r,v)
        d[a]-=m;d[b]+=m
      }
      return r
    }
    return search(0)
  }
  function visit(i){
    if(i<games.length){
      const g=games[i]
      for(let side=0;side<2;side++){
        wins[g[0]]++
        visit(i+1)
        wins[g[0]]--
        g.reverse()
      }
      return
    }
    race.forEach((r,id)=>{
      const best=rank(id,false), worst=rank(id,true)
      r.best=Math.min(r.best,best)
      r.worst=Math.max(r.worst,worst)
      if(r.next<0)return
      if(games[r.next][0]!==id){r.lossBest=Math.min(r.lossBest,best);return}
      r.winWorst=Math.max(r.winWorst,worst)
      if(games.filter(g=>g.includes(id)).length!==1)return
      let lo=minMargin, hi=maxMargin+1
      while(lo<hi){
        const mid=Math.floor((lo+hi)/2)
        if(rank(id,true,mid)<=4)hi=mid
        else lo=mid+1
      }
      r.clinch=Math.max(r.clinch||0,lo)
    })
  }
  visit(0)
  return race.map(r=>({...r,clinch:r.clinch<=maxMargin?r.clinch:null,
    code:r.worst<=4?'Q':r.best>4?'E':r.winWorst&&r.winWorst<=4?'W':'–'}))
}
