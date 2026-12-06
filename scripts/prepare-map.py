import osmium,json,math,pathlib,collections,html,datetime,os
from shapely.geometry import shape,mapping,box
from shapely import make_valid
ROOT=pathlib.Path(__file__).resolve().parents[1]; OUT=ROOT/'map'; AS=ROOT/'public'/'assets'
os.chdir(ROOT)
BBOX=[82.70,54.73,83.22,55.22]; crop=box(*BBOX)
factory=osmium.geom.GeoJSONFactory(); features=[]; counts=collections.Counter(); errors=0
def category(t):
    if 'building' in t or 'building:part' in t:return 'building'
    if t.get('natural')=='water' or t.get('waterway')=='riverbank':return 'water'
    if t.get('boundary')=='administrative' and t.get('name')=='Новосибирск':return 'boundary'
    if t.get('landuse') in ['forest','grass','meadow','recreation_ground'] or t.get('natural')=='wood' or t.get('leisure') in ['park','garden','nature_reserve']:return 'green'
    if 'highway' in t:return 'road'
    if t.get('railway')=='rail':return 'rail'
    if t.get('waterway')=='river':return 'river'
    if t.get('tourism') in ['attraction','museum','zoo','viewpoint'] or 'historic' in t or t.get('amenity') in ['theatre','place_of_worship']:return 'poi'
def add(ident,t,g,kind):
    global errors
    try:
        geom=shape(g)
        if not geom.intersects(crop):return
        if not geom.is_valid:geom=make_valid(geom)
        geom=geom.intersection(crop)
        if geom.is_empty:return
        if geom.geom_type=='GeometryCollection':
            geom=max(geom.geoms,key=lambda x:x.area)
        props=dict(t);props['layer']=kind
        features.append({'type':'Feature','id':ident,'properties':props,'geometry':mapping(geom)})
        counts[kind]+=1
    except Exception:errors+=1
class Reader(osmium.SimpleHandler):
    def node(self,n):
        t=dict(n.tags);k=category(t)
        if k=='poi' and crop.covers(shape({'type':'Point','coordinates':[n.lon,n.lat]})):
            add('node/'+str(n.id),t,{'type':'Point','coordinates':[n.lon,n.lat]},k)
    def way(self,w):
        t=dict(w.tags);k=category(t)
        if k not in ['road','rail','river','poi']:return
        try:
            if not any(BBOX[0]<=n.lon<=BBOX[2] and BBOX[1]<=n.lat<=BBOX[3] for n in w.nodes):return
            add('way/'+str(w.id),t,json.loads(factory.create_linestring(w)),k)
        except Exception:pass
    def area(self,a):
        t=dict(a.tags);k=category(t)
        if k not in ['building','water','green','boundary','poi']:return
        try:
            # Bounding precheck avoids parsing most of the oblast's geometry.
            if not any(BBOX[0]<=n.lon<=BBOX[2] and BBOX[1]<=n.lat<=BBOX[3] for r in a.outer_rings() for n in r):return
            add(('way/' if a.from_way() else 'relation/')+str(a.orig_id()),t,json.loads(factory.create_multipolygon(a)),k)
        except Exception:pass
print('Reading regional PBF and assembling polygon relations...',flush=True)
r=osmium.io.Reader('map/novosibirsk-region.osm.pbf');header=r.header();r.close()
meta=json.loads((OUT/'download-metadata.json').read_text())
meta['databaseTimestamp']=header.get('osmosis_replication_timestamp') or header.get('timestamp') or None
meta['generator']=header.get('generator');meta['dataDateNote']='Дата файла: 1 декабря 2026; дата отдельного объекта может быть старше.'
(OUT/'download-metadata.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf-8')
Reader().apply_file('map/novosibirsk-region.osm.pbf',locations=True,idx='flex_mem')
full={'type':'FeatureCollection','name':'Novosibirsk - OSM 2026','bbox':BBOX,'license':'ODbL-1.0','features':features}
(OUT/'novosibirsk-full.geojson').write_text(json.dumps(full,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
pois=[f for f in features if f['properties'].get('tourism') or f['properties'].get('historic') or f['properties'].get('amenity') in ['theatre','place_of_worship']]
(OUT/'key-objects-osm.geojson').write_text(json.dumps({'type':'FeatureCollection','features':pois},ensure_ascii=False,separators=(',',':')),encoding='utf-8')
for f in features:
    n=f['properties'].get('name','')
    if any(s in n.lower() for s in ['оперы и балета','александра невского','новосибирск-глав','академпарк','бугринский мост','часовня николая']):
        c=shape(f['geometry']).centroid
        print('LANDMARK',f['id'],n,round(c.x,7),round(c.y,7),flush=True)
demo=[]
for f in features:
    p=f['properties'];k=p['layer'];g=shape(f['geometry'])
    if k=='poi':continue
    if k=='road' and p.get('highway') in ['footway','path','steps','cycleway','track','service','pedestrian','corridor','construction','proposed']:continue
    if k=='building' and (g.area<0.000000025 or p.get('building') in ['garage','garages','shed','roof','yes:ruins']):continue
    tolerance=0.000015 if k in ['green','water'] else 0.000008
    sf={'type':'Feature','id':f['id'],'properties':{a:b for a,b in p.items() if a in ['layer','name','building','building:levels','height','highway','bridge','railway','natural','water']},'geometry':mapping(g.simplify(tolerance,preserve_topology=True))}
    demo.append(sf)
(AS/'city.json').write_text(json.dumps({'type':'FeatureCollection','bbox':BBOX,'metadata':meta,'features':demo},ensure_ascii=False,separators=(',',':')),encoding='utf-8')
# Print-ready SVG. Project longitude with cosine latitude for uniform local scale.
cos=math.cos(math.radians(54.98));W=12000;H=round((BBOX[3]-BBOX[1])/((BBOX[2]-BBOX[0])*cos)*W)
def xy(pt):return ((pt[0]-BBOX[0])/(BBOX[2]-BBOX[0])*W,(BBOX[3]-pt[1])/(BBOX[3]-BBOX[1])*H)
def path(g):
    typ=g['type'];c=g['coordinates'];out=[]
    rings=([c] if typ=='LineString' else c if typ in ['MultiLineString','Polygon'] else [r for p in c for r in p] if typ=='MultiPolygon' else [])
    for ring in rings:
        if len(ring)<2:continue
        pts=[xy(p) for p in ring];out.append('M'+' L'.join(f'{x:.2f},{y:.2f}' for x,y in pts)+(' Z' if 'Polygon' in typ else ''))
    return ' '.join(out)
styles={'green':'fill="#9ba780" stroke="none"','water':'fill="#52888b" stroke="none"','river':'fill="none" stroke="#52888b" stroke-width="3"','building':'fill="#ae9a7a" stroke="none"','road':'fill="none" stroke="#f8ebd2" stroke-width="2"','rail':'fill="none" stroke="#79674c" stroke-width="1.4"','boundary':'fill="none" stroke="#8f6341" stroke-width="4" stroke-dasharray="18 12"'}
svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><title>Новосибирск - векторная карта OSM, декабрь 2026</title><rect width="{W}" height="{H}" fill="#ded3ad"/>']
for kind in ['green','water','river','building','road','rail','boundary']:
    svg.append(f'<g id="{kind}" {styles[kind]} fill-rule="evenodd">')
    for f in features:
        if f['properties']['layer']!=kind:continue
        d=path(f['geometry'])
        if d:svg.append(f'<path d="{d}"/>')
    svg.append('</g>')
svg.append(f'<text x="300" y="420" fill="#283d37" font-family="Georgia,serif" font-size="220">НОВОСИБИРСК</text><text x="310" y="580" fill="#496253" font-size="75">55° С. Ш. / 83° В. Д. / OSM 2026</text><text x="300" y="{H-160}" fill="#283d37" font-size="56">© OpenStreetMap contributors · ODbL 1.0 · Региональная выгрузка OsmAnd, 01.12.2026</text></svg>')
(OUT/'novosibirsk-full.svg').write_text('\n'.join(svg),encoding='utf-8')
summary={'features':len(features),'layers':dict(counts),'demoFeatures':len(demo),'poiFeatures':len(pois),'geometryErrors':errors,'bbox':BBOX,'svgPixels':[W,H],'projection':'Local equirectangular at 54.98 N; original GeoJSON WGS84','buildingHeightTagged':sum(1 for f in features if f['properties']['layer']=='building' and ('height' in f['properties'] or 'building:levels' in f['properties']))}
(OUT/'analysis.json').write_text(json.dumps(summary,indent=2),encoding='utf-8');print(json.dumps(summary),flush=True)
