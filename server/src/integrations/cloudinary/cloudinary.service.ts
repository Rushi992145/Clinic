import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { Readable } from 'stream';

const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);
  private configured = false;

  constructor(private readonly configService: ConfigService) {
    const cfg = this.configService.get('app.cloudinary') as {
      cloudName: string;
      apiKey: string;
      apiSecret: string;
    };
    if (cfg.cloudName && cfg.apiKey && cfg.apiSecret) {
      cloudinary.config({
        cloud_name: cfg.cloudName,
        api_key: cfg.apiKey,
        api_secret: cfg.apiSecret,
        secure: true,
      });
      this.configured = true;
    }
  }

  validateFile(file: Express.Multer.File) {
    const maxMb =
      (this.configService.get('app.cloudinary') as { maxFileSizeMb: number })
        ?.maxFileSizeMb || 10;

    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException(
        'Invalid file type. Allowed: PDF, JPG, JPEG, PNG',
      );
    }

    const ext = file.originalname.split('.').pop()?.toLowerCase();
    if (!ext || !['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      throw new BadRequestException('Invalid file extension');
    }

    if (file.size > maxMb * 1024 * 1024) {
      throw new BadRequestException(`File size exceeds ${maxMb}MB limit`);
    }
  }

  async uploadPrivate(
    file: Express.Multer.File,
    folder?: string,
  ): Promise<UploadApiResponse> {
    if (!this.configured) {
      this.logger.warn('Cloudinary not configured; using mock upload for development');
      return {
        public_id: `dev/${Date.now()}-${file.originalname}`,
        secure_url: `https://res.cloudinary.com/demo/raw/upload/dev/${file.originalname}`,
        resource_type: file.mimetype === 'application/pdf' ? 'raw' : 'image',
        bytes: file.size,
        format: file.originalname.split('.').pop(),
      } as UploadApiResponse;
    }

    this.validateFile(file);
    const cfg = this.configService.get('app.cloudinary') as { folder: string };
    const targetFolder = folder || cfg.folder;

    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: targetFolder,
          resource_type: 'auto',
          type: 'authenticated',
          access_mode: 'authenticated',
        },
        (error, result) => {
          if (error || !result) reject(error || new Error('Upload failed'));
          else resolve(result);
        },
      );
      Readable.from(file.buffer).pipe(stream);
    });
  }

  async delete(publicId: string, resourceType = 'raw'): Promise<void> {
    if (!this.configured) {
      this.logger.debug(`Mock delete: ${publicId}`);
      return;
    }
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: 'authenticated',
    });
  }

  getSignedUrl(publicId: string, resourceType = 'raw', fileName?: string): string {
    if (!this.configured) {
      return `https://res.cloudinary.com/demo/${resourceType}/upload/${publicId}`;
    }
    const format = fileName?.split('.').pop()?.toLowerCase()
      || publicId.split('.').pop()?.toLowerCase()
      || 'pdf';

    return cloudinary.utils.private_download_url(publicId, format, {
      resource_type: resourceType as 'image' | 'video' | 'raw',
      type: 'authenticated',
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      attachment: false,
    });
  }
}
