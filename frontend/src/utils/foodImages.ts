export const APP_IMAGES = {
  heroRestaurant: '/images/hero-restaurant.jpg',
  flowQrDining: '/images/flow-qr-dining.jpg',
  flowKitchenPos: '/images/flow-kitchen-pos.jpg',
  phoBo: '/images/pho-bo.jpg',
  bunBoHue: '/images/bun-bo-hue.jpg',
  comTam: '/images/com-tam.jpg',
  comGa: '/images/com-ga.jpg',
  gaVien: '/images/ga-vien.jpg',
  banhMi: '/images/banh-mi.jpg',
  goiCuon: '/images/goi-cuon.jpg',
  caPheSuaDa: '/images/ca-phe-sua-da.jpg',
  traDaoCamSa: '/images/tra-dao-cam-sa.jpg',
  bakeryPastry: '/images/bakery-pastry.jpg',
} as const;

export const IMAGE_PRESETS: { label: string; url: string }[] = [
  { label: 'Phở bò tái nạm', url: APP_IMAGES.phoBo },
  { label: 'Bún bò Huế', url: APP_IMAGES.bunBoHue },
  { label: 'Cơm tấm sườn', url: APP_IMAGES.comTam },
  { label: 'Cơm gà xối mỡ', url: APP_IMAGES.comGa },
  { label: 'Gà viên giòn cay', url: APP_IMAGES.gaVien },
  { label: 'Bánh mì thịt nướng', url: APP_IMAGES.banhMi },
  { label: 'Gỏi cuốn tôm thịt', url: APP_IMAGES.goiCuon },
  { label: 'Cà phê sữa đá', url: APP_IMAGES.caPheSuaDa },
  { label: 'Trà đào cam sả', url: APP_IMAGES.traDaoCamSa },
  { label: 'Bánh ngọt / Croissant', url: APP_IMAGES.bakeryPastry },
];

export function resolveFoodImage(name = '', imageUrl?: string | null): string {
  const trimmed = (imageUrl || '').trim();
  if (trimmed && !trimmed.includes('placehold.co')) {
    return trimmed;
  }

  const n = name.toLowerCase();
  if (n.includes('phở') || n.includes('pho')) return APP_IMAGES.phoBo;
  if (n.includes('bún') || n.includes('bun') || n.includes('hủ tiếu') || n.includes('mì quảng')) {
    return APP_IMAGES.bunBoHue;
  }
  if (n.includes('gà viên') || n.includes('gà rán') || n.includes('popcorn')) {
    return APP_IMAGES.gaVien;
  }
  if (n.includes('cơm gà') || n.includes('xối mỡ')) {
    return APP_IMAGES.comGa;
  }
  if (n.includes('cơm') || n.includes('com') || n.includes('sườn')) {
    return APP_IMAGES.comTam;
  }
  if (n.includes('bánh mì') || n.includes('banh mi') || n.includes('sandwich')) {
    return APP_IMAGES.banhMi;
  }
  if (n.includes('gỏi') || n.includes('cuốn') || n.includes('nem') || n.includes('chả giò') || n.includes('khai vị')) {
    return APP_IMAGES.goiCuon;
  }
  if (n.includes('cà phê') || n.includes('cafe') || n.includes('coffee') || n.includes('bạc xỉu') || n.includes('espresso') || n.includes('latte')) {
    return APP_IMAGES.caPheSuaDa;
  }
  if (n.includes('trà') || n.includes('tra ') || n.includes('matcha') || n.includes('soda') || n.includes('sinh tố') || n.includes('nước')) {
    return APP_IMAGES.traDaoCamSa;
  }
  if (n.includes('croissant') || n.includes('tiramisu') || n.includes('bánh') || n.includes('khoai') || n.includes('ngọt')) {
    return APP_IMAGES.bakeryPastry;
  }

  return APP_IMAGES.phoBo;
}
