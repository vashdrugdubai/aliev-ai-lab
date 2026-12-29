import re,subprocess,urllib.request,concurrent.futures as cf
V=[l.split() for l in open('.github/ads/v.txt')]
H={'Referer':'https://alievai.com/kabinet','User-Agent':'Mozilla/5.0'}
def get(u,ref=None):
    h=dict(H); 
    if ref: h['Referer']=ref
    return urllib.request.urlopen(urllib.request.Request(u,headers=h),timeout=60).read().decode()
def one(v):
    try:
        e=get('https://iframe.mediadelivery.net/embed/834528/'+v[1]); m=re.search(r'https://[a-z0-9.-]+/[0-9a-f-]{36}/playlist\.m3u8[^"\'\s<]*',e).group(0)
        L=get(m,'https://iframe.mediadelivery.net/').splitlines(); c=[(int(re.search(r'BANDWIDTH=(\d+)',l).group(1)),L[i+1]) for i,l in enumerate(L) if 'BANDWIDTH=' in l]
        s=min(c)[1]; s=s if s.startswith('http') else m.split('?')[0].rsplit('/',1)[0]+'/'+s
        r=subprocess.run(['ffmpeg','-v','info','-headers','Referer: https://iframe.mediadelivery.net/\r\n','-i',s,'-map','0:a','-map','0:v','-af','silencedetect=noise=-50dB:d=2,volumedetect','-f','null','-'],capture_output=True,text=True)
        E=r.stderr; er=[x for x in E.splitlines() if re.search(r'error|corrupt|invalid',x,re.I)][:2]
        z=[f'{float(a):.1f}+{float(d):.1f}s' for a,d in re.findall(r'silence_start: ([\d.-]+)[\s\S]*?silence_duration: ([\d.]+)',E)]
        t=re.findall(r'time=(\d+:\d+:[\d.]+)',E)[-1]; return f"{v[0]} len {t} rc {r.returncode} {re.findall(r'(mean_volume: \S+)',E)} {re.findall(r'(max_volume: \S+)',E)} silence {z} err {er}"
    except Exception as x: return f'{v[0]} FAIL {x!r}'
with cf.ThreadPoolExecutor(4) as p:
    for x in p.map(one,V): print('S|',x,flush=True)
