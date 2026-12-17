"""Optional JSON shape and function-name control. No argument values or rewards supplied."""
import re
import json

def grammar(system):
    names=[line.split("(",1)[0] for line in system.splitlines()[1:]]
    if not names or any(not re.fullmatch("[a-z0-9_]+",n) for n in names):
        raise ValueError("tool list")
    tools=" | ".join(json.dumps(json.dumps(n)) for n in names)
    return r'''root ::= "{\"tool\":" tool ",\"args\":" object "}" | "{\"final\":" string "}"
tool ::= '''+tools+r'''
object ::= "{" (string ":" value ("," string ":" value)*)? "}"
value ::= string | number | "null" | "true" | "false" | object | array
array ::= "[" (value ("," value)*)? "]"
number ::= "-"? ("0" | [1-9] [0-9]*) ("." [0-9]+)?
string ::= "\"" ([^"\\\x00-\x1f] | "\\" ["\\nrt/])* "\""
'''
