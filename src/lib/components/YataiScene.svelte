<!--
	スクロールに合わせて、夜の屋台に猫・人・オオサンショウウオが集まってくる場面。
	- 進み具合 p(0〜1)はスクロール量で決まる。スクロールを戻すと場面も戻る
	- 歩く動きは2コマの絵をスクロール量で切り替える（パラパラ漫画）
	- 「動きを減らす」設定の人には、集まり終わった場面を動かさずに見せる
-->
<script>
	import { onMount } from 'svelte';
	import { base } from '$app/paths';

	const A = (n) => `${base}/images/assets/${n}.webp`;

	let section = $state();
	let p = $state(0); // 0〜1
	let step = $state(0); // 歩くコマ 0/1
	let still = $state(false);

	// a〜b の区間での進み具合（0〜1）
	const seg = (a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
	const lerp = (from, to, t) => from + (to - from) * t;

	let dusk = $derived(seg(0, 0.14)); // 日が暮れる
	let lights = $derived(seg(0.08, 0.2)); // 灯りがともる
	let catT = $derived(seg(0.2, 0.38));
	let womanT = $derived(seg(0.38, 0.56));
	let salaT = $derived(seg(0.56, 0.74));
	let guestsT = $derived(seg(0.74, 0.88));
	let lastT = $derived(seg(0.88, 0.97));

	const captions = [
		{ from: 0, text: '日が暮れて' },
		{ from: 0.12, text: '屋台に灯りがともると' },
		{ from: 0.22, text: '猫がやってきて' },
		{ from: 0.4, text: '人が腰をおろし' },
		{ from: 0.58, text: '鴨川の主も顔を出す' },
		{ from: 0.76, text: '夜の屋台は、だんだんにぎやかに' },
		{ from: 0.9, text: 'あなたの屋台も、ここから。' }
	];
	let caption = $derived([...captions].reverse().find((c) => p >= c.from)?.text ?? '');

	// 背景色: 和紙の色 → 夜の藍（グラデーションは使わず、色そのものを変える）
	function mix(c1, c2, t) {
		const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
		const [a, b] = [h(c1), h(c2)];
		return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
	}
	let bg = $derived(mix('#f7f1e6', '#2b3340', dusk));
	let ink = $derived(dusk > 0.5 ? '#f3ece0' : '#262019');

	onMount(() => {
		still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (still) {
			p = 1;
			return;
		}
		let ticking = false;
		function update() {
			ticking = false;
			if (!section) return;
			const rect = section.getBoundingClientRect();
			const travel = section.offsetHeight - window.innerHeight;
			p = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 1;
			step = Math.floor(window.scrollY / 40) % 2;
		}
		function onScroll() {
			if (!ticking) {
				ticking = true;
				requestAnimationFrame(update);
			}
		}
		update();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	});
</script>

<section class="scene" class:still bind:this={section} aria-label="夜の屋台に人や猫が集まってくる様子">
	<div class="stage" style:background-color={bg} style:color={ink}>
		<p class="caption" aria-live="off">{caption}</p>

		<div class="world">
			<!-- 空と町 -->
			<img class="moon" src={A('moon')} alt="" style:opacity={dusk} />
			<img class="town" src={A('town')} alt="" style:opacity={lerp(0.25, 0.9, dusk)} />

			<!-- 奥のお客さん -->
			<img class="guests" src={A('counter-guests')} alt="" style:opacity={guestsT} style:transform="translateY({lerp(12, 0, guestsT)}%)" />

			<!-- 屋台（灯りがともると明るくなる） -->
			<img class="stall" src={A('stall')} alt="灯りのともった屋台" style:filter="brightness({lerp(0.45, 1, lights)})" />
			<img class="sign" src={A('sign-eigyochu')} alt="" style:opacity={lights} style:transform="rotate({lerp(-12, 0, lights)}deg)" />

			<!-- 猫: 左から歩いてきて座り、最後は丸くなる -->
			{#if catT > 0}
				<img
					class="actor cat"
					src={A(catT < 1 ? (step ? 'cat-walk-2' : 'cat-walk-1') : lastT > 0.5 ? 'cat-sleep' : 'cat-sit')}
					alt=""
					style:left="{lerp(-24, 17, catT)}%"
				/>
			{/if}

			<!-- 人: 右から歩いてきて、腰掛けて一杯 -->
			{#if womanT > 0}
				<img
					class="actor woman"
					class:sitting={womanT >= 1}
					src={A(womanT < 1 ? 'woman-walk' : salaT > 0.3 ? 'woman-sit-drink' : 'woman-sit')}
					alt=""
					style:left="{lerp(104, 71, womanT)}%"
					style:transform="translateY({womanT < 1 && step ? -2 : 0}px) scaleX({womanT < 1 ? 1 : -1})"
				/>
			{/if}

			<!-- オオサンショウウオ: 川のほうから這ってきて、口を開ける -->
			{#if salaT > 0}
				<img
					class="actor sala"
					src={A(salaT < 1 ? (step ? 'sala-walk-1' : 'sala-mouth') : 'sala-mouth')}
					alt=""
					style:left="{lerp(-30, 30, salaT)}%"
					style:transform="translateY({salaT < 1 && step ? -3 : 0}px)"
				/>
			{/if}

			<!-- 最後にもう1匹、灯りを見上げる猫 -->
			{#if lastT > 0}
				<img class="actor cat2" src={A('cat-look-up')} alt="" style:opacity={lastT} />
			{/if}
		</div>
	</div>
</section>

<style>
	.scene {
		position: relative;
		height: 460svh;
	}
	.scene.still { height: auto; }

	.stage {
		position: sticky;
		top: 60px;
		height: calc(100svh - 60px);
		overflow: hidden;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-end;
		transition: color 0.3s;
	}
	.scene.still .stage { position: relative; top: 0; height: min(100svh, 720px); }

	.caption {
		position: absolute;
		top: 8%;
		right: 12%;
		writing-mode: vertical-rl;
		font-family: var(--font-mincho);
		font-size: clamp(1.1rem, 4.6vw, 1.6rem);
		letter-spacing: 0.25em;
		line-height: 1.6;
		margin: 0;
		z-index: 5;
		white-space: nowrap;
	}

	/* 絵を置く舞台（横幅に合わせて高さが決まる） */
	.world {
		position: relative;
		/* スマホでは画面より少し広く取り、両端から登場させる */
		width: min(120vw, 70svh, 760px);
		flex-shrink: 0;
		aspect-ratio: 1 / 1;
		margin-bottom: 2%;
	}
	.world img { position: absolute; display: block; height: auto; user-select: none; pointer-events: none; }

	.moon { left: 18%; top: 6%; width: 22%; transition: opacity 0.2s; }
	.town { left: 0; bottom: 18%; width: 100%; }
	.guests { left: 2%; bottom: 24%; width: 46%; z-index: 1; }
	.stall { left: 24%; bottom: 6%; width: 56%; z-index: 2; transition: filter 0.2s; }
	.sign { left: 14%; bottom: 16%; width: 9%; z-index: 3; transform-origin: 50% 0; }

	.actor { z-index: 4; bottom: 4%; }
	.cat { width: 20%; }
	.woman { width: 13%; bottom: 5%; }
	.woman.sitting { width: 16%; }
	.sala { width: 26%; bottom: 0; z-index: 5; }
	.cat2 { left: 80%; bottom: 3%; width: 12%; }

	@media (min-width: 860px) {
		.caption { right: calc(50% - 360px); }
	}
</style>
