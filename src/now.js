// ---- the temperature measured near you, from the closest weather station with a fresh reading. Without one, the forecast for the hour stands in, and the app says so ----
const FRESH=90*6e4,NEAR=12; // no older than 90 minutes, no farther than 12 miles
async function obsFor(p){
  const k=id(p),el=(S.data[k]||{}).el,st=(S.obs[k]||{}).st||(await get(`https://api.weather.gov/points/${(+p.lat).toFixed(4)},${(+p.lon).toFixed(4)}/stations`)).features.map(f=>({id:f.properties.stationIdentifier,mi:f.properties.distance.value/1609.34,el:(f.properties.elevation||{}).value??null})).filter(s=>s.mi<=NEAR).slice(0,4);
  let v=null,bad=0;
  for(const s of st){
    if(el!=null&&s.el!=null&&Math.abs(el-s.el)>200)continue; // 650 feet up or down is other weather
    try{const o=(await get(`https://api.weather.gov/stations/${s.id}/observations/latest`,8e3,2)).properties,t=o.temperature||{},ms=Date.parse(o.timestamp);
      if(t.value==null||/^[XQ]$/.test(t.qualityControl)||!goodAge(ms))continue;v={t:Math.round(t.value*9/5+32),ms,mi:s.mi};break}catch(e){if(!e.stop)bad++}}
  if(!v&&bad)throw new Error('stations');return {st,v};
}
const goodAge=ms=>nowMs()-ms<=FRESH&&nowMs()-ms>-6e5;
const obsNow=()=>{const o=!SNAP&&S.obs[id(here())];return o&&o.v&&goodAge(o.v.ms)?o.v:null};
const away=mi=>mi<.75?'less than a mile':Math.round(mi)==1?'1 mile':Math.round(mi)+' miles';
function nowLine(){
  const k=id(here()),o=S.obs[k]||{},T=`<b>${dgs(M.cur.t)}</b>`,z=ms=>{const q=zoned(M.src.tz)(ms);return clock(q.h+q.m/60)};
  return `<p class="key nowl">${M.obs?`${T} was measured at ${z(M.obs.ms)}, ${away(M.obs.mi)} away. The rings are the forecast.`:`${T} is the forecast for this hour. ${SNAP?'':asked['o'+k]&&!o.err?'Checking the nearest weather station…':o.err>(o.at||0)?'The weather stations didn’t answer.':'No station nearby has a fresh reading.'}`}</p>`;
}
