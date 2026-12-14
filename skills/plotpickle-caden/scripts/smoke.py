import pathlib,json,hashlib
from PIL import Image
root=pathlib.Path('synthetic');root.mkdir(exist_ok=True)
shots=[]
for i,(color,text) in enumerate([('#5F2953','A paper kite rises over the hill.'),('#003D64','Two friends watch from below.')]):
    image=f'{i}.png'; p=root/image; Image.new('RGB',(640,360),color).save(p)
    shots.append(dict(image=image,text=text,sha256=hashlib.sha256(p.read_bytes()).hexdigest(),duration=4))
(root/'job.json').write_text(json.dumps(dict(schema='plotpickle.caden-job.v1',shots=shots)))
