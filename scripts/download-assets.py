import urllib.request, urllib.parse, json, pathlib, concurrent.futures, time, re
ROOT=pathlib.Path(__file__).resolve().parents[1]
A=ROOT/'public'/'assets'; A.mkdir(parents=True,exist_ok=True)
HEAD={'User-Agent':'NovosibirskLivingAtlas/1.0 (educational local atlas; asset attribution retained)'}
def get(url):
    req=urllib.request.Request(url,headers=HEAD)
    with urllib.request.urlopen(req,timeout=75) as r:return r.read()
def api(base,params):return json.loads(get(base+'?'+urllib.parse.urlencode(params)))
def photo(item):
    ident,title=item
    try:
        p=api('https://en.wikipedia.org/w/api.php',{'action':'query','titles':title,'prop':'pageimages|coordinates','pithumbsize':'960','pilicense':'free','format':'json'})
        p=next(iter(p['query']['pages'].values()))
        filename=p['pageimage']
        c=api('https://commons.wikimedia.org/w/api.php',{'action':'query','titles':'File:'+filename,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':'960','format':'json'})
        ii=next(iter(c['query']['pages'].values()))['imageinfo'][0]
        url=ii.get('thumburl',ii['url']); data=get(url)
        if len(data)<4000:raise ValueError('Photo too small')
        ext='.png' if data[:4]==b'\x89PNG' else '.jpg'
        (A/(ident+ext)).write_bytes(data)
        m=ii.get('extmetadata',{})
        clean=lambda k: re.sub('<[^>]+>','',m.get(k,{}).get('value',''))
        out={'id':ident,'path':'/assets/'+ident+ext,'file':filename,'source':ii['descriptionurl'],'imageUrl':url,'author':clean('Artist'),'license':clean('LicenseShortName'),'licenseUrl':clean('LicenseUrl'),'photoDate':clean('DateTimeOriginal'),'coordinates':p.get('coordinates',[]),'bytes':len(data)}
        print('PHOTO',ident,len(data),out['license'],flush=True)
        return out
    except Exception as e:
        print('PHOTO FAILED',ident,str(e),flush=True);return {'id':ident,'error':str(e)}
def texture(name):
    result=[]
    try:
        d=json.loads(get('https://api.polyhaven.com/files/'+name))
        for channel in ['Diffuse','nor_gl','rough']:
            item=d[channel]['1k']['jpg']; target=f'{name}-{channel}.jpg'
            data=get(item['url']);(A/target).write_bytes(data)
            result.append({'id':name,'channel':channel,'path':'/assets/'+target,'url':item['url'],'license':'CC0','source':'https://polyhaven.com/a/'+name,'bytes':len(data)})
        print('TEXTURE',name,flush=True)
    except Exception as e:print('TEXTURE FAILED',name,str(e),flush=True)
    return result
photos=[('opera','Novosibirsk Opera and Ballet Theatre'),('station','Novosibirsk-Glavny railway station'),('chapel','Saint Nicholas Chapel, Novosibirsk'),('cathedral','Alexander Nevsky Cathedral, Novosibirsk'),('bridge','Bugrinsky Bridge'),('akadempark','Akadempark'),('zoo','Novosibirsk Zoo')]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
    results=list(ex.map(photo,photos))
(A/'photo-credits.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
    textures=sum(list(ex.map(texture,['stone_wall','aerial_grass_rock'])),[])
(A/'texture-credits.json').write_text(json.dumps(textures,indent=2),encoding='utf-8')
