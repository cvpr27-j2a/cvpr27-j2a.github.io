#!/usr/bin/env python3
"""Download speaker headshots into edge_pics/ and update references.
On a network-enabled GitHub runner, use direct image URLs or image CDN proxy fallbacks.
Failures are reported and do not prevent successful photos from being committed.
"""
import io, json, sys
from pathlib import Path
import requests
from PIL import Image, ImageOps
root = Path(__file__).resolve().parent.parent
pics = root / 'edge_pics'
records = json.loads((pics / 'SPEAKER_PHOTO_SOURCES.json').read_text())
html_path = root / 'index.html'
html = html_path.read_text(encoding='utf-8')
headers = {'User-Agent': 'Mozilla/5.0 (compatible; J2AWorkshop/2027; +https://cvpr26-j2a.github.io/)','Accept':'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8'}
session = requests.Session()
success, failure = [], []
for item in records:
    url = item.get('url')
    if not url: continue
    dest = pics / item['file']
    if dest.is_file() and dest.stat().st_size > 3000:
        success.append(item['name'])
        continue
    attempts = [(url, None),
                ('https://images.weserv.nl/', {'url':url,'w':'720','h':'720','fit':'cover'}),
                ('https://wsrv.nl/', {'url':url,'w':'720','h':'720','fit':'cover'})]
    errors=[]
    for candidate, params in attempts:
        try:
            resp=session.get(candidate,params=params,headers=headers,timeout=25)
            resp.raise_for_status()
            image=Image.open(io.BytesIO(resp.content))
            image.load()
            if min(image.size) < 90: raise ValueError('source portrait unexpectedly small')
            image=ImageOps.exif_transpose(image).convert('RGB')
            image=ImageOps.fit(image,(640,640),method=Image.Resampling.LANCZOS,centering=(0.5,0.43))
            image.save(dest,'JPEG',quality=91,optimize=True)
            print('DOWNLOADED:',item['name'],dest.name,len(resp.content),'bytes')
            success.append(item['name'])
            break
        except Exception as exc:
            errors.append(str(exc)[:115])
    else:
        print('WARNING: Could not obtain:',item['name'],errors,file=sys.stderr)
        failure.append(item['name'])
# All HTML image tags already start with local file paths, so successful downloads automatically display.
print(f'Photo download results: {len(success)} available, {len(failure)} missing. Missing: {", ".join(failure) if failure else "none"}')
# GH runner intentionally returns success so all photos obtained get committed even if one host fails.
