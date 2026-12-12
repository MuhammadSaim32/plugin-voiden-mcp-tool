import type { ToolBlockConfig } from "./toolBlocks";

const UNSET_SECTION = "__unset__";

function isValidSectionLabel(value: unknown): boolean {
  return typeof value === "string"
    && value !== UNSET_SECTION
    && (value === "" || value.trim().length > 0);
}

export function calculateAgentReadinessScore(tool: ToolBlockConfig | null): number {
  if (!tool) return 0;

  let score = 0;

  if (typeof tool?.name === "string" && tool.name.trim().length >= 8) {
    score += 10;
  }

  if (typeof tool?.title === "string" && tool.title.trim().length >= 8) {
    score += 10;
  }

  if (typeof tool?.description === "string" && tool.description.trim().length >= 30) {
    score += 10;
  }

  const hasRequestSection = typeof tool?.requestSectionLabel === "string";
  const hasRequestFile = typeof tool?.requestFilePath === "string" && tool.requestFilePath.trim().length > 0;

  if (hasRequestSection || hasRequestFile) {
    score += 20;
  }

  const annotationEntries = tool?.annotations ? Object.entries(tool.annotations) : [];
  const hasMoreThanZeroAnnotation = annotationEntries.length > 0;
  const hasSelectedAnnotation = annotationEntries.some(([, value]) => value === true);

  if (hasMoreThanZeroAnnotation && hasSelectedAnnotation) {
    score += 10;
  }

  const params = tool?.params;

  if (!params || params.length === 0) {
    score += 20;
  } else {
    const qualityScores = params.map((param) => {
      let quality = 0;

      if (param.name.trim().length > 0) quality += 25;
      if (param.binds.trim().length > 0) quality += 30;
      if ((param.description || "").trim().length >= 15) quality += 25;
      if ((param.testValue || "").trim().length > 0) quality += 20;

      return quality;
    });

    const averageQuality = qualityScores.reduce((sum, value) => sum + value, 0) / params.length;
    score += Math.floor((averageQuality / 100) * 20);
  }

  const verifies = tool?.verifies;

  if (verifies && verifies.length > 0) {
    const qualityScores = verifies.map((entry) => {
      let quality = 0;

      const hasFilePath = typeof entry.filePath === "string" && entry.filePath.trim().length > 0;
      const hasSectionLabel = isValidSectionLabel(entry.sectionLabel);

      if (hasFilePath || hasSectionLabel) quality += 100;

      return quality;
    });

    const averageQuality = qualityScores.reduce((sum, value) => sum + value, 0) / verifies.length;
    score += Math.floor((averageQuality / 100) * 20);
  }

  return score;
}

export function getReadinessSuggestion(tool: ToolBlockConfig | null): string | null {
    if (!tool) return null;

  if (typeof tool?.name !== "string" || tool.name.trim().length < 8) {
    return "Name should have at least 8 characters.";
  }

  if (typeof tool.title !== "string" || tool.title.trim().length < 8) {
    return "Title should have at least 8 characters.";
  }

  if (typeof tool.description !== "string" || tool.description.trim().length < 30) {
    return "Description should have at least 30 characters.";
  }

  const hasRequestSection = typeof tool?.requestSectionLabel === "string";
  const hasRequestFile = typeof tool.requestFilePath === "string" && tool.requestFilePath.trim().length > 0;
  if (!hasRequestSection && !hasRequestFile) {
    return "Select a request file or section for this tool.";
  }

  const annotationEntries = tool.annotations ? Object.entries(tool.annotations) : [];
  const hasMoreThanZeroAnnotation = annotationEntries.length > 0;
  const hasSelectedAnnotation = annotationEntries.some(([, value]) => value === true);
  if (!hasMoreThanZeroAnnotation || !hasSelectedAnnotation) {
    return "Select at least one tool annotation.";
  }

  const params = tool.params;
  if (params && params.length > 0) {
    for (const param of params) {
      if (param.name.trim().length < 1) return "Add a parameter name.";
      if (param.binds.trim().length < 1) return "Add a binding for this parameter.";
      if ((param.description || "").trim().length < 15) return "Add a useful description for this parameter.";
      if (!(param.testValue || "").trim()) return "Add a test value for this parameter.";
    }
  }

  const verifies = tool.verifies;
  if (!verifies || verifies.length === 0) {
    return "Add at least one verification request.";
  }

  for (const entry of verifies) {
    if (!(typeof entry.filePath === "string" && entry.filePath.trim()) && !isValidSectionLabel(entry.sectionLabel)) {
      return "Select a verification file or section.";
    }
  }

  return null;
}
