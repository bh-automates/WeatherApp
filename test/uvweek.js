// made-up UV for the sample week: five days known, then nothing, as from the real source
{const k=id(here()),pk=[9.2,8.4,4.1,10.3,8.8];S.air[k].uv=S.data[k].hours.map((x,i)=>{const d=Math.floor(i/24);return d>4?null:Math.max(0,pk[d]*Math.exp(-(((x.h+.5-13.3)/3.1)**2)))});S.warn.air=false}
