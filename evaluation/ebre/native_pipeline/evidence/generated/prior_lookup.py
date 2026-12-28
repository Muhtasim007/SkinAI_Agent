import json,urllib.request,re
from pathlib import Path
out=Path('tmp/native-pipeline')
url='https://api.crossref.org/works/10.21203/rs.3.rs-11885980/v1'
try:
 m=json.load(urllib.request.urlopen(url,timeout=60))['message']
 r={k:m.get(k) for k in ['DOI','title','author','published','URL','link','license','abstract']}
 (out/'related-crossref.json').write_text(json.dumps(r,indent=2),encoding='utf8')
 print(json.dumps({k:r[k] for k in ['DOI','title','published','link']},indent=2))
 print(re.sub('<[^>]+>',' ',r.get('abstract') or '')[:1800])
except Exception as e:print(type(e).__name__,str(e))
