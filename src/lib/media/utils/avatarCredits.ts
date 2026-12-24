// The source pictures behind the avatar portraits whose licence asks for a credit. Wikimedia
// Commons lists the others as CC0 or public domain, in some cases only in the United States
// (THIRD_PARTY_NOTICES.md, Avatar portraits).
export interface AvatarCredit {
	/** A key of AVATAR_DEFS. */
	key: string;
	/** Who made the source picture. */
	author: string;
	/** The source picture's page. */
	href: string;
	licence: string;
	licenceHref: string;
	/** The licence covers adaptations too, so the portrait itself carries it. */
	shareAlike: boolean;
}

export const AVATAR_CREDITS: AvatarCredit[] = [
	{
		key: 'franklin',
		author: 'CSHL, adapted by Lämpel',
		href: 'https://commons.wikimedia.org/wiki/File:Rosalind-franklin-in-paris_crop.jpg',
		licence: 'CC BY-SA 4.0',
		licenceHref: 'https://creativecommons.org/licenses/by-sa/4.0/',
		shareAlike: true
	},
	{
		key: 'kusama',
		author: 'Muriel Guingand',
		href: 'https://commons.wikimedia.org/wiki/File:Yayoi_Kusama_in_2005.jpg',
		licence: 'CC BY 3.0',
		licenceHref: 'https://creativecommons.org/licenses/by/3.0/',
		shareAlike: false
	},
	{
		key: 'varda',
		author: 'Martin Kraft (photo.martinkraft.com)',
		href: 'https://commons.wikimedia.org/wiki/File:Agn%C3%A8s_Varda_(Berlinale_2019)_(cropped).jpg',
		licence: 'CC BY-SA 4.0',
		licenceHref: 'https://creativecommons.org/licenses/by-sa/4.0/',
		shareAlike: true
	},
	{
		key: 'yousafzai',
		author: 'flowcomm',
		href: 'https://commons.wikimedia.org/wiki/File:Malala_Yousafzai_2023_portrait_2x3.jpg',
		licence: 'CC BY 2.0',
		licenceHref: 'https://creativecommons.org/licenses/by/2.0/',
		shareAlike: false
	}
];
