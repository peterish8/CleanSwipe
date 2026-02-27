import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';
import { decodeJpeg } from '@tensorflow/tfjs-react-native';
import * as FileSystem from 'expo-file-system';
import type { Photo } from '../../domain/models/Photo';

export interface ClassifierResult {
  photoId: string;
  probabilities: number[];
}

let modelPromise: Promise<tf.GraphModel> | null = null;

async function loadModel(): Promise<tf.GraphModel> {
  if (!modelPromise) {
    const modelAssetPath =
      FileSystem.documentDirectory + 'screenshot_classifier.tflite';
    modelPromise = tf.loadGraphModel(modelAssetPath);
  }
  return modelPromise;
}

export class TFJSImageClassifier {
  async classify(photo: Photo): Promise<ClassifierResult> {
    const model = await loadModel();
    const imageData = await FileSystem.readAsStringAsync(photo.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const buffer = Uint8Array.from(atob(imageData), (c) => c.charCodeAt(0));
    const imageTensor = decodeJpeg(buffer).resizeBilinear([224, 224]).expandDims(0);

    const logits = model.predict(imageTensor) as tf.Tensor;
    const probabilities = Array.from(
      (await logits.data()) as Float32Array,
    ) as number[];

    tf.dispose([imageTensor, logits]);

    return {
      photoId: photo.id,
      probabilities,
    };
  }
}

