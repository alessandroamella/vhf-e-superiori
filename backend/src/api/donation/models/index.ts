import { DocumentType, getModelForClass } from "@typegoose/typegoose";
import { DonationSettingsClass } from "./DonationSettings";

const DonationSettings = getModelForClass(DonationSettingsClass);

export { DonationSettingsClass } from "./DonationSettings";
export type DonationSettingsDoc = DocumentType<DonationSettingsClass>;

/** Returns the singleton settings document, creating it with defaults if missing */
export async function getDonationSettings(): Promise<DonationSettingsDoc> {
  const existing = await DonationSettings.findOne();
  if (existing) return existing;
  return DonationSettings.create({});
}

export default DonationSettings;
