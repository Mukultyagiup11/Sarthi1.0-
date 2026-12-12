export const getRequiredDocumentQuery = `
    SELECT
        document_type,
        document_name,
        is_required
    FROM sarthi_required_documents
    WHERE document_type = ?
    AND is_active = TRUE
`;

export const getExistingCaptainDocumentQuery = `
    SELECT
        id,
        cloudinary_public_id,
        resource_type,
        verification_status
    FROM sarthi_captain_documents
    WHERE captain_id = ?
    AND document_type = ?
`;

export const uploadCaptainDocumentQuery = `
    INSERT INTO sarthi_captain_documents
    (
        captain_id,
        document_type,
        cloudinary_public_id,
        document_url,
        resource_type,
        file_format,
        file_size_bytes,
        verification_status,
        rejection_reason,
        verified_at,
        uploaded_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', NULL, NULL, NOW())

    ON DUPLICATE KEY UPDATE
        cloudinary_public_id = VALUES(cloudinary_public_id),
        document_url = VALUES(document_url),
        resource_type = VALUES(resource_type),
        file_format = VALUES(file_format),
        file_size_bytes = VALUES(file_size_bytes),
        verification_status = 'PENDING',
        rejection_reason = NULL,
        verified_at = NULL,
        uploaded_at = NOW()
`;

export const getCaptainDocumentStatusQuery = `
    SELECT
        rd.document_type,
        rd.document_name,
        rd.is_required,
        cd.verification_status,
        cd.rejection_reason,
        cd.uploaded_at,
        cd.verified_at
    FROM sarthi_required_documents rd

    LEFT JOIN sarthi_captain_documents cd
        ON rd.document_type = cd.document_type
        AND cd.captain_id = ?

    WHERE rd.is_active = TRUE
    ORDER BY rd.id
`;

export const updateCaptainDocumentStatusQuery = `
    UPDATE sarthi_captain_documents
    SET
        verification_status = ?,
        rejection_reason = ?,
        verified_at = NOW()
    WHERE captain_id = ?
    AND document_type = ?
`;

export const getCaptainDocumentForAdminQuery = `
    SELECT
        id,
        cloudinary_public_id,
        resource_type,
        file_format,
        verification_status
    FROM sarthi_captain_documents
    WHERE captain_id = ?
    AND document_type = ?
`;

export const getAllCaptainDocumentsQuery = `
    SELECT
        rd.document_type,
        rd.document_name,
        rd.is_required,
        cd.verification_status,
        cd.rejection_reason,
        cd.uploaded_at,
        cd.verified_at
    FROM sarthi_required_documents rd

    LEFT JOIN sarthi_captain_documents cd
        ON rd.document_type = cd.document_type
        AND cd.captain_id = ?

    WHERE rd.is_active = TRUE
    ORDER BY rd.id
`;

export const checkCaptainAccountQuery = `
    SELECT id
    FROM sarthi_user_data
    WHERE id = ?
    AND account_type = 2
    AND status = 1
`;
