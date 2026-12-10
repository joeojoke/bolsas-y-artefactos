<?php
/**
 * Carrito directo — Bolsas y Artefactos
 *
 * Permite que el sitio nuevo mande TODO el carrito a WooCommerce de un solo clic.
 * El sitio nuevo abre:  https://TIENDA/?bya_carrito=ID:CANTIDAD,ID:CANTIDAD
 * (ID es el número del producto o de la variante). Este código agrega todo al carrito
 * y manda al cliente directo a la página de pago.
 *
 * CÓMO INSTALARLO (lo hace quien administra WordPress):
 *   1. En WordPress, instalar el plugin gratuito "Code Snippets".
 *   2. Fragmentos > Añadir nuevo > pegar este código (sin la primera línea "<?php").
 *   3. Elegir "Ejecutar solo en el sitio" (front-end) y Activar.
 *   4. En el sitio nuevo, en js/config.js, cambiar  modoPago: "manual"  por  modoPago: "directo".
 */

add_action( 'wp_loaded', function () {
	if ( empty( $_GET['bya_carrito'] ) || ! function_exists( 'WC' ) || is_admin() ) {
		return;
	}

	$lista    = sanitize_text_field( wp_unslash( $_GET['bya_carrito'] ) );
	$partes   = array_slice( array_filter( explode( ',', $lista ) ), 0, 60 ); // máximo 60 renglones
	$errores  = array();

	if ( null === WC()->cart ) {
		wc_load_cart();
	}

	foreach ( $partes as $parte ) {
		list( $id, $cantidad ) = array_pad( explode( ':', $parte ), 2, 1 );
		$id       = absint( $id );
		$cantidad = max( 1, min( 9999, absint( $cantidad ) ) );
		$producto = $id ? wc_get_product( $id ) : null;

		if ( ! $producto || ! $producto->is_purchasable() ) {
			$errores[] = $id;
			continue;
		}

		if ( $producto->is_type( 'variation' ) ) {
			$agregado = WC()->cart->add_to_cart( $producto->get_parent_id(), $cantidad, $id, $producto->get_variation_attributes() );
		} else {
			$agregado = WC()->cart->add_to_cart( $id, $cantidad );
		}

		if ( ! $agregado ) {
			$errores[] = $id;
		}
	}

	if ( $errores ) {
		wc_add_notice( 'Algunos productos no se pudieron agregar porque ya no están disponibles. Revisa tu carrito.', 'notice' );
		wp_safe_redirect( wc_get_cart_url() );
	} else {
		wp_safe_redirect( wc_get_checkout_url() );
	}
	exit;
}, 20 );
