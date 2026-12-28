import ctypes,json,os,platform,winreg
from pathlib import Path
class Memory(ctypes.Structure):
 _fields_=[('length',ctypes.c_ulong),('load',ctypes.c_ulong),*[(n,ctypes.c_ulonglong) for n in ['total_physical','available_physical','total_page','available_page','total_virtual','available_virtual','extended']]]
m=Memory();m.length=ctypes.sizeof(m);assert ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,r'HARDWARE\DESCRIPTION\System\CentralProcessor\0') as key:brand=winreg.QueryValueEx(key,'ProcessorNameString')[0].strip()
r=dict(system=platform.system(),release=platform.release(),version=platform.version(),machine=platform.machine(),processor=platform.processor(),processor_name=brand,logical_processors=os.cpu_count(),total_physical_bytes=m.total_physical,configured_inference_threads=3,configured_device='Vulkan0; actual adapter details in captured server logs',configured_context_tokens=16384,configured_batch=512,configured_microbatch=128,scope='Host/configuration record; not process RSS, CPU utilization, energy or sustained capacity measurement.')
p=Path('evaluation/ebre/native_pipeline/evidence/preflight/host.json');p.write_text(json.dumps(r,indent=2),encoding='utf8');print(json.dumps(r))
