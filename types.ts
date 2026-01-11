export enum FileType {
  FOLDER = 'folder',
  IMAGE = 'image',
  DOCUMENT = 'document',
  PDF = 'pdf',
  VIDEO = 'video',
  UNKNOWN = 'unknown'
}

export interface DriveItem {
  id: string;
  name: string;
  type: FileType;
  parentId: string | null;
  size?: string;
  updatedAt: string;
  url?: string; // For real files
  thumbnail?: string;
}

export interface Breadcrumb {
  id: string | null;
  name: string;
}