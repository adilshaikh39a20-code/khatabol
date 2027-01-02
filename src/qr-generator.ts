import QRCode from 'qrcode';

export const makeQrDataUrl = (value: string, options: any): Promise<string> => QRCode.toDataURL(value, options);
