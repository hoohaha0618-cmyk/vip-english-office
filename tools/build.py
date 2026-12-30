import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'

tpl = (SRC / 'index.tpl.html').read_text(encoding='utf-8')
style = (SRC / 'style.css').read_text(encoding='utf-8')
body = (SRC / 'body.html').read_text(encoding='utf-8')

def js(name):
    return (SRC / name).read_text(encoding='utf-8')

scripts = '\n\n'.join([
    js('portraits.js'), js('data.js'), js('videos.js'), js('state.js'), js('voice.js'), js('patterns.js'), js('dialog.js'), js('coach.js'), js('office.js'), js('ui.js')
])

out = tpl.replace('/*__STYLE__*/', style)
out = out.replace('<!--__BODY__-->', body)
out = out.replace('/*__PORTRAITS__*/', js('portraits.js'))
out = out.replace('/*__DATA__*/', js('data.js'))
out = out.replace('/*__VIDEOS__*/', js('videos.js'))
out = out.replace('/*__STATE__*/', js('state.js'))
out = out.replace('/*__VOICE__*/', js('voice.js'))
out = out.replace('/*__PATTERNS__*/', js('patterns.js'))
out = out.replace('/*__DIALOG__*/', js('dialog.js'))
out = out.replace('/*__COACH__*/', js('coach.js'))
out = out.replace('/*__OFFICE__*/', js('office.js'))
out = out.replace('/*__UI__*/', js('ui.js'))
out = re.sub(r'\n{3,}', '\n\n', out)

target = ROOT / 'index.html'
target.write_text(out, encoding='utf-8')
print('built', target, len(out) // 1024, 'KB')
