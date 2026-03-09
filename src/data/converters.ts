export type ConverterCategory = 'documents' | 'images' | 'videos' | 'audio' | 'data' | 'archives';

export interface Converter {
  from: string;
  to: string;
  slug: string;
  category: ConverterCategory;
  description: string;
  title: string;
  metaDescription: string;
}

export const categoryLabels: Record<ConverterCategory, string> = {
  documents: 'Documents',
  images: 'Images',
  videos: 'Videos',
  audio: 'Audio',
  data: 'Data & Spreadsheets',
  archives: 'Archives',
};

export const categoryColors: Record<ConverterCategory, string> = {
  documents: 'bg-converter-doc/10 text-converter-doc border-converter-doc/20',
  images: 'bg-converter-image/10 text-converter-image border-converter-image/20',
  videos: 'bg-converter-video/10 text-converter-video border-converter-video/20',
  audio: 'bg-converter-audio/10 text-converter-audio border-converter-audio/20',
  data: 'bg-converter-data/10 text-converter-data border-converter-data/20',
  archives: 'bg-converter-archive/10 text-converter-archive border-converter-archive/20',
};

export const categoryIconColors: Record<ConverterCategory, string> = {
  documents: 'text-converter-doc',
  images: 'text-converter-image',
  videos: 'text-converter-video',
  audio: 'text-converter-audio',
  data: 'text-converter-data',
  archives: 'text-converter-archive',
};

const doc = (from: string, to: string): Converter => ({
  from: from.toUpperCase(),
  to: to.toUpperCase(),
  slug: `${from.toLowerCase()}-to-${to.toLowerCase()}`,
  category: 'documents',
  title: `Convert ${from.toUpperCase()} to ${to.toUpperCase()} Online Free`,
  description: `Convert your ${from.toUpperCase()} files to ${to.toUpperCase()} format quickly and easily.`,
  metaDescription: `Free online ${from.toUpperCase()} to ${to.toUpperCase()} converter. Fast, secure, and no registration required.`,
});

const img = (from: string, to: string): Converter => ({
  from: from.toUpperCase(),
  to: to.toUpperCase(),
  slug: `${from.toLowerCase()}-to-${to.toLowerCase()}`,
  category: 'images',
  title: `Convert ${from.toUpperCase()} to ${to.toUpperCase()} Online Free`,
  description: `Convert your ${from.toUpperCase()} images to ${to.toUpperCase()} format instantly.`,
  metaDescription: `Free online ${from.toUpperCase()} to ${to.toUpperCase()} image converter. High quality, fast, and secure.`,
});

const vid = (from: string, to: string): Converter => ({
  from: from.toUpperCase(),
  to: to.toUpperCase(),
  slug: `${from.toLowerCase()}-to-${to.toLowerCase()}`,
  category: 'videos',
  title: `Convert ${from.toUpperCase()} to ${to.toUpperCase()} Online Free`,
  description: `Convert your ${from.toUpperCase()} videos to ${to.toUpperCase()} format online.`,
  metaDescription: `Free online ${from.toUpperCase()} to ${to.toUpperCase()} video converter. No software needed.`,
});

const aud = (from: string, to: string): Converter => ({
  from: from.toUpperCase(),
  to: to.toUpperCase(),
  slug: `${from.toLowerCase()}-to-${to.toLowerCase()}`,
  category: 'audio',
  title: `Convert ${from.toUpperCase()} to ${to.toUpperCase()} Online Free`,
  description: `Convert your ${from.toUpperCase()} audio files to ${to.toUpperCase()} format.`,
  metaDescription: `Free online ${from.toUpperCase()} to ${to.toUpperCase()} audio converter. Fast and easy.`,
});

const dat = (from: string, to: string): Converter => ({
  from: from.toUpperCase(),
  to: to.toUpperCase(),
  slug: `${from.toLowerCase()}-to-${to.toLowerCase()}`,
  category: 'data',
  title: `Convert ${from.toUpperCase()} to ${to.toUpperCase()} Online Free`,
  description: `Convert your ${from.toUpperCase()} data to ${to.toUpperCase()} format.`,
  metaDescription: `Free online ${from.toUpperCase()} to ${to.toUpperCase()} data converter.`,
});

const arc = (from: string, to: string): Converter => ({
  from: from.toUpperCase(),
  to: to.toUpperCase(),
  slug: `${from.toLowerCase()}-to-${to.toLowerCase()}`,
  category: 'archives',
  title: `Convert ${from.toUpperCase()} to ${to.toUpperCase()} Online Free`,
  description: `Convert your ${from.toUpperCase()} archives to ${to.toUpperCase()} format.`,
  metaDescription: `Free online ${from.toUpperCase()} to ${to.toUpperCase()} archive converter.`,
});

export const converters: Converter[] = [
  // Documents
  doc('pdf', 'doc'), doc('pdf', 'docx'), doc('doc', 'pdf'), doc('docx', 'pdf'),
  doc('pdf', 'xls'), doc('pdf', 'xlsx'), doc('pdf', 'ppt'), doc('pdf', 'pptx'),
  doc('docx', 'txt'), doc('txt', 'pdf'), doc('odt', 'docx'), doc('rtf', 'docx'),
  // Ebooks
  doc('epub', 'pdf'), doc('epub', 'mobi'), doc('epub', 'docx'),
  doc('mobi', 'epub'), doc('mobi', 'pdf'), doc('pdf', 'epub'),
  // Images
  img('jpg', 'png'), img('jpeg', 'png'), img('png', 'jpg'), img('heic', 'jpg'),
  img('webp', 'jpg'), img('webp', 'png'), img('svg', 'png'), img('png', 'svg'),
  img('bmp', 'jpg'), img('tiff', 'jpg'),
  // Videos
  vid('mp4', 'avi'), vid('avi', 'mp4'), vid('mkv', 'mp4'), vid('mov', 'mp4'),
  vid('webm', 'mp4'), vid('mp4', 'gif'),
  // Audio
  aud('mp3', 'wav'), aud('wav', 'mp3'), aud('m4a', 'mp3'), aud('flac', 'mp3'),
  aud('aac', 'mp3'), aud('wav', 'aac'),
  // Data
  dat('csv', 'xlsx'), dat('xlsx', 'csv'), dat('json', 'csv'), dat('xml', 'json'), dat('sql', 'csv'),
  // Archives
  arc('rar', 'zip'), arc('zip', '7z'), arc('7z', 'zip'), arc('tar', 'zip'),
];

export const getConverterBySlug = (slug: string): Converter | undefined =>
  converters.find(c => c.slug === slug);

export const getConvertersByCategory = (category: ConverterCategory): Converter[] =>
  converters.filter(c => c.category === category);

export const popularConverters = [
  'pdf-to-docx', 'jpg-to-png', 'mp4-to-gif', 'png-to-jpg',
  'mp3-to-wav', 'csv-to-xlsx', 'heic-to-jpg', 'docx-to-pdf',
];
