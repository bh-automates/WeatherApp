// ---- the i at the top right of a page: what its parts mean, kept off the page itself ----
const infoButton = p =>
  `<button class="inf" data-info="${p}" aria-label="About this page"><svg viewBox="0 0 24 24" ` +
  `aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.700h.01"/></svg>` +
  `</button>`;
// beside the first title of a page, or the last one where two or three columns sit side by side
function withInfo(h, p, last) {
  const T = [...h.matchAll(/<h2>([^]*?)<\/h2>/g)],
    m = T[last ? T.length - 1 : 0];
  return m
    ? h.slice(0, m.index) +
        `<div class="ti"><h2>${m[1]}</h2>${infoButton(p)}</div>` +
        h.slice(m.index + m[0].length)
    : `<div class="ti"><i></i>${infoButton(p)}</div>` + h;
}
// what the number of each part of the day is, and when the evening starts
const partsText = (model, t) =>
  `Morning and afternoon show their high, evening and overnight their ` +
  `low${t ? ', with the hour it comes' : ''}. The shape behind each one is how its hours warm up or ` +
  `cool down, and its color blends as they cross from one temperature band into the ` +
  `next${t ? '' : '. All seven days share one scale, so the warmest day stands highest'}. The part ` +
  `under way counts only the hours left, so its number is the high or low still to come. Its shape is ` +
  `the whole part. The evening starts at 6 PM from September to February, 7 PM from March to May and 8 ` +
  `PM from June to August.`;
function aboutOf(model, k, o) {
  const short = o.icons
      ? [
          ...new Set(
            dayActs(model, o.act)
              .flat()
              .map(x => x[2])
              .filter(Boolean)
              .flatMap(s => s.split(' and '))
          )
        ]
      : [],
    icon =
      'Tap an icon for its name and hours.' +
      (short.length
        ? ` A dashed edge means it looks good, but the ${short.join(' or ')} forecast stops before then.`
        : ''),
    dash = model.days.some(d => !d || d.per.some(x => !x)),
    D = model.days.slice(0, 5).filter(Boolean),
    K = AMOUNT_KEYS.filter(k => model.amt[k] && D.some(x => x[k] && x[k].v >= AMOUNT_KINDS[k].min));
  const T = {
    doing: () => [
      'Best times outside',
      `The best time is the longest stretch that day that meets your Walking ` +
        `limits. ${o.icons ? 'The icons are everything that fits at some point that day. ' + icon + ' ' : ''}Change ` +
        `the limits in Settings, under Activities.`
    ],
    coast: () => [
      'Tides and surf',
      `Shows for a place within ${COAST.within} miles of a NOAA tide station. The tide times and heights are NOAA’s ` +
        `predictions for that station, in feet above the average low tide; wind and storms shift the real water. ` +
        `Between a high and a low the curve is drawn as a smooth wave. The waves and the water temperature are a ` +
        `forecast for open water off the coast, not for one beach. Waves of ${SURF_SIZES[4].from} ft or more, or a beach ` +
        `warning from the weather service, turn it red.`
    ],
    tides: () => [
      'Tides by day',
      `Each day’s high and low tides from NOAA’s predictions, and the highest waves forecast that day.`
    ],
    water: () => [
      'On the water',
      `What the wind allows on a small to average lake today, from 6 AM to 9 PM: paddling with wind under ` +
        `${ON_WATER_RUNGS[0].wind} mph and gusts under ${ON_WATER_RUNGS[0].gust}, a small boat under ${ON_WATER_RUNGS[1].wind} and ` +
        `${ON_WATER_RUNGS[1].gust}, a pontoon or bigger under ${ON_WATER_RUNGS[2].wind} and ${ON_WATER_RUNGS[2].gust}. Those limits are ` +
        `the app’s own cautious choices. An hour with thunder in the forecast takes everyone off. The water ` +
        `temperature is an estimate: the average air temperature of the last ${ON_WATER.waterDays} days. It shows only ` +
        `while the lake ice estimate has nothing to say.`
    ],
    hot: () => [
      'Heat',
      `Shows when some hour of the next day feels like ${degreesText(HEAT.showsFrom)} or hotter. The levels are the ` +
        `National Weather Service’s heat index: caution from ${degreesText(HEAT_LEVELS[0].from)}, extreme caution from ` +
        `${degreesText(HEAT_LEVELS[1].from)}, danger from ${degreesText(HEAT_LEVELS[2].from)}, extreme danger from ` +
        `${degreesText(HEAT_LEVELS[3].from)}. The numbers are the weather service’s own “feels like”, measured in shade.`
    ],
    dry: () => [
      'Dry ground',
      `The app’s own estimate of how much water the top foot of open ground holds, from the rain and evaporation ` +
        `of the last ${LAKE_ICE.daysBack} days. Think of a bucket that holds ${DRY_GROUND.holds} inches: rain fills it, and each ` +
        `day’s drying takes some out, less as it empties. It shows when the bucket is under 40% full (dry), under ` +
        `20% (hard and dry) or over 85% (soaked), in the growing season only.`
    ],
    lake: () => [
      'Lake ice',
      `The app’s own estimate of how thick the ice on a small to average lake has grown, from the daily ` +
        `temperatures of the last ${LAKE_ICE.daysBack} days. Each day below freezing adds to a running total and each ` +
        `day above it takes away. The lake counts as frozen over once the total is high enough, and the ice then ` +
        `grows with the square root of the total, the way the Army Corps of Engineers estimates it. Every choice ` +
        `leans toward thinner ice. A thaw puts it back to stay off until it has been below freezing ` +
        `${LAKE_ICE.daysToRefreeze} days in a row. The ladder is the Minnesota DNR’s guideline for new, clear ice. ` +
        `It can’t see one lake’s springs, current, depth or snow cover, and ice is never 100% safe: measure it ` +
        `yourself. Switch it off in Settings, under The app’s own warnings.`
    ],
    jobs: () => [
      'Around the house',
      'Only the jobs that the next few days of weather call for. Tick one off and it stays away until the ' +
        'next time. Pick the jobs and their limits in Settings, under House and yard jobs. Opening the ' +
        'windows weighs temperature, humidity, rain, wind and air quality, but not pollen.'
    ],
    wheel: () => ['24-hour clock', nowLine() + '</p><p>' + wheelKey(model)],
    adj: () => ['Corrected by the readings', adjText(model)],
    today: () => [
      'Today',
      partsText(model, 1) +
        ' Wind is the strongest, and rain or snow the highest chance, in each part. Inches are for that part alone.' +
        (model.uv ? ' The UV tag is the highest in that part, and it’s left out when it would be 0.' : '')
    ],
    uvd: () => [
      'UV today',
      'How strong the sun’s burning rays are, with the clouds in the forecast counted in. ' +
        UV_BANDS.slice(1)
          .map(
            (b, i) =>
              `${b[0]} ${UV_BANDS[i + 2] ? 'to ' + (UV_BANDS[i + 2][0] - 1) : 'and up'} is ${b[1].toLowerCase()}`
          )
          .join(', ') +
        '. Snow, sand and water bounce more of it at you. After sunset it shows tomorrow.'
    ],
    uv: () => [
      'UV on 5 days',
      'The line is the forecast for each hour, over the colors of the UV levels. The numbers are each day’s highest. The forecast reaches about five days.'
    ],
    five: () => [
      '5 days',
      `Big number is the high. At the foot of the bar are the low, in bold, and the dew point, softer. The ` +
        `dew point says how humid the air is, and it is the day’s highest, so it can read above the low. The ` +
        `hill in a second shade is that day’s temperature from midnight to midnight, on one scale for all ` +
        `five days, so you can see when it warms up and cools down. Blue boxes are the highest chance of ` +
        `rain or ` +
        (`snow.` +
          (K.length
            ? ` ` +
              K.map(
                (k, i) =>
                  `${i ? 'the ' : 'The '}${k == 'rain' ? 'drop' : 'purple snowflake'} is inches of ${k}`
              ).join(', ') +
              `, midnight to midnight` +
              (D.some(x => K.some(k => !x[k] || x[k].part))
                ? '. A dash or a plus means weather.gov hasn’t given the whole day yet'
                : '') +
              `.`
            : '') +
          ` ${model.uv ? 'UV is the day’s highest. ' : ''}Wind `) +
        `is in mph, with gusts after “to”. Today’s ${model.uv ? 'UV, ' : ''}rain, wind and dew point count only ` +
        `the hours left.</p><p><b>Next 96 hours:</b> tap a heading to open or close its graphs. A closed one ` +
        `says what’s coming, in bold green when it stands ` +
        `out.${o.icons ? '</p><p><b>Good to do:</b> ' + icon : ''}`
    ],
    air: () => [
      'Air quality',
      'The line is the forecast for each hour on the U.S. index, and the colors behind it are the index’s ' +
        'levels. Up to 50 is good, and over 100 is unhealthy for some people. The number on the line is the ' +
        'highest.'
    ],
    amt: () => [
      'Rain and snow bars',
      'Inches in each block of hours, usually six. A plus means weather.gov hasn’t given every hour yet.'
    ],
    wind: () => [
      'Wind',
      'The line is the steady wind. The shaded part above it is how much stronger the gusts get. The arrows point the way the wind blows, every six hours.'
    ],
    press: () => [
      'Air pressure on 5 days',
      `A computer forecast, moved to meet what the nearest station measures now. The average ` +
        `is ${SHOW_CELSIUS ? '1013 millibars' : '29.92 inches'}. A dip often means a front or a storm is ` +
        `passing, and a climb means it’s clearing out.`
    ],
    baro: () => [
      'Air pressure',
      'Shown as it would be at sea level, so places can be compared and it matches the weather map. The word beside it is the change over the last three hours.'
    ],
    norm: () => [
      'How today compares',
      model.norm && !model.norm.none
        ? `Normal is the average for this date from 1991 to 2020. Normals and records are ` +
          `from ${escapeHtml(model.norm.n)}, ${model.norm.mi < 1 ? 'right by you' : model.norm.mi + ' miles away'}, with ` +
          `readings back to ${model.norm.y}.`
        : 'It shows once a station nearby with 50 years of readings has answered.'
    ],
    nums: () => [
      'More numbers',
      `Measured at the nearest airport station${model.stn ? `, ${distanceText(model.stn.mi)} away` : ''}, apart ` +
        `from gusts and severe storms, which are forecasts. Dew point says how humid it feels better than ` +
        `humidity does: under ${degreesText(50)} is dry, and over ${degreesText(65)} is sticky.`
    ],
    clouds: () => [
      'Clouds',
      'Tap Clouds, Moon or Stars to open or close it. The type is worked out, not seen by anyone. Stations ' +
        'measure how high the cloud is and how much of the sky it covers, but only up to 12,000 feet, and ' +
        'none reports the type. Higher cloud comes from a computer forecast. When the clues fit two types, ' +
        'it says so.'
    ],
    seven: () => [
      '7 days by time of day',
      `${partsText(model)} Wind is the strongest, and rain or snow the highest chance, in each ` +
        `part.${model.uv ? ' UV by the day’s name is that day’s highest. The forecast for it reaches about five days, so the last days have none.' : ''} ` +
        `Two arrows mean wind over ${WIND_STARTS[0]} ` +
        (`mph.` +
          (dash ? ' A dash fills in at weather.gov’s next update.' : '') +
          `` +
          (o.icons && o.act7
            ? '</p><p><b>Good to do:</b> everything that fits at some point that day. ' +
              icon.replace('an icon for its name', 'a day’s icons for their names')
            : '') +
          (model.secondWeek
            ? '</p><p><b>14-day:</b> the switch in the table’s corner shows one plain row a day: its high, ' +
              'its low and its highest chance of rain or snow. Days 8 to 14 come from computer models and ' +
              'are less certain, so read them for the trend, not the day.'
            : ''))
    ],
    heat: () => [
      'Heatmaps',
      'Each row is a day, and its four boxes are morning, afternoon, evening and overnight, with the high ' +
        'of the first two and the low of the last two. Tap anywhere on them for the numbers, and the same ' +
        'part of that day is marked on all four. The stronger the color, the higher the number, compared ' +
        'with the whole week and not only that day. For temperature, the coldest part of the week is palest. ' +
        'When rain or snow is under 10% all week, or the wind under 5 mph, those boxes stay pale. A dashed ' +
        'box has no forecast yet, or that part of today is already over.'
    ],
    radar: () => ['Radar', radarAbout(model.src.tz)],
    orbit: () => [
      'Why the Moon looks that way',
      'Seen from above, not to scale. The thick line marks the side of the Moon we see.'
    ],
    cal: () => [
      'Moon phases and calendar',
      'Each day shows the Moon at 9 PM. Tap a day to see it up close. A shaded day has a new, quarter or full Moon.'
    ],
    sky: () => [
      'Stars',
      'Pick a time, and the way you face. The bottom edge is the horizon in front of you. The middle is ' +
        'straight up, and the top is behind you. The clouds are drawn from the forecast for the time you ' +
        'pick: how much of the sky they cover and their type, not each cloud’s real place. Tap the cloud to ' +
        'hide them.'
    ]
  };
  return T[k] && T[k]();
}
const serviceLink = k => `<a href="${SERVICES[k][1]}" target="_blank" rel="noopener">${SERVICES[k][0]}</a>`,
  listAnd = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1]);
// K: the parts on show; o: the activity and warning choices. Gives [heading, [[what, where from], …]],
// leaving out what is empty
function sourcesOf(model, K, o) {
  const on = (...p) => p.some(k => K.includes(k)),
    act = on('doing') || (o.icons && (on('five') || (on('seven') && o.act7))),
    ski = act && model.gnd && activitiesShown(o.act).some(a => a.snow != null),
    A = serviceLink,
    row = (L, from) => {
      const w = listAnd(L.filter(x => x[0]).map(x => x[1]));
      return w && [w[0].toUpperCase() + w.slice(1), from];
    },
    all = ['wheel', 'today', 'five', 'seven', 'heat'];
  return [
    [
      'Measured',
      [
        row(
          [
            [on('wheel'), 'readings behind the big number'],
            [on('adj'), 'today’s earlier hours']
          ],
          `Airport weather stations, through ${A('iem')}. ${A('gov')} is the backup.`
        ),
        row(
          [
            [on('baro', 'press', 'nums'), 'air pressure now'],
            [on('nums'), 'dew point, humidity, visibility'],
            [on('nums', 'clouds'), 'height of low clouds']
          ],
          `A nearby airport station, through ${A('gov')}.`
        ),
        row([[on('norm'), 'normals and records']], `The nearest long-running station, from the ${A('rcc')}.`),
        row(
          [[ski && model.gnd.s, 'snow on the ground']],
          `Stations and volunteers near you, from the ${A('rcc')}.`
        ),
        row([[on('radar'), 'the radar picture of now']], `U.S. weather radars, through ${A('iem')}.`),
        row(
          [[on('radar'), 'wind and pressure on the weather map']],
          `Airport weather stations, through ${A('iem')}.`
        ),
        row([[on('radar'), 'clouds on the weather map']], `NOAA’s satellites, through ${A('now')}.`)
      ]
    ],
    [
      'Forecast',
      [
        row(
          [
            [act || on(...all, 'temp', 'jobs'), 'temperature'],
            [on('five', 'temp'), 'dew point'],
            [act || on(...all, 'pop', 'radar', 'jobs'), 'chance of rain or snow'],
            [
              ((model.amt.rain || model.amt.snow) && on('today', 'five', 'amt')) || on('jobs'),
              'rain and snow amounts'
            ],
            [act || on('wheel', 'today', 'pop', 'seven', 'heat', 'clouds', 'sky'), 'cloud cover'],
            [act || on(...all, 'wind', 'jobs'), 'wind'],
            [on('nums', 'five', 'wind'), 'gusts'],
            [o.off > 0, 'official warnings']
          ],
          `The National Weather Service, from ${A('gov')}.`
        ),
        row(
          [
            [on('wheel', 'today', 'uvd', 'five', 'uv', 'seven'), 'UV'],
            [act || on('air', 'jobs') || o.airW, 'air quality']
          ],
          `${A('cams')}, through ${A('om')} (${A('by')}). One number for an area about 28 miles wide.`
        ),
        row(
          [
            [on('baro', 'press'), 'air pressure ahead'],
            [on('clouds', 'sky'), 'cloud heights']
          ],
          `NOAA’s computer models, through ${A('om')} (${A('by')}).`
        ),
        row(
          [[on('seven') && model.secondWeek, 'highs, lows and rain chances for days 8 to 14']],
          `Computer weather models, through ${A('om')} (${A('by')}).`
        ),
        row([[on('nums'), 'severe storm risk']], `NOAA’s ${A('spc')}.`),
        row(
          [[(on('coast') || on('tides')) && model.coast, 'tide times and heights']],
          `Predictions from ${A('tides')}.`
        ),
        row(
          [[(on('coast') || on('tides')) && model.coast, 'waves and water temperature']],
          `The marine forecast, through ${A('om')} (${A('by')}).`
        ),
        row(
          [
            [
              on('lake') && model.lake,
              'daily temperatures, snowfall, rain and evaporation of the last three months, for lake ice, on the water and dry ground'
            ]
          ],
          `Computer weather models, through ${A('om')} (${A('by')}).`
        ),
        row(
          [[ski && model.gnd.v, 'snow on the ground in the days ahead']],
          `The European model (ECMWF), through ${A('om')} (${A('by')}).`
        ),
        row(
          [[on('radar'), 'the later radar pictures']],
          `NOAA’s ${A('hrrr')} computer model, through ${A('iem')}.`
        ),
        row(
          [[on('radar'), 'fronts, highs and lows']],
          `Drawn by forecasters at NOAA’s ${A('wpc')}, both the map of now and the days ahead.`
        )
      ]
    ],
    [
      'Worked out by this app',
      [
        row(
          [[on('wheel'), 'the big number between readings']],
          'The nearby readings, moved along with the forecast. It then says Estimated.'
        ),
        row(
          [[on('adj'), 'today’s temperatures and dew points']],
          `${A('gov')}’s forecast, moved toward what the stations measure. The shares were worked out from its ` +
            `past forecasts and past readings, both kept by ${A('iem')}.`
        ),
        row([[on('wheel'), 'feels like']], 'Temperature, wind, sun and humidity.'),
        row(
          [
            [act, 'good times outside'],
            [on('jobs'), 'jobs around the house']
          ],
          'The forecast, checked against the limits in Settings.'
        ),
        row(
          [[on('clouds', 'sky'), 'cloud type']],
          'How high the clouds are, how much of the sky they cover, the temperature, and any rain or snow.'
        ),
        row([[o.iceW, 'the possible ice warning']], 'Rain or a thaw in the forecast, and then a freeze.'),
        row([[on('radar'), 'pressure lines on the weather map']], 'Drawn between the airport readings.'),
        row(
          [
            [on('wheel'), 'sunrise and sunset'],
            [on('moon', 'orbit', 'cal'), 'the Moon'],
            [on('sky'), 'where the stars and planets are']
          ],
          `Standard astronomy ` +
            (`formulas.` +
              (on('moon', 'orbit', 'cal') ? ` The Moon’s face is made from a map by ${A('moon')}.` : '') +
              `` +
              (on('sky') ? ` The star map is from ${A('d3')}.` : ''))
        )
      ]
    ]
  ]
    .map(([h, L]) => [h, L.filter(Boolean)])
    .filter(g => g[1].length);
}
const sourcesHtml = (model, K, o) => {
  const G = sourcesOf(model, K, o);
  return G.length
    ? `<div class="fold ab" id="srcs" tabindex="-1">` +
        `<h3>Sources</h3>${G.map(([h, L]) => `<h4>${h}</h4>${L.map(([a, b]) => `<p><b>${a}:</b> ${b}</p>`).join('')}`).join('')}</div>`
    : '';
};
const aboutSheet = (model, L, o) => {
  const src = drawSafely(sourcesHtml, model, L, o);
  return (
    `<div class="sheet"><h2>About this ` +
    `page${src ? '<button class="toS" data-do="srcs">Sources</button>' : ''}<button class="ib" ` +
    `data-do="close" aria-label="Close">${UI_ICONS.x}</button>` +
    `</h2>${L.map(k => drawSafely(aboutOf, model, k, o))
      .map(a => (Array.isArray(a) ? `<div class="fold ab"><h3>${a[0]}</h3><p>${a[1]}</p></div>` : ''))
      .join('')}${src}<button ` +
    `class="wide dn" data-do="close">Done</button></div>`
  );
};
