import { render } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { NomDeLaMarque, PictoDeLaMarque } from '../Marque'

const VERT = '#66dea6'

describe('PictoDeLaMarque', () => {
  it('reprend le dessin de Tim, a ses proportions', () => {
    const { container } = render(<PictoDeLaMarque />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('viewBox', '0 0 57.568 57.568')
    expect(svg.querySelectorAll('path')).toHaveLength(1)
  })

  it('est peint dans le vert de la marque', () => {
    const { container } = render(<PictoDeLaMarque />)
    expect(container.querySelector('path')).toHaveAttribute('fill', VERT)
  })

  // Le lien qui le porte a deja son nom, « Racket Fest ».
  it('est decoratif pour un lecteur d\'ecran', () => {
    const { container } = render(<PictoDeLaMarque />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('accepte la taille de qui le pose', () => {
    const { container } = render(<PictoDeLaMarque className="size-8" />)
    expect(container.querySelector('svg')!.getAttribute('class')).toContain('size-8')
  })
})

describe('NomDeLaMarque', () => {
  it('reprend le nom vectorise de Tim, a ses proportions', () => {
    const { container } = render(<NomDeLaMarque />)
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '0 0 255.183 42.19')
  })

  // Des traces, pas du texte : le rendu ne depend d'aucune police installee.
  it('ne contient aucun texte a mettre en forme', () => {
    const { container } = render(<NomDeLaMarque />)
    expect(container.querySelector('text')).toBeNull()
  })

  it('ne peint en vert que la barre oblique', () => {
    const { container } = render(<NomDeLaMarque />)
    const verts = [...container.querySelectorAll('[fill]')].filter(e => e.getAttribute('fill') === VERT)
    expect(verts).toHaveLength(1)
    expect(verts[0].tagName.toLowerCase()).toBe('polygon')
  })

  /*
   * Les lettres suivent la couleur du texte qui les entoure, posee a la teinte
   * de Tim : le jour ou le theme sombre arrive, elles s'eclaircissent seules.
   */
  it('peint les lettres de la couleur du texte, a la teinte de Tim', () => {
    const { container } = render(<NomDeLaMarque />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('class')).toContain('text-[#394149]')
    const lettres = [...svg.querySelectorAll('[fill]')].filter(e => e.getAttribute('fill') !== VERT)
    expect(lettres.length).toBeGreaterThan(5)
    for (const l of lettres) expect(l).toHaveAttribute('fill', 'currentColor')
  })

  it('est decoratif pour un lecteur d\'ecran', () => {
    const { container } = render(<NomDeLaMarque />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})

/*
 * Les fichiers d'Illustrator nomment tous leur couleur `.cls-1`. Poses dans la
 * meme page, la regle du dernier venu s'applique aux deux : le pictogramme
 * sortait gris fonce, peint par la classe du nom.
 */
it('pose le pictogramme et le nom ensemble sans qu\'ils echangent leurs couleurs', () => {
  const { container } = render(<><PictoDeLaMarque /><NomDeLaMarque /></>)
  expect(container.querySelector('style')).toBeNull()
  expect(container.querySelector('[class*="cls-"]')).toBeNull()
})
