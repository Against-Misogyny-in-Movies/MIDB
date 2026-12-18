/**
 * jsdom has no Web Animations API, and Svelte runs every transition, a zero-length one included,
 * through `element.animate()`. This stand-in applies no keyframes: it reports `running`, then
 * finishes after the duration like a browser, so `out:` transitions remove their element.
 */
if (typeof Element !== 'undefined' && !('animate' in Element.prototype)) {
	Object.defineProperty(Element.prototype, 'animate', {
		configurable: true,
		writable: true,
		value(_keyframes: Keyframe[], options?: KeyframeAnimationOptions | number) {
			const duration = typeof options === 'number' ? options : Number(options?.duration ?? 0) || 0;
			const animation = {
				playState: 'running' as AnimationPlayState,
				effect: null as AnimationEffect | null,
				onfinish: null as ((event: Event) => void) | null,
				cancel() {
					clearTimeout(timer);
					animation.playState = 'idle';
				}
			};
			const timer = setTimeout(() => {
				animation.playState = 'finished';
				animation.onfinish?.(new Event('finish'));
			}, duration);
			return animation;
		}
	});
}
