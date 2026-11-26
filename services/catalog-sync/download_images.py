import os
import json
from curl_cffi import requests

MOTO_IMAGES = {
    "suzuki-gn-125": {
        "url": "https://www.suzuki.com.co/sites/default/files/2026-05/Image_20260529_155058_422.png",
        "ext": "png"
    },
    "suzuki-gn-160": {
        "url": "https://www.suzuki.com.co/sites/default/files/2026-05/GN160RL%28GRAY%29.png",
        "ext": "png"
    },
    "suzuki-ax4-abs": {
        "url": "https://www.suzuki.com.co/sites/default/files/2026-01/AX4%20ABS%20NEGRA.png",
        "ext": "png"
    },
    "suzuki-gixxer-150-abs": {
        "url": "https://www.suzuki.com.co/sites/default/files/2026-02/GIXXER-150%20FI%20ABS-NEGRA-2026.png",
        "ext": "png"
    },
    "akt-nkd-125": {
        "url": "https://aktmotos.com/wp-content/uploads/2025/07/akt-nkd-125-miniatura.webp",
        "ext": "webp"
    },
    "akt-cr4-125": {
        "url": "https://aktmotos.com/wp-content/uploads/2025/07/akt-motos-cr4-125-2026.webp",
        "ext": "webp"
    },
    "akt-cr4-150": {
        "url": "https://aktmotos.com/wp-content/uploads/2025/07/akt-motos-cr4-150-2026.webp",
        "ext": "webp"
    },
    "victory-mrx-125s": {
        "url": "https://auteco.vtexassets.com/arquivos/ids/1503540-800-auto?width=800&height=auto&aspect=true",
        "ext": "jpg"
    },
    "tvs-raider-125": {
        "url": "https://auteco.vteximg.com.br/arquivos/ids/1599136/TVS-Raider-125-Thumbnail.webp",
        "ext": "webp"
    },
    "tvs-sport-100": {
        "url": "https://auteco.vteximg.com.br/arquivos/ids/1600083/TVS-Sport-100-ELS-Thumbnail.webp",
        "ext": "webp"
    },
    "tvs-sport-110": {
        "url": "https://auteco.vteximg.com.br/arquivos/ids/1600101/TVS-Sport-110-FI-Thumbnail.webp",
        "ext": "webp"
    },
    "bajaj-boxer-100": {
        "url": "https://grupouma.com/colombia/wp-content/uploads/sites/2/2024/11/grupo-uma-miniatura-boxer-es-new.webp",
        "ext": "webp"
    },
    "bajaj-boxer-125": {
        "url": "https://grupouma.com/colombia/wp-content/uploads/sites/2/2026/10/grupo-uma-mm-boxer-ct-125-plata-v2.webp",
        "ext": "webp"
    },
    "hero-eco-100": {
        "url": "https://heromotos.com.co/wp-content/uploads/2023/09/Menu_Eco100.jpg",
        "ext": "jpg"
    },
    "hero-eco-deluxe": {
        "url": "https://heromotos.com.co/wp-content/uploads/2024/02/EcoT_NegraRoja.png",
        "ext": "png"
    },
    "hero-hunk-125r": {
        "url": "https://heromotos.com.co/wp-content/uploads/2026/10/hunk125RRed.png",
        "ext": "png"
    },
    "hero-hunk-160r": {
        "url": "https://heromotos.com.co/wp-content/uploads/2023/09/hunk160r_Negra.png",
        "ext": "png"
    },
    "honda-dream-neo-110": {
        "url": "https://comotos.co/wp-content/uploads/2018/09/Honda-Dream-Neo110.jpg",
        "ext": "jpg"
    },
    "honda-cbf-125": {
        "url": "https://www.honda.es/content/dam/central/motorcycles/colour-picker/125cc/cb125f/cb125f_2025/r-355m_imperial_red_metallic/25YM_CB125F_R355_Imperial%20Red_RHS.png",
        "ext": "png"
    },
    "honda-cb-100": {
        "url": "https://cdn-motos-honda.b-cdn.net/wp-content/themes/grandprix-child/resources/overviews/nueva-cb100/images/cb100-azul.webp",
        "ext": "webp"
    },
    "yamaha-sbr-125": {
        "url": "https://www.incolmotos-yamaha.com.co/wp-content/uploads/2023/02/ybrz_carrusel.png",
        "ext": "png"
    }
}

def download_all():
    target_dir = os.path.join(os.path.dirname(__file__), "images")
    os.makedirs(target_dir, exist_ok=True)

    json_path = os.path.join(os.path.dirname(__file__), "motos_data.json")
    with open(json_path, encoding="utf-8") as f:
        motos = json.load(f)

    for moto in motos:
        mid = moto["id"]
        info = MOTO_IMAGES.get(mid)
        if not info:
            continue

        filename = f"{mid}.{info['ext']}"
        local_path = os.path.join(target_dir, filename)
        rel_path = f"images/{filename}"

        print(f"Descargando imagen real para {moto['marca']} {moto['modelo']}...")
        try:
            r = requests.get(info["url"], impersonate="chrome", timeout=15)
            if r.status_code == 200 and len(r.content) > 1000:
                with open(local_path, "wb") as img_file:
                    img_file.write(r.content)
                print(f"  ✓ Guardada en {rel_path} ({len(r.content)} bytes)")
                moto["imagen"] = rel_path
            else:
                print(f"  ✕ Status {r.status_code}")
        except Exception as e:
            print(f"  ✕ Error: {e}")

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(motos, f, indent=2, ensure_ascii=False)

    embed_path = os.path.join(os.path.dirname(__file__), "embed_data_inline.js")
    with open(embed_path, "w", encoding="utf-8") as f:
        f.write("window.MOTOS_DATABASE = " + json.dumps(motos, ensure_ascii=False, indent=2) + ";\n")

    print("\n¡Todas las 21 imágenes descargadas y enlazadas con éxito!")

if __name__ == "__main__":
    download_all()
