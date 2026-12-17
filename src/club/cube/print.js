import { word, emblem, insert } from '../identity'

// Each face is printed in its own local UV space. Indices follow BoxGeometry's
// +X, -X, +Y, -Y, +Z, -Z order. Shared edges belong to a single piece of plastic.
const cream = '#e9e9e4', dark = '#191a1e', orange = '#ff5107'
const palette = { W: cream, K: dark, O: orange }
const plastic = [
  ['WKO','KWW','OWK'],
  ['OWK','WOK','WKW'],
  ['OWW','WKK','WOW'],
]
const prints = [
  ['pin','stripes','grid','line','question','pin','dot','plus','logo'],
  ['circle','code','arrow','stripes','star','pin','plus','grid','chip'],
  ['plus','code','line','grill','maze','pin','corner','dot','serial'],
  ['target','pin','maze','wave','grid','ring','word','grill','dot'],
  ['star','arrow','grill','serial','word','bars','cross','qr','rings'],
  ['grill','line','serial','dot','chip','stripes','qr','arrow','corner'],
]
export function plasticAt([x,y,z]) {
  return palette[plastic[y+1][z+1][x+1]]
}
export function printAt([x,y,z], face) {
  const [u,v] = [[-z,-y],[z,-y],[x,z],[x,-z],[x,-y],[-x,-y]][face]
  return prints[face][3*(v+1)+u+1]
}

// Paint the texture once at startup. The print includes a fine edge occlusion
// gradient, a small amount of mould grain and recessed control markings.
export function paintFace(color, design) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 320
  const g = canvas.getContext('2d')
  const ink = color === dark ? '#f6f5ec' : '#151619'
  const accent = color === orange ? ink : orange
  const box = (x,y,w,h,c = ink) => { g.fillStyle = c; g.fillRect(x,y,w,h) }
  const disc = (x,y,r,c = ink) => {
    g.fillStyle = c
    g.beginPath()
    g.arc(x,y,r,0,Math.PI*2)
    g.fill()
  }
  function label(text, x, y, size, c = ink) {
    g.fillStyle = c
    g.font = 'bold ' + size + 'px Consolas, monospace'
    g.fillText(text,x,y)
  }
  function path(d, c = ink) {
    g.fillStyle = c
    g.fill(new Path2D(d), 'evenodd')
  }
  function hole(x,y,r) {
    disc(x, y+2, r+2, 'rgba(255,255,255,.55)')
    disc(x, y, r+2, 'rgba(0,0,0,.34)')
    disc(x, y, r, '#17181a')
    disc(x, y-2, r*.87, '#090909')
  }

  box(0,0,320,320,color)
  g.save()
  switch (design) {
    case 'word':
      g.translate(32,126)
      g.scale(.63,.66)
      for (const [offset, outline] of word) {
        g.save()
        g.translate(offset,0)
        path(outline)
        g.restore()
      }
      break
    case 'logo':
      g.translate(71,68)
      g.scale(5.6,5.6)
      path(emblem)
      path(insert)
      break
    case 'star':
    case 'cross':
      g.translate(160,160)
      for (let i=0; i<(design === 'star' ? 6 : 2); i++) {
        box(-13,-96,26,192,color === orange ? '#fcf6e7' : ink)
        g.rotate(Math.PI/(design === 'star' ? 6 : 2))
      }
      break
    case 'plus':
      box(128,128,64,64)
      break
    case 'corner':
      box(48,48,11,78)
      box(48,48,78,11)
      label('A1',207,260,45)
      break
    case 'arrow':
      path('M64 218L190 92H89V48H272V231H226V125L97 253Z')
      break
    case 'question':
      g.font = '1000 255px Arial'
      g.textAlign = 'center'
      g.fillStyle = ink
      g.fillText('?',160,250)
      break
    case 'grid':
      for(let i=0;i<5;i++) for(let j=0;j<5;j++) if ((i+j)%2===0) box(55+i*42,55+j*42,42,42)
      break
    case 'grill':
      for(let i=0;i<6;i++) for(let j=0;j<6;j++) hole(65+38*i,65+38*j,8.8)
      break
    case 'pin':
      hole(61,60,12)
      break
    case 'serial':
      label('CA–03',43,86,37)
      box(43,110,234,3)
      label('PUZZLE',44,222,24)
      label('SYSTEMS',44,250,24)
      disc(250,233,20,accent)
      break
    case 'code':
      label('C / 03',50,87,31)
      label('MOD. 01',50,255,20)
      for(let i=0;i<18;i++) box(50+12*i,115, i%3 ? 8:4,100)
      break
    case 'rings':
    case 'ring':
    case 'circle':
      for(let i=0;i<10;i++) {
        disc(160,160,121-10*i,'#090909')
        disc(160,161,117-10*i,color === dark ? '#454649' : '#fff')
        disc(160,160,116-10*i,color)
      }
      disc(160,160,18,accent)
      break
    case 'stripes':
      g.beginPath()
      g.rect(56,56,208,208)
      g.clip()
      g.translate(160,160)
      g.rotate(.785)
      for(let x=-150;x<=150;x+=40) box(x,-150,18,300)
      break
    case 'bars':
      for(let i=0;i<3;i++) path('M'+(42+59*i)+' 236 l68 -152 h47 l-68 152z')
      break
    case 'qr':
      for(let i=0;i<10;i++) for(let j=0;j<10;j++) {
        if (Math.sin(i*103+j*27)>-.17) box(50+i*22,50+j*22,22,22)
      }
      for(const [x,y] of [[50,50],[204,50],[50,204]]) {
        box(x,y,66,66,ink)
        box(x+12,y+12,42,42,color)
        box(x+22,y+22,22,22)
      }
      break
    case 'maze':
      g.translate(64,58)
      g.scale(6.1,6.1)
      path(emblem)
      path(insert,accent)
      break
    case 'line':
      for(let i=0;i<3;i++) {
        box(74,112+i*46,172,16,'rgba(255,255,255,.5)')
        box(74,107+i*46,172,16)
      }
      break
    case 'target':
    case 'dot':
      disc(160,160,86)
      disc(160,160,51,color)
      break
    case 'wave':
    case 'chip':
      for(let i=0;i<12;i++) {
        const h=82+Math.sin(i*.8)*53
        box(47+i*20,160-h/2,10,h)
      }
      break
  }
  g.restore()
  const image = g.getImageData(0,0,320,320)
  const px = image.data
  let seed = 13
  for(let y=0;y<320;y++) for(let x=0;x<320;x++) {
    const edge = Math.min(x,319-x,y,319-y)
    const tone = 1 - .16 * Math.exp(-edge/9) - .027 * Math.exp(-edge/37)
    seed = (seed * 16807) % 2147483647
    const grain = 10*(seed/2147483647-.5)
    const i = (y*320+x)*4
    for(let ch=i;ch<i+3;ch++) px[ch] = px[ch]*tone + grain
  }
  g.putImageData(image,0,0)
  return canvas
}
