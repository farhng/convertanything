export type PdfToolCategory = 'editing' | 'conversion' | 'security' | 'advanced';

export interface PdfToolOption {
  id: string;
  label: string;
  type: 'select' | 'text' | 'number' | 'slider' | 'password';
  options?: { value: string; label: string }[];
  defaultValue?: string | number;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
}

export interface PdfTool {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  category: PdfToolCategory;
  acceptMultipleFiles: boolean;
  maxFiles: number;
  acceptedFormats: string;
  outputFormat: string;
  options: PdfToolOption[];
  metaDescription: string;
  howTo: string[];
  faqs: { q: string; a: string }[];
  comingSoon?: boolean;
}

export const pdfToolCategoryLabels: Record<PdfToolCategory, string> = {
  editing: 'PDF Editing',
  conversion: 'PDF Conversion',
  security: 'PDF Security',
  advanced: 'Advanced PDF',
};

export const pdfToolCategoryColors: Record<PdfToolCategory, string> = {
  editing: 'bg-primary/10 text-primary border-primary/20',
  conversion: 'bg-converter-doc/10 text-converter-doc border-converter-doc/20',
  security: 'bg-destructive/10 text-destructive border-destructive/20',
  advanced: 'bg-accent/10 text-accent border-accent/20',
};

export const pdfTools: PdfTool[] = [
  // ========== EDITING TOOLS ==========
  {
    id: 'merge-pdf',
    slug: 'merge-pdf',
    name: 'Merge PDF',
    shortDescription: 'Combine multiple PDFs into one',
    description: 'Merge multiple PDF files into a single document. Drag and drop to reorder pages before combining.',
    category: 'editing',
    acceptMultipleFiles: true,
    maxFiles: 10,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [],
    metaDescription: 'Free online PDF merger. Combine multiple PDF files into one document instantly. No registration required.',
    howTo: [
      'Upload two or more PDF files using drag-and-drop or click to browse.',
      'Drag files to reorder them in your preferred sequence.',
      'Click "Merge PDFs" to combine all files into a single PDF.',
      'Download your merged PDF file.',
    ],
    faqs: [
      { q: 'How many PDFs can I merge at once?', a: 'You can merge up to 10 PDF files at once, with a combined size limit of 100MB.' },
      { q: 'Will the quality be preserved?', a: 'Yes, merging PDFs preserves the original quality of all pages, including images, fonts, and formatting.' },
      { q: 'Can I reorder pages before merging?', a: 'Yes, you can drag and drop files to arrange them in your preferred order before merging.' },
      { q: 'Is it free?', a: 'Yes, our PDF merger is completely free with no registration required.' },
    ],
  },
  {
    id: 'split-pdf',
    slug: 'split-pdf',
    name: 'Split PDF',
    shortDescription: 'Extract pages from a PDF',
    description: 'Split a PDF file by extracting specific pages or page ranges into a new document.',
    category: 'editing',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'pageRange',
        label: 'Page Range',
        type: 'text',
        placeholder: 'e.g. 1-3,5,7-10',
        defaultValue: '',
      },
    ],
    metaDescription: 'Free online PDF splitter. Extract specific pages from PDF files. Fast, secure, no signup needed.',
    howTo: [
      'Upload the PDF file you want to split.',
      'Enter the page range (e.g. "1-3,5,7-10") to extract.',
      'Click "Split PDF" to extract the selected pages.',
      'Download your new PDF with only the pages you selected.',
    ],
    faqs: [
      { q: 'How do I specify which pages to extract?', a: 'Use page numbers separated by commas, or ranges with dashes. Example: "1-3,5,7-10" extracts pages 1 through 3, page 5, and pages 7 through 10.' },
      { q: 'Can I split a PDF into individual pages?', a: 'Yes, enter each page number separated by commas, or use a range like "1-1" for single pages.' },
      { q: 'What is the maximum number of pages supported?', a: 'We support PDFs with up to 1000 pages.' },
    ],
  },
  {
    id: 'compress-pdf',
    slug: 'compress-pdf',
    name: 'Compress PDF',
    shortDescription: 'Reduce PDF file size',
    description: 'Compress PDF files to reduce their size while maintaining readable quality. Choose between different compression levels.',
    category: 'editing',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'quality',
        label: 'Compression Level',
        type: 'select',
        options: [
          { value: 'low', label: 'Low (best quality, larger file)' },
          { value: 'medium', label: 'Medium (balanced)' },
          { value: 'high', label: 'High (smallest file, lower quality)' },
        ],
        defaultValue: 'medium',
      },
    ],
    metaDescription: 'Free online PDF compressor. Reduce PDF file size without losing quality. Fast and secure.',
    howTo: [
      'Upload the PDF file you want to compress.',
      'Select your preferred compression level.',
      'Click "Compress PDF" to reduce the file size.',
      'Download your compressed PDF.',
    ],
    faqs: [
      { q: 'How much can I reduce the file size?', a: 'Depending on the content, you can typically reduce file size by 30-80%. Files with many images see the biggest reduction.' },
      { q: 'Will compression affect text quality?', a: 'Text remains sharp at all compression levels. Only images may show slight quality reduction at high compression.' },
      { q: 'What is the maximum file size I can compress?', a: 'You can upload PDF files up to 100MB.' },
    ],
  },
  {
    id: 'rotate-pdf',
    slug: 'rotate-pdf',
    name: 'Rotate PDF',
    shortDescription: 'Rotate PDF pages',
    description: 'Rotate all or specific pages of a PDF file by 90°, 180°, or 270° degrees.',
    category: 'editing',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'degrees',
        label: 'Rotation',
        type: 'select',
        options: [
          { value: '90', label: '90° clockwise' },
          { value: '180', label: '180°' },
          { value: '270', label: '270° clockwise (90° counter-clockwise)' },
        ],
        defaultValue: '90',
      },
      {
        id: 'pages',
        label: 'Pages to rotate',
        type: 'text',
        placeholder: 'All pages (or e.g. 1-3,5)',
        defaultValue: '',
      },
    ],
    metaDescription: 'Free online PDF page rotator. Rotate PDF pages by 90, 180, or 270 degrees. No installation needed.',
    howTo: [
      'Upload the PDF file with pages you want to rotate.',
      'Select the rotation angle (90°, 180°, or 270°).',
      'Optionally specify which pages to rotate.',
      'Click "Rotate PDF" and download the result.',
    ],
    faqs: [
      { q: 'Can I rotate specific pages only?', a: 'Yes, enter page numbers or ranges in the "Pages to rotate" field. Leave empty to rotate all pages.' },
      { q: 'Does rotation affect quality?', a: 'No, rotation is a lossless operation that preserves full quality.' },
    ],
  },
  {
    id: 'add-page-numbers',
    slug: 'add-page-numbers',
    name: 'Add Page Numbers',
    shortDescription: 'Number your PDF pages',
    description: 'Add page numbers to your PDF document. Choose position and starting number.',
    category: 'editing',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'position',
        label: 'Position',
        type: 'select',
        options: [
          { value: 'bottom-center', label: 'Bottom Center' },
          { value: 'bottom-right', label: 'Bottom Right' },
          { value: 'bottom-left', label: 'Bottom Left' },
          { value: 'top-center', label: 'Top Center' },
          { value: 'top-right', label: 'Top Right' },
          { value: 'top-left', label: 'Top Left' },
        ],
        defaultValue: 'bottom-center',
      },
      {
        id: 'startNumber',
        label: 'Start Number',
        type: 'number',
        defaultValue: 1,
        min: 1,
        max: 9999,
      },
    ],
    metaDescription: 'Free online tool to add page numbers to PDF. Choose position and formatting options.',
    howTo: [
      'Upload the PDF you want to number.',
      'Choose where to place page numbers.',
      'Set the starting page number.',
      'Click "Add Page Numbers" and download.',
    ],
    faqs: [
      { q: 'Can I choose where the numbers appear?', a: 'Yes, you can place them at the top or bottom, aligned left, center, or right.' },
      { q: 'Can I start numbering from a specific number?', a: 'Yes, you can set any starting number.' },
    ],
  },
  {
    id: 'crop-pdf',
    slug: 'crop-pdf',
    name: 'Crop PDF',
    shortDescription: 'Crop PDF page margins',
    description: 'Crop or trim PDF page margins to remove unwanted whitespace or adjust page dimensions.',
    category: 'editing',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'margin',
        label: 'Margin to trim (points)',
        type: 'number',
        defaultValue: 36,
        min: 0,
        max: 200,
        step: 1,
      },
    ],
    metaDescription: 'Free online PDF cropper. Trim margins and adjust page dimensions of your PDF files.',
    howTo: [
      'Upload the PDF file you want to crop.',
      'Adjust the crop area as needed.',
      'Click "Crop PDF" to apply the changes.',
      'Download your cropped PDF.',
    ],
    faqs: [
      { q: 'Will cropping reduce file size?', a: 'Cropping may slightly reduce file size by removing content outside the crop area.' },
    ],
  },
  {
    id: 'organize-pdf',
    slug: 'organize-pdf',
    name: 'Organize PDF',
    shortDescription: 'Reorder, delete, or rearrange pages',
    description: 'Organize your PDF by reordering, removing, or rearranging pages visually.',
    category: 'editing',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'pageOrder',
        label: 'New page order',
        type: 'text',
        placeholder: 'e.g. 3,1,2,5 (omit pages to remove them)',
        defaultValue: '',
      },
    ],
    metaDescription: 'Free online PDF organizer. Reorder, delete and rearrange pages in your PDF.',
    howTo: [
      'Upload your PDF file.',
      'Drag and drop pages to reorder them.',
      'Remove any unwanted pages.',
      'Click "Save" and download your organized PDF.',
    ],
    faqs: [
      { q: 'Can I delete specific pages?', a: 'Yes, you can remove any pages you don\'t need.' },
    ],
  },

  // ========== CONVERSION TOOLS ==========
  {
    id: 'pdf-to-word',
    slug: 'pdf-to-word',
    name: 'PDF to Word',
    shortDescription: 'Convert PDF to DOCX',
    description: 'Convert PDF documents to editable Word (DOCX) format while preserving formatting and layout.',
    category: 'conversion',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'docx',
    options: [],
    metaDescription: 'Free PDF to Word converter. Convert PDF to editable DOCX online. Fast, accurate, no signup.',
    howTo: [
      'Upload your PDF file.',
      'Click "Convert to Word" to start the conversion.',
      'Download your editable Word document.',
    ],
    faqs: [
      { q: 'Will the formatting be preserved?', a: 'We preserve formatting as closely as possible, including fonts, images, and layout.' },
      { q: 'Can I edit the Word document after conversion?', a: 'Yes, the output is a fully editable DOCX file compatible with Microsoft Word and Google Docs.' },
    ],
  },
  {
    id: 'pdf-to-powerpoint',
    slug: 'pdf-to-powerpoint',
    name: 'PDF to PowerPoint',
    shortDescription: 'Convert PDF to PPTX',
    description: 'Convert PDF files to PowerPoint presentations. Each PDF page becomes a slide.',
    category: 'conversion',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pptx',
    options: [],
    metaDescription: 'Free PDF to PowerPoint converter. Convert PDF to PPTX slides online. No registration required.',
    howTo: [
      'Upload your PDF file.',
      'Click "Convert to PowerPoint" to start.',
      'Download your PowerPoint presentation.',
    ],
    faqs: [
      { q: 'Will each page become a separate slide?', a: 'Yes, each PDF page is converted into an individual PowerPoint slide.' },
    ],
  },
  {
    id: 'pdf-to-excel',
    slug: 'pdf-to-excel',
    name: 'PDF to Excel',
    shortDescription: 'Convert PDF to XLSX',
    description: 'Extract tables and data from PDF files into editable Excel spreadsheets.',
    category: 'conversion',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'xlsx',
    options: [],
    metaDescription: 'Free PDF to Excel converter. Extract tables from PDF to XLSX spreadsheets online.',
    howTo: [
      'Upload the PDF containing tables or data.',
      'Click "Convert to Excel" to extract data.',
      'Download your Excel spreadsheet.',
    ],
    faqs: [
      { q: 'Will tables be extracted accurately?', a: 'Our converter works best with well-structured tables. Complex layouts may need minor adjustments.' },
    ],
  },
  {
    id: 'word-to-pdf',
    slug: 'word-to-pdf',
    name: 'Word to PDF',
    shortDescription: 'Convert DOCX to PDF',
    description: 'Convert Word documents to PDF format for easy sharing and printing.',
    category: 'conversion',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.doc,.docx',
    outputFormat: 'pdf',
    options: [],
    metaDescription: 'Free Word to PDF converter. Convert DOCX to PDF online. Preserves formatting perfectly.',
    howTo: [
      'Upload your Word document (.doc or .docx).',
      'Click "Convert to PDF" to start.',
      'Download your PDF file.',
    ],
    faqs: [
      { q: 'Will fonts be embedded?', a: 'Yes, standard fonts are embedded in the PDF to ensure consistent display across devices.' },
    ],
  },
  {
    id: 'powerpoint-to-pdf',
    slug: 'powerpoint-to-pdf',
    name: 'PowerPoint to PDF',
    shortDescription: 'Convert PPTX to PDF',
    description: 'Convert PowerPoint presentations to PDF format for easy sharing.',
    category: 'conversion',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.ppt,.pptx',
    outputFormat: 'pdf',
    options: [],
    metaDescription: 'Free PowerPoint to PDF converter. Convert PPTX to PDF online instantly.',
    howTo: [
      'Upload your PowerPoint file.',
      'Click "Convert to PDF" to start.',
      'Download your PDF file.',
    ],
    faqs: [
      { q: 'Will animations be preserved?', a: 'PDF is a static format, so animations won\'t be included. Each slide becomes a page.' },
    ],
  },
  {
    id: 'excel-to-pdf',
    slug: 'excel-to-pdf',
    name: 'Excel to PDF',
    shortDescription: 'Convert XLSX to PDF',
    description: 'Convert Excel spreadsheets to PDF format for sharing and printing.',
    category: 'conversion',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.xls,.xlsx',
    outputFormat: 'pdf',
    options: [],
    metaDescription: 'Free Excel to PDF converter. Convert XLSX spreadsheets to PDF online.',
    howTo: [
      'Upload your Excel file.',
      'Click "Convert to PDF" to start.',
      'Download your PDF file.',
    ],
    faqs: [
      { q: 'Will formulas be visible in the PDF?', a: 'The PDF shows cell values, not formulas. It captures what you see on screen.' },
    ],
  },
  {
    id: 'pdf-to-jpg',
    slug: 'pdf-to-jpg',
    name: 'PDF to JPG',
    shortDescription: 'Convert PDF pages to images',
    description: 'Convert each page of a PDF file into high-quality JPG images. Pages are bundled as a ZIP download.',
    category: 'conversion',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'zip',
    options: [
      {
        id: 'dpi',
        label: 'Image Quality (DPI)',
        type: 'select',
        options: [
          { value: '72', label: '72 DPI (web, small file)' },
          { value: '150', label: '150 DPI (standard)' },
          { value: '300', label: '300 DPI (high quality, print)' },
        ],
        defaultValue: '150',
      },
    ],
    metaDescription: 'Free PDF to JPG converter. Convert PDF pages to high-quality JPEG images online.',
    howTo: [
      'Upload the PDF file you want to convert.',
      'Select image quality (DPI).',
      'Click "Convert to JPG" to process.',
      'Download a ZIP file containing JPG images of each page.',
    ],
    faqs: [
      { q: 'How are multiple pages handled?', a: 'Each page becomes a separate JPG image. All images are packaged in a ZIP file for download.' },
      { q: 'What DPI should I choose?', a: '72 DPI for web use, 150 DPI for general use, 300 DPI for printing.' },
    ],
  },
  {
    id: 'jpg-to-pdf',
    slug: 'jpg-to-pdf',
    name: 'JPG to PDF',
    shortDescription: 'Convert images to PDF',
    description: 'Convert one or more JPG/PNG images into a single PDF document.',
    category: 'conversion',
    acceptMultipleFiles: true,
    maxFiles: 10,
    acceptedFormats: '.jpg,.jpeg,.png,.webp,.bmp,.tiff',
    outputFormat: 'pdf',
    options: [],
    metaDescription: 'Free JPG to PDF converter. Combine images into a PDF document online.',
    howTo: [
      'Upload one or more image files.',
      'Drag to reorder images if needed.',
      'Click "Convert to PDF" to create the document.',
      'Download your PDF file.',
    ],
    faqs: [
      { q: 'Can I combine multiple images?', a: 'Yes, upload up to 10 images. Each image becomes a page in the PDF.' },
      { q: 'What image formats are supported?', a: 'JPG, JPEG, PNG, WebP, BMP, and TIFF.' },
    ],
  },
  {
    id: 'html-to-pdf',
    slug: 'html-to-pdf',
    name: 'HTML to PDF',
    shortDescription: 'Convert HTML files to PDF',
    description: 'Convert HTML files to PDF documents while preserving formatting and styles.',
    category: 'conversion',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.html,.htm',
    outputFormat: 'pdf',
    options: [],
    metaDescription: 'Free HTML to PDF converter. Convert web pages and HTML files to PDF online.',
    howTo: [
      'Upload your HTML file.',
      'Click "Convert to PDF" to start.',
      'Download your PDF document.',
    ],
    faqs: [
      { q: 'Will CSS styles be preserved?', a: 'Inline styles and linked stylesheets within the HTML file are preserved as much as possible.' },
    ],
  },
  {
    id: 'pdf-to-pdfa',
    slug: 'pdf-to-pdfa',
    name: 'PDF to PDF/A',
    shortDescription: 'Convert to archival format',
    description: 'Convert PDF files to PDF/A format, the ISO standard for long-term digital preservation and archiving.',
    category: 'conversion',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [],
    metaDescription: 'Free PDF to PDF/A converter. Convert PDFs to archival format for long-term preservation.',
    howTo: [
      'Upload the PDF you want to convert to PDF/A.',
      'Click "Convert to PDF/A" to start.',
      'Download your PDF/A compliant document.',
    ],
    faqs: [
      { q: 'What is PDF/A?', a: 'PDF/A is an ISO-standardized version of PDF designed for long-term archiving of electronic documents.' },
      { q: 'Why use PDF/A?', a: 'PDF/A ensures your document can be reproduced exactly the same way years from now, regardless of software changes.' },
    ],
  },

  // ========== SECURITY TOOLS ==========
  {
    id: 'protect-pdf',
    slug: 'protect-pdf',
    name: 'Protect PDF',
    shortDescription: 'Add password protection',
    description: 'Add password protection to your PDF files. Prevent unauthorized access and editing.',
    category: 'security',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'password',
        label: 'Password',
        type: 'password',
        placeholder: 'Enter password to protect the PDF',
      },
    ],
    metaDescription: 'Free online PDF password protector. Add encryption and password to your PDF files.',
    howTo: [
      'Upload the PDF you want to protect.',
      'Enter a password for the document.',
      'Click "Protect PDF" to encrypt the file.',
      'Download your password-protected PDF.',
    ],
    faqs: [
      { q: 'How secure is the encryption?', a: 'We use 256-bit AES encryption, the same standard used by banks and government agencies.' },
      { q: 'Will the recipient need the password?', a: 'Yes, anyone who wants to open the PDF will need to enter the password you set.' },
    ],
  },
  {
    id: 'unlock-pdf',
    slug: 'unlock-pdf',
    name: 'Unlock PDF',
    shortDescription: 'Remove password from PDF',
    description: 'Remove password protection from PDF files. You must know the current password.',
    category: 'security',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'password',
        label: 'Current Password',
        type: 'password',
        placeholder: 'Enter the current PDF password',
      },
    ],
    metaDescription: 'Free online PDF unlocker. Remove password from PDF files. You must know the password.',
    howTo: [
      'Upload the password-protected PDF.',
      'Enter the current password of the document.',
      'Click "Unlock PDF" to remove the protection.',
      'Download your unlocked PDF.',
    ],
    faqs: [
      { q: 'Can I unlock a PDF without knowing the password?', a: 'No. For security reasons, you must provide the correct password to remove protection.' },
      { q: 'Is this legal?', a: 'Yes, as long as you are the owner or have permission to remove the password.' },
    ],
  },
  {
    id: 'watermark-pdf',
    slug: 'watermark-pdf',
    name: 'Watermark PDF',
    shortDescription: 'Add watermark to PDF',
    description: 'Add a text watermark to every page of your PDF document.',
    category: 'security',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'text',
        label: 'Watermark Text',
        type: 'text',
        placeholder: 'e.g. CONFIDENTIAL, DRAFT',
        defaultValue: 'CONFIDENTIAL',
      },
    ],
    metaDescription: 'Free online PDF watermark tool. Add text watermarks to protect your PDF documents.',
    howTo: [
      'Upload the PDF you want to watermark.',
      'Enter your watermark text.',
      'Click "Add Watermark" to apply.',
      'Download your watermarked PDF.',
    ],
    faqs: [
      { q: 'Where will the watermark appear?', a: 'The watermark is placed diagonally across the center of every page.' },
      { q: 'Can I customize the watermark?', a: 'You can set custom text for the watermark.' },
    ],
  },
  {
    id: 'sign-pdf',
    slug: 'sign-pdf',
    name: 'Sign PDF',
    shortDescription: 'Add digital signature',
    description: 'Add a text-based signature stamp to your PDF documents. Type your name and it will be placed on the document.',
    category: 'security',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'signatureText',
        label: 'Your Name / Signature Text',
        type: 'text',
        placeholder: 'e.g. John Doe',
        defaultValue: '',
      },
      {
        id: 'position',
        label: 'Position',
        type: 'select',
        options: [
          { value: 'bottom-right', label: 'Bottom Right' },
          { value: 'bottom-left', label: 'Bottom Left' },
          { value: 'bottom-center', label: 'Bottom Center' },
        ],
        defaultValue: 'bottom-right',
      },
    ],
    metaDescription: 'Free online PDF signing tool. Add a text signature stamp to your PDF documents.',
    howTo: [
      'Upload the PDF you want to sign.',
      'Type your name or signature text.',
      'Choose where to place the signature.',
      'Click "Sign PDF" and download your signed document.',
    ],
    faqs: [
      { q: 'Is this a digital certificate signature?', a: 'This adds a visible text stamp signature. For cryptographic digital signatures, use dedicated signing software.' },
    ],
  },
  {
    id: 'redact-pdf',
    slug: 'redact-pdf',
    name: 'Redact PDF',
    shortDescription: 'Permanently remove sensitive content',
    description: 'Permanently remove sensitive text and images from PDF documents for privacy and compliance.',
    category: 'security',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'searchText',
        label: 'Text to redact',
        type: 'text',
        placeholder: 'e.g. SSN, email, phone number, or specific text',
        defaultValue: '',
      },
    ],
    metaDescription: 'Free online PDF redaction tool. Search and permanently remove sensitive text from PDFs.',
    howTo: [
      'Upload the PDF with content to redact.',
      'Enter the text you want to find and redact.',
      'Click "Redact" to permanently remove all occurrences.',
      'Download your redacted PDF.',
    ],
    faqs: [
      { q: 'Is redacted content truly removed?', a: 'Yes, the PDF is flattened so redacted text is permanently and irreversibly removed.' },
      { q: 'How does it work?', a: 'We search for the specified text, black it out, and flatten the PDF so the original text cannot be recovered.' },
    ],
  },

  // ========== ADVANCED TOOLS ==========
  {
    id: 'ocr-pdf',
    slug: 'ocr-pdf',
    name: 'OCR PDF',
    shortDescription: 'Extract text from scanned PDFs',
    description: 'Use Optical Character Recognition to extract searchable text from scanned documents and image-based PDFs.',
    category: 'advanced',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf,.jpg,.jpeg,.png,.tiff,.bmp',
    outputFormat: 'pdf',
    options: [
      {
        id: 'language',
        label: 'Document Language',
        type: 'select',
        options: [
          { value: 'eng', label: 'English' },
          { value: 'ara', label: 'Arabic' },
          { value: 'spa', label: 'Spanish' },
          { value: 'fra', label: 'French' },
          { value: 'deu', label: 'German' },
          { value: 'chi_sim', label: 'Chinese (Simplified)' },
        ],
        defaultValue: 'eng',
      },
    ],
    metaDescription: 'Free online OCR PDF tool. Extract searchable text from scanned documents and image PDFs.',
    howTo: [
      'Upload a scanned PDF or image file.',
      'Select the document language for better accuracy.',
      'Click "Run OCR" to extract text.',
      'Download your searchable PDF.',
    ],
    faqs: [
      { q: 'What languages are supported?', a: 'We support English, Arabic, Spanish, French, German, and Chinese (Simplified).' },
      { q: 'How accurate is the OCR?', a: 'Accuracy depends on scan quality. Clear, high-resolution scans produce the best results.' },
      { q: 'Can I OCR image files too?', a: 'Yes, you can upload JPG, PNG, TIFF, or BMP images for OCR processing.' },
    ],
  },
  {
    id: 'repair-pdf',
    slug: 'repair-pdf',
    name: 'Repair PDF',
    shortDescription: 'Fix corrupted PDF files',
    description: 'Attempt to repair corrupted or damaged PDF files that cannot be opened or display errors.',
    category: 'advanced',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [],
    metaDescription: 'Free online PDF repair tool. Fix corrupted or damaged PDF files that cannot be opened.',
    howTo: [
      'Upload the corrupted or damaged PDF file.',
      'Click "Repair PDF" to attempt recovery.',
      'Download the repaired PDF if recovery is successful.',
    ],
    faqs: [
      { q: 'Can all corrupted PDFs be repaired?', a: 'Not always. Success depends on the type and extent of corruption. We can fix most structural issues.' },
      { q: 'Will data be lost during repair?', a: 'We attempt to preserve as much content as possible, but severely damaged sections may not be recoverable.' },
    ],
  },
  {
    id: 'compare-pdf',
    slug: 'compare-pdf',
    name: 'Compare PDF',
    shortDescription: 'Compare two PDF documents',
    description: 'Compare two PDF documents and get a text-based diff report showing additions, deletions, and changes.',
    category: 'advanced',
    acceptMultipleFiles: true,
    maxFiles: 2,
    acceptedFormats: '.pdf',
    outputFormat: 'txt',
    options: [],
    metaDescription: 'Free online PDF comparison tool. Compare two PDFs and see text differences.',
    howTo: [
      'Upload two PDF files to compare.',
      'Click "Compare PDFs" to analyze.',
      'Download the text comparison report showing differences.',
    ],
    faqs: [
      { q: 'What types of differences are detected?', a: 'We extract text from both PDFs and compare them line by line, showing additions and deletions.' },
      { q: 'Does it compare images?', a: 'Currently we compare text content only. Visual/image differences are not detected.' },
    ],
  },
  {
    id: 'translate-pdf',
    slug: 'translate-pdf',
    name: 'Translate PDF',
    shortDescription: 'Translate PDF content',
    description: 'Translate PDF document content to another language while preserving layout.',
    category: 'advanced',
    acceptMultipleFiles: false,
    maxFiles: 1,
    acceptedFormats: '.pdf',
    outputFormat: 'pdf',
    options: [
      {
        id: 'targetLanguage',
        label: 'Target Language',
        type: 'select',
        options: [
          { value: 'en', label: 'English' },
          { value: 'ar', label: 'Arabic' },
          { value: 'es', label: 'Spanish' },
          { value: 'fr', label: 'French' },
          { value: 'de', label: 'German' },
          { value: 'zh', label: 'Chinese' },
        ],
        defaultValue: 'en',
      },
    ],
    metaDescription: 'Free online PDF translator. Translate PDF documents between languages.',
    howTo: [
      'Upload the PDF you want to translate.',
      'Select the target language.',
      'Click "Translate PDF" to start.',
      'Download your translated PDF.',
    ],
    faqs: [
      { q: 'How accurate is the translation?', a: 'Translation quality depends on the document complexity. Technical and simple texts produce the best results.' },
    ],
    comingSoon: true,
  },
];

export const getPdfToolBySlug = (slug: string): PdfTool | undefined =>
  pdfTools.find(t => t.slug === slug);

export const getPdfToolsByCategory = (category: PdfToolCategory): PdfTool[] =>
  pdfTools.filter(t => t.category === category);

export const availablePdfTools = pdfTools.filter(t => !t.comingSoon);
export const comingSoonPdfTools = pdfTools.filter(t => t.comingSoon);
