import urllib.request,urllib.parse,json,pathlib,re
A=pathlib.Path(__file__).resolve().parents[1]/'public'/'assets'
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'NovosibirskLivingAtlas/1.0'}),timeout=60).read()
def api(p):return json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(p)))
for tex in ['stone_wall','aerial_grass_rock']:
    try:
        d=json.loads(get('https://api.polyhaven.com/files/'+tex)); print(tex,list(d),flush=True)
        key=next(k for k in d if k.lower() in ['rough','roughness'])
        item=d[key]['1k']['jpg'];(A/(tex+'-rough.jpg')).write_bytes(get(item['url']))
        credits=json.loads((A/'texture-credits.json').read_text());credits.append({'id':tex,'channel':'rough','path':'/assets/'+tex+'-rough.jpg','url':item['url'],'license':'CC0','source':'https://polyhaven.com/a/'+tex})
        (A/'texture-credits.json').write_text(json.dumps(credits,indent=2))
    except Exception as e:print('rough fail',e,flush=True)
credits=json.loads((A/'photo-credits.json').read_text(encoding='utf-8'))
for ident,term,fixed in [('station','Novosibirsk Railway Station','File:Novosibirsk Railway Station.jpeg'),('akadempark','Akadempark towers',''),('zoo','Novosibirsk zoo entrance','')]:
    try:
        if fixed:title=fixed
        else:
            found=api({'action':'query','list':'search','srsearch':term,'srnamespace':'6','srlimit':'3','format':'json'})
            title=found['query']['search'][0]['title']; print('SELECTED',ident,title.encode('ascii','backslashreplace').decode(),flush=True)
        q=api({'action':'query','titles':title,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':'960','format':'json'})
        ii=next(iter(q['query']['pages'].values()))['imageinfo'][0];u=ii.get('thumburl',ii['url']);data=get(u)
        (A/(ident+'.jpg')).write_bytes(data);m=ii['extmetadata'];clean=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value',''))
        credits=[c for c in credits if c['id']!=ident]+[{'id':ident,'path':'/assets/'+ident+'.jpg','file':title,'source':ii['descriptionurl'],'imageUrl':u,'author':clean('Artist'),'license':clean('LicenseShortName'),'licenseUrl':clean('LicenseUrl'),'photoDate':clean('DateTimeOriginal'),'bytes':len(data)}]
        (A/'photo-credits.json').write_text(json.dumps(credits,ensure_ascii=False,indent=2),encoding='utf-8');print('OK',ident,len(data),flush=True)
    except Exception as e:print('fail',ident,e,flush=True)
for font,file in [('Cormorant+Garamond:wght@400;500;600','display'),('Manrope:wght@400;500;600','body')]:
    try:
        css=get('https://fonts.googleapis.com/css2?family='+font+'&display=swap').decode()
        urls=re.findall(r'url\(([^)]+)\)',css)
        for i,u in enumerate(urls):
            name=f'{file}-{i}.woff2' if '.woff2' in u else f'{file}-{i}.ttf'
            (A/name).write_bytes(get(u));css=css.replace(u,'/assets/'+name)
        (A/(file+'.css')).write_text(css,encoding='utf-8');print('FONT',file,flush=True)
    except Exception as e:print('FONT fail',file,e,flush=True)
