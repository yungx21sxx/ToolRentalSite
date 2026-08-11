declare module 'heic-convert' {
  interface HeicConvertParams {
    buffer: Buffer
    format: 'JPEG' | 'PNG'
    quality?: number
  }

  export default function heicConvert(params: HeicConvertParams): Promise<Buffer>
}
