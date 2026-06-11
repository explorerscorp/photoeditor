# Guía rápida para subir a GitHub

## 1. Crear repositorio

Crea un repositorio vacío en GitHub, por ejemplo:

```text
RevoPhotoCleaner-WebPro
```

## 2. Subir desde la carpeta del proyecto

```bash
git init
git add .
git commit -m "Initial release RevoPhotoCleaner Web Pro v1.1"
git branch -M main
git remote add origin URL_DEL_REPOSITORIO
git push -u origin main
```

## 3. Activar GitHub Pages

En GitHub:

```text
Settings → Pages → Deploy from branch → main → /root
```

Luego abre la URL publicada por GitHub Pages.

## Recomendación

Para GitHub Pages funciona mejor abrir la app desde `https://usuario.github.io/repositorio/` en lugar de abrir archivos locales, porque así el navegador permite usar mejor PWA y Service Worker.
