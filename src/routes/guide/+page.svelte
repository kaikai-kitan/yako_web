<!-- ご利用の流れと料金（YATAKARI で屋台・場所を借りる方向け） -->
<script>
	import Asset from '$lib/components/Asset.svelte';
	import { base } from '$app/paths';
	import {
		SLOT_MINUTES,
		BASE_MINUTES,
		BOOKING_HORIZON_DAYS
	} from '$lib/rental-pricing.js';

	const baseHours = BASE_MINUTES / 60;

	const steps = [
		{ icon: 'woman-stand', name: '会員登録', desc: 'メールアドレスでアカウントを作ります' },
		{
			icon: 'town',
			name: '屋台と場所を選ぶ',
			desc: `YATAKARI マップで屋台・場所と時間を選びます（${SLOT_MINUTES}分単位）`
		},
		{
			icon: 'fuji-card',
			name: 'カードを登録',
			desc: '予約時はクレジットカードの登録だけで、この時点では請求しません'
		},
		{
			icon: 'key',
			name: 'QRで借り出し',
			desc: '当日、屋台または場所のQRコードを読み取ると借り出し開始です'
		},
		{ icon: 'lantern', name: '出店', desc: '鴨川の夜に、あなたの屋台を灯します' },
		{
			icon: 'cat-sleep',
			name: 'QRで返却',
			desc: 'もう一度QRコードを読み取って返却。利用料金はこのとき決済されます'
		}
	];
</script>

<svelte:head>
	<title>ご利用の流れと料金 | 微小夜行電灯</title>
	<meta
		name="description"
		content="YATAKARI で屋台・場所を借りて出店するまでの流れと料金の仕組み。予約からQRコードでの借り出し・返却、キャンセルのきまりまで。"
	/>
	<meta property="og:title" content="ご利用の流れと料金 | 微小夜行電灯" />
	<meta property="og:url" content="https://delta-yako.com/guide" />
	<link rel="canonical" href="https://delta-yako.com/guide" />
</svelte:head>

<!-- ヒーロー -->
<div class="hero">
	<div class="hero-overlay"></div>
	<div class="hero-content">
		<span class="hero-label">How to use</span>
		<h1 class="hero-title">ご利用の流れと料金</h1>
		<p class="hero-sub">屋台と場所を借りて、鴨川の夜に出店する</p>
	</div>
</div>

<!-- 流れ -->
<section class="steps-section">
	<div class="steps-inner">
		<h2 class="section-title">予約から返却まで</h2>
		<ol class="steps-grid">
			{#each steps as step, i}
				<li class="step">
					<span class="step-num">{String(i + 1).padStart(2, '0')}</span>
					<span class="step-icon" aria-hidden="true"><Asset name={step.icon} size={44} /></span>
					<h3 class="step-name">{step.name}</h3>
					<p class="step-desc">{step.desc}</p>
				</li>
			{/each}
		</ol>
	</div>
</section>

<!-- 料金 -->
<section class="text-section">
	<div class="text-inner">
		<h2 class="section-title">料金のしくみ</h2>
		<p class="lead">
			屋台と場所は、それぞれに料金がかかります。金額は屋台・場所ごとに異なり、YATAKARI
			マップに税込で表示しています。
		</p>
		<dl class="price-list">
			<div class="price-row">
				<dt>基本料金</dt>
				<dd>{baseHours}時間ごとの料金です。{baseHours}時間に満たない利用でも基本料金がかかります。</dd>
			</div>
			<div class="price-row">
				<dt>延長料金</dt>
				<dd>{baseHours}時間を超えた分は、{SLOT_MINUTES}分ごと（切り上げ）にかかります。</dd>
			</div>
			<div class="price-row">
				<dt>早めの返却</dt>
				<dd>予約した時間より早く返しても、予約した時間分の料金がかかります。</dd>
			</div>
			<div class="price-row">
				<dt>お支払い</dt>
				<dd>
					クレジットカード（Stripe）のみです。借り出し時に予約時間分の利用枠を確保し、返却時に延長分を含めて決済します。
				</dd>
			</div>
		</dl>
	</div>
</section>

<!-- 予約できる日時 -->
<section class="text-section sunk">
	<div class="text-inner">
		<h2 class="section-title">予約できる日時</h2>
		<ul class="note-list">
			<li>今日から{BOOKING_HORIZON_DAYS}日先まで、{SLOT_MINUTES}分単位で予約できます。</li>
			<li>前後の予約とのあいだには、準備と片付けのために{SLOT_MINUTES}分の空きをとっています。</li>
			<li>屋台・場所ごとに貸し出しできない時間帯があります。空き状況はマップの予約画面で確かめられます。</li>
		</ul>
	</div>
</section>

<!-- キャンセル -->
<section class="text-section">
	<div class="text-inner">
		<h2 class="section-title">キャンセルについて</h2>
		<ul class="note-list">
			<li>利用開始の時刻までは、マイページから無料でキャンセルできます。</li>
			<li>前々日以降のキャンセルは、信用スコアが下がります（前々日1点、前日2点、当日3点）。</li>
			<li>
				開始時刻から35分たってもQRコードでの借り出しがない場合は、自動でキャンセルとなり、基本料金をお支払いいただきます。
			</li>
		</ul>
		<p class="small">
			食品を扱う場合の営業許可など、出店に必要な許可は出店者さまご自身でご用意ください。くわしくは<a
				href="{base}/terms">利用規約</a
			>をご覧ください。
		</p>
	</div>
</section>

<div class="cta-area">
	<a href="{base}/yatakari" class="cta-btn">マップで予約する</a>
	<a href="{base}/contact" class="cta-sub">わからないことはお問い合わせへ →</a>
</div>

<style>
	/* ヒーロー（公式ストア開設ページと同じ構成） */
	.hero {
		position: relative;
		height: 280px;
		background-image: url('/images/shop/yatai.jpg');
		background-size: cover;
		background-position: center;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.hero-overlay {
		position: absolute;
		inset: 0;
		background: rgba(0, 0, 0, 0.55);
	}
	.hero-content {
		position: relative;
		z-index: 1;
		text-align: center;
		color: #fff;
		padding: 0 20px;
	}
	.hero-label {
		font-size: 0.72rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: #e8c97a;
		font-weight: 500;
	}
	.hero-title {
		color: #fff; /* 全体の見出し色(--ink)に負けないように */
		font-size: clamp(1.6rem, 5vw, 2.4rem);
		font-weight: 500;
		letter-spacing: 0.08em;
		margin: 8px 0 10px;
	}
	.hero-sub {
		font-size: 0.9rem;
		opacity: 0.85;
		margin: 0;
	}

	.section-title {
		text-align: center;
		font-size: 1.2rem;
		font-weight: 500;
		color: var(--ink);
		letter-spacing: 0.1em;
		margin: 0 0 28px;
	}

	/* 流れ */
	.steps-section {
		background: var(--surface-sunk);
		padding: 48px 20px;
	}
	.steps-inner {
		max-width: 800px;
		margin: 0 auto;
	}
	.steps-grid {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 16px;
	}
	@media (max-width: 640px) {
		.steps-grid {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	.step {
		background: var(--surface);
		border-radius: 16px;
		padding: 20px 14px;
		text-align: center;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
	}
	.step-num {
		font-size: 0.68rem;
		font-weight: 500;
		color: var(--accent);
		letter-spacing: 0.08em;
	}
	.step-icon {
		font-size: 1.8rem;
	}
	.step-name {
		font-size: 0.88rem;
		font-weight: 500;
		color: var(--ink);
		margin: 0;
	}
	.step-desc {
		font-size: 0.75rem;
		color: var(--ink-2);
		margin: 0;
		line-height: 1.5;
	}

	/* 文章のセクション */
	.text-section {
		padding: 48px 20px;
		background: var(--surface);
	}
	.text-section.sunk {
		background: var(--paper);
	}
	.text-inner {
		max-width: 560px;
		margin: 0 auto;
		font-family: var(--font-mincho);
		color: var(--ink);
	}
	.lead {
		font-size: 0.92rem;
		line-height: 1.9;
		margin: 0 0 24px;
	}
	.price-list {
		margin: 0;
		border-top: 1px solid var(--line);
	}
	.price-row {
		display: grid;
		grid-template-columns: 7em 1fr;
		gap: 12px;
		padding: 14px 0;
		border-bottom: 1px solid var(--line);
	}
	.price-row dt {
		font-family: var(--font-gothic);
		font-size: 0.85rem;
		font-weight: 500;
		color: var(--accent-deep);
	}
	.price-row dd {
		margin: 0;
		font-size: 0.88rem;
		line-height: 1.8;
		color: var(--ink-2);
	}
	.note-list {
		margin: 0;
		padding-left: 1.2em;
		display: flex;
		flex-direction: column;
		gap: 10px;
		font-size: 0.88rem;
		line-height: 1.8;
		color: var(--ink-2);
	}
	.small {
		margin: 24px 0 0;
		font-size: 0.8rem;
		line-height: 1.8;
		color: var(--ink-3);
	}
	.small a {
		color: var(--accent);
	}

	/* 行動ボタン */
	.cta-area {
		padding: 40px 20px 64px;
		background: var(--surface);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14px;
	}
	.cta-btn {
		display: inline-block;
		padding: 14px 36px;
		background: var(--ink);
		color: #fff;
		border-radius: var(--r-md);
		text-decoration: none;
		font-family: var(--font-gothic);
		font-weight: 500;
		font-size: 0.95rem;
	}
	.cta-btn:hover {
		background: #3a2e26;
	}
	.cta-sub {
		font-family: var(--font-gothic);
		font-size: 0.82rem;
		color: var(--ink-2);
		text-decoration: none;
	}
</style>
