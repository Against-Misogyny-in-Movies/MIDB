CREATE TABLE `landing_films` (
	`list` text NOT NULL,
	`position` integer NOT NULL,
	`title_id` text NOT NULL,
	`backdrop_path` text NOT NULL,
	PRIMARY KEY(`list`, `position`),
	FOREIGN KEY (`title_id`) REFERENCES `titles`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "landing_films_list_check" CHECK("landing_films"."list" IN ('popular', 'independent'))
);
