import { AVATAR_DEFS } from '#lib/media/utils/avatars.ts';

export interface AvatarImage {
	src: string;
	srcset: string;
}

// `no-inline`: Vite would otherwise put the smaller files into the script bundle as data URLs.
const files = import.meta.glob<string>('./portraits/*.webp', {
	eager: true,
	query: '?url&no-inline',
	import: 'default'
});

const file = (key: string, width: number) => files[`./portraits/${key}-${width}.webp`];

// key → portrait files; the keys and display names live in #lib/media/utils/avatars.ts.
export const AVATAR_IMAGES: Record<string, AvatarImage> = Object.fromEntries(
	AVATAR_DEFS.map(({ key }) => [
		key,
		{ src: file(key, 192), srcset: `${file(key, 96)} 96w, ${file(key, 192)} 192w` }
	])
);
