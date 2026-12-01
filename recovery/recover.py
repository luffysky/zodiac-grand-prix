#!/usr/bin/env python3
"""Recover the exact V0.12 source without executing recovered code."""
import base64, hashlib, json, os, re, sys, time, urllib.request, urllib.error, urllib.parse
from pathlib import Path
ROOT=Path(__file__).resolve().parent
DEPLOYMENTS=('dpl_E8EepgHn1DFnjkUbqVwmzsDwvC61','dpl_eTbSXbbxVCzx6ZmaE5G7TexrX1uT')
TEAM='team_9rnWaofltVr3dZDQwRiQJwIJ'
def sha1(b): return hashlib.sha1(b).hexdigest()
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a,**k): return None
OPENER=urllib.request.build_opener(NoRedirect())
def entries():
    out={}
    for line in (ROOT/'manifest.txt').read_text().splitlines():
        uid,name=line.split()
        if not re.fullmatch('[0-9a-f]{40}',uid) or not re.fullmatch('[A-Za-z0-9_.-]+',name) or name.startswith('.') or name in out:
            raise ValueError('Invalid manifest')
        out[name]=uid
    if len(out)!=60: raise ValueError('Expected exactly 60 files')
    return out
def decode(raw,uid):
    if sha1(raw)==uid:return raw
    obj=json.loads(raw)
    if isinstance(obj,dict) and 'result' in obj:obj=obj['result']
    if isinstance(obj,dict):obj=obj.get('data',obj.get('content'))
    if not isinstance(obj,str):raise ValueError('Unexpected response')
    data=base64.b64decode(obj,validate=True)
    if sha1(data)!=uid:raise ValueError('SHA-1 mismatch')
    return data
def fetch(token,deployment,uid):
    url=f'https://api.vercel.com/v8/deployments/{deployment}/files/{uid}?'+urllib.parse.urlencode({'teamId':TEAM})
    req=urllib.request.Request(url,headers={'Authorization':'Bearer '+token,'Accept':'application/json'})
    for attempt in range(3):
        try:
            with OPENER.open(req,timeout=25) as res:
                raw=res.read(25_000_001)
                if len(raw)>25_000_000:raise ValueError('Response exceeds limit')
                return decode(raw,uid)
        except urllib.error.HTTPError as exc:
            if exc.code not in (429,500,502,503,504) or attempt==2:raise
            time.sleep(2**attempt)
        except (urllib.error.URLError,TimeoutError):
            if attempt==2:raise
            time.sleep(2**attempt)
# Heuristic guard, not proof that a file contains no secrets. Never log matches.
PATTERNS=[
    rb'-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----',
    rb'(?:gh[pousr]_|github_pat_|sk_live_|rk_live_|sk-proj-|xox[baprs]-|AKIA|ASIA)[A-Za-z0-9_-]{16,}',
    rb'(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis(?:s)?)://[^/\s:@]+:[^@\s]+@',
    rb'''(?i)(?:password|api[_-]?key|client[_-]?secret|access[_-]?token|vercel[_-]?token|cloudflare[_-]?api[_-]?token)\s*[:=]\s*["'][A-Za-z0-9+/=_-]{24,}["']''',
]
def scan(data):
    data.decode('utf-8',errors='strict')
    return any(re.search(p,data) for p in PATTERNS)
def verify(folder):
    expected=entries()
    actual={p.name for p in folder.iterdir()}
    if actual!=set(expected):raise ValueError('Unexpected/missing source files')
    report=[]
    for name,uid in expected.items():
        path=folder/name
        if not path.is_file() or path.is_symlink():raise ValueError('Invalid file type')
        b=path.read_bytes()
        if sha1(b)!=uid:raise ValueError('Digest mismatch: '+name)
        if scan(b):raise ValueError('Potential secret in '+name+'; no publication')
        report.append({'path':'src/'+name,'sha1':uid,'sha256':hashlib.sha256(b).hexdigest(),'size':len(b)})
    return {'deployment':DEPLOYMENTS[0],'verified_files':report}
def recover(folder):
    token=os.environ.get('VERCEL_TOKEN','')
    if not token:raise ValueError('Missing VERCEL_TOKEN repository secret')
    folder.mkdir(parents=True,exist_ok=False)
    for i,(name,uid) in enumerate(entries().items(),1):
        data=None
        for deployment in DEPLOYMENTS:
            try:
                data=fetch(token,deployment,uid);break
            except urllib.error.HTTPError as exc:
                if exc.code in (401,403):raise ValueError('Vercel authorization failed') from None
                error='HTTP '+str(exc.code)
            except Exception as exc:error=type(exc).__name__
        if data is None:raise ValueError(name+': '+error)
        (folder/name).write_bytes(data)
        print(f'{i}/60 SHA-1 PASS {name}',flush=True)
def selftest():
    b=b'original bytes\n';uid=sha1(b);v=base64.b64encode(b).decode()
    for raw in [b,json.dumps(v).encode(),json.dumps({'data':v}).encode(),json.dumps({'result':{'data':v}}).encode()]:
        assert decode(raw,uid)==b
    for raw in [b'{}',json.dumps({'data':v+'...[truncated]'}).encode(),json.dumps({'data':'YWJj'}).encode()]:
        try:decode(raw,uid)
        except (ValueError,TypeError):pass
        else:raise AssertionError('Invalid bytes accepted')
    assert len(entries())==60
    assert scan(b'-----BEGIN PRIVATE KEY-----')
    assert not scan(b'const token=process.env.VERCEL_TOKEN;')
    print('10 offline assertions passed')
if __name__=='__main__':
    try:
        if sys.argv[1:]==['--self-test']:selftest()
        elif len(sys.argv)==3 and sys.argv[1] in ('fetch','verify'):
            folder=Path(sys.argv[2])
            if sys.argv[1]=='fetch':recover(folder)
            else:
                report=verify(folder)
                Path('recovery-report.json').write_text(json.dumps(report,indent=2)+'\n')
                print('60/60 verified; heuristic secret scan passed')
        else:raise ValueError('Use --self-test, fetch PATH, or verify PATH')
    except Exception as exc:
        # All expected ValueErrors are generated locally without including raw file bytes or tokens.
        print('Recovery failed: '+(str(exc) if type(exc) is ValueError and not isinstance(exc,json.JSONDecodeError) else type(exc).__name__),file=sys.stderr)
        sys.exit(1)
