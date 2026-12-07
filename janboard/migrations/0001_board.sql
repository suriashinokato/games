CREATE TABLE `admin` (
	`id` text PRIMARY KEY NOT NULL,
	`salt` text NOT NULL,
	`verifier` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`n` integer NOT NULL,
	`expiry` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`ticket` text NOT NULL,
	`version` integer NOT NULL,
	`data` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `events_ticket_unique` ON `events` (`ticket`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`uid` text NOT NULL,
	`expiry` integer NOT NULL
);
