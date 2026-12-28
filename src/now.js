function nowLine(){
  const k=id(here()),o=S.obs[k]||{},T=`<b>${dgs(M.cur.t)}</b>`,z=ms=>{const q=zoned(M.src.tz)(ms);return clock(q.h+q.m/60)},m=M.obs;
  if(m&&m.est)return `${T} is an estimate for ${z(m.ms)}, worked out from ${m.n>1?`${m.n} weather stations within ${away(m.far)}`:'the nearest weather station'} and the forecast’s change since they reported. The closest last measured ${dgs(m.last.t)} at ${z(m.last.ms)}, ${away(m.last.mi)} away. The number is worked out again every minute, and new readings are looked for every 5.`;
  return `${m?`${T} was measured at ${z(m.ms)}, ${away(m.mi)} away.`:`${T} is the forecast for this hour. ${SNAP?'':asked['o'+k]&&!o.err?'Checking the weather stations…':o.err>(o.at||0)?'The weather stations didn’t answer.':'No station nearby has a fresh reading.'}`}`;
}
