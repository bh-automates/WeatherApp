# Builds the app from src/ into one page.
#
#   python3 build.py            build into dist/site (and dist/preview when test/snap.json is there). Changes nothing on the live site
#   python3 build.py --publish  build, then copy the site's files to the top of the repo, which is what GitHub Pages serves
#   python3 build.py --check    build, then say whether the published files match src/. Exits with 1 when they don't
#   python3 build.py --fonts    make src/assets/carlito-400.woff2 and -700.woff2 again from the Carlito font on this computer
#                               (needs fonttools and brotli). Only for a change of font or of the letters it holds
#
# A plain build needs Python alone: the two font files and the Moon's face come with the repo (src/assets), so it gives the same page everywhere.
import subprocess,base64,json,sys,os,shutil,re,datetime
os.chdir(os.path.dirname(os.path.abspath(__file__)))
ARGS=set(sys.argv[1:])
unknown=ARGS-{'--publish','--check','--fonts'}
if unknown:sys.exit('build.py does not know '+' '.join(sorted(unknown))+'. It takes --publish, --check or --fonts')
FONTS=((400,'Regular'),(700,'Bold'))
if '--fonts' in ARGS:
    for w,n in FONTS:
        subprocess.run(['pyftsubset','/usr/share/fonts/truetype/crosextra/Carlito-'+n+'.ttf','--unicodes=U+20-7E,U+A0,U+B0,U+F6,U+2013,U+2018,U+2019,U+201C,U+201D,U+2026','--flavor=woff2','--layout-features=kern,lnum',f'--output-file=src/assets/carlito-{w}.woff2'],check=True)
def b64(p):return base64.b64encode(open(p,'rb').read()).decode()
def text(p):return open(p,encoding='utf-8').read()
def under(d,end):return [d+'/'+f for f in sorted(os.listdir(d)) if f.endswith(end)]
face=''.join(f"@font-face{{font-family:Carlito;font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b64(f'src/assets/carlito-{w}.woff2')})}}" for w,n in FONTS)
css=face+':root{--face:url(data:image/webp;base64,'+b64('src/assets/moon.webp')+')}'+''.join(text(p) for p in under('src/styles','.css')); assert '<' not in css and '&' not in css
# the script: every stage folder in number order, and the files inside each in name order. Where the order inside a folder matters, the names say so
# (a table built from another table sorts after it; the files of 7-shell start with a number)
STAGES=sorted(d for d in os.listdir('src') if d[:1] in '1234567' and os.path.isdir('src/'+d))
def script():return '\n'.join(text(p) for p in [p for d in STAGES for p in under('src/'+d,'.js')])
js=script()
# ---- the version: the day the page was published, in Minnesota, and a letter for each publish that day (a, b ... z, then aa). It is one line of
# src/3-tables/version.js. --publish writes that line by itself when the page has changed since the last publish, so nobody has to remember to.
# A plain build and --check only read it, so they still give the same page everywhere
VERSION_FILE='src/3-tables/version.js'
VERSION=re.compile(r"const APP_VERSION = '([^']*)';")
def without_version(s):return VERSION.sub("const APP_VERSION = '';",s)
def next_version(old):
    try:
        import zoneinfo
        today=datetime.datetime.now(zoneinfo.ZoneInfo('America/Chicago')).date().isoformat()
    except Exception:today=datetime.date.today().isoformat()
    day,_,letters=old.partition(' ')
    if day!=today or not letters.isalpha():return today+' a'
    n=0
    for ch in letters:n=n*26+ord(ch)-96
    n,out=n+1,''
    while n:
        n,r=divmod(n-1,26)
        out=chr(97+r)+out
    return today+' '+out
# src/ is written to be read, and the page carries it as written: over the wire the spaces and comments cost about 15 KB, and nothing is risked by a tool that rewrites the script; assert '</script' not in js
def page(snap,head):
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Weather</title>
{head}<style id="css">{css}</style></head>
<body><div id="app"></div><dialog id="set" aria-label="Settings"></dialog>
<script>
{snap}{js}</script></body></html>'''
def write(p,s):open(p,'w',encoding='utf-8',newline='').write(s)
os.makedirs('dist/site',exist_ok=True)
site='''<meta name="description" content="A 24-hour weather wheel, 5 days and 7 days by time of day, from weather.gov."><meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#121417" media="(prefers-color-scheme:dark)">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" sizes="32x32" href="icon-32.png"><link rel="icon" type="image/png" sizes="192x192" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="apple-mobile-web-app-title" content="Weather"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
'''
if '--publish' in ARGS and without_version(page('',site))!=without_version(text('index.html') if os.path.exists('index.html') else ''):
    new=next_version(VERSION.search(js).group(1))
    write(VERSION_FILE,VERSION.sub(lambda m:f"const APP_VERSION = '{new}';",text(VERSION_FILE)))
    js=script()
    print('the page has changed: it is now version '+new)
write('dist/site/index.html',page('',site))
# the version by itself, in a small file the offline helper does not keep: Check for update reads it to learn what the site serves now
write('dist/site/version.json',json.dumps({'version':VERSION.search(js).group(1)}))
write('dist/site/manifest.webmanifest',json.dumps({"name":"Weather","short_name":"Weather","description":"A 24-hour weather wheel, 5 days and 7 days by time of day","start_url":"./","scope":"./","display":"fullscreen","background_color":"#ffffff","theme_color":"#ffffff","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}))
shutil.copy('src/assets/sw.js','dist/site/sw.js')
shutil.copy('src/assets/tour-radar.webp','dist/site/tour-radar.webp')
sizes={'site':os.path.getsize('dist/site/index.html')}
# the preview is the same page showing one saved forecast. It is made only when that forecast is here
if os.path.exists('test/snap.json'):
    os.makedirs('dist/preview',exist_ok=True)
    snap=json.load(open('test/snap.json',encoding='utf-8'))
    pre='<meta name="claude:search" content="Working preview of a weather app: a tappable 24-hour wheel, today in four parts, 5-day temperatures and rain, 72-hour curves and a 7-day table by time of day, in three tabs. Shows one saved weather.gov forecast.">\n'
    write('dist/preview/index.html',page('window.SNAP='+json.dumps(snap,separators=(',',':'))+';\n',pre))
    sizes['preview']=os.path.getsize('dist/preview/index.html')
print(sizes)
# what GitHub Pages serves from the top of the repo. The icon pictures there are made by tools/icon.py, and zips/ is kept by hand: neither is built here
LIVE=('index.html','manifest.webmanifest','sw.js','tour-radar.webp','version.json')
same=lambda f:os.path.exists(f) and open(f,'rb').read()==open('dist/site/'+f,'rb').read()
if '--publish' in ARGS:
    changed=[f for f in LIVE if not same(f)]
    for f in changed:shutil.copy('dist/site/'+f,f)
    print('published: '+(', '.join(changed) if changed else 'nothing had changed'))
if '--check' in ARGS:
    stale=[f for f in LIVE if not same(f)]
    if stale:sys.exit('the published files do not match src/: '+', '.join(stale)+'. Run python3 build.py --publish')
    print('the published files match src/')
