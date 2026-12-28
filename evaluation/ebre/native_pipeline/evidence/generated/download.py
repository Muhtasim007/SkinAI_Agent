import json,urllib.request,subprocess,hashlib
from pathlib import Path
out=Path('tmp/native-pipeline');repo='Qwen/Qwen3-8B-GGUF'
info=json.load(urllib.request.urlopen('https://huggingface.co/api/models/'+repo+'?blobs=true',timeout=60))
f=next(s for s in info['siblings'] if s['rfilename']=='Qwen3-8B-Q4_K_M.gguf')
meta=dict(repo=repo,revision=info['sha'],file=f['rfilename'],size=f['size'],sha256=f['lfs']['sha256'])
meta['url']='https://huggingface.co/'+repo+'/resolve/'+meta['revision']+'/'+meta['file']
(out/'model.json').write_text(json.dumps(meta,indent=2));print(json.dumps(meta),flush=True)
target=out/meta['file'];assert not target.exists()
r=subprocess.run(['curl.exe','-L','--fail','--retry','2','--max-time','3600','--output',str(target),meta['url']],stdout=subprocess.PIPE,stderr=(out/'download.log').open('wb'));r.check_returncode()
h=hashlib.sha256()
with target.open('rb') as stream:
 for block in iter(lambda:stream.read(8*1024*1024),b''):h.update(block)
assert target.stat().st_size==meta['size'] and h.hexdigest()==meta['sha256'];print('Pinned model verified',flush=True)
