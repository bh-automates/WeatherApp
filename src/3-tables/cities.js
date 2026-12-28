const US_CITIES = (
  'New York 40.71 -74.01|Los Angeles 34.05 -118.24|Chicago 41.88 -87.63|Houston 29.76 -95.37|Phoenix ' +
  '33.45 -112.07|Philadelphia 39.95 -75.17|San Antonio 29.42 -98.49|San Diego 32.72 -117.16|Dallas ' +
  '32.78 -96.8|Austin 30.27 -97.74|Jacksonville 30.33 -81.66|Columbus 39.96 -83|Charlotte 35.23 -80.84|' +
  'San Francisco 37.77 -122.42|Indianapolis 39.77 -86.16|Seattle 47.61 -122.33|Denver 39.74 -104.99|' +
  'Washington 38.9 -77.04|Boston 42.36 -71.06|El Paso 31.76 -106.49|Nashville 36.16 -86.78|Detroit ' +
  '42.33 -83.05|Oklahoma City 35.47 -97.52|Portland 45.52 -122.68|Las Vegas 36.17 -115.14|Memphis ' +
  '35.15 -90.05|Louisville 38.25 -85.76|Milwaukee 43.04 -87.91|Albuquerque 35.08 -106.65|Tucson 32.22 ' +
  '-110.97|Fresno 36.74 -119.79|Sacramento 38.58 -121.49|Kansas City 39.1 -94.58|Atlanta 33.75 -84.39|' +
  'Omaha 41.26 -95.93|Raleigh 35.78 -78.64|Miami 25.76 -80.19|Minneapolis 44.98 -93.27|Tulsa 36.15 ' +
  '-95.99|Tampa 27.95 -82.46|New Orleans 29.95 -90.07|Wichita 37.69 -97.34|Cleveland 41.5 -81.69|St. ' +
  'Louis 38.63 -90.2|Pittsburgh 40.44 -80|Cincinnati 39.1 -84.51|Orlando 28.54 -81.38|Lincoln 40.81 ' +
  '-96.68|Buffalo 42.89 -78.88|Boise 43.62 -116.2|Spokane 47.66 -117.43|Des Moines 41.59 -93.62|Salt ' +
  'Lake City 40.76 -111.89|Little Rock 34.75 -92.29|Birmingham 33.52 -86.8|Rochester 44.02 -92.47|' +
  'Fargo 46.88 -96.79|Sioux Falls 43.55 -96.73|Bismarck 46.81 -100.78|Rapid City 44.08 -103.23|' +
  'Billings 45.78 -108.5|Duluth 46.79 -92.1|Madison 43.07 -89.4|Green Bay 44.51 -88.02|Eau Claire ' +
  '44.81 -91.5|Wausau 44.96 -89.63|La Crosse 43.8 -91.24|St. Cloud 45.56 -94.16|Grand Forks 47.93 ' +
  '-97.03|Brainerd 46.36 -94.2|Aberdeen 45.46 -98.49|Marquette 46.54 -87.4|Grand Rapids 42.96 -85.67|' +
  'Springfield 37.21 -93.29|Knoxville 35.96 -83.92|Richmond 37.54 -77.44|Charleston 32.78 -79.93|' +
  'Savannah 32.08 -81.09|Jackson 32.3 -90.18|Mobile 30.69 -88.04|Shreveport 32.53 -93.75|Lubbock 33.58 ' +
  '-101.86|Amarillo 35.2 -101.83|Corpus Christi 27.8 -97.4|Albany 42.65 -73.76|Syracuse 43.05 -76.15|' +
  'Burlington 44.48 -73.21|Bangor 44.8 -68.77|Portland 43.66 -70.26|Hartford 41.77 -72.67|Cheyenne ' +
  '41.14 -104.82|Casper 42.87 -106.31|Missoula 46.87 -113.99|Great Falls 47.5 -111.3|Reno 39.53 ' +
  '-119.81|Flagstaff 35.2 -111.65|Grand Junction 39.06 -108.55|Eugene 44.05 -123.09|Medford 42.33 ' +
  '-122.87|Davenport 41.52 -90.58|Cedar Rapids 41.98 -91.67|Sioux City 42.5 -96.4|North Platte 41.12 ' +
  '-100.77|Dodge City 37.75 -100.02'
)
  .split('|')
  .map(x => {
    const a = x.split(' ');
    return { lon: +a.pop(), lat: +a.pop(), n: a.join(' ') };
  });
// ---- the weather map: highs, lows, fronts, lines of equal pressure, satellite clouds and measured wind ----
const CANADA_CITIES = (
  'Toronto 43.65 -79.38|Montreal 45.5 -73.57|Winnipeg 49.9 -97.14|Regina 50.45 -104.62|Calgary 51.05 ' +
  '-114.07|Vancouver 49.28 -123.12|Thunder Bay 48.38 -89.25|Sudbury 46.49 -81.01|Quebec City 46.81 ' +
  '-71.21|Halifax 44.65 -63.58|Monterrey 25.69 -100.32|Hermosillo 29.07 -110.96|Chihuahua 28.63 -106.07'
)
  .split('|')
  .map(x => {
    const a = x.split(' ');
    return { lon: +a.pop(), lat: +a.pop(), n: a.join(' ') };
  });
const STATE_NAMES = Object.fromEntries(
  (
    'AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC ' +
    'District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS ' +
    'Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS ' +
    'Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New ' +
    'Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,' +
    'RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA ' +
    'Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'
  )
    .split(',')
    .map(x => [x.slice(0, 2), x.slice(3)])
);
