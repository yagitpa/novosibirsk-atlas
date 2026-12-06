import urllib.request,urllib.parse,json,pathlib,re
A=pathlib.Path(__file__).resolve().parents[1]/'public'/'assets'
def get(u):return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'NovosibirskLivingAtlas/1.0'}),timeout=60).read()
p={'action':'query','titles':'File:Novosibirsk Glavny Station 07-2016 img1.jpg','prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':'1200','format':'json'}
try:
 q=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(p)));i=next(iter(q['query']['pages'].values()))['imageinfo'][0];b=get(i.get('thumburl',i['url']));(A/'station.jpg').write_bytes(b);m=i['extmetadata'];cl=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value',''))
 c=json.loads((A/'photo-credits.json').read_text(encoding='utf-8'));c=[x for x in c if x['id']!='station']+[{'id':'station','path':'/assets/station.jpg','source':i['descriptionurl'],'author':cl('Artist'),'license':cl('LicenseShortName'),'licenseUrl':cl('LicenseUrl'),'photoDate':cl('DateTimeOriginal'),'bytes':len(b),'file':p['titles']}];(A/'photo-credits.json').write_text(json.dumps(c,ensure_ascii=False,indent=2),encoding='utf-8');print('Station photo updated',flush=True)
except Exception as e:print('Station',e,flush=True)
try:
 tex='red_brick_03';d=json.loads(get('https://api.polyhaven.com/files/'+tex));credits=json.loads((A/'texture-credits.json').read_text())
 for channel in ['Diffuse','nor_gl','Rough']:
  item=d[channel]['1k']['jpg'];name=tex+'-'+channel+'.jpg';(A/name).write_bytes(get(item['url']));credits.append({'id':tex,'channel':channel,'path':'/assets/'+name,'url':item['url'],'license':'CC0','source':'https://polyhaven.com/a/'+tex})
 (A/'texture-credits.json').write_text(json.dumps(credits,indent=2));print('Brick downloaded',flush=True)
except Exception as e:print('Brick',e,flush=True)
