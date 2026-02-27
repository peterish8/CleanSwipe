import TextRecognition from '@react-native-ml-kit/text-recognition';

export interface OCRBlock {
  text: string;
}

export interface OCRResult {
  text: string;
  blocks: OCRBlock[];
}

export class MLKitOCREngine {
  async recognizeTextFromUri(uri: string): Promise<OCRResult> {
    const result = await TextRecognition.recognize(uri);
    const fullText = result.text ?? '';
    const blocks =
      result.blocks?.map((b) => ({ text: b.text ?? '' })) ?? [];

    return {
      text: fullText,
      blocks,
    };
  }
}

