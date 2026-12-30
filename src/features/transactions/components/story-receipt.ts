const goods = ['MILK 1L', 'BREAD WHITE', 'APPLES 0.840 KG', 'TEA GREEN 100G', 'RICE 2 KG', 'SOAP']

/** A made-up receipt as a picture, for the stories. */
export function storyReceipt(shop: string, height: number, name = `${shop}.svg`) {
  const lines = Array.from({ length: Math.floor((height - 160) / 36) }, (_, index) => {
    const y = 140 + index * 36
    return `<text x="24" y="${y}">${goods[index % goods.length]}</text><text x="376" y="${y}" text-anchor="end">${index + 4}.50</text>`
  })
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="${height}" font-family="monospace" font-size="18"><rect width="400" height="${height}" fill="#fbfaf6"/><text x="200" y="60" text-anchor="middle" font-size="26">${shop}</text>${lines.join('')}</svg>`
  return new File([picture], name, { type: 'image/svg+xml' })
}
