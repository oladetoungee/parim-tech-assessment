CREATE TABLE `budgets` (
	`period` text PRIMARY KEY NOT NULL,
	`amount_cents` integer NOT NULL,
	CONSTRAINT "budgets_period" CHECK("budgets"."period" in ('week', 'month')),
	CONSTRAINT "budgets_amount" CHECK("budgets"."amount_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE `employees` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`role` text NOT NULL,
	`hourly_rate_cents` integer NOT NULL,
	`avatar_url` text,
	CONSTRAINT "employees_role" CHECK("employees"."role" in ('Waiter', 'Waitress', 'Bartender', 'Chef')),
	CONSTRAINT "employees_rate" CHECK("employees"."hourly_rate_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE `shift_assignees` (
	`shift_id` text NOT NULL,
	`employee_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`rate_cents` integer NOT NULL,
	PRIMARY KEY(`shift_id`, `employee_id`),
	FOREIGN KEY (`shift_id`) REFERENCES `shifts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "shift_assignees_status" CHECK("shift_assignees"."status" in ('pending', 'confirmed')),
	CONSTRAINT "shift_assignees_rate" CHECK("shift_assignees"."rate_cents" >= 0)
);
--> statement-breakpoint
CREATE INDEX `shift_assignees_employee` ON `shift_assignees` (`employee_id`);--> statement-breakpoint
CREATE TABLE `shifts` (
	`id` text PRIMARY KEY NOT NULL,
	`site_id` text NOT NULL,
	`starts_at` integer NOT NULL,
	`ends_at` integer NOT NULL,
	`break_start` integer,
	`break_end` integer,
	`is_open` integer DEFAULT false NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`updated_at` integer NOT NULL,
	`idempotency_key` text,
	FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "shifts_end_after_start" CHECK("shifts"."ends_at" > "shifts"."starts_at"),
	CONSTRAINT "shifts_max_16h" CHECK("shifts"."ends_at" - "shifts"."starts_at" <= 57600000),
	CONSTRAINT "shifts_break_both_or_neither" CHECK(("shifts"."break_start" is null) = ("shifts"."break_end" is null)),
	CONSTRAINT "shifts_break_inside" CHECK("shifts"."break_start" is null or ("shifts"."break_start" >= "shifts"."starts_at" and "shifts"."break_end" > "shifts"."break_start" and "shifts"."break_end" <= "shifts"."ends_at")),
	CONSTRAINT "shifts_version" CHECK("shifts"."version" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `shifts_idempotency_key_unique` ON `shifts` (`idempotency_key`);--> statement-breakpoint
CREATE INDEX `shifts_starts_at` ON `shifts` (`starts_at`);--> statement-breakpoint
CREATE TABLE `sites` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`address` text NOT NULL
);
