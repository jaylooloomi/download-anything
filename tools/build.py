"""Assemble local runtimes for the unpacked Chrome extension."""
import hashlib, shutil, subprocess, sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

tools=Path(__file__).resolve().parent
root=tools.parent
vendor=root/'vendor'
vendor.mkdir(exist_ok=True)
if '--offline' not in sys.argv:
    subprocess.run([shutil.which('npm'),'ci','--ignore-scripts','--no-audit','--no-fund'],cwd=tools,check=True)
    subprocess.run([sys.executable,'-m','pip','download','--no-deps','--dest',str(vendor),'yt-dlp==2026.12.12'],check=True)
    wheel=vendor/'yt_dlp-2026.12.12-py3-none-any.whl'
    wheel.replace(vendor/'yt-dlp.zip')
assert hashlib.sha256((vendor/'yt-dlp.zip').read_bytes()).hexdigest()=='76b13e5485f34841bf10807be1103bb9d8e0551c0aef9aedbfd0e8eb69d9d974'
for folder,names in [('pyodide','pyodide.mjs pyodide.asm.mjs pyodide.asm.wasm pyodide-lock.json python_stdlib.zip'),('mediabunny/dist/bundles','mediabunny.min.mjs')]:
    for name in names.split():
        shutil.copyfile(tools/'node_modules'/folder/name,vendor/name)
with ZipFile(root.parent/'Download-Anything-2.16.0.zip','w',ZIP_DEFLATED) as z:
    for pattern in ['manifest.json','LICENSE','README.md','NOTICE.md','CHANGELOG.md','src/**/*','icons/*','vendor/*','licenses/*','_locales/*/*']:
        for f in sorted(root.glob(pattern)):
            if f.is_file():z.write(f,'Download Anything/'+str(f.relative_to(root)))
