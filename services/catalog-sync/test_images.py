import json
from curl_cffi import requests

with open('d:/Proyectos/MotoCompara/motos_data.json', encoding='utf-8') as f:
    motos = json.load(f)

for m in motos:
    url = m.get('imagen', '')
    try:
        r = requests.get(url, impersonate='chrome', timeout=10)
        print(f"{m['id']}: {r.status_code} ({len(r.content)} bytes) - {r.headers.get('content-type')}")
    except Exception as e:
        print(f"{m['id']}: ERROR -> {e}")

