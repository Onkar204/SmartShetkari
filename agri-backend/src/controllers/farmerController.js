const supabase =
require("../config/supabase");


const setupFarmerProfile = async (req, res) => {
  try {
    const farmerId = req.user.id;
    const {
      full_name,
      aadhaar_number,
      category,
      gender,
      land_area,
      survey_number,
      gut_number,
      water_source,
    } = req.body;

    // Get farmer with profile
    const { data: farmer } = await supabase
      .from("farmers")
      .select("*, profiles(*)")
      .eq("id", farmerId)
      .single();

    // Update profile name
    await supabase
      .from("profiles")
      .update({ full_name })
      .eq("id", farmer.profile_id);

    // Update farmer details
    await supabase
      .from("farmers")
      .update({
        aadhaar_number,
        category,
        gender,
      })
      .eq("id", farmerId);

    // Check if land details exist
    const { data: existingLand } = await supabase
      .from("land_details")
      .select("id")
      .eq("farmer_id", farmerId)
      .single();

    if (existingLand) {
      // Update existing land details
      await supabase
        .from("land_details")
        .update({
          land_area,
          survey_number,
          gut_number,
          water_source,
        })
        .eq("farmer_id", farmerId);
    } else {
      // Insert new land details
      await supabase
        .from("land_details")
        .insert([{
          farmer_id: farmerId,
          land_area,
          survey_number,
          gut_number,
          water_source,
          district_id: farmer.district_id,
          taluka_id: farmer.taluka_id,
        }]);
    }

    // Return updated farmer
    const { data: updatedFarmer } = await supabase
      .from("farmers")
      .select("*, profiles(*), land_details(*)")
      .eq("id", farmerId)
      .single();

    res.json({
      success: true,
      message: "Profile setup complete",
      farmer: updatedFarmer,
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};




const getFarmerProfile =
async (req, res) => {

  try {

    const farmerId = req.user.id;

    const { data, error } =
    await supabase
      .from("farmers")
      .select(`
        *,
        profiles(*)
      `)
      .eq("id", farmerId)
      .single();

    if (error) {

      return res.status(404).json({
        success: false,
        message: "Farmer not found"
      });

    }

    res.json({
      success: true,
      farmer: data
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      message: err.message
    });

  }

};

module.exports = {
   setupFarmerProfile,
  getFarmerProfile,
};