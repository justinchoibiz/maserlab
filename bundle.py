"""Offline packager. Python 3.8+, no downloads or dependencies."""
from pathlib import Path
from base64 import b64encode
from html import escape
ROOT = Path(__file__).resolve().parent
def asset(path, mime):
    return "data:" + mime + ";base64," + b64encode((ROOT / path).read_bytes()).decode("ascii")

def bundle():
    text = (ROOT / 'index.html').read_text()
    css = (ROOT / 'ui.css').read_text().replace('vendor/inter.woff2', asset('vendor/inter.woff2','font/woff2'))
    text = text.replace('icon.svg', asset('icon.svg','image/svg+xml'))
    text = text.replace('<link rel="stylesheet" href="ui.css">', '<style>'+css+'</style>')
    for f in ['model.js','cavity.js','glass.js','app.js']:
        js = (ROOT / f).read_text()
        assert '</script' not in js
        text = text.replace('<script src="'+f+'"></script>', '<script>'+js+'</script>')
    lic = (ROOT/'vendor/INTER-LICENSE.txt').read_text()
    text = text.replace('</body>', '<template id="inter-license">'+escape(lic)+'</template></body>')
    assert '<script src=' not in text
    (ROOT/'MaserLab.html').write_text(text,encoding='utf-8')

if __name__ == '__main__':
    bundle()
