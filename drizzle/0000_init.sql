CREATE TABLE `expenses` (
	`id` text PRIMARY KEY NOT NULL,
	`amount_cents` integer NOT NULL,
	`date` text NOT NULL,
	`category` text NOT NULL,
	`member_id` text NOT NULL,
	`description` text,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "expenses_amount_check" CHECK("expenses"."amount_cents" > 0 AND "expenses"."amount_cents" <= 100000000),
	CONSTRAINT "expenses_date_check" CHECK("expenses"."date" GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
	CONSTRAINT "expenses_category_check" CHECK("expenses"."category" IN ('groceries', 'transport', 'housing', 'dining', 'health', 'entertainment', 'other')),
	CONSTRAINT "expenses_description_check" CHECK("expenses"."description" IS NULL OR (length("expenses"."description") BETWEEN 1 AND 140))
);
--> statement-breakpoint
CREATE INDEX `expenses_list_idx` ON `expenses` (`date`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `expenses_member_idx` ON `expenses` (`member_id`);--> statement-breakpoint
CREATE TABLE `members` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `members_name_unique` ON `members` (`name`);--> statement-breakpoint
-- Reference data: the two members. There is no API to write them, and every expense needs one.
INSERT INTO `members` (`id`, `name`) VALUES ('alex', 'Alex'), ('sam', 'Sam') ON CONFLICT(`id`) DO NOTHING;
