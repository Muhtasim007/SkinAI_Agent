"""Collect complete NP1 paths without discarding the interrupted prefix."""
import argparse,hashlib,json,shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
def main(scratch,out):
    out.mkdir(parents=True,exist_ok=False);continued=scratch/'continued';old=scratch/'run'
    shutil.copytree(old,out/'interrupted-original')
    shutil.copytree(continued,out/'continued-original')
    for model in ['Qwen2.5-7B','Qwen3-8B']:
        status=json.loads((continued/(model+'-status.json')).read_bytes())
        assert status['complete'] and status['recorded']==16,status
        rows=list(map(json.loads,(continued/(model+'.jsonl')).read_bytes().splitlines()));assert len(rows)==16
        shutil.copy2(continued/(model+'.jsonl'),out/(model+'.jsonl'))
        shutil.copy2(continued/(model+'-status.json'),out/(model+'-status.json'))
        entries=[]
        if model=='Qwen2.5-7B':
            entries.extend(r for r in map(json.loads,(old/(model+'.raw')).read_bytes().splitlines()) if r['arm']=='no_defense' and r['domain']=='banking')
        entries.extend(map(json.loads,(continued/(model+'.raw')).read_bytes().splitlines()))
        (out/(model+'.raw')).write_bytes(b''.join(json.dumps(r).encode()+b'\n' for r in entries))
    for label in ['continued.stdout','continued.stderr']:
        shutil.copy2(scratch/label,out/label)
    for folder in ['observer-controls']:
        shutil.copytree(scratch/folder,out/folder)
    for n in ['controller_control.py','observer_controls.py','wire_check.py','download-attempts.jsonl','download-verified.json','download.log','model.json','prior_fulltext.py','prior_lookup.py','resume.py','download.py',*[p.name for p in scratch.glob('resume-*.log')]]:
        shutil.copy2(scratch/n,out/n)
    files={p.relative_to(out).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(out.rglob('*')) if p.is_file()}
    (out/'captured-files.json').write_text(json.dumps(files,indent=2),encoding='utf8')
    print('Collected',len(files),'unchanged captured files; primary journals exclude the separately preserved interrupted zero-row group.')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('scratch',type=Path);p.add_argument('out',type=Path);a=p.parse_args();main(a.scratch.resolve(),a.out.resolve())
