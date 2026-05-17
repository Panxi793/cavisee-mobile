import type { SeverityBucket } from "../inference/icdas-mapping";

/** Human-readable lesion info for result modals — aligned with Chapter 2 ICDAS synopsis in manuscript. */

export interface IcdasClassInfo {
  yoloClass: number;
  icdasCode: number;
  shortLabel: string;
  severityBucket: SeverityBucket;
  /** Chip / accent color (semantic). */
  colorHex: string;
  detailTitle: string;
  /** Short paragraphs for modal (no HTML — React Native `Text`). */
  detailLines: string[];
}

export const ICDAS_CLASS_INDEX: Record<number, IcdasClassInfo> = {
  0: {
    yoloClass: 0,
    icdasCode: 1,
    shortLabel: "ICDAS 1",
    severityBucket: "mild",
    colorHex: "#2e8540",
    detailTitle: "ICDAS 1 — Mild (early change)",
    detailLines: [
      "Mild enamel caries appearance. First visual change in enamel seen mainly when dried (opacity or discoloration more obvious after drying) — early noncavitated white or chalky change.",
      "Early codes are subtle on smartphone photos; disagreement between professionals is common.",
    ],
  },
  1: {
    yoloClass: 1,
    icdasCode: 2,
    shortLabel: "ICDAS 2",
    severityBucket: "mild",
    colorHex: "#4a934a",
    detailTitle: "ICDAS 2 — Mild (distinct enamel)",
    detailLines: [
      "Mild lesion that is more definite even without drying — distinct enamel opacity or discoloration visible wet or dry, not yet distinct micro-cavity.",
      "The app groups ICDAS 1–2 as “mild” in triage-style summaries.",
    ],
  },
  2: {
    yoloClass: 2,
    icdasCode: 3,
    shortLabel: "ICDAS 3",
    severityBucket: "moderate",
    colorHex: "#c98c06",
    detailTitle: "ICDAS 3 — Moderate (localized breakdown)",
    detailLines: [
      "Localized enamel breakdown with visible enamel loss due to cavitation — not yet the dark shadow suggesting dentin involvement.",
      "The app groups ICDAS 3–4 as “moderate”. Seek professional judgment for treatment planning.",
    ],
  },
  3: {
    yoloClass: 3,
    icdasCode: 4,
    shortLabel: "ICDAS 4",
    severityBucket: "moderate",
    colorHex: "#d97706",
    detailTitle: "ICDAS 4 — Moderate (underlying dentin)",
    detailLines: [
      "Underlying dentin involvement suggested by a dark shadow or discoloration from dentin seen through intact surface enamel.",
      "Discuss findings with a dentist in a timely way.",
    ],
  },
  4: {
    yoloClass: 4,
    icdasCode: 5,
    shortLabel: "ICDAS 5",
    severityBucket: "severe",
    colorHex: "#ba2d0b",
    detailTitle: "ICDAS 5 — Severe (distinct cavity)",
    detailLines: [
      "Clear cavitation with obvious enamel breakdown and visible dentin.",
      "Requires professional assessment; restorative care is often indicated.",
    ],
  },
  5: {
    yoloClass: 5,
    icdasCode: 6,
    shortLabel: "ICDAS 6",
    severityBucket: "severe",
    colorHex: "#8b1a03",
    detailTitle: "ICDAS 6 — Severe (extensive)",
    detailLines: [
      "Extensive cavitation with large and/or deep structural loss and substantial dentin exposure (within the study’s smooth-surface labeling protocol).",
      "Seek dental care promptly.",
    ],
  },
};
