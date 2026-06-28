import { Injectable, Logger } from '@nestjs/common';
import { existsSync, mkdirSync, createReadStream, unlinkSync } from 'fs';
import { join } from 'path';
import { Readable } from 'stream';

export interface StoredFile {
  url: string;
  path: string;
  fileName: string;
  size: number;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly isAzure: boolean;
  private readonly uploadDir: string;

  constructor() {
    this.isAzure = !!(process.env.AZURE_STORAGE_CONNECTION_STRING);
    this.uploadDir = process.env.UPLOAD_DIR || './uploads';

    if (!this.isAzure) {
      if (!existsSync(this.uploadDir)) {
        mkdirSync(this.uploadDir, { recursive: true });
      }
      this.logger.log('Using local file storage');
    } else {
      this.logger.log('Using Azure Blob Storage');
    }
  }

  async store(
    fileName: string,
    buffer: Buffer,
    mimeType: string,
    container: string = 'uploads',
  ): Promise<StoredFile> {
    if (this.isAzure) {
      return this.storeAzure(fileName, buffer, mimeType, container);
    }
    return this.storeLocal(fileName, buffer);
  }

  async getUrl(path: string, container?: string): Promise<string> {
    if (this.isAzure) {
      return this.getAzureUrl(path, container || 'uploads');
    }
    return path; // Local files served via static assets
  }

  async delete(path: string, container?: string): Promise<void> {
    if (this.isAzure) {
      await this.deleteAzure(path, container || 'uploads');
    } else {
      this.deleteLocal(path);
    }
  }

  // --- Local Storage ---
  private async storeLocal(fileName: string, buffer: Buffer): Promise<StoredFile> {
    const fs = await import('fs/promises');
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${fileName}`;
    const filePath = join(this.uploadDir, uniqueName);
    await fs.writeFile(filePath, buffer);

    return {
      url: `/uploads/${uniqueName}`,
      path: filePath,
      fileName: uniqueName,
      size: buffer.length,
    };
  }

  private deleteLocal(relativePath: string): void {
    const fullPath = join(this.uploadDir, relativePath.replace('/uploads/', ''));
    try {
      if (existsSync(fullPath)) unlinkSync(fullPath);
    } catch (e) {
      this.logger.warn(`Failed to delete local file: ${fullPath}`);
    }
  }

  // --- Azure Blob Storage ---
  private async getBlobClient(container: string, blobName: string) {
    const { BlobServiceClient } = await import('@azure/storage-blob');
    const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    if (!connectionString) throw new Error('AZURE_STORAGE_CONNECTION_STRING not set');

    const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    const containerClient = blobServiceClient.getContainerClient(container);

    // Ensure container exists
    try {
      await containerClient.createIfNotExists({ access: 'blob' });
    } catch {
      // Container may already exist
    }

    return containerClient.getBlockBlobClient(blobName);
  }

  private async storeAzure(
    fileName: string,
    buffer: Buffer,
    mimeType: string,
    container: string,
  ): Promise<StoredFile> {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${fileName}`;
    const blobClient = await this.getBlobClient(container, uniqueName);

    await blobClient.uploadData(buffer, {
      blobHTTPHeaders: { blobContentType: mimeType },
    });

    return {
      url: blobClient.url,
      path: uniqueName,
      fileName: uniqueName,
      size: buffer.length,
    };
  }

  private async getAzureUrl(blobName: string, container: string): Promise<string> {
    const blobClient = await this.getBlobClient(container, blobName);

    // Generate SAS URL with 1-hour expiry for private access
    const { generateBlobSASQueryParameters, BlobSASPermissions, StorageSharedKeyCredential } = await import('@azure/storage-blob');

    const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING || '';
    const accountName = this.extractAccountName(connectionString);
    const accountKey = this.extractAccountKey(connectionString);

    if (accountName && accountKey) {
      const sharedKeyCredential = new StorageSharedKeyCredential(accountName, accountKey);
      const sasToken = generateBlobSASQueryParameters(
        {
          containerName: container,
          blobName,
          permissions: BlobSASPermissions.parse('r'),
          startsOn: new Date(),
          expiresOn: new Date(Date.now() + 3600 * 1000), // 1 hour
        },
        sharedKeyCredential,
      ).toString();

      return `${blobClient.url}?${sasToken}`;
    }

    return blobClient.url;
  }

  private async deleteAzure(blobName: string, container: string): Promise<void> {
    try {
      const blobClient = await this.getBlobClient(container, blobName);
      await blobClient.deleteIfExists();
    } catch (e) {
      this.logger.warn(`Failed to delete Azure blob: ${blobName}`);
    }
  }

  private extractAccountName(connectionString: string): string {
    const match = connectionString.match(/AccountName=([^;]+)/);
    return match?.[1] || '';
  }

  private extractAccountKey(connectionString: string): string {
    const match = connectionString.match(/AccountKey=([^;]+)/);
    return match?.[1] || '';
  }
}
