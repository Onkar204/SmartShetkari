const supabase = require("../config/supabase");
const path = require("path");
const fs = require("fs");

// =============================================
// GET REQUIRED DOCUMENTS FOR A SCHEME
// =============================================
const getRequiredDocuments = async (req, res) => {
  try {
    const { scheme_id } = req.params;

    const { data: documents, error } = await supabase
      .from("required_documents")
      .select("*")
      .eq("scheme_id", scheme_id);

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    res.json({
      success: true,
      documents
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// =============================================
// UPLOAD DOCUMENT FOR APPLICATION
// =============================================
const uploadDocument = async (req, res) => {
  try {
    const farmerId = req.user.id;
    const { application_id, document_code, required_document_id } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }

    if (!application_id || !document_code) {
      return res.status(400).json({
        success: false,
        message: "application_id and document_code are required"
      });
    }

    // Verify application exists
    const { data: application, error: appError } = await supabase
      .from("applications")
      .select("id, farmer_id, scheme_id")
      .eq("id", application_id)
      .single();

    if (appError || !application) {
      fs.unlinkSync(req.file.path);
      return res.status(403).json({
        success: false,
        message: "Application not found or access denied"
      });
    }

    // Get required document details
    const { data: reqDoc } = await supabase
      .from("required_documents")
      .select("*")
      .eq("document_code", document_code)
      .eq("scheme_id", application.scheme_id)
      .single();

    const filePath = req.file.path.replace(/\\/g, "/");

    // Check if document already uploaded
    const { data: existingDoc } = await supabase
      .from("application_documents")
      .select("id")
      .eq("application_id", application_id)
      .eq("document_code", document_code)
      .single();

    let savedDoc;

    if (existingDoc) {
      const { data, error } = await supabase
        .from("application_documents")
        .update({
          file_path: filePath,
          document_name: reqDoc?.document_name || document_code,
          ocr_status: "PENDING",
          verification_status: "PENDING",
          uploaded_at: new Date().toISOString()
        })
        .eq("id", existingDoc.id)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ success: false, message: error.message });
      }
      savedDoc = data;
    } else {
      const { data, error } = await supabase
        .from("application_documents")
        .insert([{
          application_id,
          required_document_id: required_document_id || reqDoc?.id || null,
          document_name: reqDoc?.document_name || document_code,
          document_code,
          file_path: filePath,
          ocr_status: "PENDING",
          verification_status: "PENDING",
          uploaded_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        return res.status(500).json({ success: false, message: error.message });
      }
      savedDoc = data;
    }

    // =============================================
    // AUTO-RUN OCR AFTER UPLOAD
    // =============================================
    const { processOCR } = require("../services/ocrService");
    const ocrResult = await processOCR(filePath, document_code);

    console.log("OCR Result:", JSON.stringify(ocrResult, null, 2));

    if (ocrResult.success && ocrResult.result) {
      // Save to ocr_extracted_data table
      await supabase
        .from("ocr_extracted_data")
        .insert([{
          application_document_id: savedDoc.id,
          extracted_json: ocrResult.result.extracted_fields,
          confidence_score: ocrResult.result.confidence_score || 0
        }]);

      // Update document with extracted text and OCR status
      await supabase
        .from("application_documents")
        .update({
          extracted_text: ocrResult.result.raw_text?.substring(0, 1000),
          ocr_status: "COMPLETED"
        })
        .eq("id", savedDoc.id);

      savedDoc.ocr_status = "COMPLETED";
      savedDoc.ocr_extracted = ocrResult.result.extracted_fields;

    } else {
      // Mark OCR as failed
      await supabase
        .from("application_documents")
        .update({ ocr_status: "FAILED" })
        .eq("id", savedDoc.id);

      savedDoc.ocr_status = "FAILED";
    }

    // =============================================
    // ADD TIMELINE ENTRY
    // =============================================
    await supabase.from("application_timeline").insert([{
      application_id,
      event_type: "DOCUMENT_UPLOADED",
      title: "Document Uploaded",
      description: `${reqDoc?.document_name || document_code} uploaded. OCR: ${savedDoc.ocr_status}`,
      actor_type: "FARMER",
      actor_id: farmerId
    }]);

    res.json({
      success: true,
      message: "Document uploaded and OCR completed",
      document: savedDoc,
      ocr_result: ocrResult.success ? ocrResult.result : null,
      file: {
        originalname: req.file.originalname,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype,
        path: filePath
      }
    });

  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// =============================================
// GET UPLOADED DOCUMENTS FOR APPLICATION
// =============================================
const getApplicationDocuments = async (req, res) => {
  try {
    const { application_id } = req.params;
    const farmerId = req.user.id;

    // Verify application belongs to farmer
    const { data: application } = await supabase
      .from("applications")
      .select("id, farmer_id")
      .eq("id", application_id)
      .single();

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found"
      });
    }

    const { data: documents, error } = await supabase
      .from("application_documents")
      .select("*")
      .eq("application_id", application_id);

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    res.json({
      success: true,
      documents
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};
const uploadDocumentOCR = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }

    const document_code = req.query.document_code || "OTHER";
    const filePath = req.file.path.replace(/\\/g, "/");

    console.log("RUNNING OCR ON:", filePath, "TYPE:", document_code); // ADD

    // Run OCR
    const { processOCR } = require("../services/ocrService");
    const ocrResult = await processOCR(filePath, document_code);

    console.log("OCR RESULT:", JSON.stringify(ocrResult)); // ADD

    res.json({
      success: true,
      file_path: filePath,
      ocr_result: ocrResult.success ? ocrResult.result : null,
    });

  } catch (err) {
    console.log("OCR UPLOAD ERROR:", err.message); // ADD
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

module.exports = {
  getRequiredDocuments,
  uploadDocument,
  getApplicationDocuments,
  uploadDocumentOCR,
};