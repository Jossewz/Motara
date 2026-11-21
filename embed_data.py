import json

def embed():
    with open('d:/Proyectos/MotoCompara/motos_data.json', encoding='utf-8') as f:
        data = json.load(f)

    with open('d:/Proyectos/MotoCompara/index.html', encoding='utf-8') as f:
        html = f.read()

    json_str = json.dumps(data, ensure_ascii=False, indent=2)
    marker = "  <script>\n    window.MOTOS_DATABASE = "
    
    if "window.MOTOS_DATABASE" not in html:
        script_tag = f"  <script>\n    window.MOTOS_DATABASE = {json_str};\n  </script>\n</head>"
        html = html.replace("</head>", script_tag, 1)

    with open('d:/Proyectos/MotoCompara/index.html', 'w', encoding='utf-8') as f:
        f.write(html)

    print("Embed done!")

if __name__ == '__main__':
    embed()

