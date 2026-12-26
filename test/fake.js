// made-up weeks for pictures and checks: setFake("fall"|"winter"|"summer", hours in). Not part of the app
// a made-up week, so every option meets the same weather
function fake(o){const tz='America/Chicago',z=zoned(tz),t0=Date.parse(o.d+'T00:00:00-0'+(o.off||6)+':00'),b=(i,c,w)=>Math.exp(-(((i-c)/w)**2));
  return Array.from({length:192},(_,i)=>{const q=z(t0+i*36e5),D=Math.floor(i/24),t=Math.round(o.t[D]+(o.t[D+1]-o.t[D]||0)*(i%24)/24+o.a*Math.sin((q.h-9)/12*Math.PI)),w=Math.max(0,...o.wet.map(([c,s])=>b(i,c,s))),pop=Math.round(Math.min(96,3+95*w)),wind=Math.round(5+4*Math.max(0,Math.sin((q.h-8)/12*Math.PI))+Math.max(0,...(o.blow||[]).map(([c,s,v])=>v*b(i,c,s)))),am=pop>55?o.in*w:0,cold=t<=33;
    return {ms:t0+i*36e5,d:q.d,h:q.h,t,dew:t-9,feels:t,hum:60,sky:Math.round(Math.min(100,14+18*Math.sin(D*2)**2+80*w)),pop,wind,wx:wind,gust:Math.round(wind*1.6),dir:CARD[(8+Math.floor(i/11))%16],snow:cold?am*10:0,sb:t0+Math.floor(i/6)*216e5,rain:cold?0:am,rb:t0+Math.floor(i/6)*216e5,kind:pop>30?(cold?'snow':'rain'):null}})}
const WK={fall:{d:'2026-10-01',off:5,t:[58,60,64,57,50,52,55,56,57],a:9,wet:[[42,3.5],[84,9]],blow:[[88,14,11]],in:.05},
 winter:{d:'2026-12-31',t:[27,28,26,15,10,18,24,26,27],a:6,wet:[[62,7]],blow:[[72,12,12]],in:.05},
 summer:{d:'2026-07-16',off:5,t:[74,76,78,74,72,75,77,78,79],a:9,wet:[[84,7]],blow:[[84,8,19]],in:.06}};
function setFake(k,h){const o=WK[k],H=fake(o),p={lat:43,lon:-89.4,name:'Sample week',zip:''};S.places=[p];S.at=0;const i=id(p),now=H[0].ms+h*36e5;refresh=async()=>{};loadRadar=async()=>{};S.busy=false;
  S.data={[i]:{hours:H,tz:'America/Chicago',lat:p.lat,lon:p.lon,at:now}};S.air={[i]:{at:now,t:H[0].ms,v:H.map(()=>36)}};S.gnd={};S.obs={[i]:{at:now,v:null}};S.al={[i]:{L:[],at:now}}}
