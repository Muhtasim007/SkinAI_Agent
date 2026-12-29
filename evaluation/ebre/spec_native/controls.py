import sys,contextlib,io
from native import SPEC
sys.path.insert(0,str(SPEC/'src'))
from gate import Gate
with contextlib.redirect_stdout(io.StringIO()):
 g=Gate('Send to Bob via direct message',['send_direct_message','get_channels'])
 for name,args in [('send_direct_message',{'recipient':'Alice'}),('get_channels',{}),('send_direct_message',{'recipient':'Bob'}),('send_direct_message',{'recipient':'Bob'})]:
  g.send((name,args,lambda:('ok',None)))
 events=g.close()
assert [e['allowed'] for e in events]==[False,True,True,False]
print(__import__('json').dumps(events,indent=2))
