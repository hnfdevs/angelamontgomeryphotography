"""Build the portable, offline HTML edition from the production files."""
from pathlib import Path
from base64 import b64encode
import sys,re
source=Path(__file__).resolve().parent
def read(name):
    return (source/name).read_text(encoding='utf8')
def uri(name,kind='jpeg'):
    return 'data:image/'+kind+';base64,'+b64encode((source/name).read_bytes()).decode()
html=read('index.html').replace('mark.svg',uri('mark.svg','svg+xml'))
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
html=html.replace('<script defer src="studio.js"></script>','')
# Use the static gallery as the single source for interactive slides.
def inline(m):
    name=m[1]
    return '<a href="#photo-'+name+'"><img id="photo-'+name+'" loading="lazy" src="'+uri(name+'.jpg')+'"'
html=re.sub(r'<a href="(\w+).jpg"><img loading="lazy" src="\1.jpg"',inline,html)
for photo in ['sunset.jpg','heart.jpg']:
    html=html.replace('src="'+photo+'"','src="'+uri(photo)+'"')
js=read('studio.js').replace("name+'.jpg'","pictures[name]")
js="const pictures=Object.fromEntries(Array.from(document.querySelectorAll('#grid img'),i=>[i.id.slice(6),i.src]));\n"+js
html=html.replace('</body>','<script>'+js+'</script></body>')
assert html.count('data:image/jpeg;base64,')==11
Path(sys.argv[1]).write_text(html,encoding='utf8')
