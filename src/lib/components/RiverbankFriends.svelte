<!--
	活動実績(京都・鴨川の夜)の帯で、鴨川の土手を猫が歩き、オオサンショウウオが顔を出す。
	- 猫: 帯を下へスクロールするほど右へ歩く(2コマ)。右端で座る。押すと伸びをする
	- オオサンショウウオ: 見出しが画面に入ると、帯の下の端から顔を出す。押すと口を開ける
-->
<script>
	import { base } from '$app/paths';
	import { viewProgress } from '$lib/actions/viewProgress.js';

	const A = (n) => `${base}/images/assets/${n}.webp`;
	let p = $state(0);
	let still = $state(false);
	let catAction = $state(''); // 'stretch' のとき伸び
	let mouth = $state(false);

	const lerp = (a, b, t) => a + (b - a) * t;
	let walkT = $derived(Math.min(1, p / 0.85));
	// 猫は左の外から歩いてきて、オオサンショウウオの手前で止まる
	let catLeft = $derived(`calc((100% - var(--stop)) * ${walkT.toFixed(4)} - var(--cat-w) * ${(1 - walkT).toFixed(4)})`);
	let catX = $derived(walkT * 100);
	let walking = $derived(!still && walkT > 0 && walkT < 1);
	let frame = $derived(Math.floor(catX * 1.6) % 2);
	let catSrc = $derived(
		catAction === 'stretch' ? A('cat-stretch') : walking ? A(frame ? 'cat-walk-2' : 'cat-walk-1') : A('cat-sit')
	);
	let salaUp = $derived(Math.min(1, p / 0.35));

	function poke() {
		if (catAction) return;
		catAction = 'stretch';
		setTimeout(() => (catAction = ''), 1200);
	}
	function yawn() {
		if (mouth) return;
		mouth = true;
		setTimeout(() => (mouth = false), 900);
	}
</script>

<div class="bank" use:viewProgress={{ start: 0.92, end: 0.2, onchange: (v, s) => ((p = v), (still = s)) }}>
	<button class="sala" onclick={yawn} aria-label="オオサンショウウオ">
		<img src={mouth ? A('sala-mouth') : A('sala-walk-2')} alt="" style:transform="translateY({lerp(100, 0, salaUp)}%)" />
	</button>
	<button class="cat" class:stretch={catAction === 'stretch'} onclick={poke} aria-label="猫" style:left={catLeft}>
		<img src={catSrc} alt="" />
	</button>
</div>

<style>
	/* 見出しのすぐ下の土手。猫とオオサンショウウオはここに立つ */
	.bank {
		--cat-w: 56px;
		--stop: 168px; /* 猫が止まる位置(右端からの距離) */
		position: relative;
		height: 72px;
		max-width: 960px; /* 下の写真の並びと端をそろえる */
		margin: 4px auto 16px;
		box-sizing: border-box;
		/* 下の端だけ切る(オオサンショウウオが土手の下から出てくる)。上ははみ出してよい */
		clip-path: inset(-200px -40px 0 -40px);
	}
	button {
		all: unset;
		position: absolute;
		bottom: 0;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}
	button:focus-visible { outline: 2px solid var(--yamabuki); outline-offset: 2px; }
	button img { display: block; width: 100%; height: auto; }

	.cat { width: var(--cat-w); }
	.cat.stretch { width: calc(var(--cat-w) * 1.1); }
	/* オオサンショウウオは右端の土手の陰から顔を出す */
	.sala { right: 12px; width: 92px; }

	@media (min-width: 720px) {
		.bank { --cat-w: 68px; --stop: 210px; height: 84px; }
		.sala { width: 120px; }
	}
</style>
