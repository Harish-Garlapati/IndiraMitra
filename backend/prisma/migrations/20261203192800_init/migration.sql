-- CreateTable
CREATE TABLE `states` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `nameTe` VARCHAR(120) NULL,
    `externalGovId` VARCHAR(80) NULL,
    `isDemo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `states_publicId_key`(`publicId`),
    UNIQUE INDEX `states_code_key`(`code`),
    UNIQUE INDEX `states_externalGovId_key`(`externalGovId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `districts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `stateId` INTEGER NOT NULL,
    `code` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `nameTe` VARCHAR(120) NULL,
    `externalGovId` VARCHAR(80) NULL,
    `isDemo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `districts_publicId_key`(`publicId`),
    UNIQUE INDEX `districts_code_key`(`code`),
    UNIQUE INDEX `districts_externalGovId_key`(`externalGovId`),
    INDEX `idx_dist_state`(`stateId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `mandals` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `districtId` INTEGER NOT NULL,
    `code` VARCHAR(40) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `nameTe` VARCHAR(120) NULL,
    `classification` VARCHAR(16) NOT NULL DEFAULT 'RURAL',
    `externalGovId` VARCHAR(80) NULL,
    `isDemo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `mandals_publicId_key`(`publicId`),
    UNIQUE INDEX `mandals_code_key`(`code`),
    UNIQUE INDEX `mandals_externalGovId_key`(`externalGovId`),
    INDEX `idx_mandal_dist`(`districtId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `panchayats` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `mandalId` INTEGER NOT NULL,
    `code` VARCHAR(40) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `nameTe` VARCHAR(120) NULL,
    `externalGovId` VARCHAR(80) NULL,
    `isDemo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `panchayats_publicId_key`(`publicId`),
    UNIQUE INDEX `panchayats_code_key`(`code`),
    UNIQUE INDEX `panchayats_externalGovId_key`(`externalGovId`),
    INDEX `idx_panch_mandal`(`mandalId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `villages` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `mandalId` INTEGER NOT NULL,
    `panchayatId` INTEGER NULL,
    `code` VARCHAR(40) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `nameTe` VARCHAR(120) NULL,
    `pincode` VARCHAR(12) NULL,
    `externalGovId` VARCHAR(80) NULL,
    `isDemo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `villages_publicId_key`(`publicId`),
    UNIQUE INDEX `villages_code_key`(`code`),
    UNIQUE INDEX `villages_externalGovId_key`(`externalGovId`),
    INDEX `idx_vill_mandal`(`mandalId`),
    INDEX `idx_vill_panch`(`panchayatId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `urban_local_bodies` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `stateId` INTEGER NOT NULL,
    `districtId` INTEGER NOT NULL,
    `code` VARCHAR(40) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `nameTe` VARCHAR(120) NULL,
    `ulbType` VARCHAR(40) NOT NULL,
    `wardCount` INTEGER NOT NULL DEFAULT 1,
    `externalGovId` VARCHAR(80) NULL,
    `isDemo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `urban_local_bodies_publicId_key`(`publicId`),
    UNIQUE INDEX `urban_local_bodies_code_key`(`code`),
    UNIQUE INDEX `urban_local_bodies_externalGovId_key`(`externalGovId`),
    INDEX `idx_ulb_dist`(`districtId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `organizations` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `stateId` INTEGER NULL,
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `nameTe` VARCHAR(150) NULL,
    `orgType` VARCHAR(40) NOT NULL,
    `description` TEXT NULL,
    `isOfficial` BOOLEAN NOT NULL DEFAULT false,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `organizations_publicId_key`(`publicId`),
    UNIQUE INDEX `organizations_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `organizational_units` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `organizationId` INTEGER NOT NULL,
    `parentUnitId` INTEGER NULL,
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `unitLevel` VARCHAR(40) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `organizational_units_publicId_key`(`publicId`),
    UNIQUE INDEX `organizational_units_code_key`(`code`),
    INDEX `idx_orgunit_org`(`organizationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shgs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `groupCode` VARCHAR(60) NOT NULL,
    `externalGovId` VARCHAR(100) NULL,
    `legacyCode` VARCHAR(100) NULL,
    `name` VARCHAR(150) NOT NULL,
    `nameTe` VARCHAR(150) NULL,
    `classification` VARCHAR(16) NOT NULL DEFAULT 'RURAL',
    `organizationId` INTEGER NULL,
    `stateId` INTEGER NOT NULL,
    `districtId` INTEGER NOT NULL,
    `mandalId` INTEGER NOT NULL,
    `panchayatId` INTEGER NULL,
    `villageId` INTEGER NULL,
    `ulbId` INTEGER NULL,
    `wardNumber` VARCHAR(20) NULL,
    `formationDate` DATETIME(3) NOT NULL,
    `meetingFrequency` VARCHAR(24) NOT NULL DEFAULT 'MONTHLY',
    `meetingDayOfMonth` INTEGER NOT NULL DEFAULT 10,
    `monthlySavingsTarget` DECIMAL(14, 2) NOT NULL,
    `verificationStatus` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `operationalStatus` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    `grade` VARCHAR(10) NULL,
    `isDemo` BOOLEAN NOT NULL DEFAULT true,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `shgs_publicId_key`(`publicId`),
    UNIQUE INDEX `shgs_groupCode_key`(`groupCode`),
    UNIQUE INDEX `shgs_externalGovId_key`(`externalGovId`),
    INDEX `idx_shg_geo`(`districtId`, `mandalId`, `villageId`),
    INDEX `idx_shg_status`(`verificationStatus`, `operationalStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `members` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `systemMemberCode` VARCHAR(60) NOT NULL,
    `externalGovId` VARCHAR(100) NULL,
    `fullName` VARCHAR(150) NOT NULL,
    `fullNameTe` VARCHAR(150) NULL,
    `guardianName` VARCHAR(150) NOT NULL,
    `phoneEncrypted` VARCHAR(255) NOT NULL,
    `phoneMasked` VARCHAR(24) NOT NULL,
    `dateOfBirth` DATETIME(3) NOT NULL,
    `gender` VARCHAR(16) NOT NULL DEFAULT 'FEMALE',
    `socialCategory` VARCHAR(24) NOT NULL DEFAULT 'BC',
    `occupation` VARCHAR(100) NULL,
    `householdIncomeBand` VARCHAR(40) NULL,
    `verificationStatus` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `membershipStatus` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    `isDemo` BOOLEAN NOT NULL DEFAULT true,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `members_publicId_key`(`publicId`),
    UNIQUE INDEX `members_systemMemberCode_key`(`systemMemberCode`),
    UNIQUE INDEX `members_externalGovId_key`(`externalGovId`),
    INDEX `idx_member_status`(`verificationStatus`, `membershipStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shg_memberships` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `shgId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `roleInGroup` VARCHAR(32) NOT NULL DEFAULT 'MEMBER',
    `joinedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `exitedAt` DATETIME(3) NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `shg_memberships_publicId_key`(`publicId`),
    INDEX `idx_memship_member`(`memberId`),
    UNIQUE INDEX `uq_shg_member`(`shgId`, `memberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shg_leadership` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `shgId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `designation` VARCHAR(32) NOT NULL,
    `startDate` DATETIME(3) NOT NULL,
    `endDate` DATETIME(3) NULL,
    `isCurrent` BOOLEAN NOT NULL DEFAULT true,
    `resolutionRef` VARCHAR(100) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `shg_leadership_publicId_key`(`publicId`),
    INDEX `idx_lead_shg_desig`(`shgId`, `designation`, `isCurrent`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `member_documents` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `memberId` INTEGER NOT NULL,
    `documentType` VARCHAR(40) NOT NULL,
    `referenceNumber` VARCHAR(80) NOT NULL,
    `fileMetadataId` INTEGER NULL,
    `verificationStatus` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `verifiedAt` DATETIME(3) NULL,
    `verifiedByUserId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `member_documents_publicId_key`(`publicId`),
    INDEX `idx_mdoc_member`(`memberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `member_consents` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `memberId` INTEGER NOT NULL,
    `consentType` VARCHAR(50) NOT NULL,
    `policyVersion` VARCHAR(24) NOT NULL,
    `granted` BOOLEAN NOT NULL DEFAULT true,
    `grantedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `revokedAt` DATETIME(3) NULL,
    `channel` VARCHAR(24) NOT NULL DEFAULT 'WEB',

    UNIQUE INDEX `member_consents_publicId_key`(`publicId`),
    INDEX `idx_mcons_member`(`memberId`, `consentType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `verification_records` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `entityType` VARCHAR(40) NOT NULL,
    `entityId` INTEGER NOT NULL,
    `status` VARCHAR(24) NOT NULL,
    `verifierUserId` INTEGER NULL,
    `notes` TEXT NULL,
    `verifiedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `verification_records_publicId_key`(`publicId`),
    INDEX `idx_verif_entity`(`entityType`, `entityId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bank_accounts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `ownerType` VARCHAR(24) NOT NULL,
    `shgId` INTEGER NULL,
    `memberId` INTEGER NULL,
    `bankName` VARCHAR(120) NOT NULL,
    `branchName` VARCHAR(120) NULL,
    `ifscCode` VARCHAR(20) NOT NULL,
    `accountEncrypted` VARCHAR(255) NOT NULL,
    `accountMasked` VARCHAR(32) NOT NULL,
    `accountType` VARCHAR(24) NOT NULL DEFAULT 'SAVINGS',
    `isPrimary` BOOLEAN NOT NULL DEFAULT true,
    `linkageStatus` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `bank_accounts_publicId_key`(`publicId`),
    INDEX `idx_bank_shg`(`shgId`),
    INDEX `idx_bank_member`(`memberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `username` VARCHAR(80) NOT NULL,
    `email` VARCHAR(150) NULL,
    `fullName` VARCHAR(150) NOT NULL,
    `fullNameTe` VARCHAR(150) NULL,
    `phoneMasked` VARCHAR(24) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `preferredLanguage` VARCHAR(8) NOT NULL DEFAULT 'en',
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `isDemoAccount` BOOLEAN NOT NULL DEFAULT true,
    `memberId` INTEGER NULL,
    `lastLoginAt` DATETIME(3) NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_publicId_key`(`publicId`),
    UNIQUE INDEX `users_username_key`(`username`),
    UNIQUE INDEX `users_email_key`(`email`),
    UNIQUE INDEX `users_memberId_key`(`memberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `roles` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `nameTe` VARCHAR(100) NULL,
    `description` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `roles_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `permissions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(80) NOT NULL,
    `module` VARCHAR(40) NOT NULL,
    `description` VARCHAR(255) NULL,

    UNIQUE INDEX `permissions_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_roles` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `roleId` INTEGER NOT NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_user_role`(`userId`, `roleId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `role_permissions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `roleId` INTEGER NOT NULL,
    `permissionId` INTEGER NOT NULL,

    UNIQUE INDEX `uq_role_perm`(`roleId`, `permissionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_geographic_scopes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `scopeLevel` VARCHAR(24) NOT NULL,
    `stateId` INTEGER NULL,
    `districtId` INTEGER NULL,
    `mandalId` INTEGER NULL,
    `panchayatId` INTEGER NULL,
    `villageId` INTEGER NULL,
    `ulbId` INTEGER NULL,
    `shgId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_ugs_user_level`(`userId`, `scopeLevel`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `refresh_tokens` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `userId` INTEGER NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `familyId` VARCHAR(36) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,
    `replacedByTokenId` INTEGER NULL,
    `deviceInfo` VARCHAR(191) NULL,
    `ipAddress` VARCHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `refresh_tokens_publicId_key`(`publicId`),
    UNIQUE INDEX `refresh_tokens_tokenHash_key`(`tokenHash`),
    INDEX `idx_rt_user_fam`(`userId`, `familyId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `login_sessions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `userId` INTEGER NOT NULL,
    `familyId` VARCHAR(36) NOT NULL,
    `userAgent` VARCHAR(255) NULL,
    `ipAddress` VARCHAR(64) NULL,
    `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `endedAt` DATETIME(3) NULL,

    UNIQUE INDEX `login_sessions_publicId_key`(`publicId`),
    INDEX `idx_sess_user`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `security_events` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NULL,
    `eventType` VARCHAR(60) NOT NULL,
    `severity` VARCHAR(16) NOT NULL DEFAULT 'INFO',
    `ipAddress` VARCHAR(64) NULL,
    `details` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_secev_type`(`eventType`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `savings_accounts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `accountNumber` VARCHAR(50) NOT NULL,
    `shgId` INTEGER NOT NULL,
    `memberId` INTEGER NULL,
    `accountScope` VARCHAR(16) NOT NULL DEFAULT 'MEMBER',
    `currentBalance` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `totalDeposited` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `totalWithdrawn` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `status` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    `version` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `savings_accounts_publicId_key`(`publicId`),
    UNIQUE INDEX `savings_accounts_accountNumber_key`(`accountNumber`),
    UNIQUE INDEX `uq_savacc_shg_mem`(`shgId`, `memberId`, `accountScope`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `savings_schedules` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `shgId` INTEGER NOT NULL,
    `periodMonth` VARCHAR(7) NOT NULL,
    `dueDate` DATETIME(3) NOT NULL,
    `targetPerMember` DECIMAL(14, 2) NOT NULL,
    `expectedTotal` DECIMAL(14, 2) NOT NULL,
    `collectedTotal` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `status` VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `savings_schedules_publicId_key`(`publicId`),
    UNIQUE INDEX `uq_savsch_shg_month`(`shgId`, `periodMonth`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `savings_transactions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `transactionNumber` VARCHAR(60) NOT NULL,
    `savingsAccountId` INTEGER NOT NULL,
    `shgId` INTEGER NOT NULL,
    `memberId` INTEGER NULL,
    `transactionType` VARCHAR(24) NOT NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `balanceAfter` DECIMAL(14, 2) NOT NULL,
    `paymentMethod` VARCHAR(24) NOT NULL,
    `transactionReference` VARCHAR(100) NOT NULL,
    `transactionDate` DATETIME(3) NOT NULL,
    `recordedByUserId` INTEGER NOT NULL,
    `verificationStatus` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `verifiedByUserId` INTEGER NULL,
    `verifiedAt` DATETIME(3) NULL,
    `auditReference` VARCHAR(60) NOT NULL,
    `remarks` VARCHAR(300) NULL,
    `isReversed` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `savings_transactions_publicId_key`(`publicId`),
    UNIQUE INDEX `savings_transactions_transactionNumber_key`(`transactionNumber`),
    UNIQUE INDEX `savings_transactions_transactionReference_key`(`transactionReference`),
    INDEX `idx_savtx_shg_date`(`shgId`, `transactionDate`),
    INDEX `idx_savtx_mem_date`(`memberId`, `transactionDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `financial_accounts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `shgId` INTEGER NULL,
    `code` VARCHAR(40) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `accountType` VARCHAR(24) NOT NULL,
    `balance` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `financial_accounts_publicId_key`(`publicId`),
    UNIQUE INDEX `financial_accounts_code_key`(`code`),
    INDEX `idx_finacc_shg`(`shgId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `journal_entries` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `entryNumber` VARCHAR(60) NOT NULL,
    `referenceType` VARCHAR(40) NOT NULL,
    `referenceId` INTEGER NOT NULL,
    `entryDate` DATETIME(3) NOT NULL,
    `narration` VARCHAR(300) NOT NULL,
    `postedByUserId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `journal_entries_publicId_key`(`publicId`),
    UNIQUE INDEX `journal_entries_entryNumber_key`(`entryNumber`),
    INDEX `idx_je_ref`(`referenceType`, `referenceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `journal_entry_lines` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `journalEntryId` INTEGER NOT NULL,
    `financialAccountId` INTEGER NOT NULL,
    `debit` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `credit` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `memo` VARCHAR(200) NULL,

    INDEX `idx_jel_je`(`journalEntryId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `financial_adjustments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `adjustmentNumber` VARCHAR(60) NOT NULL,
    `originalTransactionId` INTEGER NOT NULL,
    `adjustmentType` VARCHAR(32) NOT NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `reason` TEXT NOT NULL,
    `createdByUserId` INTEGER NOT NULL,
    `approvedByUserId` INTEGER NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'POSTED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `financial_adjustments_publicId_key`(`publicId`),
    UNIQUE INDEX `financial_adjustments_adjustmentNumber_key`(`adjustmentNumber`),
    INDEX `idx_adj_savtx`(`originalTransactionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `receipts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `receiptNumber` VARCHAR(60) NOT NULL,
    `verificationCode` VARCHAR(64) NOT NULL,
    `receiptType` VARCHAR(32) NOT NULL,
    `savingsTransactionId` INTEGER NULL,
    `loanRepaymentId` INTEGER NULL,
    `paymentId` INTEGER NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `issuedByUserId` INTEGER NOT NULL,

    UNIQUE INDEX `receipts_publicId_key`(`publicId`),
    UNIQUE INDEX `receipts_receiptNumber_key`(`receiptNumber`),
    UNIQUE INDEX `receipts_verificationCode_key`(`verificationCode`),
    UNIQUE INDEX `receipts_savingsTransactionId_key`(`savingsTransactionId`),
    UNIQUE INDEX `receipts_loanRepaymentId_key`(`loanRepaymentId`),
    UNIQUE INDEX `receipts_paymentId_key`(`paymentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `loan_applications` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `applicationNumber` VARCHAR(60) NOT NULL,
    `shgId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `lenderCategory` VARCHAR(32) NOT NULL,
    `lenderName` VARCHAR(150) NOT NULL,
    `purpose` VARCHAR(300) NOT NULL,
    `requestedPrincipal` DECIMAL(14, 2) NOT NULL,
    `annualInterestRate` DECIMAL(5, 2) NOT NULL,
    `tenureMonths` INTEGER NOT NULL,
    `groupResolutionRef` VARCHAR(100) NOT NULL,
    `resolutionDate` DATETIME(3) NOT NULL,
    `status` VARCHAR(32) NOT NULL DEFAULT 'SUBMITTED',
    `submittedByUserId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `loan_applications_publicId_key`(`publicId`),
    UNIQUE INDEX `loan_applications_applicationNumber_key`(`applicationNumber`),
    INDEX `idx_lapp_shg_status`(`shgId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `loan_approvals` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `loanApplicationId` INTEGER NOT NULL,
    `approverUserId` INTEGER NOT NULL,
    `decision` VARCHAR(24) NOT NULL,
    `sanctionedAmount` DECIMAL(14, 2) NULL,
    `externalSanctionRef` VARCHAR(100) NULL,
    `remarks` TEXT NULL,
    `decidedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `loan_approvals_publicId_key`(`publicId`),
    INDEX `idx_lappr_app`(`loanApplicationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `loan_accounts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `loanNumber` VARCHAR(60) NOT NULL,
    `externalLenderRef` VARCHAR(100) NULL,
    `loanApplicationId` INTEGER NOT NULL,
    `shgId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `lenderCategory` VARCHAR(32) NOT NULL,
    `lenderName` VARCHAR(150) NOT NULL,
    `sanctionedPrincipal` DECIMAL(14, 2) NOT NULL,
    `disbursedPrincipal` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `annualInterestRate` DECIMAL(5, 2) NOT NULL,
    `tenureMonths` INTEGER NOT NULL,
    `outstandingPrincipal` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `outstandingInterest` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `outstandingFees` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `totalRepaidPrincipal` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `totalRepaidInterest` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `status` VARCHAR(24) NOT NULL DEFAULT 'SANCTIONED',
    `disbursedAt` DATETIME(3) NULL,
    `closedAt` DATETIME(3) NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `loan_accounts_publicId_key`(`publicId`),
    UNIQUE INDEX `loan_accounts_loanNumber_key`(`loanNumber`),
    UNIQUE INDEX `loan_accounts_loanApplicationId_key`(`loanApplicationId`),
    INDEX `idx_lacc_shg_status`(`shgId`, `status`),
    INDEX `idx_lacc_mem_status`(`memberId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `loan_disbursements` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `disbursementRef` VARCHAR(60) NOT NULL,
    `loanAccountId` INTEGER NOT NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `mode` VARCHAR(24) NOT NULL,
    `disbursementDate` DATETIME(3) NOT NULL,
    `recordedByUserId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `loan_disbursements_publicId_key`(`publicId`),
    UNIQUE INDEX `loan_disbursements_disbursementRef_key`(`disbursementRef`),
    INDEX `idx_ldisb_acc`(`loanAccountId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `loan_schedules` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `loanAccountId` INTEGER NOT NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `generatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `totalPrincipal` DECIMAL(14, 2) NOT NULL,
    `totalInterest` DECIMAL(14, 2) NOT NULL,

    UNIQUE INDEX `loan_schedules_publicId_key`(`publicId`),
    INDEX `idx_lsch_acc`(`loanAccountId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `emi_schedule` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `loanScheduleId` INTEGER NOT NULL,
    `installmentNumber` INTEGER NOT NULL,
    `dueDate` DATETIME(3) NOT NULL,
    `principalDue` DECIMAL(14, 2) NOT NULL,
    `interestDue` DECIMAL(14, 2) NOT NULL,
    `feeDue` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `totalDue` DECIMAL(14, 2) NOT NULL,
    `principalPaid` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `interestPaid` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `feePaid` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `status` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `paidAt` DATETIME(3) NULL,

    UNIQUE INDEX `emi_schedule_publicId_key`(`publicId`),
    INDEX `idx_emi_due_status`(`dueDate`, `status`),
    UNIQUE INDEX `uq_emi_inst`(`loanScheduleId`, `installmentNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `loan_repayments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `repaymentNumber` VARCHAR(60) NOT NULL,
    `loanAccountId` INTEGER NOT NULL,
    `totalAmount` DECIMAL(14, 2) NOT NULL,
    `principalAllocated` DECIMAL(14, 2) NOT NULL,
    `interestAllocated` DECIMAL(14, 2) NOT NULL,
    `feeAllocated` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `paymentMethod` VARCHAR(24) NOT NULL,
    `paymentReference` VARCHAR(100) NOT NULL,
    `repaymentDate` DATETIME(3) NOT NULL,
    `recordedByUserId` INTEGER NOT NULL,
    `verificationStatus` VARCHAR(24) NOT NULL DEFAULT 'VERIFIED',
    `remarks` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `loan_repayments_publicId_key`(`publicId`),
    UNIQUE INDEX `loan_repayments_repaymentNumber_key`(`repaymentNumber`),
    UNIQUE INDEX `loan_repayments_paymentReference_key`(`paymentReference`),
    INDEX `idx_lrep_acc_date`(`loanAccountId`, `repaymentDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `repayment_allocations` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `loanRepaymentId` INTEGER NOT NULL,
    `emiScheduleId` INTEGER NOT NULL,
    `principalAmount` DECIMAL(14, 2) NOT NULL,
    `interestAmount` DECIMAL(14, 2) NOT NULL,
    `feeAmount` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,

    INDEX `idx_ralloc_rep`(`loanRepaymentId`),
    INDEX `idx_ralloc_emi`(`emiScheduleId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `loan_closures` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `loanAccountId` INTEGER NOT NULL,
    `closureNumber` VARCHAR(60) NOT NULL,
    `closedByUserId` INTEGER NOT NULL,
    `waiverAmount` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `remarks` TEXT NULL,
    `closedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `loan_closures_publicId_key`(`publicId`),
    UNIQUE INDEX `loan_closures_loanAccountId_key`(`loanAccountId`),
    UNIQUE INDEX `loan_closures_closureNumber_key`(`closureNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `paymentNumber` VARCHAR(60) NOT NULL,
    `shgId` INTEGER NULL,
    `memberId` INTEGER NULL,
    `purposeType` VARCHAR(32) NOT NULL,
    `purposeRefId` INTEGER NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `paymentMethod` VARCHAR(24) NOT NULL,
    `paymentReference` VARCHAR(100) NOT NULL,
    `providerName` VARCHAR(80) NOT NULL,
    `providerReference` VARCHAR(120) NULL,
    `paymentStatus` VARCHAR(40) NOT NULL DEFAULT 'RECORDED_PENDING_CONFIRMATION',
    `verificationStatus` VARCHAR(24) NOT NULL DEFAULT 'UNVERIFIED',
    `recordedByUserId` INTEGER NOT NULL,
    `confirmedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payments_publicId_key`(`publicId`),
    UNIQUE INDEX `payments_paymentNumber_key`(`paymentNumber`),
    UNIQUE INDEX `payments_paymentReference_key`(`paymentReference`),
    INDEX `idx_pay_status`(`paymentStatus`, `verificationStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_references` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `paymentId` INTEGER NOT NULL,
    `refType` VARCHAR(32) NOT NULL,
    `refValue` VARCHAR(120) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_payref_val`(`refType`, `refValue`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_provider_events` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `paymentId` INTEGER NULL,
    `providerName` VARCHAR(80) NOT NULL,
    `providerEventId` VARCHAR(120) NOT NULL,
    `eventType` VARCHAR(50) NOT NULL,
    `paymentRef` VARCHAR(100) NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `payload` JSON NOT NULL,
    `processed` BOOLEAN NOT NULL DEFAULT false,
    `receivedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `payment_provider_events_publicId_key`(`publicId`),
    UNIQUE INDEX `payment_provider_events_providerEventId_key`(`providerEventId`),
    INDEX `idx_ppe_ref`(`paymentRef`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_reconciliation_runs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `runNumber` VARCHAR(60) NOT NULL,
    `periodStart` DATETIME(3) NOT NULL,
    `periodEnd` DATETIME(3) NOT NULL,
    `expectedTotal` DECIMAL(14, 2) NOT NULL,
    `recordedTotal` DECIMAL(14, 2) NOT NULL,
    `confirmedTotal` DECIMAL(14, 2) NOT NULL,
    `varianceAmount` DECIMAL(14, 2) NOT NULL,
    `matchedCount` INTEGER NOT NULL DEFAULT 0,
    `exceptionCount` INTEGER NOT NULL DEFAULT 0,
    `status` VARCHAR(24) NOT NULL DEFAULT 'COMPLETED',
    `runByUserId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `payment_reconciliation_runs_publicId_key`(`publicId`),
    UNIQUE INDEX `payment_reconciliation_runs_runNumber_key`(`runNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reconciliation_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `reconciliationRunId` INTEGER NOT NULL,
    `paymentId` INTEGER NULL,
    `expectedAmount` DECIMAL(14, 2) NOT NULL,
    `recordedAmount` DECIMAL(14, 2) NOT NULL,
    `confirmedAmount` DECIMAL(14, 2) NOT NULL,
    `difference` DECIMAL(14, 2) NOT NULL,
    `status` VARCHAR(32) NOT NULL,

    INDEX `idx_recitem_run`(`reconciliationRunId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reconciliation_exceptions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `reconciliationRunId` INTEGER NULL,
    `exceptionType` VARCHAR(40) NOT NULL,
    `paymentRef` VARCHAR(100) NULL,
    `expectedAmount` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `receivedAmount` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    `status` VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    `resolutionNotes` TEXT NULL,
    `resolvedByUserId` INTEGER NULL,
    `resolvedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `reconciliation_exceptions_publicId_key`(`publicId`),
    INDEX `idx_recexc_status`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `idempotency_records` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `idempotencyKey` VARCHAR(120) NOT NULL,
    `endpoint` VARCHAR(150) NOT NULL,
    `requestHash` VARCHAR(64) NOT NULL,
    `responseCode` INTEGER NOT NULL,
    `responseBody` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expiresAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `idempotency_records_idempotencyKey_key`(`idempotencyKey`),
    INDEX `idx_idem_exp`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `meetings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `meetingCode` VARCHAR(50) NOT NULL,
    `shgId` INTEGER NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `meetingType` VARCHAR(32) NOT NULL,
    `scheduledAt` DATETIME(3) NOT NULL,
    `venue` VARCHAR(180) NOT NULL,
    `agenda` TEXT NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'SCHEDULED',
    `createdByUserId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `meetings_publicId_key`(`publicId`),
    UNIQUE INDEX `meetings_meetingCode_key`(`meetingCode`),
    INDEX `idx_meet_shg_date`(`shgId`, `scheduledAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `meeting_attendance` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `meetingId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `status` VARCHAR(20) NOT NULL,
    `markedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_matt_meet_mem`(`meetingId`, `memberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `meeting_minutes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `meetingId` INTEGER NOT NULL,
    `summary` TEXT NOT NULL,
    `recordedByUserId` INTEGER NOT NULL,
    `recordedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `meeting_minutes_publicId_key`(`publicId`),
    INDEX `idx_mmin_meet`(`meetingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `meeting_resolutions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `meetingId` INTEGER NOT NULL,
    `resolutionNumber` VARCHAR(60) NOT NULL,
    `subject` VARCHAR(200) NOT NULL,
    `decisionText` TEXT NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'PASSED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `meeting_resolutions_publicId_key`(`publicId`),
    INDEX `idx_mres_meet`(`meetingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `meeting_action_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `meetingId` INTEGER NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `assignedTo` VARCHAR(120) NULL,
    `dueDate` DATETIME(3) NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `meeting_action_items_publicId_key`(`publicId`),
    INDEX `idx_mact_meet`(`meetingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `voting_records` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `meetingId` INTEGER NOT NULL,
    `resolutionId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `vote` VARCHAR(16) NOT NULL,
    `votedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_vote_res_mem`(`resolutionId`, `memberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `schemes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `code` VARCHAR(40) NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `nameTe` VARCHAR(180) NULL,
    `department` VARCHAR(120) NOT NULL,
    `description` TEXT NOT NULL,
    `benefitSummary` VARCHAR(255) NOT NULL,
    `isDemoCatalogue` BOOLEAN NOT NULL DEFAULT true,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `schemes_publicId_key`(`publicId`),
    UNIQUE INDEX `schemes_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `scheme_eligibility_rules` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `schemeId` INTEGER NOT NULL,
    `ruleKey` VARCHAR(60) NOT NULL,
    `ruleValue` VARCHAR(120) NOT NULL,
    `description` VARCHAR(255) NOT NULL,

    INDEX `idx_schrule_sch`(`schemeId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `scheme_applications` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `applicationNumber` VARCHAR(60) NOT NULL,
    `schemeId` INTEGER NOT NULL,
    `shgId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `consentGranted` BOOLEAN NOT NULL DEFAULT true,
    `status` VARCHAR(32) NOT NULL DEFAULT 'SUBMITTED',
    `departmentVerification` VARCHAR(32) NOT NULL DEFAULT 'NOT_VERIFIED_EXTERNAL',
    `submittedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `scheme_applications_publicId_key`(`publicId`),
    UNIQUE INDEX `scheme_applications_applicationNumber_key`(`applicationNumber`),
    INDEX `idx_sapp_sch_status`(`schemeId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `scheme_documents` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `schemeApplicationId` INTEGER NOT NULL,
    `documentName` VARCHAR(120) NOT NULL,
    `documentRef` VARCHAR(120) NOT NULL,
    `verified` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `scheme_status_history` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `schemeApplicationId` INTEGER NOT NULL,
    `fromStatus` VARCHAR(32) NULL,
    `toStatus` VARCHAR(32) NOT NULL,
    `changedByUserId` INTEGER NOT NULL,
    `remarks` VARCHAR(300) NULL,
    `changedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_shist_app`(`schemeApplicationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `benefit_records` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `schemeApplicationId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `benefitType` VARCHAR(60) NOT NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `disbursementRef` VARCHAR(100) NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'TRACKED_DEMO',
    `recordedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `benefit_records_publicId_key`(`publicId`),
    INDEX `idx_ben_mem`(`memberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `business_profiles` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `shgId` INTEGER NOT NULL,
    `businessName` VARCHAR(150) NOT NULL,
    `sector` VARCHAR(80) NOT NULL,
    `description` TEXT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `business_profiles_publicId_key`(`publicId`),
    INDEX `idx_bus_shg`(`shgId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_categories` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(40) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `nameTe` VARCHAR(100) NULL,

    UNIQUE INDEX `product_categories_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `products` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `businessProfileId` INTEGER NOT NULL,
    `categoryId` INTEGER NOT NULL,
    `sku` VARCHAR(60) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `nameTe` VARCHAR(150) NULL,
    `unit` VARCHAR(32) NOT NULL,
    `unitPrice` DECIMAL(14, 2) NOT NULL,
    `stockQuantity` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `products_publicId_key`(`publicId`),
    UNIQUE INDEX `products_sku_key`(`sku`),
    INDEX `idx_prod_bus`(`businessProfileId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inventory_transactions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `productId` INTEGER NOT NULL,
    `txType` VARCHAR(24) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `remarks` VARCHAR(200) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_inv_prod`(`productId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `orders` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `orderNumber` VARCHAR(60) NOT NULL,
    `businessProfileId` INTEGER NOT NULL,
    `buyerName` VARCHAR(150) NOT NULL,
    `totalAmount` DECIMAL(14, 2) NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'CONFIRMED',
    `orderedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `orders_publicId_key`(`publicId`),
    UNIQUE INDEX `orders_orderNumber_key`(`orderNumber`),
    INDEX `idx_ord_bus`(`businessProfileId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `orderId` INTEGER NOT NULL,
    `productId` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unitPrice` DECIMAL(14, 2) NOT NULL,
    `lineTotal` DECIMAL(14, 2) NOT NULL,

    INDEX `idx_oi_ord`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sales` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `businessProfileId` INTEGER NOT NULL,
    `orderId` INTEGER NULL,
    `saleRef` VARCHAR(60) NOT NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `saleDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `sales_publicId_key`(`publicId`),
    UNIQUE INDEX `sales_orderId_key`(`orderId`),
    UNIQUE INDEX `sales_saleRef_key`(`saleRef`),
    INDEX `idx_sale_bus`(`businessProfileId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `business_expenses` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `businessProfileId` INTEGER NOT NULL,
    `category` VARCHAR(60) NOT NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `description` VARCHAR(255) NOT NULL,
    `expenseDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `business_expenses_publicId_key`(`publicId`),
    INDEX `idx_bexp_bus`(`businessProfileId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `training_courses` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `code` VARCHAR(40) NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `titleTe` VARCHAR(180) NULL,
    `category` VARCHAR(60) NOT NULL,
    `durationHours` INTEGER NOT NULL DEFAULT 4,
    `description` TEXT NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `training_courses_publicId_key`(`publicId`),
    UNIQUE INDEX `training_courses_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `training_sessions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `courseId` INTEGER NOT NULL,
    `batchCode` VARCHAR(60) NOT NULL,
    `trainerName` VARCHAR(120) NOT NULL,
    `venue` VARCHAR(180) NOT NULL,
    `sessionDate` DATETIME(3) NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'SCHEDULED',

    UNIQUE INDEX `training_sessions_publicId_key`(`publicId`),
    UNIQUE INDEX `training_sessions_batchCode_key`(`batchCode`),
    INDEX `idx_tsess_crs`(`courseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `training_enrollments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `courseId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `progressPercent` INTEGER NOT NULL DEFAULT 0,
    `status` VARCHAR(24) NOT NULL DEFAULT 'ENROLLED',
    `enrolledAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `training_enrollments_publicId_key`(`publicId`),
    UNIQUE INDEX `uq_tenr_crs_mem`(`courseId`, `memberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `training_attendance` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `sessionId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `status` VARCHAR(20) NOT NULL,
    `markedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_tatt_sess_mem`(`sessionId`, `memberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `training_assessments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `enrollmentId` INTEGER NOT NULL,
    `score` INTEGER NOT NULL,
    `maxScore` INTEGER NOT NULL DEFAULT 100,
    `passed` BOOLEAN NOT NULL,
    `assessedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_tass_enr`(`enrollmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `certificates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `certificateNumber` VARCHAR(60) NOT NULL,
    `enrollmentId` INTEGER NOT NULL,
    `memberId` INTEGER NOT NULL,
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `certificates_publicId_key`(`publicId`),
    UNIQUE INDEX `certificates_certificateNumber_key`(`certificateNumber`),
    UNIQUE INDEX `certificates_enrollmentId_key`(`enrollmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `field_officers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `userId` INTEGER NOT NULL,
    `employeeCode` VARCHAR(50) NOT NULL,
    `cadre` VARCHAR(32) NOT NULL,
    `districtId` INTEGER NOT NULL,
    `mandalId` INTEGER NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `field_officers_publicId_key`(`publicId`),
    UNIQUE INDEX `field_officers_userId_key`(`userId`),
    UNIQUE INDEX `field_officers_employeeCode_key`(`employeeCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `field_assignments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `fieldOfficerId` INTEGER NOT NULL,
    `villageId` INTEGER NULL,
    `shgId` INTEGER NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    INDEX `idx_fa_fo`(`fieldOfficerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `field_visits` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `fieldOfficerId` INTEGER NOT NULL,
    `shgId` INTEGER NOT NULL,
    `visitDate` DATETIME(3) NOT NULL,
    `purpose` VARCHAR(180) NOT NULL,
    `checklist` JSON NULL,
    `notes` TEXT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'PLANNED',
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `field_visits_publicId_key`(`publicId`),
    INDEX `idx_fv_fo_date`(`fieldOfficerId`, `visitDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inspection_records` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `fieldOfficerId` INTEGER NOT NULL,
    `shgId` INTEGER NOT NULL,
    `inspectionDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `score` INTEGER NOT NULL,
    `findings` TEXT NOT NULL,
    `riskLevel` VARCHAR(16) NOT NULL DEFAULT 'LOW',

    UNIQUE INDEX `inspection_records_publicId_key`(`publicId`),
    INDEX `idx_insp_shg`(`shgId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `field_tasks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `fieldOfficerId` INTEGER NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `dueDate` DATETIME(3) NOT NULL,
    `priority` VARCHAR(16) NOT NULL DEFAULT 'MEDIUM',
    `status` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `field_tasks_publicId_key`(`publicId`),
    INDEX `idx_ftask_fo_status`(`fieldOfficerId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `offline_sync_events` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `clientEventUuid` VARCHAR(36) NOT NULL,
    `fieldOfficerId` INTEGER NOT NULL,
    `deviceId` VARCHAR(100) NOT NULL,
    `eventType` VARCHAR(40) NOT NULL,
    `clientCreatedAt` DATETIME(3) NOT NULL,
    `payload` JSON NOT NULL,
    `syncStatus` VARCHAR(32) NOT NULL DEFAULT 'PENDING_SYNC',
    `syncedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `offline_sync_events_publicId_key`(`publicId`),
    UNIQUE INDEX `offline_sync_events_clientEventUuid_key`(`clientEventUuid`),
    INDEX `idx_osync_fo_status`(`fieldOfficerId`, `syncStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sync_conflicts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `offlineSyncEventId` INTEGER NOT NULL,
    `conflictReason` VARCHAR(255) NOT NULL,
    `serverSnapshot` JSON NULL,
    `resolutionStatus` VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    `resolvedByUserId` INTEGER NULL,
    `resolvedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `sync_conflicts_publicId_key`(`publicId`),
    UNIQUE INDEX `sync_conflicts_offlineSyncEventId_key`(`offlineSyncEventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `grievances` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `ticketNumber` VARCHAR(50) NOT NULL,
    `shgId` INTEGER NULL,
    `memberId` INTEGER NULL,
    `category` VARCHAR(40) NOT NULL,
    `priority` VARCHAR(16) NOT NULL DEFAULT 'MEDIUM',
    `subject` VARCHAR(180) NOT NULL,
    `description` TEXT NOT NULL,
    `supportingDocRef` VARCHAR(255) NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    `submittedByUserId` INTEGER NOT NULL,
    `resolvedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `grievances_publicId_key`(`publicId`),
    UNIQUE INDEX `grievances_ticketNumber_key`(`ticketNumber`),
    INDEX `idx_grv_status_prio`(`status`, `priority`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `grievance_assignments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `grievanceId` INTEGER NOT NULL,
    `assignedToUserId` INTEGER NOT NULL,
    `assignedByUserId` INTEGER NOT NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_gass_grv`(`grievanceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `grievance_status_history` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `grievanceId` INTEGER NOT NULL,
    `fromStatus` VARCHAR(24) NULL,
    `toStatus` VARCHAR(24) NOT NULL,
    `changedByUserId` INTEGER NOT NULL,
    `remarks` TEXT NULL,
    `changedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_ghist_grv`(`grievanceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `userId` INTEGER NOT NULL,
    `category` VARCHAR(32) NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `titleTe` VARCHAR(180) NULL,
    `message` TEXT NOT NULL,
    `messageTe` TEXT NULL,
    `isRead` BOOLEAN NOT NULL DEFAULT false,
    `readAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `notifications_publicId_key`(`publicId`),
    INDEX `idx_notif_user_read`(`userId`, `isRead`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notification_preferences` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `channel` VARCHAR(24) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `uq_npref_user_ch`(`userId`, `channel`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notification_delivery_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `notificationId` INTEGER NOT NULL,
    `channel` VARCHAR(24) NOT NULL,
    `providerName` VARCHAR(60) NOT NULL,
    `deliveryStatus` VARCHAR(24) NOT NULL,
    `details` VARCHAR(255) NULL,
    `attemptedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_ndel_notif`(`notificationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `approval_workflows` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `entityType` VARCHAR(40) NOT NULL,
    `requireMakerChecker` BOOLEAN NOT NULL DEFAULT true,
    `minApprovals` INTEGER NOT NULL DEFAULT 1,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `approval_workflows_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `approval_requests` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `workflowId` INTEGER NOT NULL,
    `entityType` VARCHAR(40) NOT NULL,
    `entityId` INTEGER NOT NULL,
    `makerUserId` INTEGER NOT NULL,
    `payloadSnapshot` JSON NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `approval_requests_publicId_key`(`publicId`),
    INDEX `idx_areq_entity`(`entityType`, `entityId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `approval_actions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `approvalRequestId` INTEGER NOT NULL,
    `checkerUserId` INTEGER NOT NULL,
    `action` VARCHAR(24) NOT NULL,
    `reason` TEXT NULL,
    `actedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_aact_req`(`approvalRequestId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `actorUserId` INTEGER NULL,
    `actorUsername` VARCHAR(80) NOT NULL,
    `action` VARCHAR(80) NOT NULL,
    `entityType` VARCHAR(60) NOT NULL,
    `entityId` VARCHAR(80) NOT NULL,
    `previousValues` JSON NULL,
    `newValues` JSON NULL,
    `reason` VARCHAR(300) NULL,
    `requestId` VARCHAR(64) NOT NULL,
    `ipAddress` VARCHAR(64) NULL,
    `userAgent` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `audit_logs_publicId_key`(`publicId`),
    INDEX `idx_audit_entity`(`entityType`, `entityId`),
    INDEX `idx_audit_created`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `integration_configs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `providerCode` VARCHAR(40) NOT NULL,
    `providerName` VARCHAR(120) NOT NULL,
    `adapterMode` VARCHAR(24) NOT NULL DEFAULT 'MOCK_SANDBOX',
    `isEnabled` BOOLEAN NOT NULL DEFAULT false,
    `endpointBaseUrl` VARCHAR(255) NULL,
    `connectionStatus` VARCHAR(32) NOT NULL DEFAULT 'SANDBOX_READY',
    `lastSyncAt` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `integration_configs_publicId_key`(`publicId`),
    UNIQUE INDEX `integration_configs_providerCode_key`(`providerCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `integration_sync_jobs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `integrationConfigId` INTEGER NOT NULL,
    `jobCode` VARCHAR(60) NOT NULL,
    `direction` VARCHAR(16) NOT NULL DEFAULT 'PULL',
    `recordsProcessed` INTEGER NOT NULL DEFAULT 0,
    `recordsFailed` INTEGER NOT NULL DEFAULT 0,
    `status` VARCHAR(24) NOT NULL DEFAULT 'COMPLETED',
    `errorSummary` TEXT NULL,
    `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `completedAt` DATETIME(3) NULL,

    UNIQUE INDEX `integration_sync_jobs_publicId_key`(`publicId`),
    UNIQUE INDEX `integration_sync_jobs_jobCode_key`(`jobCode`),
    INDEX `idx_ijob_cfg`(`integrationConfigId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `integration_sync_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `jobId` INTEGER NOT NULL,
    `level` VARCHAR(16) NOT NULL,
    `message` TEXT NOT NULL,
    `externalRef` VARCHAR(100) NULL,
    `loggedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_ilog_job`(`jobId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_settings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `settingKey` VARCHAR(80) NOT NULL,
    `settingValue` TEXT NOT NULL,
    `category` VARCHAR(40) NOT NULL,
    `isPublic` BOOLEAN NOT NULL DEFAULT false,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `system_settings_settingKey_key`(`settingKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `file_metadata` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `publicId` VARCHAR(36) NOT NULL,
    `originalName` VARCHAR(191) NOT NULL,
    `storedName` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(100) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `sha256Checksum` VARCHAR(64) NOT NULL,
    `accessScope` VARCHAR(24) NOT NULL DEFAULT 'PRIVATE_AUTH',
    `uploadedByUserId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `file_metadata_publicId_key`(`publicId`),
    UNIQUE INDEX `file_metadata_storedName_key`(`storedName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `districts` ADD CONSTRAINT `fk_dist_state` FOREIGN KEY (`stateId`) REFERENCES `states`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `mandals` ADD CONSTRAINT `fk_mandal_dist` FOREIGN KEY (`districtId`) REFERENCES `districts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `panchayats` ADD CONSTRAINT `fk_panch_mandal` FOREIGN KEY (`mandalId`) REFERENCES `mandals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `villages` ADD CONSTRAINT `fk_vill_mandal` FOREIGN KEY (`mandalId`) REFERENCES `mandals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `villages` ADD CONSTRAINT `fk_vill_panch` FOREIGN KEY (`panchayatId`) REFERENCES `panchayats`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `urban_local_bodies` ADD CONSTRAINT `fk_ulb_state` FOREIGN KEY (`stateId`) REFERENCES `states`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `urban_local_bodies` ADD CONSTRAINT `fk_ulb_dist` FOREIGN KEY (`districtId`) REFERENCES `districts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `organizations` ADD CONSTRAINT `fk_org_state` FOREIGN KEY (`stateId`) REFERENCES `states`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `organizational_units` ADD CONSTRAINT `fk_orgunit_org` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `organizational_units` ADD CONSTRAINT `fk_orgunit_parent` FOREIGN KEY (`parentUnitId`) REFERENCES `organizational_units`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shgs` ADD CONSTRAINT `fk_shg_org` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shgs` ADD CONSTRAINT `fk_shg_state` FOREIGN KEY (`stateId`) REFERENCES `states`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shgs` ADD CONSTRAINT `fk_shg_dist` FOREIGN KEY (`districtId`) REFERENCES `districts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shgs` ADD CONSTRAINT `fk_shg_mandal` FOREIGN KEY (`mandalId`) REFERENCES `mandals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shgs` ADD CONSTRAINT `fk_shg_panch` FOREIGN KEY (`panchayatId`) REFERENCES `panchayats`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shgs` ADD CONSTRAINT `fk_shg_vill` FOREIGN KEY (`villageId`) REFERENCES `villages`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shgs` ADD CONSTRAINT `fk_shg_ulb` FOREIGN KEY (`ulbId`) REFERENCES `urban_local_bodies`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shg_memberships` ADD CONSTRAINT `fk_memship_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shg_memberships` ADD CONSTRAINT `fk_memship_member` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shg_leadership` ADD CONSTRAINT `fk_lead_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shg_leadership` ADD CONSTRAINT `fk_lead_member` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `member_documents` ADD CONSTRAINT `fk_mdoc_member` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `member_documents` ADD CONSTRAINT `fk_mdoc_file` FOREIGN KEY (`fileMetadataId`) REFERENCES `file_metadata`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `member_consents` ADD CONSTRAINT `fk_mcons_member` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `verification_records` ADD CONSTRAINT `fk_verif_user` FOREIGN KEY (`verifierUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bank_accounts` ADD CONSTRAINT `fk_bank_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bank_accounts` ADD CONSTRAINT `fk_bank_member` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `fk_user_member` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `fk_ur_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `fk_ur_role` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `fk_rp_role` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `fk_rp_perm` FOREIGN KEY (`permissionId`) REFERENCES `permissions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_geographic_scopes` ADD CONSTRAINT `fk_ugs_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_geographic_scopes` ADD CONSTRAINT `fk_ugs_state` FOREIGN KEY (`stateId`) REFERENCES `states`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_geographic_scopes` ADD CONSTRAINT `fk_ugs_dist` FOREIGN KEY (`districtId`) REFERENCES `districts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_geographic_scopes` ADD CONSTRAINT `fk_ugs_mandal` FOREIGN KEY (`mandalId`) REFERENCES `mandals`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_geographic_scopes` ADD CONSTRAINT `fk_ugs_panch` FOREIGN KEY (`panchayatId`) REFERENCES `panchayats`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_geographic_scopes` ADD CONSTRAINT `fk_ugs_vill` FOREIGN KEY (`villageId`) REFERENCES `villages`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_geographic_scopes` ADD CONSTRAINT `fk_ugs_ulb` FOREIGN KEY (`ulbId`) REFERENCES `urban_local_bodies`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_geographic_scopes` ADD CONSTRAINT `fk_ugs_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `fk_rt_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `login_sessions` ADD CONSTRAINT `fk_sess_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `security_events` ADD CONSTRAINT `fk_secev_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `savings_accounts` ADD CONSTRAINT `fk_savacc_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `savings_accounts` ADD CONSTRAINT `fk_savacc_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `savings_schedules` ADD CONSTRAINT `fk_savsch_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `savings_transactions` ADD CONSTRAINT `fk_savtx_acc` FOREIGN KEY (`savingsAccountId`) REFERENCES `savings_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `savings_transactions` ADD CONSTRAINT `fk_savtx_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `savings_transactions` ADD CONSTRAINT `fk_savtx_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `financial_accounts` ADD CONSTRAINT `fk_finacc_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `journal_entry_lines` ADD CONSTRAINT `fk_jel_je` FOREIGN KEY (`journalEntryId`) REFERENCES `journal_entries`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `journal_entry_lines` ADD CONSTRAINT `fk_jel_acc` FOREIGN KEY (`financialAccountId`) REFERENCES `financial_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `financial_adjustments` ADD CONSTRAINT `fk_adj_savtx` FOREIGN KEY (`originalTransactionId`) REFERENCES `savings_transactions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `fk_rcpt_savtx` FOREIGN KEY (`savingsTransactionId`) REFERENCES `savings_transactions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `fk_rcpt_repay` FOREIGN KEY (`loanRepaymentId`) REFERENCES `loan_repayments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `fk_rcpt_pay` FOREIGN KEY (`paymentId`) REFERENCES `payments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_applications` ADD CONSTRAINT `fk_lapp_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_applications` ADD CONSTRAINT `fk_lapp_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_approvals` ADD CONSTRAINT `fk_lappr_app` FOREIGN KEY (`loanApplicationId`) REFERENCES `loan_applications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `fk_lacc_app` FOREIGN KEY (`loanApplicationId`) REFERENCES `loan_applications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `fk_lacc_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_accounts` ADD CONSTRAINT `fk_lacc_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_disbursements` ADD CONSTRAINT `fk_ldisb_acc` FOREIGN KEY (`loanAccountId`) REFERENCES `loan_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_schedules` ADD CONSTRAINT `fk_lsch_acc` FOREIGN KEY (`loanAccountId`) REFERENCES `loan_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `emi_schedule` ADD CONSTRAINT `fk_emi_sch` FOREIGN KEY (`loanScheduleId`) REFERENCES `loan_schedules`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_repayments` ADD CONSTRAINT `fk_lrep_acc` FOREIGN KEY (`loanAccountId`) REFERENCES `loan_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `repayment_allocations` ADD CONSTRAINT `fk_ralloc_rep` FOREIGN KEY (`loanRepaymentId`) REFERENCES `loan_repayments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `repayment_allocations` ADD CONSTRAINT `fk_ralloc_emi` FOREIGN KEY (`emiScheduleId`) REFERENCES `emi_schedule`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_closures` ADD CONSTRAINT `fk_lclose_acc` FOREIGN KEY (`loanAccountId`) REFERENCES `loan_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `fk_pay_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `fk_pay_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_references` ADD CONSTRAINT `fk_payref_pay` FOREIGN KEY (`paymentId`) REFERENCES `payments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_provider_events` ADD CONSTRAINT `fk_ppe_pay` FOREIGN KEY (`paymentId`) REFERENCES `payments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reconciliation_items` ADD CONSTRAINT `fk_recitem_run` FOREIGN KEY (`reconciliationRunId`) REFERENCES `payment_reconciliation_runs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reconciliation_items` ADD CONSTRAINT `fk_recitem_pay` FOREIGN KEY (`paymentId`) REFERENCES `payments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reconciliation_exceptions` ADD CONSTRAINT `fk_recexc_run` FOREIGN KEY (`reconciliationRunId`) REFERENCES `payment_reconciliation_runs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `meetings` ADD CONSTRAINT `fk_meet_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `meeting_attendance` ADD CONSTRAINT `fk_matt_meet` FOREIGN KEY (`meetingId`) REFERENCES `meetings`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `meeting_attendance` ADD CONSTRAINT `fk_matt_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `meeting_minutes` ADD CONSTRAINT `fk_mmin_meet` FOREIGN KEY (`meetingId`) REFERENCES `meetings`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `meeting_resolutions` ADD CONSTRAINT `fk_mres_meet` FOREIGN KEY (`meetingId`) REFERENCES `meetings`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `meeting_action_items` ADD CONSTRAINT `fk_mact_meet` FOREIGN KEY (`meetingId`) REFERENCES `meetings`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `voting_records` ADD CONSTRAINT `fk_vote_meet` FOREIGN KEY (`meetingId`) REFERENCES `meetings`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `voting_records` ADD CONSTRAINT `fk_vote_res` FOREIGN KEY (`resolutionId`) REFERENCES `meeting_resolutions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `voting_records` ADD CONSTRAINT `fk_vote_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `scheme_eligibility_rules` ADD CONSTRAINT `fk_schrule_sch` FOREIGN KEY (`schemeId`) REFERENCES `schemes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `scheme_applications` ADD CONSTRAINT `fk_sapp_sch` FOREIGN KEY (`schemeId`) REFERENCES `schemes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `scheme_applications` ADD CONSTRAINT `fk_sapp_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `scheme_applications` ADD CONSTRAINT `fk_sapp_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `scheme_documents` ADD CONSTRAINT `fk_sdoc_app` FOREIGN KEY (`schemeApplicationId`) REFERENCES `scheme_applications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `scheme_status_history` ADD CONSTRAINT `fk_shist_app` FOREIGN KEY (`schemeApplicationId`) REFERENCES `scheme_applications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `benefit_records` ADD CONSTRAINT `fk_ben_app` FOREIGN KEY (`schemeApplicationId`) REFERENCES `scheme_applications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `benefit_records` ADD CONSTRAINT `fk_ben_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `business_profiles` ADD CONSTRAINT `fk_bus_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `products` ADD CONSTRAINT `fk_prod_bus` FOREIGN KEY (`businessProfileId`) REFERENCES `business_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `products` ADD CONSTRAINT `fk_prod_cat` FOREIGN KEY (`categoryId`) REFERENCES `product_categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory_transactions` ADD CONSTRAINT `fk_inv_prod` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `fk_ord_bus` FOREIGN KEY (`businessProfileId`) REFERENCES `business_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `fk_oi_ord` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `fk_oi_prod` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales` ADD CONSTRAINT `fk_sale_bus` FOREIGN KEY (`businessProfileId`) REFERENCES `business_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales` ADD CONSTRAINT `fk_sale_ord` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `business_expenses` ADD CONSTRAINT `fk_bexp_bus` FOREIGN KEY (`businessProfileId`) REFERENCES `business_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `training_sessions` ADD CONSTRAINT `fk_tsess_crs` FOREIGN KEY (`courseId`) REFERENCES `training_courses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `training_enrollments` ADD CONSTRAINT `fk_tenr_crs` FOREIGN KEY (`courseId`) REFERENCES `training_courses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `training_enrollments` ADD CONSTRAINT `fk_tenr_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `training_attendance` ADD CONSTRAINT `fk_tatt_sess` FOREIGN KEY (`sessionId`) REFERENCES `training_sessions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `training_assessments` ADD CONSTRAINT `fk_tass_enr` FOREIGN KEY (`enrollmentId`) REFERENCES `training_enrollments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `certificates` ADD CONSTRAINT `fk_cert_enr` FOREIGN KEY (`enrollmentId`) REFERENCES `training_enrollments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `certificates` ADD CONSTRAINT `fk_cert_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `field_officers` ADD CONSTRAINT `fk_fo_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `field_officers` ADD CONSTRAINT `fk_fo_dist` FOREIGN KEY (`districtId`) REFERENCES `districts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `field_officers` ADD CONSTRAINT `fk_fo_mandal` FOREIGN KEY (`mandalId`) REFERENCES `mandals`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `field_assignments` ADD CONSTRAINT `fk_fa_fo` FOREIGN KEY (`fieldOfficerId`) REFERENCES `field_officers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `field_assignments` ADD CONSTRAINT `fk_fa_vill` FOREIGN KEY (`villageId`) REFERENCES `villages`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `field_assignments` ADD CONSTRAINT `fk_fa_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `field_visits` ADD CONSTRAINT `fk_fv_fo` FOREIGN KEY (`fieldOfficerId`) REFERENCES `field_officers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `field_visits` ADD CONSTRAINT `fk_fv_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inspection_records` ADD CONSTRAINT `fk_insp_fo` FOREIGN KEY (`fieldOfficerId`) REFERENCES `field_officers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inspection_records` ADD CONSTRAINT `fk_insp_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `field_tasks` ADD CONSTRAINT `fk_ftask_fo` FOREIGN KEY (`fieldOfficerId`) REFERENCES `field_officers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offline_sync_events` ADD CONSTRAINT `fk_osync_fo` FOREIGN KEY (`fieldOfficerId`) REFERENCES `field_officers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sync_conflicts` ADD CONSTRAINT `fk_sconf_ev` FOREIGN KEY (`offlineSyncEventId`) REFERENCES `offline_sync_events`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `grievances` ADD CONSTRAINT `fk_grv_shg` FOREIGN KEY (`shgId`) REFERENCES `shgs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `grievances` ADD CONSTRAINT `fk_grv_mem` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `grievance_assignments` ADD CONSTRAINT `fk_gass_grv` FOREIGN KEY (`grievanceId`) REFERENCES `grievances`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `grievance_assignments` ADD CONSTRAINT `fk_gass_user` FOREIGN KEY (`assignedToUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `grievance_status_history` ADD CONSTRAINT `fk_ghist_grv` FOREIGN KEY (`grievanceId`) REFERENCES `grievances`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `fk_notif_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notification_preferences` ADD CONSTRAINT `fk_npref_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notification_delivery_logs` ADD CONSTRAINT `fk_ndel_notif` FOREIGN KEY (`notificationId`) REFERENCES `notifications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `approval_requests` ADD CONSTRAINT `fk_areq_wf` FOREIGN KEY (`workflowId`) REFERENCES `approval_workflows`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `approval_requests` ADD CONSTRAINT `fk_areq_maker` FOREIGN KEY (`makerUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `approval_actions` ADD CONSTRAINT `fk_aact_req` FOREIGN KEY (`approvalRequestId`) REFERENCES `approval_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `approval_actions` ADD CONSTRAINT `fk_aact_user` FOREIGN KEY (`checkerUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `fk_audit_user` FOREIGN KEY (`actorUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `integration_sync_jobs` ADD CONSTRAINT `fk_ijob_cfg` FOREIGN KEY (`integrationConfigId`) REFERENCES `integration_configs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `integration_sync_logs` ADD CONSTRAINT `fk_ilog_job` FOREIGN KEY (`jobId`) REFERENCES `integration_sync_jobs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
