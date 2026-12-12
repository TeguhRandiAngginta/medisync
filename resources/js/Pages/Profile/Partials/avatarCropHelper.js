export const CROP_VIEWPORT_SIZE = 256;
export const CROP_EXPORT_SIZE = 512;

export function getBaseCoverScale(naturalWidth, naturalHeight, viewportSize = CROP_VIEWPORT_SIZE) {
    if (!naturalWidth || !naturalHeight) return 1;
    return Math.max(viewportSize / naturalWidth, viewportSize / naturalHeight);
}

export function clampPanOffset(offset, naturalWidth, naturalHeight, zoom, viewportSize = CROP_VIEWPORT_SIZE) {
    const baseScale = getBaseCoverScale(naturalWidth, naturalHeight, viewportSize);
    const scaledW = naturalWidth * baseScale * zoom;
    const scaledH = naturalHeight * baseScale * zoom;
    const maxX = Math.max(0, (scaledW - viewportSize) / 2);
    const maxY = Math.max(0, (scaledH - viewportSize) / 2);

    return {
        x: Math.min(maxX, Math.max(-maxX, offset.x || 0)),
        y: Math.min(maxY, Math.max(-maxY, offset.y || 0)),
    };
}

export function exportCroppedAvatarFile(
    imageEl,
    {
        zoom = 1,
        offset = { x: 0, y: 0 },
        viewportSize = CROP_VIEWPORT_SIZE,
        exportSize = CROP_EXPORT_SIZE,
        sourceMime = 'image/jpeg',
    } = {}
) {
    return new Promise((resolve, reject) => {
        if (!imageEl || !imageEl.naturalWidth || !imageEl.naturalHeight) {
            reject(new Error('Gambar belum siap diproses.'));
            return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = exportSize;
        canvas.height = exportSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            reject(new Error('Canvas 2D tidak didukung browser ini.'));
            return;
        }

        const outputMime = sourceMime === 'image/png' ? 'image/png' : 'image/jpeg';
        const outputExt = outputMime === 'image/png' ? 'png' : 'jpg';

        if (outputMime === 'image/jpeg') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, exportSize, exportSize);
        }

        const ratio = exportSize / viewportSize;
        const baseScale = getBaseCoverScale(imageEl.naturalWidth, imageEl.naturalHeight, viewportSize);
        const drawScale = baseScale * zoom * ratio;
        const drawW = imageEl.naturalWidth * drawScale;
        const drawH = imageEl.naturalHeight * drawScale;
        const drawX = (exportSize - drawW) / 2 + offset.x * ratio;
        const drawY = (exportSize - drawH) / 2 + offset.y * ratio;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(imageEl, drawX, drawY, drawW, drawH);

        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error('Gagal membuat berkas hasil potongan foto.'));
                    return;
                }
                const file = new File([blob], `avatar-${Date.now()}.${outputExt}`, { type: blob.type || outputMime });
                resolve(file);
            },
            outputMime,
            0.92
        );
    });
}
