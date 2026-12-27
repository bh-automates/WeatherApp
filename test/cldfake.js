// made-up skies for looking at every cloud type: sk(day, high, middle, low, extra)
function sk(up,hi,md,lo,x={}){window.CK=[up,hi,md,lo,x];cloudNow=M=>{const R=cloudsOf({L:null,lo:CK[3],md:CK[2],hi:CK[1],r:x.r||0,t:x.t??60,raw:x.raw||'',vis:x.vis??null,mi:3,up:CK[0]});M.up=!!CK[0];M.met=M.met||{};R.sn=(x.t??60)<=33;R.cov=R.S.length?Math.round(max(R.S.map(s=>s.c))):0;return R}}
