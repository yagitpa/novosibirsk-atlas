import urllib.request,urllib.parse,json,pathlib,re
p=pathlib.Path(__file__).resolve().parents[1]/'public'/'assets'
params={'action':'query','titles':'File:Technopark.jpg','prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':'960','format':'json'}
def get(u):return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'NovosibirskLivingAtlas/1.0'}),timeout=50).read()
q=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(params)))
i=next(iter(q['query']['pages'].values()))['imageinfo'][0];url=i.get('thumburl',i['url']);b=get(url)
(p/'akadempark.jpg').write_bytes(b);m=i['extmetadata'];cl=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value',''))
c=json.loads((p/'photo-credits.json').read_text(encoding='utf-8'));c=[x for x in c if x['id']!='akadempark']+[{'id':'akadempark','path':'/assets/akadempark.jpg','source':i['descriptionurl'],'author':cl('Artist'),'license':cl('LicenseShortName'),'licenseUrl':cl('LicenseUrl'),'photoDate':cl('DateTimeOriginal'),'bytes':len(b),'file':'File:Technopark.jpg'}]
(p/'photo-credits.json').write_text(json.dumps(c,ensure_ascii=False,indent=2),encoding='utf-8');print('Downloaded Akadempark',len(b))
