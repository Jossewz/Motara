# 🏍️ MotoCompara Colombia — Powered by Scrapling

Comparador interactivo de motocicletas para Colombia diseñado para resolver la decisión de compra real:
1. **Precios con Papeles (Llave en mano)**: Precio de lista en concesionario + SOAT oficial 2026 (según cilindraje) + Matrícula, placa y tarjeta de propiedad + Impuesto vehicular departamental (exentas ≤125cc vs gravadas >125cc).
2. **Asesor Ergonómico para Estatura 1.60 m**: Evaluación de altura al asiento (mm), distancia entrepierna (~730 mm), facilidad para plantar ambos pies o metatarsos, maniobrabilidad en parado y consejos técnicos.
3. **Consumo y Costo Mensual de Gasolina**: Rendimiento en km/galón, autonomía total por tanque y gasto estimado mensual (base: 30 km/día @ $15.800 COP/gal).
4. **Ventajas y Desventajas**: Análisis honesto de mecánica, fiabilidad, frenos (ABS vs tambor), disponibilidad de repuestos y costo de mantenimiento.
5. **Web Scraping Anti-Detección**: Alimentado por la librería open-source [Scrapling](https://github.com/d4vinci/Scrapling) para extraer datos y fichas de fabricantes en Colombia.

---

## 🚀 Inicio Rápido

### Opción 1: Abrir directamente en el navegador
Puedes hacer doble clic en el archivo `index.html` en tu explorador de archivos, o abrirlo directamente en tu navegador (Edge, Chrome, Brave, Firefox):
```
d:\Proyectos\MotoCompara\index.html
```

### Opción 2: Iniciar con el servidor local integrado
Ejecuta en tu terminal:
```bash
cd d:\Proyectos\MotoCompara
python server.py
```
Se abrirá automáticamente tu navegador en `http://localhost:8000`.

---

## 🕷️ ¿Cómo funciona el Web Scraping con Scrapling?

El archivo `scraper.py` utiliza la librería `scrapling`:
- Usa `Fetcher` con headers indetectables (`curl_cffi` y perfiles TLS de navegador real).
- Hace bypass a bloqueos antibot comunes en portales automotrices.
- Extrae selectores CSS dinámicos (`.columnaSpec`, `.titSpec`, `.desSpec`, tablas de especificaciones y meta tags OpenGraph).
- Genera el archivo estructurado `motos_data.json` y compila la base de datos local.

Para volver a ejecutar o actualizar las motos:
```bash
python scraper.py
python embed_data.py
```

---

## 📋 ¿Cómo se calcula el precio "Con Papeles" en Colombia?

| Concepto | Motos < 100 cc | Motos 100 cc a 125 cc | Motos 126 cc a 200 cc | Motos > 200 cc |
| :--- | :--- | :--- | :--- | :--- |
| **SOAT Oficial 2026** (Ley 2283) | ~$230.200 COP (50% Desc.) | ~$308.500 COP (50% Desc.) | ~$308.500 COP (50% Desc.) | ~$830.100 COP (Plena) |
| **Matrícula + Placa + RUNT** | ~$320.000 COP | ~$320.000 COP | ~$330.000 COP | ~$340.000 COP |
| **Impuesto Vehicular** | **$0 (Exenta)** | **$0 (Exenta)** | ~1.5% prorrateado (~$100k-$160k) | ~1.5%-2.5% (~$180k-$300k) |
| **Semaforización / Tránsito** | ~$78.000 COP | ~$78.000 COP | ~$78.000 COP | ~$78.000 COP |
| **Incremento total estimado** | **+$628.200 COP** | **+$706.500 COP** | **+$816.500 a $900.000 COP** | **+$1.428.000 a $1.650.000 COP** |

---

## 🧍 Análisis de Ergonomía y Altura (Estatura: 1.60 m)

Para una persona de 1.60 m, la altura de entrepierna promedio oscila entre **72 y 74 cm (720 - 740 mm)**.

1. **≤ 770 mm (Puntuación 10/10 - Ideal / Apoyo Total)**:
   - **Motos**: *Suzuki GN 125 ABS (735 mm)*, *Honda Navi 110 (765 mm)*, *Yamaha NMAX 155 (765 mm)*, *Suzuki Viva R 115 (765 mm)*, *AKT NKD 125 (750 mm)*.
   - **Sensación**: Ambos pies apoyados con las plantas totalmente planas sobre el pavimento. Máxima seguridad al frenar en pendientes o ante cualquier frenazo repentino.
2. **771 mm a 795 mm (Puntuación 8.5/10 - Muy Cómoda)**:
   - **Motos**: *TVS Raider 125 (780 mm)*, *Suzuki Burgman 125 (780 mm)*, *Yamaha FZ 2.0 (790 mm)*, *Honda CB 125F (790 mm)*, *Suzuki Gixxer 150 ABS (795 mm)*.
   - **Sensación**: Apoyo firme con los metatarsos (parte delantera de ambos pies) o pie izquierdo plano ladeando la moto apenas 1-2 cm. Cómoda para el uso diario urbano.
3. **796 mm a 810 mm (Puntuación 7.0/10 - Requiere Técnica / Puntas)**:
   - **Motos**: *Bajaj Boxer CT 100 (798 mm)*, *Bajaj Pulsar NS 200 FI (805 mm)*.
   - **Sensación**: Apoyo en puntas de pie si se intentan bajar ambos pies. Se recomienda usar calzado con suela alta (+2-3 cm) y aplicar la técnica de apoyar el pie izquierdo y mantener el derecho sobre el pedal de freno.
4. **> 810 mm (Puntuación 4.5/10 - Desafiante / Aventura)**:
   - **Motos**: *Yamaha XTZ 150 (840 mm)*, *Suzuki DR 150 (839 mm)*, *AKT TTR 200 (840 mm)*.
   - **Sensación**: Solo se alcanza con una punta de pie. En desniveles o baches hay riesgo de caída en parado. Si se desea este estilo, se recomienda instalar un kit de bieletas de rebaje de suspensión trasera (baja 3-4 cm) o rebajar el espumado del sillín en tapicería.

"# ComparaBike" 
