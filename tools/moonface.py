# makes src/assets/moon.webp, the near side of the Moon as seen from Earth, north up, from NASA's color map (CGI Moon Kit, lroc_color_2k.jpg, centered on 0 degrees longitude)
# usage: python3 moonface.py map.png out.webp [size]. The map may have black bars above and below, as in a browser window
import sys,numpy as np
from PIL import Image
im=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float);rows=np.where(im.mean((1,2))>60)[0];im=im[rows[0]:rows[-1]+1];H,W=im.shape[:2];print('map',W,H)
N=int(sys.argv[3]) if len(sys.argv)>3 else 360;S=4;n=N*S;c=(np.arange(n)+.5)/n*2-1;x,y=np.meshgrid(c,-c);r2=x*x+y*y;R=.997;z=np.sqrt(np.clip(R*R-r2,0,None));lat=np.arcsin(np.clip(y/R,-1,1));lon=np.arctan2(x,z)
u=(lon/(2*np.pi)+.5)*W-.5;v=(.5-lat/np.pi)*H-.5;u0=np.floor(u).astype(int);v0=np.floor(v).astype(int);fu=(u-u0)[...,None];fv=(v-v0)[...,None];at=lambda a,b:im[np.clip(a,0,H-1),b%W]
c3=at(v0,u0)*(1-fu)*(1-fv)+at(v0,u0+1)*fu*(1-fv)+at(v0+1,u0)*(1-fu)*fv+at(v0+1,u0+1)*fu*fv
L=c3@np.array([.3,.59,.11]);inn=r2<R*R;lo,hi=np.percentile(L[inn],[1.5,98.5]);t=np.clip((L-lo)/(hi-lo),0,1.12);print(lo,hi)
# the app's own warm moon color: dark plains to bright highlands, a touch of the map's own hue, and a little darker toward the edge so it looks round
stops=np.array([[0,146,138,124],[.35,184,176,159],[.7,229,221,202],[1,248,243,228],[1.12,255,252,243]]);col=np.stack([np.interp(t,stops[:,0],stops[:,k]) for k in (1,2,3)],-1)
hue=c3-L[...,None];col=col+hue*.5;col*=(.80+.20*np.sqrt(z/R))[...,None]
A=(inn*255.)[...,None];p=np.concatenate([np.clip(col,0,255)*(A>0),A],-1).reshape(N,S,N,S,4).mean((1,3));a=p[...,3:]/255;rgb=np.where(a>0,p[...,:3]/np.maximum(a,1e-6),0)
Image.fromarray(np.concatenate([np.clip(rgb,0,255),p[...,3:]],-1).round().astype('uint8'),'RGBA').save(sys.argv[2],quality=80,method=6,alpha_quality=90)
