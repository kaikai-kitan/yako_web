<!--
	出店スケジュールの見出しの上の屋台。
	1. スクロールで画面に入ると、転がってきて開き、灯りがともる(戻せば畳まれる)
	2. 開いたあと、ゆっくりと集まってくる(時間の表示はしない)
	   お客さんが歩いてきて腰掛け、ときどき笑顔になる(素材に目と口を描き足した絵に切り替え、肩も揺らす)
	   オオサンショウウオが這ってきて、頭を持ち上げて灯りを見上げる。最後に猫が来て見上げる
	3. 屋台を押すと灯りが消えたりつく。オオサンショウウオは口を開け、猫は伸びをする
-->
<script>
	import { onDestroy } from 'svelte';
	import { base } from '$app/paths';
	import { viewProgress } from '$lib/actions/viewProgress.js';

	// hasEvents: 出店予定があるときだけ「営業中」の札を立てる
	let { hasEvents = false } = $props();

	const A = (n) => `${base}/images/assets/${n}.webp`;
	// 開いてから何秒後に来るか(ゆっくり)
	const ARRIVE = { guest: 2, sala: 12, cat: 22 };
	const WALK_MS = { guest: 7000, sala: 9000, cat: 6000 };

	let p = $state(0);
	let still = $state(false);
	let lit = $state(true);
	let startedAt = 0;
	let timer;
	let laughing = $state(false); // お客さんが笑っている間
	let drinking = $state(false);

	const seg = (a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
	const lerp = (a, b, t) => a + (b - a) * t;
	const ease = (t) => 1 - Math.pow(1 - t, 3);

	let roll = $derived(ease(seg(0.1, 0.55)));
	let open = $derived(ease(seg(0.55, 0.82)));
	let light = $derived(seg(0.75, 0.9));
	let sign = $derived(ease(seg(0.85, 1)));
	let wobble = $derived(roll < 1 ? Math.sin(roll * 18) * 2 * (1 - roll) : 0);

	// 集まってくる者たち: away → walking → here
	let actors = $state({ sala: 'away', guest: 'away', cat: 'away' });
	let step = $state(0); // 歩く絵の切り替え
	let mouth = $state(false);
	let catStretch = $state(false);

	function startClock() {
		if (timer || still) return;
		startedAt = performance.now();
		let nextLaugh = 0;
		timer = setInterval(() => {
			const sec = (performance.now() - startedAt) / 1000;
			for (const k of Object.keys(ARRIVE)) {
				if (actors[k] === 'away' && sec >= ARRIVE[k]) {
					actors[k] = 'walking';
					setTimeout(() => (actors[k] = 'here'), WALK_MS[k]);
				}
			}
			// 座ったお客さんは、6〜10秒ごとに笑い、ときどき一口飲む
			if (actors.guest === 'here' && sec >= nextLaugh) {
				nextLaugh = sec + 6 + Math.random() * 4;
				laughing = true;
				setTimeout(() => (laughing = false), 1800);
				if (Math.random() < 0.5) {
					drinking = true;
					setTimeout(() => (drinking = false), 2600);
				}
			}
			step = (step + 1) % 2;
		}, 320);
	}
	onDestroy(() => clearInterval(timer));

	function onProgress(v, s) {
		p = v;
		still = s;
		if (s) {
			actors = { sala: 'here', guest: 'here', cat: 'here' };
			return;
		}
		if (v >= 0.98) startClock();
	}

	const yawn = () => { if (!mouth) { mouth = true; setTimeout(() => (mouth = false), 900); } };
	const poke = () => { if (!catStretch) { catStretch = true; setTimeout(() => (catStretch = false), 1200); } };
</script>

<div class="stage" use:viewProgress={{ start: 0.95, end: 0.4, onchange: onProgress }}>
	<button
		class="stall-btn"
		onclick={() => (lit = !lit)}
		aria-label={lit ? '屋台の灯りを消す' : '屋台の灯りをつける'}
		style:transform="translateX({lerp(-160, 0, roll)}%) rotate({wobble}deg)"
	>
		<img
			class="stall"
			src={A('stall')}
			alt=""
			style:transform="scaleY({lerp(0.42, 1, open)})"
			style:filter="brightness({lit ? lerp(0.62, 1, light) : 0.62}) saturate({lit ? lerp(0.6, 1, light) : 0.6})"
		/>
	</button>

	{#if hasEvents}
		<img
			class="sign"
			src={A('sign-eigyochu')}
			alt=""
			style:opacity={lit ? sign : 0}
			style:transform="perspective(300px) rotateY({lerp(90, 0, sign)}deg)"
		/>
	{/if}

	<!-- お客さん: 右から歩いてきて、屋台の右で腰掛ける -->
	{#if actors.guest !== 'away'}
		<img
			class="actor guest"
			class:here={actors.guest === 'here'}
			class:laughing
			src={actors.guest === 'here' ? A((drinking ? 'woman-sit-drink' : 'woman-sit') + (laughing ? '-smile' : '')) : A('woman-walk')}
			alt=""
			style:transform="translateY({actors.guest === 'walking' && step ? -1.5 : 0}px)"
		/>
	{/if}

	<!-- オオサンショウウオ: 右からゆっくり這ってくる -->
	{#if actors.sala !== 'away'}
		<button class="actor sala" class:here={actors.sala === 'here'} class:open={mouth} onclick={yawn} aria-label="オオサンショウウオ(押すと口を開けます)">
			<img
				src={mouth ? A('sala-mouth') : A('sala-walk-2')}
				alt=""
				style:transform="rotate({actors.sala === 'walking' ? (step ? -1.5 : 1.5) : actors.sala === 'here' && !mouth ? 24 : 0}deg)"
			/>
		</button>
	{/if}

	<!-- 猫: 左から歩いてきて、屋台の前で灯りを見上げる -->
	{#if actors.cat !== 'away'}
		<button class="actor cat" class:here={actors.cat === 'here'} class:stretch={catStretch} onclick={poke} aria-label="猫(押すと伸びをします)">
			<img
				src={catStretch ? A('cat-stretch') : actors.cat === 'here' ? A('cat-look-up') : A(step ? 'cat-walk-2' : 'cat-walk-1')}
				alt=""
			/>
		</button>
	{/if}
</div>


<style>
	/* 屋台と、集まってくる者たちの舞台。左右からの登場は舞台の端で切る */
	.stage {
		position: relative;
		width: min(340px, 88vw);
		aspect-ratio: 34 / 22;
		margin: 0 auto 4px;
		clip-path: inset(-200px 0 0 0);
	}
	.stall-btn {
		all: unset;
		position: absolute;
		left: 9%;
		bottom: 0;
		width: 52%;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}
	.stall-btn:focus-visible,
	button.actor:focus-visible { outline: 2px solid var(--yamabuki); outline-offset: 3px; }
	.stall { display: block; width: 100%; height: auto; transform-origin: 50% 100%; transition: filter 0.25s; }
	.sign { position: absolute; left: 11%; bottom: 0; width: 11%; height: auto; transform-origin: 50% 100%; pointer-events: none; }

	.actor { position: absolute; bottom: 0; height: auto; }
	button.actor { all: unset; position: absolute; bottom: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
	/* 歩いて来る間は、舞台の端から定位置まで一定の速さで動く */
	.actor:not(.here) { animation-timing-function: linear; animation-fill-mode: forwards; }
	.guest:not(.here) { animation-name: guest-in; animation-duration: 7s; }
	.sala:not(.here) { animation-name: sala-in; animation-duration: 9s; }
	.cat:not(.here) { animation-name: cat-in; animation-duration: 6s; }
	@keyframes guest-in { from { left: 104%; } to { left: 61%; } }
	@keyframes sala-in { from { left: 104%; } to { left: 76%; } }
	@keyframes cat-in { from { left: -14%; } to { left: 1%; } }
	button.actor img { display: block; width: 100%; height: auto; }

	/* 大きさは屋台との比で決める(屋台の幅=舞台の52%)。
	   絵ごとに素材集での幅がちがうので、同じ縮尺になるよう幅を換算する
	   (猫: 歩く184 / 見上げる128 / 伸び156、オオサンショウウオ: 156 / 口を開ける176、人: 歩く116 / 座る132)。
	   button.actor の all:unset より強くするため .actor を重ねて書く */
	.actor.guest { width: 13.2%; left: 104%; }
	.actor.guest.here { width: 15%; left: 61%; }
	.actor.sala { width: 17%; left: 104%; }
	.actor.sala.here { left: 76%; bottom: -1.5%; }
	/* 着いたら頭を持ち上げて、左上の灯りを見上げる */
	/* 着いたら、しっぽの先(右下)を地面につけたまま、ゆっくり時計回りに傾けて頭を灯りの方へ上げる */
	.actor.sala img { transform-origin: 82% 98%; transition: transform 2.6s ease-in-out; }
	.actor.sala.open { width: 19.2%; }
	.actor.cat { width: 12.9%; left: -14%; }
	.actor.cat.here { width: 9%; left: 1%; }
	.actor.cat.stretch { width: 11%; }

	/* 笑う: 肩を2回小さく揺らす */
	.guest.laughing { animation: laugh 0.65s ease-in-out 2; transform-origin: 50% 100%; }
	@keyframes laugh {
		0%, 100% { translate: 0 0; rotate: 0deg; }
		30% { translate: 0 -2px; rotate: -2deg; }
		60% { translate: 0 0; rotate: 1deg; }
	}
</style>
