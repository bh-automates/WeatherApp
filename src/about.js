// ---- the i at the top right of a page: what its parts mean, kept off the page itself ----
const infoB=p=>`<button class="inf" data-info="${p}" aria-label="About this page"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.700h.01"/></svg></button>`;
// beside the first title of a page, or the last one where two or three columns sit side by side
function withInfo(h,p,last){const T=[...h.matchAll(/<h2>([^]*?)<\/h2>/g)],m=T[last?T.length-1:0];return m?h.slice(0,m.index)+`<div class="ti"><h2>${m[1]}</h2>${infoB(p)}</div>`+h.slice(m.index+m[0].length):`<div class="ti"><i></i>${infoB(p)}</div>`+h}
function aboutOf(M,k,o){
  const short=o.icons?[...new Set(dayActs(M,o.act).flat().map(x=>x[2]).filter(Boolean).flatMap(s=>s.split(' and ')))]:[],icon='Tap an icon for its name and hours.'+(short.length?` A dashed edge means it looks good, but the ${short.join(' or ')} forecast stops before then.`:''),dash=M.days.some(d=>!d||d.per.some(x=>!x)),D=M.days.slice(0,5).filter(Boolean),K=KINDS.filter(k=>M.amt[k]&&D.some(x=>x[k]&&x[k].v>=AMT[k].min));
  const T={
   doing:()=>['Best times outside',`The best time is the longest stretch that day that meets your Walking limits. ${o.icons?'The icons are everything that fits at some point that day. '+icon+' ':''}Change the limits in Settings, under Activities.`],
   jobs:()=>['Around the house','Only the jobs that the next few days of weather call for. Tick one off and it stays away until the next time. Pick the jobs and their limits in Settings, under House and yard jobs.'],
   wheel:()=>['24-hour clock',nowLine()+'</p><p>'+key()],
   today:()=>['Today','Average temperature, strongest wind and highest chance of rain or snow in each part of the day. Inches are for that part alone.'],
   five:()=>['5 days',`Big number is the high, small is the low. Blue boxes are the highest chance of rain or snow.${K.length?` ${K.map((k,i)=>`${i?'the ':'The '}${k=='rain'?'drop':'purple snowflake'} is inches of ${k}`).join(', ')}, midnight to midnight${D.some(x=>K.some(k=>!x[k]||x[k].part))?'. A dash or a plus means weather.gov hasn’t given the whole day yet':''}.`:''} Wind is in mph, with gusts after “to”. Today’s rain, wind and dew point count only the hours left.${o.icons?'</p><p><b>Good to do:</b> '+icon:''}`],
   air:()=>['Air quality','The line is the forecast for each hour on the U.S. index, and the colors behind it are the index’s levels. Up to 50 is good, and over 100 is unhealthy for some people. The number on the line is the highest.'],
   amt:()=>['Rain and snow bars','Inches in each block of hours, usually six. A plus means weather.gov hasn’t given every hour yet.'],
   seven:()=>['7 days by time of day',`Average temperature, strongest wind and highest chance of rain or snow in each part of the day. The part under way counts only the hours left. Two arrows mean wind over 8 mph.${dash?' A dash fills in at weather.gov’s next update.':''}${o.icons&&o.act7?'</p><p><b>Good to do:</b> everything that fits at some point that day. '+icon.replace('an icon for its name','a day’s icons for their names'):''}`],
   radar:()=>['Radar',radarAbout(M.src.tz)],
   orbit:()=>['Why the Moon looks that way','Seen from above, not to scale. The thick line marks the side of the Moon we see.'],
   cal:()=>['Moon phases and calendar','Each day shows the Moon at 9 PM. Tap a day to see it up close. A shaded day has a new, quarter or full Moon.'],
   sky:()=>['Night sky','The bottom edge is the horizon in front of you. The middle is straight up, and the top is behind you.']};
  return T[k]&&T[k]()}
const aboutSheet=(M,L,o)=>`<div class="sheet"><h2>About this page<button class="ib" data-do="close" aria-label="Close">${I.x}</button></h2>${L.map(k=>safe(aboutOf,M,k,o)).map(a=>Array.isArray(a)?`<div class="fold ab"><h3>${a[0]}</h3><p>${a[1]}</p></div>`:'').join('')}<button class="wide dn" data-do="close">Done</button></div>`;
