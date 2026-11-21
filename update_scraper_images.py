import json
import re

with open('d:/Proyectos/MotoCompara/scraper.py', encoding='utf-8') as f:
    text = f.read()

with open('d:/Proyectos/MotoCompara/motos_data.json', encoding='utf-8') as f:
    motos = json.load(f)

for m in motos:
    mid = m['id']
    img = m['imagen']
    pattern = rf'("id":\s*"{mid}"[\s\S]*?"imagen":\s*")[^"]*(")'
    text = re.sub(pattern, rf'\g<1>{img}\g<2>', text)

with open('d:/Proyectos/MotoCompara/scraper.py', 'w', encoding='utf-8') as f:
    f.write(text)

print('Updated scraper.py local image paths!')

