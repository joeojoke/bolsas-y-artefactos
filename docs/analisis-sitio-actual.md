# Análisis del sitio actual — bolsasyartefactos.com

Revisado el 7 de diciembre de 2026.

## Con qué está hecho

| Pieza | Qué es | Para qué lo usan |
|---|---|---|
| WordPress 5.8 | Sistema de páginas (versión de 2021, muy atrasada) | Todo el sitio |
| WooCommerce 5.6 | Tienda en línea dentro de WordPress (también atrasada) | Productos, carrito, cuentas de clientes, pedidos |
| Tema "WooPress" + WPBakery, Slider Revolution, MasterSlider, UberMenu, Essential Grid | Diseño y menús | Apariencia |
| Contact Form 7 + Google reCAPTCHA | Formularios | Página de contacto |
| Joinchat (creame-whatsapp-me) | Botón flotante de WhatsApp | Contacto rápido |
| Google Maps | Mapa | Ubicación de la fábrica |
| "WooCommerce Bolder Fees" | Cargos extra | Ofrece un "Seguro de Envíos" opcional (2 % del subtotal) |

## Cómo se crean los usuarios

- Las cuentas las maneja **WooCommerce dentro de WordPress** (no usan Google, Facebook ni otra app externa).
- En "Mi cuenta" hay registro con correo y contraseña, e inicio de sesión.
- En el pago también se puede crear la cuenta (casilla "crear cuenta").
- Los datos de facturación piden **RFC y uso de CFDI**, porque facturan.

## Cómo cobran

1. **Openpay (de BBVA) – tarjeta de crédito o débito.** Permite guardar la tarjeta y pagar con puntos.
2. **Openpay – efectivo en tiendas de conveniencia** (7-Eleven, Farmacias del Ahorro, etc.). El cliente imprime un recibo y paga en la tienda.
3. **Transferencia o depósito a Banorte.** El pedido no se envía hasta que llega el pago.

Además del producto se cobra:
- **IVA 16 %** (los precios del catálogo se ven **sin IVA**).
- **Seguro de envíos** opcional (2 %), que aparece en el carrito pero no se suma al total salvo que el cliente lo elija.
- **Envío**, que solo se calcula después de poner la dirección.
- Compra mínima de **$250**.

## Catálogo

- **178 productos** y **67 categorías**.
- La mayoría de los productos tiene opciones de color y de piezas por paquete (por ejemplo 250 o 500).
- Los datos del catálogo se pueden leer de forma pública (WooCommerce Store API), así que el sitio nuevo puede usar los mismos productos y precios.

## Problemas para el cliente (pain points)

1. **Precio sorpresa.** En el catálogo no se ve el IVA; en el carrito se suma el IVA y luego el envío. Ejemplo: $3,380 de productos terminan en $3,920.80 sin contar el envío. Además aparece un "Seguro de envíos" de $67.60 que confunde porque no se suma al total.
2. **No se ve el precio en las listas.** Casi todos los productos dicen "Seleccionar opciones", y hay que abrir cada uno para ver cuánto cuesta.
3. **No se ve el precio por pieza.** Solo aparece el precio por paquete, así que es difícil comparar.
4. **Búsqueda pobre.** Solo hay una caja de texto (en inglés: "Search for..."). No se puede filtrar por medida, material, uso ni precio.
5. **Categorías desordenadas.** Hay categorías repetidas ("Asa" dos veces, "Fondo Cuadrado" dos veces, "Bolsa para Carbón" y "Bolsas Para Carbon", "Hojas" y "Hojas de papel"), categorías vacías ("Rollos" con 0 productos, "Sin categorizar") y categorías que en realidad son medidas ("210X133X457 MM").
6. **Medidas confusas.** Se escriben de varias formas: cm, mm, pulgadas, "ancho x fuelle x alto".
7. **Partes en inglés.** El login dice "Username or email address", "Lost your password?", "Register".
8. **Página pesada y lenta.** 116 archivos y unos 9 MB en la portada; tarda ~4.5 s en cargar.
9. **Enlace roto.** "Mis direcciones" del pie de página manda a una página vieja de prueba (`/prueba/?page_id=16`), sin conexión segura.
10. **Software atrasado.** WordPress 5.8 y WooCommerce 5.6 son de 2021, sin actualizaciones de seguridad recientes.
11. **Reglas escondidas.** El mínimo de $250, los tiempos de entrega (1–2 días hábiles) y las muestras gratis solo aparecen en Preguntas frecuentes.

## Punto importante para la migración a Netlify

Netlify publica páginas, pero **no tiene WordPress**. Las cuentas de clientes, el carrito, los pedidos y el cobro con Openpay viven hoy en WordPress. Si el DNS apunta todo a Netlify sin un plan, **dejan de funcionar las compras en línea**.
