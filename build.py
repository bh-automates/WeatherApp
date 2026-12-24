# builds index.html, sw.js and the manifest from src/ (needs fonttools, brotli and the Carlito font)
import subprocess,base64,json,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def font(p):
    subprocess.run(['pyftsubset',p,'--unicodes=U+20-7E,U+A0,U+B0,U+2013,U+2018,U+2019,U+201C,U+201D,U+2026','--flavor=woff2','--layout-features=kern,lnum','--output-file=/tmp/f.woff2'],check=True)
    return base64.b64encode(open('/tmp/f.woff2','rb').read()).decode()
F='/usr/share/fonts/truetype/crosextra/Carlito-'
face=''.join(f"@font-face{{font-family:Carlito;font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{font(F+n+'.ttf')})}}" for w,n in((400,'Regular'),(700,'Bold')))
css=face+open('src/app.css').read(); assert '<' not in css and '&' not in css
js='\n'.join(open(f'src/{x}.js').read() for x in('data','core','app')); assert '</script' not in js
site='''<meta name="description" content="A 24-hour weather wheel, 5 days and 7 days by time of day, from weather.gov."><meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#121417" media="(prefers-color-scheme:dark)">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="apple-mobile-web-app-title" content="Weather">
'''
page=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Weather</title>
{site}<style id="css">{css}</style></head>
<body><div id="app"></div><dialog id="set" aria-label="Settings"></dialog>
<script>
{js}</script></body></html>'''
open('index.html','w').write(page)
json.dump({"name":"Weather","short_name":"Weather","start_url":"./","scope":"./","display":"standalone","background_color":"#ffffff","theme_color":"#ffffff","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]},open('manifest.webmanifest','w'))
import shutil;shutil.copy('src/sw.js','sw.js')
