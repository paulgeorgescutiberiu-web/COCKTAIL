<?php
/*
 * WPCode → PHP Snippet „Site nou (din GitHub)” — Run Everywhere.
 * Afișează paginile din repo (folderul site-nou/) pe cocktailphilosophy.ro, ca la /bar/.
 *
 * STARE: LANSAT (30 oct 2026) — prima pagină și /meniu/, /oferte/, /nunti/, /corporate/, /petreceri/ vin din site-nou/.
 * Revenire la site-ul vechi: dezactivezi snippetul în WPCode (pagina 546 și restul WordPress au rămas neatinse).
 * Etapa de probă:  CP_SN_PREFIX = 'nou'  →  /nou/, /nou/meniu/, /nou/oferte/, /nou/nunti/, /nou/corporate/, /nou/petreceri/
 *                  paginile au noindex și banda „Versiune de probă”; restul site-ului rămâne neatins.
 * Lansare:         CP_SN_PREFIX = ''  și  CP_SN_LIVE = true  → prima pagină devine site-ul nou, fără noindex și fără bandă.
 * Paginile se reîmprospătează din GitHub la cel mult 10 minute. Dacă GitHub nu răspunde, se folosește ultima copie bună.
 * Pozele, fonturile, stilurile, scripturile și PDF-urile se servesc de pe cocktailphilosophy.ro/cp-media/…
 * (copiate din GitHub în wp-content/uploads/cp-media/ și reîmprospătate la cel mult 6 ore). Vizitatorii nu mai văd GitHub.
 * Compatibil PHP 7.4.
 */
if (!defined('ABSPATH')) { return; }
if (!defined('CP_SN_LOADED')) { // protecție: dacă snippetul e activ de două ori, a doua copie nu face nimic
	define('CP_SN_LOADED', true);


	define('CP_SN_PREFIX', '');
	define('CP_SN_LIVE', true);
	define('CP_SN_SRC', 'https://paulgeorgescutiberiu-web.github.io/COCKTAIL/site-nou/');
	define('CP_SN_ASSETS', 'https://paulgeorgescutiberiu-web.github.io/COCKTAIL/site-nou/');
	define('CP_SN_GA', 'G-ZZMFYTMEMF');
	define('CP_SN_PIXEL', ''); // ID-ul Meta Pixel (doar cifre, din Events Manager). Gol = fără pixel.

	function cp_sn_pages() {
		return array(
			''          => 'index.html',
			'meniu'     => 'meniu.html',
			'oferte'    => 'oferte.html',
			'nunti'     => 'nunti.html',
			'corporate' => 'corporate.html',
			'petreceri' => 'petreceri.html',
			'sticlute'  => 'sticlute.html',
		);
	}

	function cp_sn_url($slug) {
		$base = CP_SN_PREFIX === '' ? '/' : '/' . CP_SN_PREFIX . '/';
		return $slug === '' ? $base : $base . $slug . '/';
	}

	function cp_sn_fetch($file) {
		$key = 'cp_sn_' . md5($file);
		$html = get_transient($key);
		if ($html !== false) { return $html; }
		$res = wp_remote_get(CP_SN_SRC . $file, array('timeout' => 8));
		$code = is_wp_error($res) ? 0 : wp_remote_retrieve_response_code($res);
		$html = $code === 200 ? wp_remote_retrieve_body($res) : '';
		if ($html !== '' && strpos($html, '</html>') !== false && strpos($html, 'class="proba"') !== false) {
			set_transient($key, $html, 10 * MINUTE_IN_SECONDS);
			update_option($key . '_backup', $html, false);
			return $html;
		}
		$backup = get_option($key . '_backup');
		return $backup ? $backup : '';
	}

	function cp_sn_rewrite($html) {
		// legăturile între pagini → adresele de pe cocktailphilosophy.ro
		foreach (cp_sn_pages() as $slug => $file) {
			$html = preg_replace('/href="' . preg_quote($file, '/') . '(#[^"]*)?"/', 'href="' . cp_sn_url($slug) . '$1"', $html);
		}
		// pozele, fonturile, stilurile, scripturile și PDF-urile: de pe domeniul nostru (/cp-media/), nu de pe GitHub
		$media = home_url('/cp-media/');
		$html = preg_replace('/(src|href|srcset)="(img\/|fonts\/|stil\.css|fonturi\.css|[a-z0-9-]+\.(?:js|pdf)")/', '$1="' . $media . '$2', $html);
		$html = preg_replace('/(,\s*)(img\/)/', '$1' . $media . '$2', $html); // a doua poză din srcset
		$html = str_replace(CP_SN_ASSETS, $media, $html);
		// Google Analytics (același tag ca pe restul site-ului)
		// consent mode: totul pornește pe „refuzat”; consimtamant.js îl schimbă după „Accept”
		$ga = '<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}'
			. 'gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",wait_for_update:500});'
			. 'try{if(localStorage.getItem("cp_cookies")==="da")gtag("consent","update",{ad_storage:"granted",ad_user_data:"granted",ad_personalization:"granted",analytics_storage:"granted"})}catch(e){}'
			. 'window.CP_PIXEL="' . preg_replace('/\D/', '', CP_SN_PIXEL) . '";</script>'
			. '<script async src="https://www.googletagmanager.com/gtag/js?id=' . CP_SN_GA . '"></script>'
			. '<script>gtag("js",new Date());gtag("config","' . CP_SN_GA . '");</script>';
		$html = str_replace('</head>', $ga . "\n</head>", $html);
		// anul din subsol se schimbă singur
		$html = str_replace('© 2026 Cocktail Philosophy', '© ' . wp_date('Y') . ' Cocktail Philosophy', $html);
		// secțiunile și butoanele cu data-pana="AAAA-LL-ZZ" dispar după acea zi (ex. pachetul de final de an)
		$azi = wp_date('Y-m-d');
		$html = preg_replace_callback('#<(section|a)\b[^>]*\bdata-pana="(\d{4}-\d{2}-\d{2})"[^>]*>.*?</\1>\s*#s', function ($m) use ($azi) {
			return $m[2] < $azi ? '' : $m[0];
		}, $html);
		if (CP_SN_LIVE) {
			$html = str_replace('<meta name="robots" content="noindex, nofollow">', '', $html);
			$html = preg_replace('/<div class="proba">.*?<\/div>\s*/s', '', $html);
		}
		return $html;
	}


	// /cp-media/<fișier>: copia locală a fișierelor din GitHub (site-nou/). Se descarcă la prima cerere
	// și se reîmprospătează la cel mult 6 ore; dacă GitHub nu răspunde, rămâne ultima copie bună.
	add_action('init', function () {
		$path = (string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
		if (strpos($path, '/cp-media/') !== 0) { return; }
		$rel = substr($path, strlen('/cp-media/'));
		$tipuri = array('webp' => 'image/webp', 'jpg' => 'image/jpeg', 'png' => 'image/png', 'svg' => 'image/svg+xml',
			'css' => 'text/css; charset=utf-8', 'js' => 'application/javascript; charset=utf-8', 'pdf' => 'application/pdf',
			'woff2' => 'font/woff2', 'ico' => 'image/x-icon');
		$ext = strtolower(pathinfo($rel, PATHINFO_EXTENSION));
		if (!preg_match('#^[a-z0-9][a-z0-9/_.-]*$#i', $rel) || strpos($rel, '..') !== false || !isset($tipuri[$ext])) {
			status_header(404); exit;
		}
		$up = wp_upload_dir();
		$dir = trailingslashit($up['basedir']) . 'cp-media/';
		$q = (string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_QUERY); // ?v=… schimbat = copie nouă
		$file = $dir . $rel . ($q !== '' ? '__' . substr(md5($q), 0, 10) : '');
		$vechi = !file_exists($file) || (time() - filemtime($file)) > 6 * HOUR_IN_SECONDS;
		if ($vechi) {
			$res = wp_remote_get(CP_SN_SRC . $rel, array('timeout' => 15));
			if (!is_wp_error($res) && wp_remote_retrieve_response_code($res) === 200) {
				wp_mkdir_p(dirname($file));
				file_put_contents($file, wp_remote_retrieve_body($res));
			} elseif (file_exists($file)) {
				touch($file); // GitHub nu răspunde: păstrăm copia, mai încercăm peste 6 ore
			}
		}
		if (!file_exists($file)) { status_header(404); exit; }
		status_header(200);
		header('Content-Type: ' . $tipuri[$ext]);
		header('Cache-Control: public, max-age=86400');
		header('Content-Length: ' . filesize($file));
		header('X-Content-Type-Options: nosniff');
		readfile($file);
		exit;
	}, 0);

	// Sitemap Yoast: paginile noi (servite din GitHub) într-un sitemap separat, adăugat în index
	add_filter('wpseo_sitemap_index', function ($xml) {
		return $xml . '<sitemap><loc>' . esc_url(home_url('/sitemap-site-nou.xml')) . '</loc><lastmod>' . gmdate('c') . '</lastmod></sitemap>';
	});
	add_action('template_redirect', function () {
		$path = trim((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
		if ($path !== 'sitemap-site-nou.xml') { return; }
		status_header(200);
		header('Content-Type: application/xml; charset=utf-8');
		echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
		foreach (cp_sn_pages() as $slug => $file) {
			if ($slug === '') { continue; } // prima pagină e deja în sitemap-ul Yoast
			echo '<url><loc>' . esc_url(home_url('/' . $slug . '/')) . '</loc><lastmod>' . gmdate('Y-m-d') . '</lastmod></url>' . "\n";
		}
		echo '</urlset>';
		exit;
	}, 1);

	// Paginile vechi de WooCommerce / probă: scoase din sitemap și marcate noindex
	function cp_sn_pagini_vechi() { return array('test', 'cart', 'checkout', 'my-account'); }
	add_filter('wpseo_exclude_from_sitemap_by_post_ids', function ($ids) {
		foreach (cp_sn_pagini_vechi() as $slug) {
			$p = get_page_by_path($slug, OBJECT, array('page', 'post'));
			if ($p) { $ids[] = $p->ID; }
		}
		return $ids;
	});
	add_filter('wpseo_robots', function ($robots) {
		return (is_page(cp_sn_pagini_vechi()) || is_single(cp_sn_pagini_vechi())) ? 'noindex, follow' : $robots;
	});

	// Boți AI permiși explicit în robots.txt (adăugat la cel generat de WordPress)
	add_filter('robots_txt', function ($output) {
		$boti = array('GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended');
		$output .= "\n# Boți AI: permiși explicit\n";
		foreach ($boti as $b) { $output .= "User-agent: $b\nAllow: /\n\n"; }
		return $output;
	}, 99);

	// /llms.txt: rezumatul site-ului pentru agenți AI, luat din GitHub (cache 10 minute)
	add_action('template_redirect', function () {
		$path = trim((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
		if ($path !== 'llms.txt') { return; }
		$key = 'cp_sn_llms';
		$txt = get_transient($key);
		if ($txt === false) {
			$res = wp_remote_get(CP_SN_SRC . 'llms.txt', array('timeout' => 8));
			$txt = (!is_wp_error($res) && wp_remote_retrieve_response_code($res) === 200) ? wp_remote_retrieve_body($res) : '';
			if ($txt !== '') { set_transient($key, $txt, 10 * MINUTE_IN_SECONDS); update_option($key . '_backup', $txt, false); }
			else { $txt = (string) get_option($key . '_backup'); }
		}
		if ($txt === '') { return; }
		status_header(200);
		header('Content-Type: text/plain; charset=utf-8');
		echo $txt;
		exit;
	}, 1);

	// Paginile legale (cookies, confidențialitate): textul din WordPress, în designul nou (șablonul legal.html)
	function cp_sn_legale() { return array('cookie-policy' => 'Politica de cookies', 'politica-de-confidentialitate' => 'Politica de confidențialitate'); }
	add_action('template_redirect', function () {
		$path = trim((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
		$legale = cp_sn_legale();
		if (!isset($legale[$path])) { return; }
		$p = get_page_by_path($path);
		$tpl = cp_sn_fetch('legal.html');
		if (!$p || $tpl === '') { return; } // fără șablon: rămâne pagina veche
		$continut = apply_filters('the_content', $p->post_content);
		$html = str_replace(array('{{TITLU}}', '{{URL}}'), array(esc_html($legale[$path]), esc_url(home_url('/' . $path . '/'))), $tpl);
		$html = str_replace('{{CONTINUT}}', $continut, $html);
		status_header(200);
		nocache_headers();
		header('Content-Type: text/html; charset=utf-8');
		echo cp_sn_rewrite($html);
		exit;
	}, 1);

	// Adresele site-ului vechi → paginile noi (301). Ce nu se potrivește și ar da 404 → prima pagină.
	function cp_sn_redirect_vechi($path) {
		$fix = array(
			'calculator' => '/oferte/#all-inclusive',
			'livrare-cocktail-uri-artizanale' => '/sticlute/',
			'shop' => '/sticlute/',
			'cart' => '/', 'checkout' => '/', 'my-account' => '/', 'blog' => '/', 'test' => '/',
		);
		if (isset($fix[$path])) { return $fix[$path]; }
		if (preg_match('#^(product|product-category|product-tag)(/|$)#', $path)) { return '/sticlute/'; }
		if (preg_match('#^(category|tag|author|feed|comments|[0-9]{4})(/|$)#', $path)) { return '/'; }
		return '';
	}
	add_action('template_redirect', function () {
		if (is_admin() || (defined('DOING_AJAX') && DOING_AJAX)) { return; }
		$path = trim((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
		if (preg_match('#^(wp-|cp-media|bar(/|$)|sitemap|robots\.txt|llms\.txt)#', $path)) { return; }
		if (isset(cp_sn_pages()[$path]) || isset(cp_sn_legale()[$path]) || $path === 'nou' || strpos($path, 'nou/') === 0) { return; } // paginile noi
		$tinta = cp_sn_redirect_vechi($path);
		if ($tinta === '' && is_404()) { $tinta = '/'; }
		if ($tinta === '' && (is_attachment() || is_search())) { $tinta = '/'; }
		if ($tinta === '') { return; }
		wp_redirect(home_url($tinta), 301);
		exit;
	}, 0);

	add_action('template_redirect', function () {
		$path = trim((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
		if (CP_SN_PREFIX !== '') {
			if ($path !== CP_SN_PREFIX && strpos($path, CP_SN_PREFIX . '/') !== 0) { return; }
			$path = trim(substr($path, strlen(CP_SN_PREFIX)), '/');
		}
		if (CP_SN_PREFIX === '' && ($path === 'nou' || strpos($path, 'nou/') === 0)) { // adresele din perioada de probă
			wp_safe_redirect(home_url('/' . trim(substr($path, 3), '/') . ($path === 'nou' ? '' : '/')), 301);
			exit;
		}
		$pages = cp_sn_pages();
		if (!isset($pages[$path])) { return; }
		if ($path === '' && !empty($_GET)) { // prima pagină doar fără parametri WordPress (?s=, ?p= etc.)
			foreach (array_keys($_GET) as $k) {
				if (!preg_match('/^(utm_[a-z]+|fbclid|gclid|v|t)$/', $k)) { return; }
			}
		}
		$html = cp_sn_fetch($pages[$path]);
		if ($html === '') { return; } // nu avem pagina: lăsăm WordPress să afișeze ce avea
		status_header(200);
		nocache_headers();
		header('Content-Type: text/html; charset=utf-8');
		echo cp_sn_rewrite($html);
		exit;
	}, 1);
}
