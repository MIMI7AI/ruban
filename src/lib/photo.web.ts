// Tampon photo, version web : la photo est réduite puis gardée dans la lettre elle-même (data URL).
const MAX = 720;

export function pickStampPhoto(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        // recadrage 4:5 centré, comme sur iPhone
        const targetRatio = 4 / 5;
        let sw = img.width, sh = img.height, sx = 0, sy = 0;
        if (sw / sh > targetRatio) { sw = sh * targetRatio; sx = (img.width - sw) / 2; }
        else { sh = sw / targetRatio; sy = (img.height - sh) / 2; }
        const scale = Math.min(1, MAX / sh);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(sw * scale);
        canvas.height = Math.round(sh * scale);
        canvas.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    };
    input.click();
  });
}

export function deletePhoto(_uri: string | null | undefined) {
  // rien à faire : la photo vit dans la lettre
}

export async function photoBase64(uri: string): Promise<string | null> {
  const i = uri.indexOf('base64,');
  return i >= 0 ? uri.slice(i + 7) : null;
}
