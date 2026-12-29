<!-- 素材集の絵を、絵文字の代わりに表示する小さな部品 -->
<script>
	import { base } from '$app/paths';
	let { name, size = 28, alt = '', class: cls = '' } = $props();
</script>

<img class="asset {cls}" src="{base}/images/assets/{name}.webp" {alt} width={size} height={size} loading="lazy" decoding="async" />

<style>
	.asset {
		display: inline-block;
		object-fit: contain;
		vertical-align: middle;
		flex-shrink: 0;
	}
</style>
