const axios = require("axios");

const OCR_SERVICE_URL = process.env.OCR_SERVICE_URL || "http://localhost:5001";

const processOCR = async (filePath, documentCode) => {
  try {
    console.log(`Running OCR on: ${filePath} | Type: ${documentCode}`);

    const response = await axios.post(
      `${OCR_SERVICE_URL}/ocr/extract`,
      {
        file_path: filePath,
        document_code: documentCode
      },
      { timeout: 120000 } // Increase to 120 seconds
    );

    if (response.data.success) {
      return {
        success: true,
        result: response.data.result
      };
    }

    return { success: false, result: null };

  } catch (err) {
    console.error("OCR Service error:", err.message);
    return {
      success: false,
      result: null,
      error: err.message
    };
  }
};

module.exports = { processOCR };