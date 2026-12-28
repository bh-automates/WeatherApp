import subprocess,base64,re,json,sys,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def font(p):
    subprocess.run(['pyftsubset',p,'--unicodes=U+20-7E,U+A0,U+B0,U+F6,U+2013,U+2018,U+2019,U+201C,U+201D,U+2026','--flavor=woff2','--layout-features=kern,lnum','--output-file=/tmp/f.woff2'],check=True)
    return base64.b64encode(open('/tmp/f.woff2','rb').read()).decode()
F='/usr/share/fonts/truetype/crosextra/Carlito-'
face=''.join(f"@font-face{{font-family:Carlito;font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{font(F+n+'.ttf')})}}" for w,n in((400,'Regular'),(700,'Bold')))
css=face+':root{--face:url(data:image/webp;base64,'+base64.b64encode(open('src/moon.webp','rb').read()).decode()+')}'+open('src/app.css').read()+open('src/extra.css').read()+open('src/doing.css').read()+open('src/tour.css').read()+open('src/macro.css').read(); assert '<' not in css and '&' not in css
js='\n'.join(open(f'src/{x}.js').read() for x in('data','core','stars','sky','extra','doing','plan','icons','own','now','fade','macro','wmap','ice','about','tour','add','app')); assert '</script' not in js
def page(snap,head):
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Weather</title>
{head}<style id="css">{css}</style></head>
<body><div id="app"></div><dialog id="set" aria-label="Settings"></dialog>
<script>
{snap}{js}</script></body></html>'''
os.makedirs('dist/site',exist_ok=True);os.makedirs('dist/preview',exist_ok=True)
site='''<meta name="description" content="A 24-hour weather wheel, 5 days and 7 days by time of day, from weather.gov."><meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#121417" media="(prefers-color-scheme:dark)">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="apple-mobile-web-app-title" content="Weather"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
'''
open('dist/site/index.html','w').write(page('',site))
snap=json.load(open('test/snap.json'))
pre='<meta name="claude:search" content="Working preview of a weather app: a tappable 24-hour wheel, today in four parts, 5-day temperatures and rain, 72-hour curves and a 7-day table by time of day, in three tabs. Shows one saved weather.gov forecast.">\n'
open('dist/preview/index.html','w').write(page('window.SNAP='+json.dumps(snap,separators=(',',':'))+';\n',pre))
json.dump({"name":"Weather","short_name":"Weather","description":"A 24-hour weather wheel, 5 days and 7 days by time of day","start_url":"./","scope":"./","display":"fullscreen","background_color":"#ffffff","theme_color":"#ffffff","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open('dist/site/manifest.webmanifest','w'))
import shutil;shutil.copy('src/sw.js','dist/site/sw.js')
if os.path.exists('src/zips'):shutil.copytree('src/zips','dist/site/zips',dirs_exist_ok=True)
if os.path.exists('src/tour-radar.webp'):shutil.copy('src/tour-radar.webp','dist/site/')
print({f:os.path.getsize(f'dist/{f}/index.html') for f in('site','preview')})
