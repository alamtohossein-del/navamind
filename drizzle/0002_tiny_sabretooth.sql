ALTER TABLE `tasks` DROP INDEX `tasks_clientId_unique`;--> statement-breakpoint
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_user_client_id_unique` UNIQUE(`userId`,`clientId`);