import json,base64
from pathlib import Path
images=json.loads(Path('worker/index.js').read_text().split('const images=')[-1])
Path('worker/index.js').write_text(Path('server.js').read_text()+'\nconst html='+json.dumps(Path('index.html').read_text(),ensure_ascii=False)+'\nconst scripts='+json.dumps({'/three.js':Path('three.min.js').read_text(),'/live.js':Path('live.js').read_text()},ensure_ascii=False)+'\nconst images='+json.dumps(images))
