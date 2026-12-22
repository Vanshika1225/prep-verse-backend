import { httpStatusCodes } from "../../constants/statusCode.js";
import logger from "../../utils/logger.js";
import * as resumeBuilderService from "./resumeBuilder.service.js";

export const getResume = async (req, res) => {
  try {
    const resume = await resumeBuilderService.getResume(req.user.userId);

    return res.status(httpStatusCodes.OK).json({
      success: true,
      data: resume,
    });
  } catch (error) {
    logger.error("Get Resume Error:", error);
    return res.status(httpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Unable to load your resume.",
    });
  }
};

export const saveResume = async (req, res) => {
  try {
    const resume = await resumeBuilderService.saveResume(
      req.user.userId,
      req.body,
    );

    return res.status(httpStatusCodes.OK).json({
      success: true,
      message: "Resume saved successfully.",
      data: resume,
    });
  } catch (error) {
    logger.error("Save Resume Error:", error);
    const invalidData = ["ValidationError", "CastError"].includes(error?.name);
    return res
      .status(
        invalidData
          ? httpStatusCodes.BAD_REQUEST
          : httpStatusCodes.INTERNAL_SERVER_ERROR,
      )
      .json({
        success: false,
        message: invalidData
          ? "Resume data is invalid."
          : "Unable to save your resume.",
      });
  }
};
