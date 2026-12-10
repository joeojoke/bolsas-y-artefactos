// ============================================================
//  AJUSTES DEL SITIO — aquí se cambian los datos del negocio.
// ============================================================
window.CONFIG = {
  // Dirección de la tienda WordPress (donde se paga y están las cuentas).
  // Cuando se cambie el DNS, poner aquí el subdominio, por ejemplo:
  //   "https://tienda.bolsasyartefactos.com"
  tienda: "https://www.bolsasyartefactos.com",

  // Forma de mandar el carrito a WordPress:
  //   "manual"  -> funciona hoy, sin instalar nada: el cliente agrega cada producto a la tienda.
  //   "directo" -> manda todo el carrito de un solo clic. Requiere instalar
  //                wordpress/carrito-directo.php en WordPress (ver LEEME.md).
  modoPago: "manual",

  iva: 0.16,            // 16 %
  seguroEnvio: 0.02,    // "Seguro de Envíos" opcional que ofrece la tienda al pagar (2 % del subtotal)
  compraMinima: 250,    // pesos, sin IVA

  whatsapp: "5218116909970",
  telefonos: ["(81) 8331-1599", "(81) 8351-4774"],
  correoVentas: "ventasweb@bolsasyartefactos.com",
  correoServicio: "servicioalcliente@bolsasyartefactos.com",
  direccion: "Av. Luis G. Sada #202 Pte. (Av. Servicio Postal), Col. Del Norte, Monterrey, N.L., C.P. 64500",
  horario: "Lunes a viernes de 9:00 a 17:30",
  banco: {
    nombre: "Banorte",
    titular: "Bolsas y Artefactos S.A. de C.V.",
    rfc: "BAR130827N32",
    clabe: "072580002067044678",
    cuenta: "0206704467",
  },
};
