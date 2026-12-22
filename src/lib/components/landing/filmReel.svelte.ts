import type { LandingFilm, LandingList, LandingLists } from '#lib/media/types/landing.ts';

/** The lists in the order the page offers them; the first one with films opens. */
const LISTS: readonly LandingList[] = ['popular', 'independent'];

/**
 * Which film the landing page shows, shared by the hero (its backdrop and sentence) and the reel
 * (its thumbnails and controls). The reel's progress bar is the timer: it calls `next` when it
 * fills, and stops filling while `paused`.
 */
export class FilmReelState {
	readonly #lists: () => LandingLists;
	list = $state<LandingList>('popular');
	index = $state(0);
	/** The "Rotate films" switch. */
	rotating = $state(true);
	/** The pointer or the keyboard focus is on what would change. */
	hovering = $state(false);
	focused = $state(false);
	/** After a reader picks a film or a list, the change is announced; rotation stays quiet. */
	picked = $state(false);

	constructor(lists: () => LandingLists) {
		this.#lists = lists;
		const all = lists();
		this.list = LISTS.find((name) => all[name].length > 0) ?? 'popular';
	}

	/** The lists that have films. */
	get names(): LandingList[] {
		return LISTS.filter((name) => this.#lists()[name].length > 0);
	}

	/** Every film of every list, for what reserves space or loads ahead. */
	get all(): LandingFilm[] {
		return this.names.flatMap((name) => this.#lists()[name]);
	}

	/** The open list's films. */
	get films(): LandingFilm[] {
		return this.#lists()[this.list];
	}

	/** The film shown; undefined when there are none. */
	get film(): LandingFilm | undefined {
		return this.films[this.index];
	}

	get following(): LandingFilm | undefined {
		return this.films[(this.index + 1) % this.films.length];
	}

	/** Only a mouse pauses by hovering: a touch has no moment of leaving. */
	hover(event: PointerEvent) {
		this.hovering = event.type === 'pointerenter' && event.pointerType === 'mouse';
	}

	/** Only focus the keyboard put there pauses: a button clicked with the mouse keeps its focus. */
	focusIn(event: FocusEvent) {
		this.focused = event.target instanceof Element && event.target.matches(':focus-visible');
	}

	get paused(): boolean {
		return this.hovering || this.focused;
	}

	next() {
		this.picked = false;
		this.index = (this.index + 1) % this.films.length;
	}

	/** A reader's pick stays on screen, so it turns the rotation off. */
	pick(index: number) {
		this.index = index;
		this.rotating = false;
		this.picked = true;
	}

	open(list: LandingList) {
		if (list === this.list) return;
		this.list = list;
		this.index = 0;
		this.picked = true;
	}
}
