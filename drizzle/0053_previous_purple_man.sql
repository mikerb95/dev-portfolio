CREATE TABLE `security_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` integer NOT NULL,
	`kind` text NOT NULL,
	`severity` text NOT NULL,
	`at` integer NOT NULL,
	`received_at` integer NOT NULL,
	`acknowledged` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `security_reports_project_idx` ON `security_reports` (`project_id`,`received_at`);--> statement-breakpoint
CREATE TABLE `security_sites` (
	`project_id` integer PRIMARY KEY NOT NULL,
	`secret` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
