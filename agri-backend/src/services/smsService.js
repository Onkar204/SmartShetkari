const sendSMS = async (mobile, otp) => {
  console.log(`================================`);
  console.log(`OTP for ${mobile}: ${otp}`);
  console.log(`================================`);
  return true;
};

module.exports = sendSMS;