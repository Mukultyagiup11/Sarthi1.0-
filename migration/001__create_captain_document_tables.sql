
-- =====================================================
-- Migration: Create Captain Document Management Tables
-- Project: Sarthi
-- Date: 2026-11-28
-- =====================================================

-- 1. Required documents master table

CREATE TABLE IF NOT EXISTS sarthi_required_documents (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    document_type VARCHAR(50) NOT NULL UNIQUE,
    document_name VARCHAR(100) NOT NULL,

    is_required BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 2. Insert mandatory and optional document types

INSERT INTO sarthi_required_documents
(document_type, document_name, is_required, is_active)
VALUES
('DRIVING_LICENSE', 'Driving Licence', TRUE, TRUE),
('AADHAAR', 'Aadhaar Card', TRUE, TRUE),
('PROFILE_PHOTO', 'Profile Photo', TRUE, TRUE),
('VEHICLE_RC', 'Vehicle Registration Certificate', TRUE, TRUE),
('INSURANCE', 'Vehicle Insurance', TRUE, TRUE),
('PUC', 'Pollution Certificate', FALSE, TRUE)
ON DUPLICATE KEY UPDATE
    document_name = VALUES(document_name),
    is_required = VALUES(is_required),
    is_active = VALUES(is_active);


-- 3. Captain uploaded documents table


CREATE TABLE IF NOT EXISTS sarthi_captain_documents (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    captain_id INT NOT NULL,
    document_type VARCHAR(50) NOT NULL,

    cloudinary_public_id VARCHAR(255) NOT NULL,
    document_url TEXT NOT NULL,

    verification_status ENUM(
        'PENDING',
        'APPROVED',
        'REJECTED'
    ) NOT NULL DEFAULT 'PENDING',

    rejection_reason TEXT DEFAULT NULL,

    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    verified_at TIMESTAMP NULL DEFAULT NULL,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT unique_captain_document
        UNIQUE (captain_id, document_type),

    CONSTRAINT fk_captain_documents_user
        FOREIGN KEY (captain_id)
        REFERENCES sarthi_user_data(id),

    CONSTRAINT fk_captain_documents_type
        FOREIGN KEY (document_type)
        REFERENCES sarthi_required_documents(document_type),

    INDEX idx_captain_verification (
        captain_id,
        verification_status
    )
);


ALTER TABLE sarthi_captain_documents
ADD COLUMN resource_type VARCHAR(10) NOT NULL DEFAULT 'image',
ADD COLUMN file_format VARCHAR(20) DEFAULT NULL,
ADD COLUMN file_size_bytes BIGINT DEFAULT NULL;

ALTER TABLE  sarthi_user_data ADD COLUMN status TINYINT UNSIGNED NOT NULL DEFAULT 1,
ALGORITHM = INSTANT;