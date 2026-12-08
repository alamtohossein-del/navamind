CREATE TABLE `tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`clientId` varchar(64) NOT NULL,
	`title` varchar(500) NOT NULL,
	`detail` text NOT NULL,
	`taskStatus` enum('running','queued','done') NOT NULL DEFAULT 'queued',
	`progress` int NOT NULL DEFAULT 0,
	`channel` varchar(64) NOT NULL DEFAULT 'پنل وب',
	`taskTime` varchar(64) NOT NULL DEFAULT 'اکنون',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`),
	CONSTRAINT `tasks_clientId_unique` UNIQUE(`clientId`)
);
