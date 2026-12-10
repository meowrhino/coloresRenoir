# colores renoir

El grupo de WhatsApp donde nos pasamos los códigos del cine Renoir. Cada código
(6 caracteres, 0-9 y A-F) es un color: la web es el chat, con un color por mensaje.

## Actualizarla

1. En el móvil: el grupo → su nombre → **Exportar chat** → **Adjuntar archivos**
   (así vienen las capturas, que es donde están casi todos los códigos).
2. `npm run importar -- "/ruta/a/WhatsApp Chat - renoir"`: lee el `_chat.txt`,
   saca los códigos de las capturas con el OCR de macOS (`tools/ocr.swift`) y
   escribe `data/chat.json`. Solo guarda fecha, hora, un nombre inventado y los
   colores: ni nombres de verdad ni teléfonos entran en el repo.
3. `npm run build` → `dist/`.

Una captura de la que salía un mensaje sin códigos o con algo raro, el importador
la avisa con `ojo:`. Las capturas que WhatsApp ya no tiene salen como
«imagen omitida».
