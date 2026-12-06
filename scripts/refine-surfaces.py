import json,pathlib
from shapely.geometry import shape,mapping
from shapely.ops import unary_union
from shapely import make_valid
p=pathlib.Path(__file__).resolve().parents[1]/'public'/'assets'/'city.json';d=json.loads(p.read_text(encoding='utf-8'))
for layer in ['water','green']:
 fs=[f for f in d['features'] if f['properties']['layer']==layer]
 geometries=[make_valid(shape(f['geometry'])) for f in fs]
 print('Union',layer,len(fs),flush=True);union=unary_union(geometries)
 d['features']=[f for f in d['features'] if f['properties']['layer']!=layer]
 for i,g in enumerate(getattr(union,'geoms',[union])):
  if g.geom_type=='Polygon':d['features'].append({'type':'Feature','id':f'derived/{layer}/{i}','properties':{'layer':layer},'geometry':mapping(g.simplify(.00001,preserve_topology=True))})
p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')),encoding='utf-8');print('Saved',len(d['features']),flush=True)
