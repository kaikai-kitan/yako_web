// 要素が画面に入ってからの進み具合(0〜1)をスクロールに合わせて返す。
// start: 要素の上端が画面のこの位置(0=上端,1=下端)に来たら 0
// end:   要素の上端が画面のこの位置に来たら 1
// 「動きを減らす」設定の人には、最初から 1(完成形)を渡す。
export function viewProgress(node, { start = 1, end = 0.4, onchange } = {}) {
	const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (still) {
		onchange?.(1, true);
		return {};
	}
	let ticking = false;
	function update() {
		ticking = false;
		const top = node.getBoundingClientRect().top / window.innerHeight;
		const p = Math.min(1, Math.max(0, (start - top) / (start - end)));
		onchange?.(p, false);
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
	return {
		destroy() {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		}
	};
}
