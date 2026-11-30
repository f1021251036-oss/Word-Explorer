import { CAVE_PICTURES } from './CavePictures';
import { FOREST_PICTURES } from './ForestPictures';
import { ISLAND_PICTURES } from './IslandPictures';
import { MOUNTAIN_PICTURES } from './MountainPictures';
import { ROME_PICTURES } from './RomePictures';
import { PictureFrame, type PictureDrawFn } from './svgPrimitives';

export const PICTURE_ARTWORK_REGISTRY: Record<string, PictureDrawFn> = {
  ...FOREST_PICTURES,
  ...ISLAND_PICTURES,
  ...ROME_PICTURES,
  ...MOUNTAIN_PICTURES,
  ...CAVE_PICTURES,
};

export function normalizePictureKey(wordOrKey: string): string {
  return wordOrKey.trim().toLowerCase();
}

export function hasPictureArtwork(wordOrKey: string): boolean {
  return Object.prototype.hasOwnProperty.call(
    PICTURE_ARTWORK_REGISTRY,
    normalizePictureKey(wordOrKey)
  );
}

export function PictureTapArtwork({
  iconKey,
  label,
  size = 48,
}: {
  iconKey: string;
  label?: string;
  size?: number;
}) {
  const byIcon = PICTURE_ARTWORK_REGISTRY[normalizePictureKey(iconKey)];
  const byLabel = label ? PICTURE_ARTWORK_REGISTRY[normalizePictureKey(label)] : undefined;
  const draw = byIcon ?? byLabel ?? FOREST_PICTURES.compass;

  return <PictureFrame size={size}>{draw()}</PictureFrame>;
}
