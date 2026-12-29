<!--
	出店スケジュールの見出しの横で、屋台が転がってきて開き、灯りがともる。
	スクロールで進み、戻せば畳まれる。屋台を押すと灯りを消したりつけたりできる。
-->
<script>
	import { base } from '$app/paths';
	import { viewProgress } from '$lib/actions/viewProgress.js';

	// 出店予定があるときだけ「営業中」の札を立てる
	let { hasEvents = false } = $props();
	let p = $state(0);
	let lit = $state(true);
	const seg = (a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
	const lerp = (a, b, t) => a + (b - a) * t;
	const ease = (t) => 1 - Math.pow(1 - t, 3);

	let roll = $derived(ease(seg(0.1, 0.55)));
	let open = $derived(ease(seg(0.55, 0.82)));
	let light = $derived(seg(0.75, 0.9));
	let sign = $derived(ease(seg(0.85, 1)));
	// 転がる間だけ少し揺れる
	let wobble = $derived(roll < 1 ? Math.sin(roll * 18) * 2 * (1 - roll) : 0);
</script>

<div class="unfold" use:viewProgress={{ start: 0.95, end: 0.4, onchange: (v) => (p = v) }}>
	<button
		class="stall-btn"
		onclick={() => (lit = !lit)}
		aria-label={lit ? '屋台の灯りを消す' : '屋台の灯りをつける'}
		style:transform="translateX({lerp(-160, 0, roll)}%) rotate({wobble}deg)"
	>
		<img
			class="stall"
			src="{base}/images/assets/stall.webp"
			alt=""
			style:transform="scaleY({lerp(0.42, 1, open)})"
			style:filter="brightness({lit ? lerp(0.62, 1, light) : 0.62}) saturate({lit ? lerp(0.6, 1, light) : 0.6})"
		/>
	</button>
	{#if hasEvents}
	<img
		class="sign"
		src="{base}/images/assets/sign-eigyochu.webp"
		alt=""
		style:opacity={lit && hasEvents ? sign : 0}
		style:transform="perspective(300px) rotateY({lerp(90, 0, sign)}deg)"
	/>
	{/if}
</div>

<style>
	.unfold {
		position: relative;
		width: min(220px, 56vw);
		aspect-ratio: 1 / 1;
		margin: 0 auto 8px;
	}
	.stall-btn {
		all: unset;
		position: absolute;
		left: 12%;
		bottom: 0;
		width: 88%;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}
	.stall-btn:focus-visible { outline: 2px solid var(--yamabuki); outline-offset: 4px; }
	.stall {
		display: block;
		width: 100%;
		height: auto;
		transform-origin: 50% 100%;
		transition: filter 0.25s;
	}
	/* 看板は屋台の左脇の地面に立てる(屋台の幅のおよそ2割) */
	.sign {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 19%;
		height: auto;
		transform-origin: 50% 100%;
		pointer-events: none;
	}
</style>
