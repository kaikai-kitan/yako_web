<script>
	import Asset from '$lib/components/Asset.svelte';
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { supabase } from '$lib/supabase.js';
	import { cart, cartCount, cartTotal, cartItems } from '$lib/cart.js';

	let product = $state(null);
	let operatorProfile = $state(null);
	let isLoading = $state(true);
	let fetchError = $state('');
	let quantity = $state(1);
	let addedMsg = $state('');
	let isCartOpen = $state(false);
	let isCheckingOut = $state(false);
	let checkoutError = $state('');

	// お気に入り
	let isFavorited = $state(false);
	let currentUserId = $state(null);

	let soldOut = $derived(
		product && product.stock !== null && product.stock !== undefined && product.stock <= 0
	);
	let maxQty = $derived(
		product?.stock !== null && product?.stock !== undefined ? product.stock : 99
	);

	onMount(async () => {
		const id = $page.params.id;

		const [productRes, sessionRes] = await Promise.all([
			supabase.from('shop_products')
				.select('*, operators(id, business_name, icon_path, user_id)')
				.eq('id', id).eq('is_active', true).single(),
			supabase.auth.getSession()
		]);

		if (productRes.error || !productRes.data) {
			fetchError = '商品が見つかりませんでした';
		} else {
			product = productRes.data;
			// 出店者プロフィールをuser_profilesから取得
			const opUserId = product.operators?.user_id ?? null;
			if (opUserId) {
				const { data: profile } = await supabase
					.from('user_profiles')
					.select('bio, icon_path')
					.eq('user_id', opUserId)
					.maybeSingle();
				operatorProfile = {
					name: product.operators?.business_name ?? '出店者',
					icon: profile?.icon_path ?? product.operators?.icon_path ?? null,
					bio: profile?.bio ?? null
				};
			}
		}

		const userId = sessionRes.data?.session?.user?.id ?? null;
		currentUserId = userId;
		if (userId && product) {
			const { data: fav } = await supabase.from('favorites')
				.select('id').eq('user_id', userId).eq('product_id', id).maybeSingle();
			isFavorited = !!fav;
		}
		isLoading = false;
	});

	async function toggleFavorite() {
		if (!currentUserId) { goto(`${base}/auth`); return; }
		if (isFavorited) {
			await supabase.from('favorites').delete()
				.eq('user_id', currentUserId).eq('product_id', product.id);
			isFavorited = false;
		} else {
			await supabase.from('favorites').insert({ user_id: currentUserId, product_id: product.id });
			isFavorited = true;
		}
	}

	function handleAddToCart() {
		if (!product || soldOut) return;
		const addCount = Math.min(quantity, maxQty);
		for (let i = 0; i < addCount; i++) {
			cart.add(product);
		}
		addedMsg = 'カートに追加しました！';
		setTimeout(() => (addedMsg = ''), 2500);
	}

	async function checkout() {
		if ($cartItems.length === 0) return;
		isCheckingOut = true;
		checkoutError = '';

		const { data: { session } } = await supabase.auth.getSession();
		const origin = window.location.origin;

		const items = $cartItems.map((c) => ({
			name: c.product.name,
			price: c.product.price,
			quantity: c.quantity,
			photoUrl: c.product.photo_url ?? null
		}));

		try {
			const res = await fetch('/api/create-checkout', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					items,
					userId: session?.user?.id ?? null,
					successUrl: `${origin}/shop/success?session_id={CHECKOUT_SESSION_ID}`,
					cancelUrl: `${origin}/shop/cancel`
				})
			});
			if (!res.ok) throw new Error(await res.text());
			const { url } = await res.json();
			window.location.href = url;
		} catch (e) {
			checkoutError = e.message;
			isCheckingOut = false;
		}
	}
</script>

<svelte:head>
	{#if product}
		<title>{product.name} | オンラインストア | 微小夜行電灯</title>
	{:else}
		<title>商品詳細 | オンラインストア | 微小夜行電灯</title>
	{/if}
</svelte:head>

<div class="detail-page">
	<!-- ヘッダー -->
	<header class="detail-header">
		<a href="{base}/shop" class="back-link">← 一覧に戻る</a>
		<span class="header-title">オンラインストア</span>
		<button class="cart-btn" onclick={() => (isCartOpen = true)} aria-label="カートを開く">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="cart-svg" aria-hidden="true">
				<circle cx="9" cy="21" r="1"/>
				<circle cx="20" cy="21" r="1"/>
				<path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
			</svg>
			{#if $cartCount > 0}
				<span class="cart-badge">{$cartCount}</span>
			{/if}
		</button>
	</header>

	<main class="detail-main">
		{#if isLoading}
			<div class="loading">読み込み中…</div>
		{:else if fetchError || !product}
			<div class="error-msg">{fetchError || '商品が見つかりませんでした'}</div>
			<a href="{base}/shop" class="back-text">← ストアに戻る</a>
		{:else}
			<div class="detail-layout">
				<!-- 商品画像 -->
				<div class="image-col">
					<div class="img-wrap" class:soldout={soldOut}>
						{#if product.photo_url}
							<img src={product.photo_url} alt={product.name} class="product-photo" />
						{:else}
							<div class="product-photo no-img"><Asset name="box" size={96} /></div>
						{/if}
						{#if soldOut}
							<div class="soldout-overlay">SOLD OUT</div>
						{/if}
						<button class="heart-btn" class:active={isFavorited}
							onclick={toggleFavorite}
							aria-label={isFavorited ? 'お気に入りを解除' : 'お気に入りに追加'}>
							<svg viewBox="0 0 24 24" fill={isFavorited ? 'currentColor' : 'none'}
								stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
							</svg>
						</button>
					</div>
				</div>

				<!-- 商品情報 -->
				<div class="info-col">
					<!-- 出店者プロフィール -->
					{#if operatorProfile}
						<div class="operator-row">
							{#if operatorProfile.icon}
								<img src={operatorProfile.icon} alt={operatorProfile.name} class="operator-icon" />
							{:else}
								<div class="operator-icon operator-icon-placeholder"><Asset name="cat-sit" size={32} /></div>
							{/if}
							<div>
								<p class="operator-name">{operatorProfile.name}</p>
								{#if operatorProfile.bio}
									<p class="operator-bio">{operatorProfile.bio}</p>
								{/if}
							</div>
						</div>
					{/if}

					<h1 class="product-name">{product.name}</h1>
					<p class="product-price">¥{product.price.toLocaleString()}<span class="tax-note">（税込）</span></p>

					{#if product.description}
						<p class="product-desc">{product.description}</p>
					{/if}

					<div class="divider"></div>

					{#if soldOut}
						<div class="sold-out-badge">現在売り切れです</div>
					{:else}
						<!-- 数量選択 -->
						<div class="qty-section">
							<span class="qty-label">数量</span>
							<div class="qty-control">
								<button
									class="qty-btn"
									onclick={() => quantity = Math.max(1, quantity - 1)}
									disabled={quantity <= 1}
								>−</button>
								<span class="qty-value">{quantity}</span>
								<button
									class="qty-btn"
									onclick={() => quantity = Math.min(maxQty, quantity + 1)}
									disabled={product.stock !== null && quantity >= maxQty}
								>＋</button>
							</div>
						</div>
						{#if product.stock !== null && product.stock <= 5}
							<p class="stock-warning">残り {product.stock} 点</p>
						{/if}

						<button class="add-to-cart-btn" onclick={handleAddToCart}>
							カートに追加する
						</button>

						{#if addedMsg}
							<p class="added-msg">{addedMsg}</p>
						{/if}
					{/if}
				</div>
			</div>
		{/if}
	</main>

	<!-- カート浮きボタン -->
	{#if $cartCount > 0 && !isCartOpen}
		<button class="cart-float" onclick={() => (isCartOpen = true)}>
			{$cartCount}点 ¥{$cartTotal.toLocaleString()}
		</button>
	{/if}
</div>

<!-- カートドロワー -->
{#if isCartOpen}
	<div
		class="cart-overlay"
		onclick={(e) => e.target === e.currentTarget && (isCartOpen = false)}
		onkeydown={(e) => e.key === 'Escape' && (isCartOpen = false)}
		role="dialog"
		aria-modal="true"
		tabindex="-1"
	>
		<div class="cart-drawer">
			<div class="cart-header-row">
				<h2>カート</h2>
				<button class="close-btn" onclick={() => (isCartOpen = false)}>×</button>
			</div>

			{#if $cartItems.length === 0}
				<p class="cart-empty">カートに商品がありません</p>
			{:else}
				<div class="cart-list">
					{#each $cartItems as { product: p, quantity: q }}
						<div class="cart-item">
							{#if p.photo_url}
								<img src={p.photo_url} alt={p.name} class="cart-thumb" />
							{:else}
								<div class="cart-thumb no-img-sm"><Asset name="box" size={28} /></div>
							{/if}
							<div class="cart-item-info">
								<span class="cart-item-name">{p.name}</span>
								<span class="cart-item-price">¥{p.price.toLocaleString()}</span>
							</div>
							<div class="qty-control-sm">
								<button onclick={() => cart.updateQty(p.id, -1)}>−</button>
								<span>{q}</span>
								<button onclick={() => cart.updateQty(p.id, 1)}>＋</button>
							</div>
						</div>
					{/each}
				</div>

				<div class="cart-total-row">
					<span>合計</span>
					<span class="total-price">¥{$cartTotal.toLocaleString()}</span>
				</div>

				{#if checkoutError}
					<p class="checkout-error">{checkoutError}</p>
				{/if}

				<button class="checkout-btn" onclick={checkout} disabled={isCheckingOut}>
					{isCheckingOut ? '処理中…' : '購入手続きへ'}
				</button>
			{/if}
		</div>
	</div>
{/if}

<style>
	.detail-page {
		min-height: 100svh;
		background: var(--surface-sunk);
		font-family: var(--font-gothic);
	}

	/* ヘッダー */
	.detail-header {
		position: sticky; top: 60px; z-index: 100;
		background: rgba(250,248,245,0.97);
		backdrop-filter: blur(8px);
		border-bottom: 1px solid var(--line);
		display: flex; align-items: center; justify-content: space-between;
		padding: 14px 16px;
	}
	.back-link { font-size: 0.85rem; color: var(--ink-2); text-decoration: none; white-space: nowrap; }
	.header-title { font-size: 1rem; font-weight: 500; color: var(--ink); }
	.cart-btn {
		position: relative; background: none; border: none;
		cursor: pointer; padding: 4px; flex-shrink: 0;
		display: flex; align-items: center;
	}
	.cart-svg { width: 24px; height: 24px; stroke: var(--ink); }
	.cart-badge {
		position: absolute; top: -4px; right: -6px;
		background: var(--accent-deep); color: white; font-size: 0.65rem;
		font-weight: 500; border-radius: 50%;
		min-width: 18px; height: 18px;
		display: flex; align-items: center; justify-content: center;
	}

	/* メインレイアウト */
	.detail-main {
		max-width: 900px;
		margin: 0 auto;
		padding: 24px 16px 80px;
	}

	.loading, .error-msg {
		text-align: center; padding: 60px 20px; color: var(--ink-3); font-size: 0.9rem;
	}
	.error-msg { color: var(--accent-deep); }
	.back-text { display: block; text-align: center; margin-top: 16px; color: var(--ink); font-size: 0.9rem; }

	/* デスクトップ: 左右2カラム、モバイル: 縦積み */
	.detail-layout {
		display: flex;
		flex-direction: column;
		gap: 24px;
	}

	@media (min-width: 640px) {
		.detail-layout {
			flex-direction: row;
			align-items: flex-start;
			gap: 40px;
		}
		.image-col { flex: 1; position: sticky; top: 120px; }
		.info-col { flex: 1; }
	}

	/* SOLD OUT オーバーレイ */
	.img-wrap {
		position: relative;
		border-radius: 16px;
		overflow: hidden;
	}
	.img-wrap.soldout .product-photo,
	.img-wrap.soldout .no-img {
		opacity: 0.45;
	}
	.soldout-overlay {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(0, 0, 0, 0.18);
		color: white;
		font-size: 1.1rem;
		font-weight: 500;
		letter-spacing: 0.15em;
		pointer-events: none;
	}

	/* ハートボタン */
	.heart-btn {
		position: absolute; top: 10px; right: 10px;
		width: 38px; height: 38px; border-radius: 50%;
		background: rgba(255,255,255,0.9);
		border: none; cursor: pointer; padding: 7px;
		display: flex; align-items: center; justify-content: center;
		color: var(--line); transition: color 0.15s, transform 0.15s;
		backdrop-filter: blur(4px);
	}
	.heart-btn:hover { color: var(--accent-deep); transform: scale(1.1); }
	.heart-btn.active { color: var(--accent-deep); }
	.heart-btn svg { width: 100%; height: 100%; }

	/* 出店者情報 */
	.operator-row {
		display: flex; align-items: center; gap: 10px;
		padding: 10px 12px; background: var(--paper);
		border-radius: 10px; margin-bottom: 14px;
	}
	.operator-icon {
		width: 40px; height: 40px; border-radius: 50%;
		object-fit: cover; flex-shrink: 0;
	}
	.operator-icon-placeholder {
		background: var(--line); display: flex;
		align-items: center; justify-content: center;
		font-size: 1.2rem;
	}
	.operator-name { font-size: 0.85rem; font-weight: 500; color: var(--ink); margin: 0 0 2px; }
	.operator-bio { font-size: 0.72rem; color: var(--ink-2); margin: 0; }

	/* 在庫警告 */
	.stock-warning {
		font-size: 0.78rem; color: #c05621;
		background: #fff7ed; border: 1px solid #fdba74;
		border-radius: 6px; padding: 4px 10px;
		margin: 6px 0; display: inline-block;
	}

	/* 画像 */
	.product-photo {
		width: 100%;
		aspect-ratio: 1;
		object-fit: cover;
		border-radius: 16px;
		display: block;
	}
	.no-img {
		width: 100%; aspect-ratio: 1;
		background: #f0ebe3;
		border-radius: 16px;
		display: flex; align-items: center; justify-content: center;
		font-size: 4rem;
	}

	/* 商品情報 */
	.product-name {
		font-size: 1.4rem;
		font-weight: 500;
		color: var(--ink);
		margin: 0 0 12px;
		line-height: 1.3;
	}
	.product-price {
		font-size: 1.5rem;
		font-weight: 500;
		color: var(--ink);
		margin: 0 0 16px;
	}
	.tax-note {
		font-size: 0.8rem;
		font-weight: 400;
		color: var(--ink-3);
		margin-left: 4px;
	}
	.product-desc {
		font-size: 0.9rem;
		color: #5a504a;
		line-height: 1.7;
		margin: 0 0 16px;
		white-space: pre-wrap;
	}
	.divider {
		height: 1px;
		background: var(--line);
		margin: 20px 0;
	}

	/* 数量 */
	.qty-section {
		display: flex;
		align-items: center;
		gap: 16px;
		margin-bottom: 16px;
	}
	.qty-label { font-size: 0.88rem; color: var(--ink); font-weight: 500; }
	.qty-control {
		display: flex; align-items: center; gap: 12px;
		border: 1.5px solid #e2ddd8; border-radius: 8px;
		padding: 4px 8px;
	}
	.qty-btn {
		width: 28px; height: 28px; border: none; background: none;
		font-size: 1.2rem; cursor: pointer; color: var(--ink);
		display: flex; align-items: center; justify-content: center;
		border-radius: 4px;
	}
	.qty-btn:disabled { color: #ccc; cursor: not-allowed; }
	.qty-value { font-size: 1rem; font-weight: 500; min-width: 24px; text-align: center; }

	/* カートに追加ボタン */
	.add-to-cart-btn {
		width: 100%;
		padding: 16px;
		background: var(--ink);
		color: white;
		border: none;
		border-radius: 12px;
		font-size: 1rem;
		font-weight: 500;
		font-family: var(--font-gothic);
		cursor: pointer;
		transition: background 0.15s;
	}
	.add-to-cart-btn:hover { background: #3d3029; }

	.added-msg {
		text-align: center;
		color: #2e7d32;
		font-size: 0.88rem;
		margin-top: 10px;
		font-weight: 500;
	}

	.sold-out-badge {
		padding: 14px;
		background: var(--surface-sunk);
		border-radius: 12px;
		text-align: center;
		color: var(--ink-3);
		font-size: 0.9rem;
		font-weight: 500;
	}

	/* カート浮きボタン */
	.cart-float {
		position: fixed; bottom: 24px; left: 50%;
		transform: translateX(-50%);
		background: var(--ink); color: white;
		border: none; border-radius: 100px;
		padding: 14px 28px; font-size: 0.95rem; font-weight: 500;
		font-family: var(--font-gothic); cursor: pointer;
		box-shadow: 0 4px 16px rgba(0,0,0,0.25);
		white-space: nowrap; z-index: 50;
	}

	/* カートドロワー */
	.cart-overlay {
		position: fixed; inset: 0; z-index: 200;
		background: rgba(0,0,0,0.5);
		display: flex; align-items: flex-end;
	}
	.cart-drawer {
		width: 100%; max-height: 80svh;
		background: white; border-radius: 20px 20px 0 0;
		padding: 20px 20px 32px; overflow-y: auto;
	}
	.cart-header-row {
		display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;
	}
	.cart-header-row h2 { margin: 0; font-size: 1.1rem; color: var(--ink); }
	.close-btn { background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--ink-2); }
	.cart-empty { text-align: center; color: var(--ink-3); padding: 24px 0; }

	.cart-list { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
	.cart-item { display: flex; align-items: center; gap: 10px; }
	.cart-thumb { width: 52px; height: 52px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
	.no-img-sm {
		width: 52px; height: 52px; border-radius: 8px;
		background: var(--surface-sunk); display: flex; align-items: center;
		justify-content: center; font-size: 1.4rem; flex-shrink: 0;
	}
	.cart-item-info { flex: 1; min-width: 0; }
	.cart-item-name { display: block; font-size: 0.88rem; font-weight: 500; color: var(--ink); }
	.cart-item-price { font-size: 0.8rem; color: var(--ink-2); }
	.qty-control-sm { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
	.qty-control-sm button {
		width: 28px; height: 28px; border-radius: 50%;
		border: 1.5px solid #e2ddd8; background: white;
		font-size: 1rem; cursor: pointer;
		display: flex; align-items: center; justify-content: center;
	}
	.qty-control-sm span { font-size: 0.9rem; font-weight: 500; min-width: 16px; text-align: center; }

	.cart-total-row {
		display: flex; justify-content: space-between; align-items: center;
		padding: 12px 0; border-top: 1px solid var(--line); margin-bottom: 12px;
	}
	.total-price { font-size: 1.2rem; font-weight: 500; color: var(--ink); }
	.checkout-error { color: var(--accent-deep); font-size: 0.85rem; text-align: center; margin: 8px 0; }
	.checkout-btn {
		width: 100%; padding: 14px;
		background: var(--ink); color: white;
		border: none; border-radius: 12px;
		font-size: 1rem; font-weight: 500; font-family: var(--font-gothic); cursor: pointer;
	}
	.checkout-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
