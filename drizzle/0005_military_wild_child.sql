CREATE TABLE `taskEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`clientId` varchar(64) NOT NULL,
	`event` varchar(32) NOT NULL,
	`detail` text NOT NULL,
	`progress` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `taskEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `taskEvents` ADD CONSTRAINT `taskEvents_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;