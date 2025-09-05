import { v2 as cloudinary } from 'cloudinary';
import { v4 as uuidv4 } from 'uuid';

export class StorageService {
  constructor() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }

  async uploadAudio(
    audioBuffer: Buffer,
    userId: string,
    projectId: string
  ): Promise<{ url: string; publicId: string }> {
    try {
      const publicId = `audio/${userId}/${projectId}/${uuidv4()}`;
      
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: 'video', // Cloudinary uses 'video' for audio files
            public_id: publicId,
            format: 'mp3',
            folder: 'podmint-audio',
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        ).end(audioBuffer);
      });

      const uploadResult = result as any;
      return {
        url: uploadResult.secure_url,
        publicId: uploadResult.public_id,
      };
    } catch (error) {
      console.error('Storage upload error:', error);
      throw new Error('Failed to upload audio file');
    }
  }

  async deleteAudio(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'video' });
    } catch (error) {
      console.error('Storage delete error:', error);
      // Don't throw - deletion failure shouldn't break the flow
    }
  }
}