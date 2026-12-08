ALTER TABLE `tasks` CHANGE COLUMN `taskStatus` `status` enum('running','queued','done') NOT NULL DEFAULT 'queued';
