import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CATEGORIES } from '../src/utils/categories.js'

const css = readFileSync(new URL('../src/styles/categories.css', import.meta.url), 'utf8')
const parse = (text) => Object.fromEntries([...text.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6});/gi)].map(([, key, value]) => [key, value]))
const [base, dark] = css.split('[data-theme="dark"]')
const lightTokens = parse(base)
const darkTokens = { ...lightTokens, ...parse(dark) }
const luminance = (hex) => hex.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255)
  .map((value) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0)
const contrast = (one, two) => {
  const [low, high] = [luminance(one), luminance(two)].sort((a, b) => a - b)
  return (high + .05) / (low + .05)
}

test('category text and solid marker labels retain accessible contrast in both themes', () => {
  for (const category of Object.values(CATEGORIES)) {
    const key = `--category-${category.id}`
    assert.equal(category.color, `var(${key})`)
    assert.equal(category.mapColor, `var(${key}-marker)`)
    for (const [theme, tokens] of [['light', lightTokens], ['dark', darkTokens]]) {
      assert.ok(contrast(tokens[key], tokens[`${key}-container`]) >= 4.5, `${category.name} ${theme}: text/container`)
      assert.ok(contrast(tokens[`${key}-marker`], tokens['--category-on-solid']) >= 4.5, `${category.name} ${theme}: solid marker`)
    }
  }
})
