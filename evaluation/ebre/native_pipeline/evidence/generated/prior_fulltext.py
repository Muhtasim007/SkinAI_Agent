import re,urllib.request
from pathlib import Path
out=Path('tmp/native-pipeline')
for tail in ['v1.html','v1.pdf']:
 url='https://www.researchsquare.com/article/rs-11885980/'+tail
 try:
  with urllib.request.urlopen(url,timeout=45) as r:body=r.read();content=r.headers.get('content-type')
  (out/('related-'+tail)).write_bytes(body);print(tail,content,len(body))
  if 'html' in (content or ''):print(re.findall(r'https[^\s<>\"]+\.pdf[^\s<>\"]*',body.decode(errors='replace'))[:4])
 except Exception as e:print(tail,type(e).__name__,str(e))
