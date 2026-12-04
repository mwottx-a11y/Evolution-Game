// Latin-flavoured binomials. Daughter species keep their parent's genus.

const GENUS_A = ['Vor', 'Lum', 'Pel', 'Tha', 'Cry', 'Neo', 'Pro', 'Ar', 'Xen', 'Mor', 'Sil', 'Ae', 'Hal', 'Nyc', 'Oro', 'Ser', 'Ty', 'Ur', 'Cal', 'Dra', 'Eu', 'Fer', 'Gla', 'Hy', 'Ix', 'Kor', 'Myx', 'Ost', 'Pha', 'Rhi', 'Sty', 'Zo'];
const GENUS_B = ['ax', 'ina', 'agos', 'ella', 'opsis', 'odon', 'aria', 'ium', 'ides', 'ura', 'onyx', 'ema', 'actis', 'oma', 'ycha', 'ander', 'ops', 'astra', 'ulus', 'era', 'ichthys', 'ocaris', 'omonas', 'ococcus'];
const EPITHET = ['spinosa', 'minor', 'major', 'velox', 'lenta', 'aurea', 'viridis', 'rubra', 'nigra', 'pallida', 'ferox', 'placida', 'vorax', 'gracilis', 'robusta', 'arcana', 'abyssalis', 'litoralis', 'borealis', 'australis', 'ignea', 'glacialis', 'toxica', 'luminosa', 'cornuta', 'armata', 'vagans', 'socialis', 'solitaria', 'gigas', 'nana', 'prima', 'nova', 'mirabilis', 'vulgaris', 'obscura', 'elegans', 'tenax', 'rapax', 'dentata', 'pinnata', 'saltans', 'errans', 'perennis'];

export function makeGenus(rng) {
  return rng.pick(GENUS_A) + rng.pick(GENUS_B);
}

export function makeEpithet(rng, avoid = []) {
  for (let i = 0; i < 12; i++) {
    const e = rng.pick(EPITHET);
    if (!avoid.includes(e)) return e;
  }
  return rng.pick(EPITHET);
}

export function fullName(sp) { return sp.genus + ' ' + sp.epithet; }
export function shortName(sp) { return sp.genus[0] + '. ' + sp.epithet; }
