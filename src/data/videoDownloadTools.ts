export interface VideoDownloadTool {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  metaDescription: string;
  platform: 'youtube' | 'instagram' | 'tiktok' | 'youtube-shorts';
  type: 'audio' | 'video';
  urlPattern: RegExp;
  urlPlaceholder: string;
  urlExamples: string[];
  maxDurationMinutes: number;
  qualityOptions?: { value: string; label: string }[];
  howTo: string[];
  faqs: { q: string; a: string }[];
}

export const videoDownloadTools: VideoDownloadTool[] = [
  {
    id: 'youtube-to-mp3',
    slug: 'youtube-to-mp3',
    name: 'YouTube to MP3 Converter',
    shortName: 'YouTube to MP3',
    description: 'Convert YouTube videos to high-quality MP3 audio files. Choose your preferred bitrate and download instantly.',
    metaDescription: 'Free YouTube to MP3 converter. Download audio from YouTube videos in 128kbps, 192kbps, or 320kbps. Fast, secure, no registration.',
    platform: 'youtube',
    type: 'audio',
    urlPattern: /^https?:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[a-zA-Z0-9_-]{11}(&[^&]*)*$/,
    urlPlaceholder: 'https://www.youtube.com/watch?v=...',
    urlExamples: ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ'],
    maxDurationMinutes: 30,
    qualityOptions: [
      { value: '128', label: '128 kbps (smaller file)' },
      { value: '192', label: '192 kbps (balanced)' },
      { value: '320', label: '320 kbps (best quality)' },
    ],
    howTo: [
      'Copy the YouTube video URL from your browser.',
      'Paste the URL into the input field above.',
      'Select your preferred audio quality (bitrate).',
      'Click "Convert to MP3" and wait for processing.',
      'Download your MP3 file.',
    ],
    faqs: [
      { q: 'What is the maximum video length?', a: 'You can convert videos up to 30 minutes in length.' },
      { q: 'What audio quality options are available?', a: 'We offer 128kbps (compact), 192kbps (balanced), and 320kbps (best quality) options.' },
      { q: 'Can I convert playlists?', a: 'No, only individual videos are supported. Paste one video URL at a time.' },
      { q: 'Are my files stored?', a: 'No. Files are automatically deleted within 1 hour. We never store your downloads.' },
    ],
  },
  {
    id: 'download-instagram-reels',
    slug: 'download-instagram-reels',
    name: 'Instagram Reels Downloader',
    shortName: 'Instagram Reels',
    description: 'Download Instagram Reels videos in high quality MP4 format. Save any public reel to your device instantly.',
    metaDescription: 'Free Instagram Reels downloader. Save Reels videos in HD quality. No watermark, no login required.',
    platform: 'instagram',
    type: 'video',
    urlPattern: /^https?:\/\/(www\.)?instagram\.com\/(reel|reels|p)\/[a-zA-Z0-9_-]+\/?(\?.*)?$/,
    urlPlaceholder: 'https://www.instagram.com/reel/...',
    urlExamples: ['https://www.instagram.com/reel/ABC123/'],
    maxDurationMinutes: 5,
    qualityOptions: [
      { value: 'best', label: 'Best Quality (HD)' },
      { value: '720', label: '720p' },
      { value: '480', label: '480p (smaller file)' },
    ],
    howTo: [
      'Open Instagram and find the Reel you want to download.',
      'Tap the share button and copy the link.',
      'Paste the URL into the input field above.',
      'Click "Download" and wait for processing.',
      'Save the MP4 video file to your device.',
    ],
    faqs: [
      { q: 'Can I download private Reels?', a: 'No, only publicly accessible Reels can be downloaded.' },
      { q: 'Will the video have a watermark?', a: 'We attempt to download the cleanest version available without watermarks.' },
      { q: 'What format is the download?', a: 'Videos are downloaded in MP4 format, compatible with all devices.' },
      { q: 'What is the maximum video length?', a: 'Videos up to 5 minutes in duration are supported.' },
    ],
  },
  {
    id: 'download-tiktok-video',
    slug: 'download-tiktok-video',
    name: 'TikTok Video Downloader',
    shortName: 'TikTok Download',
    description: 'Download TikTok videos without watermark in high quality MP4 format. Save any public TikTok to your device.',
    metaDescription: 'Free TikTok video downloader. Download TikTok videos without watermark. HD quality, fast and secure.',
    platform: 'tiktok',
    type: 'video',
    urlPattern: /^https?:\/\/(www\.|vm\.)?tiktok\.com\/@?[a-zA-Z0-9._-]+(\/video\/\d+)?\/?(\?.*)?$/,
    urlPlaceholder: 'https://www.tiktok.com/@user/video/...',
    urlExamples: ['https://www.tiktok.com/@user/video/1234567890', 'https://vm.tiktok.com/ABC123/'],
    maxDurationMinutes: 5,
    qualityOptions: [
      { value: 'best', label: 'Best Quality (no watermark)' },
      { value: '720', label: '720p' },
      { value: '480', label: '480p (smaller file)' },
    ],
    howTo: [
      'Open TikTok and find the video you want to download.',
      'Tap share and copy the video link.',
      'Paste the URL into the input field above.',
      'Click "Download" and wait for processing.',
      'Save the MP4 video to your device.',
    ],
    faqs: [
      { q: 'Will the TikTok watermark be removed?', a: 'We download the highest quality version available, which typically does not include the TikTok watermark.' },
      { q: 'Can I download private videos?', a: 'No, only publicly accessible TikTok videos can be downloaded.' },
      { q: 'What format is the download?', a: 'Videos are saved as MP4 files compatible with all devices and players.' },
      { q: 'Is there a time limit?', a: 'Videos up to 5 minutes in duration are supported.' },
    ],
  },
  {
    id: 'download-youtube-shorts',
    slug: 'download-youtube-shorts',
    name: 'YouTube Shorts Downloader',
    shortName: 'YouTube Shorts',
    description: 'Download YouTube Shorts videos in high quality MP4 format. Save any Shorts video to your device.',
    metaDescription: 'Free YouTube Shorts downloader. Download Shorts in HD MP4 format. No registration, fast and secure.',
    platform: 'youtube-shorts',
    type: 'video',
    urlPattern: /^https?:\/\/(www\.)?youtube\.com\/shorts\/[a-zA-Z0-9_-]+(\?.*)?$/,
    urlPlaceholder: 'https://www.youtube.com/shorts/...',
    urlExamples: ['https://www.youtube.com/shorts/ABC123'],
    maxDurationMinutes: 5,
    qualityOptions: [
      { value: 'best', label: 'Best Quality (HD)' },
      { value: '720', label: '720p' },
      { value: '480', label: '480p (smaller file)' },
    ],
    howTo: [
      'Open YouTube and navigate to the Short you want to download.',
      'Copy the URL from the address bar or share menu.',
      'Paste the URL into the input field above.',
      'Click "Download" and wait for processing.',
      'Save the MP4 video to your device.',
    ],
    faqs: [
      { q: 'Is this the same as downloading regular YouTube videos?', a: 'YouTube Shorts are short-form vertical videos. Our tool is optimized for downloading them in their original quality.' },
      { q: 'What quality will I get?', a: 'We download the highest available quality, typically 1080p for most Shorts.' },
      { q: 'Can I convert Shorts to MP3?', a: 'Use our YouTube to MP3 tool instead — just paste the Shorts URL there.' },
      { q: 'Are my files stored?', a: 'No. All files are automatically deleted within 1 hour.' },
    ],
  },
];

export const getVideoDownloadToolBySlug = (slug: string): VideoDownloadTool | undefined =>
  videoDownloadTools.find(t => t.slug === slug);
