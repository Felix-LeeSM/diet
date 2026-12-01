<script lang="ts">
let message = $state('불러오는 중…');

$effect(() => {
	fetch('/api/hello')
		.then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
		.then((body: { message: string }) => {
			message = body.message;
		})
		.catch((err: Error) => {
			message = `API에 연결하지 못했어요 (${err.message})`;
		});
});
</script>

<main class="grid min-h-dvh place-items-center p-4">
	<div class="text-center">
		<h1 class="text-4xl font-bold">diet</h1>
		<p class="mt-2 text-lg">API says: {message}</p>
	</div>
</main>
