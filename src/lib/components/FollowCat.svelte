<!--
	画面の下を歩く猫。ユーザーについてくる。
	- パソコン: マウスの横位置へ、スマホ: 指で触れた横位置へ、歩く速さでついていく
	- 歩くときは2コマを歩いた距離で切り替え、向きも変える。着いたら座り、しばらく放っておくと丸くなって寝る
	- スクロールしても画面の下にいる(ついてくる)。押すと伸びをする
	- 「動きを減らす」設定の人には、右下で座ったまま
-->
<script>
	import { onMount } from 'svelte';
	import { base } from '$app/paths';

	const A = (n) => `${base}/images/assets/${n}.webp`;
	const W = 44; // 猫の幅(px)
	const SPEED = 90; // 歩く速さ(px/秒)
	const STEP = 14; // この距離ごとに足を入れ替える(px)

	let x = $state(-W); // 左端からの位置
	let facing = $state(1); // 1=右向き, -1=左向き
	let pose = $state('sit'); // walk | sit | sleep | stretch
	let frame = $state(0);
	let ready = $state(false);

	onMount(() => {
		const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		x = window.innerWidth - W - 16;
		ready = true;
		if (still) return;

		let target = window.innerWidth * 0.15; // 最初は左から少し歩いてくる
		x = -W;
		let walked = 0;
		let lastMove = performance.now();
		let last = performance.now();
		let raf;

		const aim = (clientX) => {
			target = Math.min(window.innerWidth - W - 8, Math.max(8, clientX - W / 2));
			lastMove = performance.now();
		};
		const onPointer = (e) => aim(e.clientX);
		const onTouch = (e) => e.touches[0] && aim(e.touches[0].clientX);
		// スクロールしたら、少しだけ同じ向きに歩く(ついてくる感じ)
		let lastY = window.scrollY;
		const onScroll = () => {
			const dy = window.scrollY - lastY;
			lastY = window.scrollY;
			if (Math.abs(dy) > 2 && pose !== 'stretch') {
				target = Math.min(window.innerWidth - W - 8, Math.max(8, target + Math.sign(dy) * 6));
				lastMove = performance.now();
			}
		};

		function tick(now) {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			if (pose !== 'stretch') {
				const d = target - x;
				if (Math.abs(d) > 3) {
					const move = Math.sign(d) * Math.min(Math.abs(d), SPEED * dt);
					x += move;
					walked += Math.abs(move);
					facing = d > 0 ? 1 : -1;
					frame = Math.floor(walked / STEP) % 2;
					pose = 'walk';
				} else if (now - lastMove > 9000) {
					pose = 'sleep';
				} else {
					pose = 'sit';
				}
			}
			raf = requestAnimationFrame(tick);
		}
		raf = requestAnimationFrame(tick);
		window.addEventListener('pointermove', onPointer, { passive: true });
		window.addEventListener('touchstart', onTouch, { passive: true });
		window.addEventListener('touchmove', onTouch, { passive: true });
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('pointermove', onPointer);
			window.removeEventListener('touchstart', onTouch);
			window.removeEventListener('touchmove', onTouch);
			window.removeEventListener('scroll', onScroll);
		};
	});

	function poke() {
		if (pose === 'stretch') return;
		pose = 'stretch';
		setTimeout(() => (pose = 'sit'), 1200);
	}

	let src = $derived(
		pose === 'walk' ? A(frame ? 'cat-walk-2' : 'cat-walk-1') : pose === 'sleep' ? A('cat-sleep') : pose === 'stretch' ? A('cat-stretch') : A('cat-sit')
	);
	// 座る・寝る絵は幅が違うので、足元の位置がずれないよう幅を変える
	let w = $derived(pose === 'sit' ? W * 0.62 : pose === 'sleep' ? W * 0.85 : pose === 'stretch' ? W * 1.05 : W);
</script>

{#if ready}
	<button
		class="cat"
		onclick={poke}
		aria-label="猫(押すと伸びをします)"
		style:transform="translateX({x}px)"
		style:width="{w}px"
	>
		<img {src} alt="" style:transform="scaleX({facing})" />
	</button>
{/if}

<style>
	.cat {
		all: unset;
		position: fixed;
		left: 0;
		bottom: calc(6px + env(safe-area-inset-bottom, 0px));
		z-index: 40; /* メニューや開いた画面(モーダル)より下 */
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}
	.cat:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
	.cat img { display: block; width: 100%; height: auto; }
</style>
