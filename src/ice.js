// ---- possible ice: rain that freezes, and a thaw that freezes again. A guess from the forecast, since nothing here can see the ground ----
// Rule: at least 0.02 in of rain, or 3 hours of 35° or warmer with an inch of snow about, and then 32° or colder within 12 hours of the last wet hour.
// Rain that has had 5 dry, breezy hours above freezing first is taken to have dried up. Freezing rain counts by itself
const ICEH=48;
function iceAhead(M){
  if(M.ice!==undefined)return M.ice;const H=M.src.hours,i0=H.length-M.H.length,n=Math.min(H.length,i0+ICEH),old=H.slice(0,i0).reduce((s,x)=>s+(x.snow||0),0),g=M.gnd&&groundAt(M.gnd,M.now.ms,1),sure=i=>i<i0||H[i].pop==null||H[i].pop>=40;
  const cover=i=>{if(g)return g.now>=1||H.slice(i0,i).reduce((s,x)=>s+(x.snow||0),0)>=1;return old+H.slice(i0,i).reduce((s,x)=>s+(x.snow||0),0)>=1},wet=i=>H[i].rain>=.005&&H[i].t>32&&sure(i),z=i=>H[i].kind=='freezing rain'&&sure(i);
  let e=null;
  for(let i=Math.max(1,i0-3);i<n&&!e;i++){
    if(i>=i0&&z(i)){e={a:i,k:'zr'};break}
    if(!(H[i].t<=32&&(H[i-1].t>32||z(i-1))))continue; // the hour it drops to freezing
    let rain=0,last=-1,melt=0,ml=-1;for(let j=i-1;j>=Math.max(0,i-12);j--){if(wet(j)){rain+=H[j].rain;if(last<0)last=j}if(H[j].t>=35&&cover(j)){melt++;if(ml<0)ml=j}}
    const dry=last<0?0:H.slice(last+1,i).filter(x=>x.wind>=10&&x.hum<70).length;if(rain>=.02&&dry<5)e={a:i,k:'rain',v:rain,l:last};else if(melt>=3)e={a:i,k:'melt',l:ml}}
  if(!e)return M.ice=null;let b=e.a,warm=0;while(b<H.length&&b-e.a<18){if(H[b].t>=34){if(++warm>1){b--;break}}else warm=0;b++}b=Math.min(b,H.length-1);
  const lo=min(H.slice(e.a,b+1).map(x=>x.t));if(b<=i0||e.k!='zr'&&lo>31)return M.ice=null;return M.ice={...e,b,lo,from:H[e.a].ms,to:H[b].ms,now:e.a<=i0}}
function iceAlert(M){
  const e=iceAhead(M);if(!e)return null;const H=M.src.hours,w=x=>x.d==M.nd?(x.h<5&&M.nh<5?'this morning':'today'):day(x.d).slice(0,3),at=x=>`${hr(x.h)} ${w(x)}`,a=H[e.a],b=H[e.b],F=dgs(32,CELS?'°C':'°'),last=e.l>=0?H[e.l]:null;
  const why=e.k=='zr'?'Freezing rain is in the forecast. It turns to ice as it lands.':e.k=='rain'?`About ${winch(e.v)=='0'?'a trace':winch(e.v)+' inches'} of rain ${last.ms<M.now.ms?'has fallen':`falls by ${at(last)}`}, and then it ${e.now?'has dropped':'drops'} to freezing${e.now?'':` around ${at(a)}`}, on the way to ${dgs(e.lo)}. Water that hasn’t dried can freeze.`:`Snow ${last.ms<M.now.ms?'has been melting':'melts'} above freezing, and then it ${e.now?'has dropped':'drops'} below ${F}${e.now?'':` around ${at(a)}`}, on the way to ${dgs(e.lo)}. Meltwater can freeze again.`;
  return {event:'Possible ice',ends:0,off:0,sev:3,air:1,ice:1,brief:e.now?`Now, until about ${at(b)}`:`${at(a)} to ${at(b)}`,parts:[['Why',why],['Where it forms first','Steps, driveways, parking lots, bridges and shaded roads. Black ice looks like a wet patch.'],['What to do','Put salt or sand down before it freezes, take short steps, and leave extra room when you drive.'],['Keep in mind','This is a guess from the forecast. It can’t see the ground, so no ice warning doesn’t mean the ground is clear.']]}}
// ---- fresh air, and small ways to save on heating and cooling. On until you switch them off ----
function saverJobs(M,L,off){
  const H=M.H.slice(0,48),J=[],H1=36e5,W=d=>dayWord(M,d),tm=nextDate(M.nd),add=(k,t,by,y,from,to,due,rest)=>{if(!off.includes(k))J.push({k,t,by,y,from,to,due,rest})},of=d=>M.H.filter(x=>x.d==d),hiOf=d=>max(of(d).map(x=>x.t)),end=i=>H[Math.min(i,H.length-1)].ms+(i<H.length?0:H1);
  const calm=(x,air)=>x.wind!=null&&x.wind<=15&&x.pop!=null&&x.pop<=20&&!(x.rain>=.01)&&x.kind!='storms'&&!(x.air>air)&&!M.smoke,runs=(f,least)=>{const R=[];H.forEach((x,i)=>{if(!f(x))return;const l=R[R.length-1];if(l&&l.e==i)l.e++;else R.push({a:i,e:i+1,h:x.h,d:x.d})});return R.filter(r=>r.e-r.a>=least)},clean=r=>H.slice(r.a,r.e).every(x=>x.air==null)?' Air quality isn’t known right now.':'';
  // windows: mild, dry, clean air. On a hot day that is the night before or after it, and then the point is to close them again
  const lo=L('wlo'),hi=L('whi'),R=runs(x=>x.t>=lo&&x.t<=hi&&!(x.dew>60)&&calm(x,60),3),r=R.find(r=>r.d==M.nd||r.a<18)||R[0];
  if(r){const T=H.slice(r.a,r.e).map(x=>x.t),next=H.slice(r.e,r.e+12),hot=next.length?max(next.map(x=>x.t)):0,nite=r.h>=17||r.h<5,cool=hot>hi+3,z=H[Math.min(r.e,H.length-1)],by=r.a==0?`Now${r.e<H.length?`, until ${hr(z.h)}${z.d==M.nd?'':' '+W(z.d)}`:''}`:nite&&r.e-r.a<16?`${r.d==M.nd?'Tonight':Cap(W(r.d))+' night'} ${span2(r)}`:`${Cap(W(r.d))} ${r.e-r.a>=16?'from '+hr(r.h):span2(r)}`,range=min(T)==max(T)?dgs(T[0]):`${dg(min(T))} to ${dgs(max(T))}`;
    add('fresh','Open the windows',by,`${Cap(range)} and dry${clean(r)?'':', with clean air'}.${cool?` Close them by ${hr(z.h)}, before it heats up to ${dgs(hot)}, and the AC can rest.`:' Fresh air, and no heat or AC needed.'}${clean(r)}`,H[r.a].ms,end(r.e),H[r.a].ms,8)}
  else{ // too cool to leave them open: a short airing at the warmest, driest hour of the day
    const C=H.slice(0,36).map((x,i)=>({x,i})).filter(({x})=>x.h>=10&&x.h<18&&x.t>=35&&x.t<lo&&x.wind<=12&&calm(x,50)),d=C.length&&C[0].x.d,b=C.filter(c=>c.x.d==d).reduce((a,c)=>!a||c.x.t>a.x.t?c:a,null);
    if(b)add('fresh','Air the house out for 10 minutes',b.i==0?'Now':`${Cap(W(d))} around ${hr(b.x.h)}`,`The mildest dry hour, ${dgs(b.x.t)}${b.x.air==null?'':' with clean air'}. A short, wide-open airing freshens the rooms and loses little heat.${b.x.air==null?' Air quality isn’t known right now.':''}`,b.x.ms,b.x.ms+3*H1,b.x.ms,36)}
  for(const [d,late] of [[M.nd,15],[tm,24]]){if(d==M.nd&&M.nh>=late)continue;const D=of(d).filter(x=>x.h>=9&&x.h<18),h=hiOf(d);if(!D.length)continue;
    if(h>=L('sunhot')&&D.filter(x=>x.sky!=null&&x.sky<=60).length>=3&&!J.some(j=>j.k=='shut')){const a=D[0];add('shut','Close the blinds on the sunny side',d==M.nd&&M.nh>=9?'Now, until evening':`${Cap(W(d))} by ${hr(a.h)}`,`Sun through the glass adds heat on a ${dgs(h)} day. Save the oven and dryer for the evening.`,a.ms,D[D.length-1].ms+H1,a.ms,8)}
    const S=D.filter(x=>x.h<16&&x.sky!=null&&x.sky<=40);if(h<=45&&S.length>=3&&!J.some(j=>j.k=='sunin'))add('sunin','Open the curtains on the sunny side',`${Cap(W(d))} ${span2({a:d==M.nd&&S[0]===M.H[0]?0:1,e:(d==M.nd&&S[0]===M.H[0]?0:1)+S[S.length-1].h-S[0].h+1,h:S[0].h})}`,`Free heat from the sun on a ${dgs(h)} day. Close them by ${clock(M.sun[1])} to keep it in.`,S[0].ms,S[S.length-1].ms+H1,S[0].ms,12)}
  const V=runs(x=>x.t<=32&&x.wind>=15&&x.h>=9&&x.h<21,3)[0];if(V)add('leak','Look for drafts',V.a==0?`Now, until ${hr((V.h+V.e-V.a)%24)}`:`${Cap(W(V.d))} ${span2(V)}`,`Cold wind up to ${max(H.slice(V.a,V.e).map(x=>x.wind))} mph shows the leaks. Feel around windows, doors and outlets, and seal what you find.`,H[V.a].ms,end(V.e),H[V.a].ms,30*24);
  return J}
