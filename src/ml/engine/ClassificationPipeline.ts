import type { Photo } from '../../domain/models/Photo';
import type { PhotoCategory } from '../../domain/models/PhotoCategory';
import type {
  ClassificationResult,
  IClassificationEngine,
} from '../../domain/services/IClassificationEngine';
import { MLKitOCREngine } from '../ocr/MLKitOCREngine';
import { CategoryRuleEngine } from './CategoryRuleEngine';
import { TFJSImageClassifier } from '../classifier/TFJSImageClassifier';
import { UserCategoryMatcher } from './UserCategoryMatcher';
import { CategoryRepositoryImpl } from '../../data/repositories/CategoryRepositoryImpl';
import { PhotoRepositoryImpl } from '../../data/repositories/PhotoRepositoryImpl';
import { PhotoCategoryRepositoryImpl } from '../../data/repositories/PhotoCategoryRepositoryImpl';

export class ClassificationEngineImpl implements IClassificationEngine {
  private readonly ocr = new MLKitOCREngine();
  private readonly ruleEngine = new CategoryRuleEngine();
  private readonly classifier = new TFJSImageClassifier();
  private readonly categoryRepo = new CategoryRepositoryImpl();
  private readonly photoRepo = new PhotoRepositoryImpl();
  private readonly photoCategoryRepo = new PhotoCategoryRepositoryImpl();

  private isRunning = false;

  async classify(photo: Photo): Promise<ClassificationResult> {
    const ocrResult = await this.ocr.recognizeTextFromUri(photo.uri);

    const ruleResult = this.ruleEngine.applyRules(ocrResult, photo.fileName);
    let finalCategoryId = ruleResult.categoryId ?? 'other';
    let confidence = ruleResult.confidence;
    const sources: Array<'rule' | 'ml' | 'user'> = [];

    if (ruleResult.categoryId) {
      sources.push('rule');
    }

    if (confidence < 0.7) {
      const classifierResult = await this.classifier.classify(photo);
      const [bestProb, bestIdx] = classifierResult.probabilities.reduce<
        [number, number]
      >(
        (acc, val, idx) => (val > acc[0] ? [val, idx] : acc),
        [0, 0],
      );

      const categories = await this.categoryRepo.getBuiltIns();
      if (categories[bestIdx]) {
        finalCategoryId = categories[bestIdx].id;
        confidence = bestProb;
        sources.push('ml');
      }
    }

    const examplesByCategory = await this.buildUserExamples();
    if (examplesByCategory.length > 0) {
      const matcher = new UserCategoryMatcher(examplesByCategory);
      const matches = matcher.match(ocrResult);
      if (matches[0] && matches[0].confidence > confidence) {
        finalCategoryId = matches[0].categoryId;
        confidence = matches[0].confidence;
        sources.push('user');
      }
    }

    await this.photoRepo.upsertMany([{ ...photo, isNew: false }]);

    const photoCategories: PhotoCategory[] = [
      {
        photoId: photo.id,
        categoryId: finalCategoryId,
        confidence,
        isPrimary: true,
        source: sources[0] ?? 'rule',
      },
    ];

    await this.photoCategoryRepo.upsertForPhoto(photo.id, photoCategories);

    return {
      photoId: photo.id,
      categoryId: finalCategoryId,
      confidence,
      sources,
    };
  }

  async classifyMany(photos: Photo[]): Promise<ClassificationResult[]> {
    if (this.isRunning) {
      return [];
    }
    this.isRunning = true;
    try {
      const results: ClassificationResult[] = [];
      for (const photo of photos) {
        const result = await this.classify(photo);
        results.push(result);
      }
      return results;
    } finally {
      this.isRunning = false;
    }
  }

  private async buildUserExamples() {
    const categories = await this.categoryRepo.getUserDefined();
    const examplesByCategory: {
      categoryId: string;
      keywords: string[];
    }[] = [];

    for (const category of categories) {
      const examplePhotoIds = await this.categoryRepo.getExamples(category.id);
      const keywords: string[] = [];
      for (const photoId of examplePhotoIds) {
        const photo = await this.photoRepo.getById(photoId);
        if (!photo) continue;
        const ocr = await this.ocr.recognizeTextFromUri(photo.uri);
        keywords.push(
          ...ocr.text
            .split(/\s+/)
            .filter((w) => w.length > 3)
            .slice(0, 20),
        );
      }
      if (keywords.length > 0) {
        examplesByCategory.push({
          categoryId: category.id,
          keywords,
        });
      }
    }

    return examplesByCategory;
  }
}

