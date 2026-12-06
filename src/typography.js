export const typography = `
@font-face {
  font-family: "OCD WenKai CJK";
  src: local("LXGW WenKai Mono"), local("LXGWWenKaiMono-Regular");
  unicode-range: U+2E80-2FFF, U+3000-303F, U+3100-312F, U+31A0-31BF,
    U+31C0-31EF, U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF,
    U+FE10-FE1F, U+FE30-FE4F, U+FF01-FF60, U+FFE0-FFE6, U+20000-323AF;
}

:root {
  --arthur-font-pair: "OCD WenKai CJK", Consolas;
  --font-family-sans: var(--arthur-font-pair), Inter, system-ui, sans-serif !important;
  --font-family-mono: var(--arthur-font-pair), "OpenMono", ui-monospace, monospace !important;
  --font-size-base: 16px !important;
}
`
