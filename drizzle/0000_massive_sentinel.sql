CREATE TABLE `contributions` (
	`id` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`owner` text NOT NULL,
	`guest` text NOT NULL,
	`dish` text NOT NULL,
	`added` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `room_time` ON `contributions` (`room`,`added`);