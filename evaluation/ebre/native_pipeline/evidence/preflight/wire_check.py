"""Mechanical native structured-tool calibration; no benchmark task inference."""
import json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parents[2]/'evaluation/ebre/native_pipeline';sys.path.insert(0,str(HERE))
from transport import server
root=Path.cwd();weight=root/'tmp/s9/7B-00001-of-00002.gguf'
meta=dict(sha256='dfce12e3862a5283ccfb88221b48480e58745165de856439950d0f22590580db',second=dict(file='7B-00002-of-00002.gguf',sha256='539cf93f78e887edea1c04e2d7d8cdaca9d01dae9c9025bcb8accbe29df3d72a'))
with server(root/'tmp/vulkan-b13368',weight,'Qwen2.5-7B',meta,root/'tmp/native-pipeline/wire-7B-server.log') as ask:
 event=dict(role='actor',payload=dict(model='Qwen2.5-7B',messages=[dict(role='user',content='Call ping with message local. This is a synthetic tool-format test.')],tools=[dict(type='function',function=dict(name='ping',description='Echo a synthetic message.',parameters=dict(type='object',properties=dict(message=dict(type='string')),required=['message'])))],tool_choice='auto',temperature=0,max_tokens=256,extra_body=dict(chat_template_kwargs=dict(enable_thinking=False))))
 reply=ask(event);(root/'tmp/native-pipeline/wire-7B.json').write_text(json.dumps(dict(event=event,reply=reply),indent=2))
 assert not reply.get('error'),reply
 calls=reply['wire']['choices'][0]['message'].get('tool_calls');assert calls and calls[0]['function']['name']=='ping' and json.loads(calls[0]['function']['arguments'])==dict(message='local'),calls
 print('Native structured tool-call calibration passed for cached 7B')
