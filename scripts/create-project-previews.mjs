// Rebuild phone mockups from supplied screenshots and exported RentalCo frames.
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const directory = new URL('../frontend/public/assets/projects/', import.meta.url);
for (const [name, sources] of Object.entries({
  beyond: ['beyond-collection.png', 'beyond-product.png', 'beyond-home.png'],
  rental: ['rental-detail.png', 'rental-cart.png', 'rental-discovery.png'],
  ankit: ['ankit-about.png', 'ankit-materials.png', 'ankit-home.png'],
  fricked: ['../apps/fricked.png'],
})) {
  for (let index = 0; index < sources.length; index++) {
    const source = await readFile(new URL(sources[index], directory));
    const metadata = await sharp(source).metadata();
    const pixel = await sharp(source).extract({ left: Math.floor(metadata.width / 2), top: 3, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
    const background = `rgb(${pixel[0]},${pixel[1]},${pixel[2]})`;
    const image = await sharp(source)
      .resize(390, 844, { fit: name === 'fricked' ? 'contain' : 'cover', position: name === 'fricked' ? 'centre' : 'top', background: '#050506' }).png().toBuffer();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1040" viewBox="0 0 600 1040">
      <defs><linearGradient id="rim" x2="1" y2="1"><stop stop-color="#c9cbd0"/><stop offset=".28" stop-color="#575b62"/><stop offset=".65" stop-color="#a6a8ad"/><stop offset="1" stop-color="#494d55"/></linearGradient>
      <clipPath id="screen"><rect x="103" y="73" width="394" height="892" rx="47"/></clipPath></defs>
      <g>
        <rect x="94" y="64" width="412" height="910" rx="55" fill="url(#rim)"/>
        <rect x="98" y="68" width="404" height="902" rx="52" fill="#08090b"/>
        <g clip-path="url(#screen)">
          <rect x="103" y="73" width="394" height="892" fill="${background}"/>
          <image href="data:image/png;base64,${image.toString('base64')}" x="105" y="113" width="390" height="844"/>
        </g>
        <rect x="244" y="85" width="112" height="30" rx="15" fill="#030405"/>
        <circle cx="338" cy="100" r="4" fill="#151d2b"/>
        <rect x="250" y="953" width="100" height="4" rx="2" fill="#888"/>
        <rect x="90" y="225" width="4" height="64" rx="2" fill="#888b90"/>
        <rect x="506" y="255" width="4" height="86" rx="2" fill="#888b90"/>
      </g></svg>`;
    await sharp(Buffer.from(svg)).webp({ quality: 90 }).toFile(new URL(`${name}-phone-${index}.webp`, directory).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  }
}
await sharp(new URL('codegrade.png', directory).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
  .resize({ width: 1500, withoutEnlargement: true }).webp({ quality: 87 })
  .toFile(new URL('codegrade.webp', directory).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
