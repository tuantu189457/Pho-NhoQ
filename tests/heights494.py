"""Run from repository root with Python Playwright and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path.cwd()
html=(root/'index.html').read_text()
hook='    function throat493(net){'
assert html.count(hook)==1
html=html.replace(hook,'''    window.test494=()=>{'''+(root/'tests/heights494.js').read_text()+'''};
'''+hook)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
    p=b.new_page()
    errors=[]
    p.on('pageerror',lambda e: (errors.append(str(e)),print(e.stack)))
    def serve(r):
        url=r.request.url
        if not url.startswith('http://localhost/'):return r.abort()
        f=root/url.split('?')[0].split('localhost/')[1]
        if f.name=='index.html':return r.fulfill(body=html,content_type='text/html')
        if f.is_file():return r.fulfill(path=f)
        r.abort()
    p.route('**/*',serve)
    p.goto('http://localhost/index.html?world=64&v=494',wait_until='domcontentloaded')
    cases=p.evaluate("test494()")
    assert cases==42,cases
    print(f"M494 passed {cases} network checks")
    assert not errors,errors
    b.close()
