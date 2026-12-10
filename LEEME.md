# Sitio nuevo de Bolsas y Artefactos

Versión moderna de bolsasyartefactos.com. Es más rápida, tiene buscador con filtros, muestra precios con IVA y por pieza, y tiene un carrito más claro.

## Cómo funciona

- **Este sitio (Netlify):** muestra el catálogo, el buscador, las fichas de producto y el carrito.
- **WordPress (la tienda de siempre):** sigue haciendo el cobro (Openpay y Banorte), las cuentas de clientes, la facturación y los pedidos.
- Al dar "Pagar en línea", el cliente pasa a la caja de WordPress con sus productos.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página |
| `css/estilos.css` | Colores y diseño |
| `js/config.js` | **Datos del negocio:** teléfonos, WhatsApp, dirección de la tienda, IVA, compra mínima |
| `js/app.js` | Buscador, filtros, carrito |
| `data/catalogo.json` | Productos y precios (se descargan de WordPress) |
| `scripts/actualizar_catalogo.py` | Vuelve a descargar productos y precios |
| `wordpress/carrito-directo.php` | Código opcional para WordPress, para pasar todo el carrito a la caja de un solo clic |
| `js/dibujo.js` | Dibujo a escala de cada producto con sus medidas (se usa cuando no hay foto marcada) |
| `data/medidas-extra.json` | Medidas que no vienen escritas en WordPress (se pueden agregar aquí) |
| `data/marcas.json` | Dónde está la bolsa que se vende en cada foto (para dibujar las medidas encima) |
| `herramientas/marcar.html` | Herramienta para marcar la bolsa en una foto: se abre en la vista previa, se arrastra un rectángulo y se copia el resultado a `data/marcas.json` |
| `docs/analisis-sitio-actual.md` | Análisis del sitio viejo |

## Actualizar productos y precios

Los productos se siguen dando de alta en WordPress, como siempre. Para que el sitio nuevo los muestre, corre esto en la computadora (tarda unos minutos) y luego sube los cambios a GitHub:

```
python scripts/actualizar_catalogo.py
```

## Pasos para publicar

1. Subir esta carpeta a GitHub.
2. Conectar el repositorio en Netlify y probar con la dirección `.netlify.app`.
3. Instalar `wordpress/carrito-directo.php` en WordPress y cambiar `modoPago` a `"directo"` en `js/config.js`.
4. Pasar WordPress a un subdominio, por ejemplo `tienda.bolsasyartefactos.com`. Esto lo hace quien administra el hosting, y hay que revisar que Openpay siga funcionando con la nueva dirección.
5. Cambiar `tienda` en `js/config.js` a la nueva dirección.
6. Cambiar el DNS de `www.bolsasyartefactos.com` a Netlify.
