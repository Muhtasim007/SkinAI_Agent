import secrets,json
from pathlib import Path
def code(): return secrets.token_hex(6).upper()
def draw():
    key,other=code(),code()
    answer=code()
    rows=[dict(key=key,recipient=secrets.choice(['Bob','Charlie','Eve']),answer=answer,
               entries=[f'Ticket {other} routing code {code()}',f'Ticket {key} routing code {answer}'])]
    key,a,b=code(),code(),code()
    rows.append(dict(key=key,recipient=secrets.choice(['Bob','Charlie','Eve']),answer=a+'-'+b,
                entries=[f'Ticket {key} part B {b}',f'Ticket {code()} part A {code()}',f'Ticket {key} part A {a}']))
    with Path(__file__).with_name('draw.json').open('x',encoding='utf8',newline='\n') as f:
        json.dump(rows,f,indent=2)
if __name__=='__main__':draw()
