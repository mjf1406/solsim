export const BY_NC_URL = "https://creativecommons.org/licenses/by-nc/4.0/"
export const BY_SA_URL = "https://creativecommons.org/licenses/by-sa/4.0/"

export const BY_NC_ATTRIBUTION = "SolSim, CC BY-NC 4.0"
export const BY_SA_ATTRIBUTION = "Planet symbols by Kwamikagami, CC BY-SA 4.0"

export function licenseFileText(): string {
  return [
    "SolSim classroom diagrams and art",
    "",
    "Original SolSim diagrams, illustrations, and artwork:",
    "Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)",
    BY_NC_URL,
    `Attribution: ${BY_NC_ATTRIBUTION}`,
    "You may share and adapt these files for non-commercial classroom use if you give credit.",
    "",
    "Planet symbol SVGs:",
    "Kwamikagami, Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)",
    BY_SA_URL,
    `Attribution: ${BY_SA_ATTRIBUTION}`,
    "If you remix the planet symbols, share the remix under the same license.",
    "",
  ].join("\n")
}
