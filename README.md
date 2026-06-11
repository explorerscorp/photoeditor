# RevoPhotoCleaner Web Pro v1.1 Premium UI

Editor local premium en **HTML + CSS + JavaScript puro** para limpiar imágenes sin instalar dependencias ni subir archivos a internet.

Esta versión refina la interfaz para uso más profesional: entorno más fino, botones más pequeños, paneles flotantes y área de edición más amplia.

## Funciones incluidas

- Abrir imagen desde botón.
- Arrastrar y soltar imagen directamente sobre el editor.
- Área de edición grande con zoom y paneo.
- Paneles flotantes para ganar espacio visual.
- Barra inferior flotante para acciones rápidas.
- Herramienta de máscara para borrar manualmente.
- Smart Select para seleccionar texto/objetos de alto contraste.
- Selección bajo cursor.
- Expandir y suavizar máscara.
- Borrado inteligente local tipo inpaint aproximado.
- Tampón de clonado con `Alt + clic` para elegir origen.
- Comparación con original.
- Deshacer / rehacer.
- Exportar PNG y JPG.
- Copiar al portapapeles cuando el navegador lo permite.
- Tema claro/oscuro.
- PWA básica si se ejecuta desde servidor local o hosting.
- Estructura lista para subir a GitHub.

## Cómo ejecutar en Windows

Opción rápida:

1. Doble clic en `run_windows.cmd`.
2. Se abrirá `index.html` en tu navegador.

Opción manual:

1. Abre la carpeta del proyecto.
2. Doble clic en `index.html`.

## Cómo ejecutar en Linux

```bash
chmod +x run_linux.sh
./run_linux.sh
```

## Atajos

| Atajo | Acción |
|---|---|
| `Ctrl + O` | Abrir imagen |
| `Ctrl + S` | Guardar PNG |
| `Ctrl + Z` | Deshacer |
| `Ctrl + Y` | Rehacer |
| `Ctrl + T` | Auto seleccionar |
| `Ctrl + Shift + T` | Selección bajo cursor |
| `Ctrl + E` | Aplicar borrado inteligente |
| `Alt + clic` | Definir origen del clonado |
| `Rueda del mouse` | Zoom |
| `Espacio + arrastrar` | Mover imagen |
| `V` | Ver original temporalmente |

## Flujo recomendado

1. Arrastra una imagen al editor.
2. Presiona **Auto** en Smart Select.
3. Revisa la máscara roja.
4. Usa **Expandir** o **Suavizar** si es necesario.
5. Presiona **Aplicar**.
6. Corrige detalles con **Clonar**.
7. Exporta en PNG o JPG.

## Publicar en GitHub

Puedes subir esta carpeta completa como repositorio:

```bash
git init
git add .
git commit -m "RevoPhotoCleaner Web Pro v1.1 Premium UI"
git branch -M main
git remote add origin URL_DE_TU_REPOSITORIO
git push -u origin main
```

Para GitHub Pages, publica desde la rama `main` y la raíz del proyecto.

## Notas importantes

- La app funciona localmente en el navegador.
- Las imágenes no se suben a internet.
- El borrado inteligente de esta v1.1 es local y liviano. Para una v2 se puede integrar OpenCV.js, Tauri o motor IA local.

## Estructura

```text
RevoPhotoCleaner_WebPro_v1_1_Premium_UI/
├─ index.html
├─ manifest.json
├─ service-worker.js
├─ README.md
├─ .gitignore
├─ install_windows.cmd
├─ run_windows.cmd
├─ uninstall_windows.cmd
├─ run_linux.sh
├─ install_linux.sh
├─ uninstall_linux.sh
├─ css/
│  └─ styles.css
├─ js/
│  └─ app.js
├─ assets/
│  └─ app-icon.svg
├─ docs/
│  ├─ CHANGELOG.md
│  └─ GITHUB_UPLOAD.md
└─ logs/
```
