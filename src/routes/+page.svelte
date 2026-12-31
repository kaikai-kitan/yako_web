<!-- メインページ -->
<script>
	import Asset from '$lib/components/Asset.svelte';
	import ImageSlideshow from '$lib/components/ImageSlideshow.svelte';
	import SplashView from '$lib/components/SplashView.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import StallUnfold from '$lib/components/StallUnfold.svelte';
	import FollowCat from '$lib/components/FollowCat.svelte';
	import { base } from '$app/paths';
	import { onMount } from 'svelte';

	import homeData from '$lib/assets/data/home.json';
	import company from '$lib/assets/data/company.json';

	let splash = $state();
	let phrase1, phrase2, phrase3;
	let gallerySection;

	// ── 出店スケジュール ──
	let scheduleEvents = $state([]);
	let eventAppearances = $state([]);
	let scheduleLoaded = $state(false);
	// 今まさに出店中の予定があれば、その開始時刻(屋台の動きで「出店から何時間」を数える)
	let openedAt = $derived.by(() => {
		const now = Date.now();
		const ev = scheduleEvents.find((e) => e.start?.includes('T') && Date.parse(e.start) <= now && (!e.end || Date.parse(e.end) >= now));
		return ev ? Date.parse(ev.start) : null;
	});

	const DAY_JA = ['日', '月', '火', '水', '木', '金', '土'];

	function formatEventDate(start, end) {
		const s = new Date(start);
		const isAllDay = !start.includes('T');
		const dateStr = `${s.getMonth() + 1}月${s.getDate()}日（${DAY_JA[s.getDay()]}）`;
		if (isAllDay) return dateStr;
		const pad = (n) => String(n).padStart(2, '0');
		const startTime = `${pad(s.getHours())}:${pad(s.getMinutes())}`;
		if (!end || !end.includes('T')) return `${dateStr} ${startTime}〜`;
		const e = new Date(end);
		const endTime = `${pad(e.getHours())}:${pad(e.getMinutes())}`;
		return `${dateStr} ${startTime}〜${endTime}`;
	}

	function stripHtml(html) {
		return html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').trim();
	}


	// ── ニュース（掲載・受賞） ──
	const newsList = [
		{
			source: '京都産業大学',
			year: '2026',
			date: '7月29日',
			title: '学生が京都試作ネット25周年・京都試作センター20周年の記念イベントに協力',
			image: '/images/news/shisaku.png',
			url: 'https://www.kyoto-su.ac.jp/news/news-003319.html'
		},
		{
			source: '京都新聞 夕刊',
			year: '2025',
			date: '6月16日',
			title: '京都産業大学の学生2人、お手製屋台で走り出す ―「交流を楽しむ場に」',
			image: '/images/news/kyoto_newspaper.jpg',
			url: 'https://www.kyoto-np.co.jp/articles/-/1494513'
		},
		{
			source: 'KSU Letter 2025',
			year: '2025',
			date: '',
			title: '大学広報誌「KSU Letter」に掲載されました',
			image: '/images/news/ksu_letter.jpg',
			url: 'https://www.kyoto-su.ac.jp/mt_uploads/ksuletter_2025.pdf'
		},
		{
			source: '京都産業大学',
			year: '2025',
			date: '2月21日',
			title: 'ビジネスプランコンテストで受賞しました',
			image: '/images/news/ksu_business.jpg',
			url: 'https://www.kyoto-su.ac.jp/news/news-000598.html'
		}
	];

	// 掲載日が1ヶ月以内なら NEW を表示（閲覧時の時刻で判定するので、
	// 1ヶ月を超えると自動で消える。日付が無い記事は対象外）
	const NEW_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
	let nowTs = $state(Date.now());
	function articleTs(item) {
		const m = (item.date || '').match(/(\d+)月(\d+)日/);
		if (!m || !item.year) return null;
		return new Date(Number(item.year), Number(m[1]) - 1, Number(m[2])).getTime();
	}
	function isNew(item) {
		const t = articleTs(item);
		if (t == null) return false;
		const diff = nowTs - t;
		return diff >= -86400000 && diff <= NEW_WINDOW_MS; // 掲載から30日以内
	}

	// ── スプラッシュ ──
	function showSplashInNecessary() {
		const KEY = 'no_splash_expiration_key';
		const val = localStorage.getItem(KEY);
		if (val !== null && val > Date.now()) return;
		splash.showSplash();
		localStorage.setItem(KEY, Date.now() + 24 * 60 * 60 * 1000);
	}

	// ── ギャラリースクロール ──
	function onScrollGallery() {
		if (!gallerySection) return;

		const HEADER_H = 60;
		const stickyH   = window.innerHeight - HEADER_H;
		const rect       = gallerySection.getBoundingClientRect();
		const totalTravel = gallerySection.offsetHeight - stickyH;
		if (totalTravel <= 0) return;

		// progress: 0(セクション上端が sticky 上端に到達) → 1(セクション下端が sticky 下端に到達)
		const scrolled  = -(rect.top - HEADER_H);
		const progress  = Math.max(0, Math.min(1, scrolled / totalTravel));

		const phrases   = [phrase1, phrase2, phrase3];
		const n         = phrases.length;
		const travel    = stickyH * 0.70; // フレーズが上下に移動する最大距離
		const fadeRange = stickyH * 0.55; // 中心からこの距離で完全に透明

		phrases.forEach((el, i) => {
			if (!el) return;

			// pStart を 0.5/n だけ前にシフト → phrase-1 が progress=0 で中央に来る
			const pp = (progress - (i - 0.5) / n) / (1 / n);

			// 範囲外は完全に非表示
			if (pp < -0.5 || pp > 1.5) {
				el.style.opacity   = '0';
				el.style.filter    = '';
				el.style.transform = 'translate(-50%, -50%)';
				return;
			}

			// Y = 0 で中央, 正で下, 負で上
			const clampedPp = Math.max(-0.5, Math.min(1.5, pp));
			const Y = travel * (1 - 2 * clampedPp);

			// 距離ベースの不透明度・ブラー
			const dist    = Math.abs(Y);
			const opacity = Math.max(0, 1 - Math.pow(dist / fadeRange, 1.3));
			const blur    = opacity < 0.99 ? (1 - opacity) * 8 : 0;

			el.style.transform = `translate(-50%, calc(-50% + ${Y}px))`;
			el.style.opacity   = `${opacity}`;
			el.style.filter    = blur > 0 ? `blur(${blur}px)` : '';
		});
	}

	onMount(async () => {
		showSplashInNecessary();

		// 初期位置をセット（ロード時にフレーズが一瞬見えるのを防ぐ）
		onScrollGallery();
		window.addEventListener('scroll', onScrollGallery, { passive: true });

		// 出店スケジュール取得
		try {
			const res = await fetch('/api/schedule');
			if (res.ok) {
				const data = await res.json();
				scheduleEvents    = data.events          ?? [];
				eventAppearances  = data.eventAppearances ?? [];
			}
		} catch { /* スケジュール取得失敗時は非表示 */ } finally {
			scheduleLoaded = true;
		}

		return () => {
			window.removeEventListener('scroll', onScrollGallery);
		};
	});
</script>

<svelte:head>
	<title>微小夜行電灯 | 京都・鴨川の屋台シェアリング</title>
	<meta name="description" content="京都の鴨川河川敷で屋台を借りて出店できるシェアリングサービス。屋台・スペースをマップから予約し、当日QRコードで開錠。" />
	<meta property="og:title" content="微小夜行電灯 | 京都・鴨川の屋台シェアリング" />
	<meta property="og:description" content="京都の鴨川河川敷で屋台を借りて出店できるシェアリングサービス。" />
	<meta property="og:url" content="https://delta-yako.com/" />
	<link rel="canonical" href="https://delta-yako.com/" />
</svelte:head>

<SplashView bind:this={splash} />

<main>
	<!--
		gallery-section の高さ = sticky が解除されるまでのスクロール量を決める。
		高さ = sticky コンテナの高さ + (各フレーズの見せたい時間 × フレーズ数)
		280svh → sticky(≈100svh) + 各フレーズ60svh × 3
	-->
	<section class="gallery-section" bind:this={gallerySection}>
		<div class="gallery-sticky">

			<!-- 画像: 常に sticky エリアの中央に固定 -->
			<div class="image-area">
				<ImageSlideshow images={homeData.images} />
			</div>

			<!-- フレーズ: JS がスクロール進捗に応じて Y 位置・透明度・ブラーを制御 -->
			<div class="phrase-layer">
				<div class="phrase-wrap phrase-1" bind:this={phrase1}>
					<span class="description-text">微小夜行電灯</span>
				</div>
				<div class="phrase-wrap phrase-2" bind:this={phrase2}>
					<span class="description-text">京都に流れる鴨川の河川敷で </span>
					<span class="description-text">ゆったりとした時間を過ごせる </span>
				</div>
				<div class="phrase-wrap phrase-3" bind:this={phrase3}>
					<span class="description-text">
						<strong>おもろい空間</strong>を作りたいと思い、
					</span>
					<span class="description-text">京都府を中心に活動をする夜行人です </span>
				</div>
			</div>

		</div>
	</section>
</main>

<!-- イベント出店 -->
{#if scheduleLoaded && eventAppearances.length > 0}
<section class="event-appearance-section">
	<div class="section-header">
		<h2 class="section-title">イベント出店</h2>
		<p class="section-desc">特別なイベント・大規模出店の予定</p>
	</div>
	<div class="event-appearance-list">
		{#each eventAppearances as ev, i}
			<div class="event-appearance-card" class:event-next={i === 0}>
				{#if i === 0}<span class="event-badge-next">NEXT</span>{/if}
				<div class="event-appearance-inner">
					<div class="event-star-col">★</div>
					<div class="event-appearance-body">
						<p class="event-appearance-title">{ev.title || 'イベント出店'}</p>
						<div class="schedule-row">
							<span class="schedule-icon"><Asset name="sign-eigyochu" size={22} /></span>
							<span>{formatEventDate(ev.start, ev.end)}</span>
						</div>
						{#if ev.location}
							<div class="schedule-row">
								<span class="schedule-icon"><Asset name="lantern" size={22} /></span>
								<span>{ev.location}</span>
							</div>
						{/if}
						{#if ev.description}
							<div class="schedule-row">
								<span class="schedule-icon"><Asset name="label-frame" size={22} /></span>
								<span class="schedule-menu">{stripHtml(ev.description)}</span>
							</div>
						{/if}
					</div>
				</div>
			</div>
		{/each}
	</div>
</section>
{/if}

<!-- 出店スケジュール -->
{#if scheduleLoaded}
<section class="schedule-section">
	<div class="section-header">
		<StallUnfold hasEvents={scheduleEvents.length > 0} openedAt={openedAt} />
		<h2 class="section-title">出店スケジュール</h2>
		<p class="section-desc">次の出店予定</p>
	</div>

	{#if scheduleEvents.length === 0}
		<p class="schedule-empty">現在スケジュールはありません</p>
	{:else}
		<div class="schedule-list">
			{#each scheduleEvents as event, i}
				<div class="schedule-card" class:schedule-next={i === 0}>
					{#if i === 0}<span class="schedule-badge">NEXT</span>{/if}
					<p class="schedule-title">{event.title}</p>
					<div class="schedule-row">
						<span class="schedule-icon"><Asset name="sign-eigyochu" size={22} /></span>
						<span>{formatEventDate(event.start, event.end)}</span>
					</div>
					{#if event.location}
						<div class="schedule-row">
							<span class="schedule-icon"><Asset name="lantern" size={22} /></span>
							<span>{event.location}</span>
						</div>
					{/if}
					{#if event.description}
						<div class="schedule-row">
							<span class="schedule-icon"><Asset name="cup" size={22} /></span>
							<span class="schedule-menu">{stripHtml(event.description)}</span>
						</div>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</section>
{/if}

<!-- ニュース（掲載・受賞） -->
<section class="news-section">
	<div class="section-header">
		<h2 class="section-title">ニュース</h2>
		<p class="section-desc">メディア掲載・受賞のお知らせ</p>
	</div>

	<div class="news-grid">
		{#each newsList as item}
			<a class="news-card" href={item.url} target="_blank" rel="noopener noreferrer">
				{#if isNew(item)}<span class="news-new">NEW</span>{/if}
				<div class="news-thumb">
					<img src="{base + item.image}" alt={item.title} loading="lazy" decoding="async" />
					<span class="news-thumb-label">{item.source}</span>
				</div>
				<div class="news-body">
					<span class="news-date">
						<span class="news-year">{item.year}年</span>{#if item.date}<span class="news-md">{item.date}</span>{/if}
					</span>
					<p class="news-title">{item.title}</p>
					<span class="news-more">記事を読む →</span>
				</div>
			</a>
		{/each}
	</div>
</section>

<!-- 活動実績 -->
<section class="works-section">
	<div class="section-header">
		<h2 class="section-title">活動実績</h2>
		<p class="section-desc">京都・鴨川の夜に灯してきた屋台の記録</p>
	</div>

	<div class="works-grid">
		{#each company.gallery as image}
			<div class="works-cell">
				<img src="{base + image}" alt="活動実績" loading="lazy" decoding="async" />
			</div>
		{/each}
	</div>

	<div class="works-cta-wrap">
		<a href="{base}/guide" class="works-link">ご利用の流れと料金 →</a>
		<a href="{base}/company" class="works-link">会社概要を見る →</a>
		<a href="{base}/yatakari" class="works-cta" target="_blank" rel="noopener">マップで予約する →</a>
	</div>
</section>

<!-- 画面の下でユーザーについてくる猫 -->
<FollowCat />

<style>
	/* ===== 活動実績（モザイクグリッド） ===== */
	.works-section { padding: 3rem 0 4rem; background: var(--seiji); }
	.works-section .section-title,
	.schedule-section .section-title { color: var(--kinari); }
	.works-section .section-desc,
	.schedule-section .section-desc,
	.schedule-section .schedule-empty { color: var(--kinari); }
	.works-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		grid-auto-rows: 200px;
		grid-auto-flow: dense;
		gap: 12px;
		max-width: 1000px;
		margin: 1.6rem auto 0;
		padding: 0 20px;
		box-sizing: border-box;
	}
	.works-cell {
		overflow: hidden; border-radius: 12px;
		background: var(--surface-sunk); box-shadow: var(--shadow-1);
	}
	.works-cell img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.4s ease; }
	.works-cell:hover img { transform: scale(1.04); }
	/* 縦長の見せ札（左の大きな1枚＋中盤の1枚）。7枚を3×3に隙間なく敷き詰める */
	.works-cell:nth-child(1),
	.works-cell:nth-child(5) { grid-row: span 2; }

	@media (max-width: 640px) {
		.works-grid { grid-template-columns: repeat(2, 1fr); grid-auto-rows: 150px; gap: 8px; padding: 0 16px; }
		/* モバイルは先頭のみ縦長にして 2 列で隙間なく敷く */
		.works-cell:nth-child(5) { grid-row: span 1; }
	}

	.works-cta-wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; margin-top: 2rem; }
	.works-link { font-size: 0.9rem; color: var(--accent-deep); text-decoration: none; border-bottom: 1px solid var(--accent); padding-bottom: 2px; letter-spacing: 0.04em; }
	.works-link:hover { color: var(--accent); }
	.works-cta {
		display: inline-block; padding: 13px 34px; background: var(--accent); color: #fff;
		text-decoration: none; border-radius: 100px; font-size: 0.98rem; font-weight: 500;
		letter-spacing: 0.05em; box-shadow: var(--shadow-2); transition: background 0.2s;
	}
	.works-cta:hover { background: var(--accent-deep); }

	/* ===== MAIN ===== */
	main { width: 100%; box-sizing: border-box; }

	/* ===== GALLERY SECTION =====
	   高さがスクロール持続時間を決める:
	     section height = sticky高さ(≈100svh) + フレーズ通過時間(≈40svh × 3)
	   sticky は section が viewport を抜けるまで解除されない。
	============================= */
	.gallery-section {
		height: 220svh;
		position: relative;
	}

	/* sticky コンテナ: ヘッダー下から画面いっぱいを占有 */
	.gallery-sticky {
		position: sticky;
		top: 60px; /* 固定ヘッダーの高さ分だけ下 */
		height: calc(100svh - 60px);
		overflow: hidden; /* 画面外のフレーズをクリップ */
		background: var(--surface-sunk);
	}

	/* 画像: sticky エリアの中央に余白付きで配置 */
	.image-area {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 5vh 8vw;
		box-sizing: border-box;
	}
	@media (min-width: 769px) {
		.image-area { padding: 8vh 16vw; }
	}

	/* フレーズ層: 画像の上に重ねる */
	.phrase-layer {
		position: absolute;
		inset: 0;
		pointer-events: none;
		z-index: 1;
	}

	/* 各フレーズ: JS が transform/opacity/filter を上書きする */
	.phrase-wrap {
		position: absolute;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%);
		opacity: 0;
		width: 100%;
		max-width: 800px;
		padding: 0 5%;
		box-sizing: border-box;
		display: flex;
		gap: 1.5rem;
		flex-direction: row-reverse; /* 縦書きのため右から左への流れ */
		align-items: flex-start;
	}

	/* row-reverse のため start=右、end=左 */
	.phrase-1 { justify-content: flex-end; }   /* 左寄り：微小夜行電灯 */
	.phrase-2 { justify-content: flex-start; } /* 右寄り：京都に流れる鴨川の… */
	.phrase-3 { justify-content: flex-end; }   /* 左寄り：おもろい空間を… */

	.description-text {
		font-family: var(--font-mincho);
		writing-mode: vertical-rl;
		font-size: 20px;
		text-align: center;
		padding: 30px 2px;
		background-color: rgba(255, 255, 255, 0.92);
		box-shadow: 0 10px 10px rgba(0, 0, 0, 0.3);
	}
	.description-text:nth-child(even) {
		transform: translateY(2rem);
	}

	@media (max-width: 480px) {
		.description-text {
			font-size: 14px;
			padding: 16px 2px;
		}
	}

	/* ===== イベント出店 ===== */
	/* 山吹の帯: 特別なイベント */
	.event-appearance-section {
		padding: 48px 24px 40px;
		background: var(--yamabuki);
		text-align: center;
	}

	.event-appearance-list {
		display: flex;
		flex-direction: column;
		gap: 14px;
		max-width: 480px;
		margin: 0 auto;
		text-align: left;
		padding-top: 12px; /* NEXT バッジのはみ出し分 */
	}
	.event-appearance-card {
		position: relative;
		background: #fff;
		border: 1.5px solid #e8c97a;
		border-radius: 14px;
		padding: 18px 20px;
		box-shadow: inset 4px 0 0 var(--accent), 0 2px 14px rgba(213, 109, 4, 0.08);
	}
	.event-appearance-card.event-next {
		border-color: var(--accent);
		box-shadow: inset 4px 0 0 var(--accent), 0 4px 20px rgba(213, 109, 4, 0.18);
	}
	.event-badge-next {
		position: absolute;
		top: -11px; left: 16px;
		background: var(--accent);
		color: #fff;
		font-size: 0.65rem;
		font-weight: 500;
		letter-spacing: 0.1em;
		padding: 2px 10px;
		border-radius: 20px;
	}
	.event-appearance-inner {
		display: flex;
		gap: 14px;
		align-items: flex-start;
	}
	.event-star-col {
		font-size: 1.4rem;
		color: var(--accent);
		flex-shrink: 0;
		line-height: 1.3;
	}
	.event-appearance-body { flex: 1; display: flex; flex-direction: column; gap: 6px; }
	.event-appearance-title {
		font-size: 1rem;
		font-weight: 500;
		color: var(--ink);
		margin: 0;
		line-height: 1.4;
	}

	/* ===== 出店スケジュール ===== */
	/* 紺の帯: 夜の出店予定 */
	.schedule-section {
		padding: 40px 24px 48px;
		background: var(--kon);
		text-align: center;
	}
	.schedule-empty {
		font-size: 0.88rem;
		color: var(--ink-3);
		letter-spacing: 0.03em;
	}
	.schedule-list {
		display: flex;
		flex-direction: column;
		gap: 16px;
		max-width: 480px;
		margin: 0 auto;
		text-align: left;
	}
	.schedule-card {
		position: relative;
		background: #fff;
		border: 1px solid var(--line);
		border-radius: 12px;
		padding: 18px 20px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.schedule-card.schedule-next {
		border-color: var(--accent);
		box-shadow: 0 2px 12px rgba(213, 109, 4, 0.12);
	}
	.schedule-badge {
		position: absolute;
		top: -10px;
		left: 16px;
		background: var(--accent);
		color: #fff;
		font-size: 0.7rem;
		font-weight: 500;
		letter-spacing: 0.06em;
		padding: 2px 10px;
		border-radius: 20px;
	}
	.schedule-title {
		font-size: 1rem;
		font-weight: 500;
		color: var(--ink);
		margin: 0;
	}
	.schedule-row {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		font-size: 0.88rem;
		color: #4a3f38;
		line-height: 1.6;
	}
	.schedule-icon {
		flex-shrink: 0;
		width: 24px;
		display: inline-flex;
		justify-content: center;
		text-align: center;
	}
	.schedule-menu {
		white-space: pre-wrap;
	}

	.section-header {
		display: flex; flex-direction: column; align-items: center;
		gap: 8px; margin-bottom: 32px;
	}
	.section-title { font-size: 1.3rem; font-weight: 500; color: var(--ink); letter-spacing: 0.1em; }
	.section-desc  { font-size: 0.85rem; color: var(--ink-2); letter-spacing: 0.03em; }

	/* ===== ニュース ===== */
	.news-section {
		padding: 48px 24px 52px;
		background: var(--paper);
		text-align: center;
	}
	.news-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 20px;
		max-width: 920px;
		margin: 0 auto;
	}
	.news-card {
		display: flex;
		flex-direction: column;
		position: relative;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--r-lg);
		overflow: hidden;
		text-decoration: none;
		text-align: left;
		box-shadow: var(--shadow-1);
		transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
	}
	.news-new {
		position: absolute;
		top: 10px; right: 10px;
		z-index: 2;
		background: var(--accent);
		color: #fff;
		font-size: 0.64rem;
		font-weight: 500;
		letter-spacing: 0.08em;
		padding: 3px 8px;
		border-radius: 100px;
		box-shadow: 0 2px 8px rgba(184, 92, 43, 0.4);
	}
	.news-card:hover {
		transform: translateY(-3px);
		box-shadow: var(--shadow-2);
		border-color: var(--line-strong);
	}
	/* サムネイル */
	.news-thumb {
		position: relative;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background: var(--surface-sunk);
	}
	.news-thumb img {
		width: 100%; height: 100%;
		object-fit: cover; display: block;
		transition: transform 0.3s ease;
	}
	.news-card:hover .news-thumb img { transform: scale(1.05); }
	.news-thumb-label {
		position: absolute;
		left: 12px; bottom: 10px;
		color: #fff;
		font-size: 0.72rem; font-weight: 500;
		letter-spacing: 0.06em;
		background: rgba(0,0,0,0.42);
		padding: 3px 9px; border-radius: 100px;
		backdrop-filter: blur(2px);
	}

	.news-body {
		padding: 16px 16px 18px;
		display: flex;
		flex-direction: column;
		gap: 8px;
		flex: 1;
	}
	.news-date {
		display: inline-flex; align-items: baseline; gap: 6px;
		font-size: 0.78rem; color: var(--ink-3); letter-spacing: 0.04em;
	}
	.news-year { font-weight: 500; color: var(--accent); }
	.news-title {
		font-size: 0.95rem; line-height: 1.55; color: var(--ink);
		font-weight: 500; font-family: var(--font-gothic);
		flex: 1;
	}
	.news-more {
		font-size: 0.8rem; color: var(--ink-2); letter-spacing: 0.04em;
		transition: color 0.15s;
	}
	.news-card:hover .news-more { color: var(--accent); }

	@media (max-width: 720px) {
		.news-grid { grid-template-columns: 1fr; max-width: 420px; gap: 16px; }
		.news-thumb { aspect-ratio: 21 / 9; }
	}

</style>
