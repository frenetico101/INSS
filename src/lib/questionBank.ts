export interface QuestionLike {
  id: number;
  category: string;
  text: string;
  source: string;
  answer: string | boolean;
  explanation?: string;
  type?: string;
  options?: string[];
  [key: string]: unknown;
}

export interface QuestionBankCoverageItem {
  category: string;
  count: number;
}

export interface QuestionBankReport {
  totalRaw: number;
  totalPublished: number;
  removedDuplicateQuestions: number;
  removedForbiddenTypeQuestions: number;
  removedForbiddenCategoryQuestions: number;
  removedNotAllowedCategoryQuestions: number;
  reassignedIds: number;
  duplicateIdCountBeforeFix: number;
  duplicateTextCountBeforeFix: number;
  allVariantsHaveBoard: boolean;
  partialCoverageCategories: QuestionBankCoverageItem[];
  multipleChoiceCount: number;
  certoErradoCount: number;
  invalidMultipleChoiceCount: number;
  forbiddenTypeCount: number;
  forbiddenCategoryCount: number;
  allowedCategoryViolationCount: number;
}

export interface SanitizeQuestionBankOptions {
  allowedTypes?: string[];
  allowedCategories?: string[];
  forbiddenCategories?: string[];
  minimumQuestionsByCategory?: number;
}

const DEFAULT_MINIMUM_QUESTIONS_BY_CATEGORY = 5;

const normalizeText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const normalizeOption = (value: string) => normalizeText(value.replace(/^[A-E]\)\s*/, ''));

const buildQuestionFingerprint = (question: QuestionLike) =>
  [question.category, normalizeText(question.text), String(question.answer), normalizeText(question.explanation ?? '')].join('||');

const isMultipleChoiceQuestionValid = (question: QuestionLike) => {
  if (question.type !== 'MULTIPLA_ESCOLHA') return true;

  const options = Array.isArray(question.options)
    ? question.options.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];

  if (options.length !== 5) return false;

  const exactNormalizedOptions = options.map((option) => option.toLowerCase().replace(/\s+/g, ' ').trim());
  if (new Set(exactNormalizedOptions).size !== exactNormalizedOptions.length) return false;

  const normalizedOptions = options.map((option) => normalizeText(option));

  if (typeof question.answer !== 'string' || question.answer.trim().length === 0) return false;

  if (/^X\b/i.test(question.answer.trim())) return true;

  const normalizedAnswer = normalizeText(question.answer);
  const normalizedAnswerWithoutPrefix = normalizeOption(question.answer);

  return normalizedOptions.includes(normalizedAnswer) || options.some((option) => normalizeOption(option) === normalizedAnswerWithoutPrefix);
};

export const sanitizeQuestionBank = <T extends QuestionLike>(questions: T[], options: SanitizeQuestionBankOptions = {}) => {
  const allowedTypes = options.allowedTypes ? new Set(options.allowedTypes) : null;
  const allowedCategories = options.allowedCategories ? new Set(options.allowedCategories) : null;
  const forbiddenCategories = new Set(options.forbiddenCategories ?? []);
  const minimumQuestionsByCategory = options.minimumQuestionsByCategory ?? DEFAULT_MINIMUM_QUESTIONS_BY_CATEGORY;
  const idCounts = new Map<number, number>();
  const fingerprintCounts = new Map<string, number>();

  questions.forEach((question) => {
    idCounts.set(question.id, (idCounts.get(question.id) ?? 0) + 1);
    const fingerprint = buildQuestionFingerprint(question);
    fingerprintCounts.set(fingerprint, (fingerprintCounts.get(fingerprint) ?? 0) + 1);
  });

  const seenFingerprints = new Set<string>();
  const usedIds = new Set<number>();
  let nextId = Math.max(0, ...questions.map((question) => question.id)) + 1;
  let removedDuplicateQuestions = 0;
  let removedForbiddenTypeQuestions = 0;
  let removedForbiddenCategoryQuestions = 0;
  let removedNotAllowedCategoryQuestions = 0;
  let reassignedIds = 0;

  const sanitized = questions.reduce<T[]>((acc, question) => {
    if (allowedTypes && !allowedTypes.has(String(question.type))) {
      removedForbiddenTypeQuestions += 1;
      return acc;
    }

    if (forbiddenCategories.has(question.category)) {
      removedForbiddenCategoryQuestions += 1;
      return acc;
    }

    if (allowedCategories && !allowedCategories.has(question.category)) {
      removedNotAllowedCategoryQuestions += 1;
      return acc;
    }

    const fingerprint = buildQuestionFingerprint(question);
    if (seenFingerprints.has(fingerprint)) {
      removedDuplicateQuestions += 1;
      return acc;
    }

    seenFingerprints.add(fingerprint);

    let questionId = question.id;
    if (usedIds.has(questionId)) {
      while (usedIds.has(nextId)) {
        nextId += 1;
      }
      questionId = nextId;
      usedIds.add(questionId);
      nextId += 1;
      reassignedIds += 1;
    } else {
      usedIds.add(questionId);
    }

    acc.push({
      ...question,
      id: questionId,
    });

    return acc;
  }, []);

  const countsByCategory = sanitized.reduce<Record<string, number>>((acc, question) => {
    acc[question.category] = (acc[question.category] ?? 0) + 1;
    return acc;
  }, {});

  const partialCoverageCategories = Object.entries(countsByCategory)
    .filter(([, count]) => count < minimumQuestionsByCategory)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => a.count - b.count || a.category.localeCompare(b.category));

  const multipleChoiceCount = sanitized.filter((question) => question.type === 'MULTIPLA_ESCOLHA').length;
  const certoErradoCount = sanitized.filter((question) => question.type === 'CERTO_ERRADO').length;
  const invalidMultipleChoiceCount = sanitized.filter((question) => !isMultipleChoiceQuestionValid(question)).length;
  const forbiddenTypeCount = allowedTypes ? sanitized.filter((question) => !allowedTypes.has(String(question.type))).length : 0;
  const forbiddenCategoryCount = sanitized.filter((question) => forbiddenCategories.has(question.category)).length;
  const allowedCategoryViolationCount = allowedCategories ? sanitized.filter((question) => !allowedCategories.has(question.category)).length : 0;

  const report: QuestionBankReport = {
    totalRaw: questions.length,
    totalPublished: sanitized.length,
    removedDuplicateQuestions,
    removedForbiddenTypeQuestions,
    removedForbiddenCategoryQuestions,
    removedNotAllowedCategoryQuestions,
    reassignedIds,
    duplicateIdCountBeforeFix: Array.from(idCounts.values()).filter((count) => count > 1).length,
    duplicateTextCountBeforeFix: Array.from(fingerprintCounts.values()).filter((count) => count > 1).length,
    allVariantsHaveBoard: sanitized.every((question) => ['CEBRASPE','FCC','FGV'].includes(String(question.banca))),
    partialCoverageCategories,
    multipleChoiceCount,
    certoErradoCount,
    invalidMultipleChoiceCount,
    forbiddenTypeCount,
    forbiddenCategoryCount,
    allowedCategoryViolationCount,
  };

  return {
    questions: sanitized,
    report,
  };
};

export const formatQuestionBankReport = (report: QuestionBankReport) => {
  const coverage = report.partialCoverageCategories.length
    ? report.partialCoverageCategories.map((item) => `${item.category}: ${item.count}`).join(', ')
    : 'nenhuma';

  return [
    `Questões brutas: ${report.totalRaw}`,
    `Questões publicadas: ${report.totalPublished}`,
    `Duplicatas removidas: ${report.removedDuplicateQuestions}`,
    `Questões removidas por tipo proibido: ${report.removedForbiddenTypeQuestions}`,
    `Questões removidas por categoria bloqueada: ${report.removedForbiddenCategoryQuestions}`,
    `Questões removidas por categoria não prevista no INSS: ${report.removedNotAllowedCategoryQuestions}`,
    `IDs reatribuídos: ${report.reassignedIds}`,
    `IDs duplicados antes do ajuste: ${report.duplicateIdCountBeforeFix}`,
    `Textos duplicados antes do ajuste: ${report.duplicateTextCountBeforeFix}`,
    `Todas as questões identificam uma banca: ${report.allVariantsHaveBoard ? 'sim' : 'não'}`,
    `Certo/Errado publicados: ${report.certoErradoCount}`,
    `Múltipla escolha: ${report.multipleChoiceCount}`,
    `Questões objetivas inválidas: ${report.invalidMultipleChoiceCount}`,
    `Tipos proibidos publicados: ${report.forbiddenTypeCount}`,
    `Categorias bloqueadas publicadas: ${report.forbiddenCategoryCount}`,
    `Categorias não previstas publicadas: ${report.allowedCategoryViolationCount}`,
    `Cobertura parcial (<mínimo por matéria): ${coverage}`,
  ].join('\n');
};
