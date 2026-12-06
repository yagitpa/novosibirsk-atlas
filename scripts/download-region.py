import urllib.request,json,pathlib,datetime,hashlib
root=pathlib.Path(__file__).resolve().parents[1]/'map'
url='https://builder.osmand.net/osm-extract/russia_novosibirsk_asia/russia_novosibirsk_asia.pbf'
req=urllib.request.Request(url,headers={'User-Agent':'NovosibirskLivingAtlas/1.0'})
with urllib.request.urlopen(req,timeout=240) as response:
    meta={'source':url,'lastModified':response.headers.get('Last-Modified'),'downloadedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'requestedAsOf':'2026-12-05','license':'ODbL 1.0','attribution':'© OpenStreetMap contributors','bbox':[82.70,54.73,83.22,55.22]}
    size=0; digest=hashlib.sha256()
    with (root/'novosibirsk-region.osm.pbf').open('wb') as f:
        while chunk:=response.read(1024*1024):
            f.write(chunk);digest.update(chunk);size+=len(chunk)
            if size%(10*1024*1024)==0: print('Downloaded',round(size/1024/1024),'MB',flush=True)
    meta.update(bytes=size,sha256=digest.hexdigest())
    (root/'download-metadata.json').write_text(json.dumps(meta,indent=2),encoding='utf-8')
    print('DONE',json.dumps(meta),flush=True)
